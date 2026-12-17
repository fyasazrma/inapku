import crypto from "crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth/rbac";
import { isValidEmail, normalizeEmail, verifySameOrigin } from "@/lib/auth/csrf";
import { serializeReservation } from "@/lib/dashboard/queries";
import { writeDashboardAuditLog } from "@/lib/dashboard/audit";
import {
  calculatePriceSnapshot,
  generateReservationCode,
  getReservationPolicyConfig,
  getTodayIsoInTimezone,
  validateStayDates,
} from "@/lib/reservations/pricing";
import {
  computeRoomTypeAvailabilityInTx,
  expireOverduePendingReservations,
} from "@/lib/reservations/availability";

const ALLOWED_STAFF_BOOKING_SOURCES = ["WALK_IN", "WHATSAPP"];
const VALID_PAYMENT_METHODS = ["CASH", "BANK_TRANSFER", "QRIS"];
const VALID_FILTER_SOURCES = ["ONLINE", "WALK_IN", "WHATSAPP"];
const VALID_FILTER_STATUSES = [
  "PENDING",
  "CONFIRMED",
  "REJECTED",
  "EXPIRED",
  "CANCELLED",
  "CHECKED_IN",
  "CHECKED_OUT",
  "NO_SHOW",
];
const SORT_FIELD_MAP = {
  createdAt: "createdAt",
  checkInDate: "checkInDate",
  checkOutDate: "checkOutDate",
  totalPrice: "totalPrice",
};

const FORBIDDEN_CLIENT_FIELDS = [
  "roomUnitId",
  "room_unit_id",
  "status",
  "paymentStatus",
  "payment_status",
  "totalPrice",
  "total_price",
  "pricePerNight",
  "price_per_night",
  "pricePerNightSnapshot",
  "price_per_night_snapshot",
  "dpAmount",
  "dp_amount",
  "dpAmountSnapshot",
  "dp_amount_snapshot",
  "remainingAmount",
  "remaining_amount",
  "remainingAmountSnapshot",
  "remaining_amount_snapshot",
  "userId",
  "user_id",
  "createdBy",
  "created_by",
  "role",
  "dpDueAt",
  "dp_due_at",
  "confirmedBy",
  "confirmed_by",
  "confirmedAt",
  "confirmed_at",
  "checkedInBy",
  "checked_in_by",
  "checkedInAt",
  "checked_in_at",
];

const PHONE_CHAR_REGEX = /^\+?[0-9\s\-()]{8,20}$/;

/**
 * GET /api/receptionist/reservations
 * Daftar seluruh reservasi (ONLINE, WALK_IN, WHATSAPP) dengan lazy expiry,
 * pencarian nama tamu / nomor telepon / kode reservasi, filter, sorting aman, & pagination.
 */
export async function GET(request) {
  const guard = await requireApiAuth(["RECEPTIONIST"]);
  if (!guard.ok) return guard.response;

  await expireOverduePendingReservations();

  const { searchParams } = new URL(request.url);
  const page = Math.max(1, Number.parseInt(searchParams.get("page") || "1", 10) || 1);
  const limit = Math.min(
    50,
    Math.max(1, Number.parseInt(searchParams.get("limit") || "20", 10) || 20)
  );
  const rawQuery = (searchParams.get("q") || searchParams.get("search") || "")
    .trim()
    .slice(0, 100);
  const sourceParam = (searchParams.get("bookingSource") || "").trim().toUpperCase();
  const statusParam = (searchParams.get("status") || "").trim().toUpperCase();
  const sortByParam = (searchParams.get("sortBy") || "createdAt").trim();
  const sortOrderParam = (searchParams.get("sortOrder") || "desc").trim().toLowerCase();

  const sortField = SORT_FIELD_MAP[sortByParam] || "createdAt";
  const sortOrder = sortOrderParam === "asc" ? "asc" : "desc";

  const where = {};
  if (VALID_FILTER_SOURCES.includes(sourceParam)) {
    where.bookingSource = sourceParam;
  }
  if (VALID_FILTER_STATUSES.includes(statusParam)) {
    where.status = statusParam;
  }
  if (rawQuery) {
    where.OR = [
      { guestName: { contains: rawQuery, mode: "insensitive" } },
      { guestPhone: { contains: rawQuery, mode: "insensitive" } },
      { reservationCode: { contains: rawQuery, mode: "insensitive" } },
    ];
  }

  const [total, rows] = await Promise.all([
    prisma.reservation.count({ where }),
    prisma.reservation.findMany({
      where,
      orderBy: [{ [sortField]: sortOrder }, { id: "desc" }],
      skip: (page - 1) * limit,
      take: limit,
      include: {
        roomType: {
          select: {
            id: true,
            name: true,
            pricePerNight: true,
            capacity: true,
          },
        },
        roomUnit: {
          select: {
            id: true,
            roomNumber: true,
            status: true,
          },
        },
      },
    }),
  ]);

  return NextResponse.json(
    {
      success: true,
      reservations: rows.map(serializeReservation),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
      sort: {
        sortBy: sortField,
        sortOrder,
      },
    },
    { status: 200 }
  );
}

/**
 * POST /api/receptionist/reservations
 * Membuat reservasi multi-channel oleh Resepsionis:
 * - WALK_IN: langsung check-in atomik (DP 30% VERIFIED + FINAL_SETTLEMENT 70% VERIFIED terpisah,
 *   unit AVAILABLE -> OCCUPIED, dp_due_at = null, user_id = null).
 * - WHATSAPP: reservasi PENDING + UNPAID dengan tenggat DP 6 jam (dp_due_at = now + 6h, user_id = null).
 */
export async function POST(request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json(
      { success: false, message: "Permintaan lintas asal ditolak." },
      { status: 403 }
    );
  }

  const guard = await requireApiAuth(["RECEPTIONIST"]);
  if (!guard.ok) return guard.response;

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { success: false, message: "Format permintaan JSON tidak valid." },
      { status: 400 }
    );
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json(
      { success: false, message: "Format permintaan tidak valid." },
      { status: 400 }
    );
  }

  // Tolak manipulasi field harga, status, identitas akun, role, atau nomor kamar langsung
  for (const field of FORBIDDEN_CLIENT_FIELDS) {
    if (Object.prototype.hasOwnProperty.call(body, field)) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Permintaan ditolak: harga, status, identitas pembuat, akun pengguna, dan penetapan unit kamar ditentukan otomatis oleh server.",
        },
        { status: 400 }
      );
    }
  }

  const bookingSource =
    typeof body.bookingSource === "string" ? body.bookingSource.trim().toUpperCase() : "";
  if (!ALLOWED_STAFF_BOOKING_SOURCES.includes(bookingSource)) {
    return NextResponse.json(
      {
        success: false,
        message: "Sumber reservasi staff hanya boleh WALK_IN atau WHATSAPP.",
      },
      { status: 400 }
    );
  }

  const roomTypeId = Number(body.roomTypeId);
  const guestCount = Number(body.guestCount);
  const guestName = typeof body.guestName === "string" ? body.guestName.trim() : "";
  const guestPhone = typeof body.guestPhone === "string" ? body.guestPhone.trim() : "";
  const rawGuestEmail =
    typeof body.guestEmail === "string" ? body.guestEmail.trim() : "";
  const guestEmail = rawGuestEmail ? normalizeEmail(rawGuestEmail) : null;
  const notes =
    typeof body.notes === "string" ? body.notes.trim().slice(0, 500) || null : null;

  if (!Number.isInteger(roomTypeId) || roomTypeId <= 0) {
    return NextResponse.json(
      { success: false, message: "Pilihan tipe kamar tidak valid." },
      { status: 400 }
    );
  }

  if (!Number.isInteger(guestCount) || guestCount < 1 || guestCount > 20) {
    return NextResponse.json(
      { success: false, message: "Jumlah tamu tidak valid." },
      { status: 400 }
    );
  }

  if (guestName.length < 2 || guestName.length > 120) {
    return NextResponse.json(
      { success: false, message: "Nama tamu wajib diisi (2–120 karakter)." },
      { status: 400 }
    );
  }

  const phoneDigits = guestPhone.replace(/\D/g, "");
  if (
    !guestPhone ||
    !PHONE_CHAR_REGEX.test(guestPhone) ||
    phoneDigits.length < 8 ||
    phoneDigits.length > 15
  ) {
    return NextResponse.json(
      { success: false, message: "Nomor telepon tamu wajib valid (8–15 digit)." },
      { status: 400 }
    );
  }

  if (guestEmail && !isValidEmail(guestEmail)) {
    return NextResponse.json(
      { success: false, message: "Format email tamu tidak valid." },
      { status: 400 }
    );
  }

  const policy = await getReservationPolicyConfig();
  const dateCheck = validateStayDates(
    body.checkInDate,
    body.checkOutDate,
    policy.timeZone
  );
  if (!dateCheck.ok) {
    return NextResponse.json(
      { success: false, message: dateCheck.message },
      { status: 400 }
    );
  }

  // Validasi khusus metode pembayaran untuk WALK_IN
  let dpPaymentMethod = null;
  let finalPaymentMethod = null;
  let dpReferenceNumber = null;
  let finalReferenceNumber = null;

  if (bookingSource === "WALK_IN") {
    const todayIso = getTodayIsoInTimezone(policy.timeZone);
    if (dateCheck.checkInIso !== todayIso) {
      return NextResponse.json(
        {
          success: false,
          message: `Reservasi WALK_IN (langsung check-in) hanya dapat dibuat untuk tanggal kedatangan hari ini (${todayIso}).`,
        },
        { status: 400 }
      );
    }

    const baseMethod =
      body.paymentMethod !== undefined && body.paymentMethod !== null && body.paymentMethod !== ""
        ? String(body.paymentMethod).trim().toUpperCase()
        : null;
    const rawDpMethod =
      body.dpPaymentMethod !== undefined && body.dpPaymentMethod !== null && body.dpPaymentMethod !== ""
        ? String(body.dpPaymentMethod).trim().toUpperCase()
        : baseMethod || "CASH";
    const rawFinalMethod =
      body.finalPaymentMethod !== undefined &&
      body.finalPaymentMethod !== null &&
      body.finalPaymentMethod !== ""
        ? String(body.finalPaymentMethod).trim().toUpperCase()
        : baseMethod || rawDpMethod;

    if (
      !VALID_PAYMENT_METHODS.includes(rawDpMethod) ||
      !VALID_PAYMENT_METHODS.includes(rawFinalMethod)
    ) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Metode pembayaran WALK_IN wajib CASH, BANK_TRANSFER, atau QRIS.",
        },
        { status: 400 }
      );
    }

    dpPaymentMethod = rawDpMethod;
    finalPaymentMethod = rawFinalMethod;

    const baseRef =
      typeof body.referenceNumber === "string"
        ? body.referenceNumber.trim().slice(0, 120) || null
        : null;
    dpReferenceNumber =
      typeof body.dpReferenceNumber === "string"
        ? body.dpReferenceNumber.trim().slice(0, 120) || null
        : baseRef;
    finalReferenceNumber =
      typeof body.finalReferenceNumber === "string"
        ? body.finalReferenceNumber.trim().slice(0, 120) || null
        : baseRef;
  }

  const receptionistId = guard.auth.user.id;

  try {
    const result = await prisma.$transaction(async (tx) => {
      // 1. URUTAN LOCK FR-12: Kunci room_types FOR UPDATE terlebih dahulu (anti-overselling)
      const lockedRoomTypes = await tx.$queryRaw`
        SELECT id, name, price_per_night, capacity, is_active
        FROM room_types
        WHERE id = ${roomTypeId}
        FOR UPDATE
      `;
      const rt = lockedRoomTypes?.[0];
      if (!rt || !rt.is_active) {
        return {
          error: "Tipe kamar yang dipilih tidak tersedia.",
          status: 404,
        };
      }

      if (guestCount > Number(rt.capacity)) {
        return {
          error: `Jumlah tamu (${guestCount}) melebihi kapasitas maksimal tipe kamar ${rt.name} (${rt.capacity} tamu).`,
          status: 400,
        };
      }

      // 2. Periksa kapasitas tipe kamar (lazy expiry + aturan same-day CLEANING)
      const availability = await computeRoomTypeAvailabilityInTx(
        tx,
        roomTypeId,
        dateCheck.checkInDate,
        dateCheck.checkOutDate,
        { timeZone: policy.timeZone }
      );

      if (!availability.isAvailable) {
        return {
          error: `Maaf, kamar tipe ${rt.name} sudah penuh atau tidak memiliki unit siap huni pada tanggal ${dateCheck.checkInIso} hingga ${dateCheck.checkOutIso}.`,
          status: 409,
        };
      }

      const snapshot = calculatePriceSnapshot(
        rt.price_per_night,
        dateCheck.nights,
        policy.dpPercentage
      );
      const now = new Date();

      // =======================================================================
      // CABANG 1: WALK_IN (langsung check-in atomik dengan 2 transaksi ledger)
      // =======================================================================
      if (bookingSource === "WALK_IN") {
        // 3. Kunci kandidat rooms berstatus AVAILABLE & bebas overlap (urutan FR-12: room_types -> rooms)
        const candidateRooms = await tx.$queryRaw`
          SELECT r.id, r.room_number, r.status
          FROM rooms r
          WHERE r.room_type_id = ${rt.id}
            AND r.status = 'AVAILABLE'
            AND NOT EXISTS (
              SELECT 1
              FROM reservations res
              WHERE res.room_unit_id = r.id
                AND res.status IN ('CONFIRMED', 'CHECKED_IN')
                AND res.check_in_date < ${dateCheck.checkOutDate}
                AND res.check_out_date > ${dateCheck.checkInDate}
            )
          ORDER BY r.room_number ASC, r.id ASC
          FOR UPDATE OF r
        `;

        const selectedRoom = candidateRooms?.[0];
        if (!selectedRoom) {
          return {
            error: `Tidak ada unit kamar tipe ${rt.name} yang berstatus AVAILABLE dan bebas bentrok untuk check-in walk-in hari ini.`,
            status: 409,
          };
        }

        // 4. Insert reservasi awal wajib PENDING + UNPAID + room_unit_id NULL (syarat trigger Migration #1)
        let reservation = null;
        for (let attempt = 0; attempt < 3; attempt += 1) {
          const reservationCode = generateReservationCode(now);
          try {
            reservation = await tx.reservation.create({
              data: {
                reservationCode,
                userId: null,
                createdBy: receptionistId,
                bookingSource: "WALK_IN",
                roomTypeId: rt.id,
                roomUnitId: null,
                guestName,
                guestPhone,
                guestEmail,
                checkInDate: dateCheck.checkInDate,
                checkOutDate: dateCheck.checkOutDate,
                guestCount,
                pricePerNightSnapshot: snapshot.pricePerNightSnapshot,
                totalPrice: snapshot.totalPrice,
                dpAmountSnapshot: snapshot.dpAmountSnapshot,
                remainingAmountSnapshot: snapshot.remainingAmountSnapshot,
                status: "PENDING",
                paymentStatus: "UNPAID",
                dpDueAt: null,
                notes,
              },
            });
            break;
          } catch (err) {
            if (err?.code === "P2002" && attempt < 2) continue;
            throw err;
          }
        }

        await tx.reservationStatusHistory.create({
          data: {
            reservationId: reservation.id,
            actorType: "USER",
            changedBy: receptionistId,
            oldStatus: null,
            newStatus: "PENDING",
            notes: `Reservasi WALK_IN dibuat oleh resepsionis (${dateCheck.nights} malam).`,
          },
        });

        // 5. Insert transaksi DP 30% VERIFIED (diizinkan oleh guard_payments_integrity khusus WALK_IN)
        const dpPayment = await tx.payment.create({
          data: {
            reservationId: reservation.id,
            transactionType: "DP",
            verificationStatus: "VERIFIED",
            amount: snapshot.dpAmountSnapshot,
            paymentMethod: dpPaymentMethod,
            referenceNumber: dpReferenceNumber,
            verifiedBy: receptionistId,
            verifiedAt: now,
            recordedBy: receptionistId,
            paidAt: now,
            idempotencyKey: `walkin-dp-${reservation.id}-${crypto.randomUUID()}`,
          },
        });

        // 6. Transisi PENDING -> CONFIRMED + DP_PAID + tetapkan unit kamar
        await tx.reservation.update({
          where: { id: reservation.id },
          data: {
            status: "CONFIRMED",
            paymentStatus: "DP_PAID",
            roomUnitId: selectedRoom.id,
            confirmedBy: receptionistId,
            confirmedAt: now,
          },
        });

        await tx.reservationStatusHistory.create({
          data: {
            reservationId: reservation.id,
            actorType: "USER",
            changedBy: receptionistId,
            oldStatus: "PENDING",
            newStatus: "CONFIRMED",
            notes: `DP 30% walk-in (${dpPaymentMethod}) terverifikasi & Unit ${selectedRoom.room_number} ditetapkan.`,
          },
        });

        // 7. Insert transaksi FINAL_SETTLEMENT 70% VERIFIED (terpisah dari DP)
        const finalPayment = await tx.payment.create({
          data: {
            reservationId: reservation.id,
            transactionType: "FINAL_SETTLEMENT",
            verificationStatus: "VERIFIED",
            amount: snapshot.remainingAmountSnapshot,
            paymentMethod: finalPaymentMethod,
            referenceNumber: finalReferenceNumber,
            verifiedBy: receptionistId,
            verifiedAt: now,
            recordedBy: receptionistId,
            paidAt: now,
            idempotencyKey: `walkin-final-${reservation.id}-${crypto.randomUUID()}`,
          },
        });

        // 8. Transisi CONFIRMED -> CHECKED_IN + PAID
        const finalReservation = await tx.reservation.update({
          where: { id: reservation.id },
          data: {
            status: "CHECKED_IN",
            paymentStatus: "PAID",
            checkedInAt: now,
            checkedInBy: receptionistId,
          },
          include: {
            roomType: true,
            roomUnit: true,
            payments: { orderBy: { createdAt: "asc" } },
          },
        });

        // 9. Perbarui status fisik unit kamar -> OCCUPIED
        await tx.room.update({
          where: { id: selectedRoom.id },
          data: { status: "OCCUPIED" },
        });
        if (finalReservation.roomUnit) {
          finalReservation.roomUnit.status = "OCCUPIED";
        }

        await tx.reservationStatusHistory.create({
          data: {
            reservationId: reservation.id,
            actorType: "USER",
            changedBy: receptionistId,
            oldStatus: "CONFIRMED",
            newStatus: "CHECKED_IN",
            notes: `Pelunasan 70% walk-in (${finalPaymentMethod}) tercatat & tamu langsung check-in pada Unit ${selectedRoom.room_number}.`,
          },
        });

        // 10. Tulis audit log lengkap dalam transaksi yang sama
        await writeDashboardAuditLog(
          {
            actorType: "USER",
            actorUserId: receptionistId,
            entityType: "RESERVATION",
            entityId: reservation.id,
            reservationId: reservation.id,
            roomUnitId: selectedRoom.id,
            action: "STAFF_WALK_IN_RESERVATION_CREATED",
            newValues: {
              reservationCode: reservation.reservationCode,
              bookingSource: "WALK_IN",
              roomTypeId: rt.id,
              roomUnitId: selectedRoom.id,
              checkInDate: dateCheck.checkInIso,
              checkOutDate: dateCheck.checkOutIso,
              guestCount,
              totalPrice: snapshot.totalPrice,
              dpAmountSnapshot: snapshot.dpAmountSnapshot,
              remainingAmountSnapshot: snapshot.remainingAmountSnapshot,
              status: "CHECKED_IN",
              paymentStatus: "PAID",
            },
          },
          tx
        );

        await writeDashboardAuditLog(
          {
            actorType: "USER",
            actorUserId: receptionistId,
            entityType: "PAYMENT",
            entityId: dpPayment.id,
            reservationId: reservation.id,
            paymentId: dpPayment.id,
            roomUnitId: selectedRoom.id,
            action: "WALK_IN_DP_RECORDED",
            newValues: {
              transactionType: "DP",
              verificationStatus: "VERIFIED",
              paymentMethod: dpPaymentMethod,
              amount: snapshot.dpAmountSnapshot,
            },
          },
          tx
        );

        await writeDashboardAuditLog(
          {
            actorType: "USER",
            actorUserId: receptionistId,
            entityType: "PAYMENT",
            entityId: finalPayment.id,
            reservationId: reservation.id,
            paymentId: finalPayment.id,
            roomUnitId: selectedRoom.id,
            action: "WALK_IN_FINAL_SETTLEMENT_RECORDED",
            newValues: {
              transactionType: "FINAL_SETTLEMENT",
              verificationStatus: "VERIFIED",
              paymentMethod: finalPaymentMethod,
              amount: snapshot.remainingAmountSnapshot,
            },
          },
          tx
        );

        return { ok: true, reservation: finalReservation, bookingSource: "WALK_IN" };
      }

      // =======================================================================
      // CABANG 2: WHATSAPP (PENDING + UNPAID + tenggat DP 6 jam)
      // =======================================================================
      const dpDueAt = new Date(
        now.getTime() + policy.dpDeadlineHours * 60 * 60 * 1000
      );

      let waReservation = null;
      for (let attempt = 0; attempt < 3; attempt += 1) {
        const reservationCode = generateReservationCode(now);
        try {
          waReservation = await tx.reservation.create({
            data: {
              reservationCode,
              userId: null,
              createdBy: receptionistId,
              bookingSource: "WHATSAPP",
              roomTypeId: rt.id,
              roomUnitId: null,
              guestName,
              guestPhone,
              guestEmail,
              checkInDate: dateCheck.checkInDate,
              checkOutDate: dateCheck.checkOutDate,
              guestCount,
              pricePerNightSnapshot: snapshot.pricePerNightSnapshot,
              totalPrice: snapshot.totalPrice,
              dpAmountSnapshot: snapshot.dpAmountSnapshot,
              remainingAmountSnapshot: snapshot.remainingAmountSnapshot,
              status: "PENDING",
              paymentStatus: "UNPAID",
              dpDueAt,
              notes,
            },
            include: {
              roomType: true,
              roomUnit: true,
            },
          });
          break;
        } catch (err) {
          if (err?.code === "P2002" && attempt < 2) continue;
          throw err;
        }
      }

      await tx.reservationStatusHistory.create({
        data: {
          reservationId: waReservation.id,
          actorType: "USER",
          changedBy: receptionistId,
          oldStatus: null,
          newStatus: "PENDING",
          notes: `Reservasi WHATSAPP dibuat oleh resepsionis (${dateCheck.nights} malam). Menunggu DP 30% dalam 6 jam.`,
        },
      });

      await writeDashboardAuditLog(
        {
          actorType: "USER",
          actorUserId: receptionistId,
          entityType: "RESERVATION",
          entityId: waReservation.id,
          reservationId: waReservation.id,
          action: "STAFF_WHATSAPP_RESERVATION_CREATED",
          newValues: {
            reservationCode: waReservation.reservationCode,
            bookingSource: "WHATSAPP",
            roomTypeId: rt.id,
            checkInDate: dateCheck.checkInIso,
            checkOutDate: dateCheck.checkOutIso,
            guestCount,
            totalPrice: snapshot.totalPrice,
            dpAmountSnapshot: snapshot.dpAmountSnapshot,
            remainingAmountSnapshot: snapshot.remainingAmountSnapshot,
            dpDueAt: dpDueAt.toISOString(),
            status: "PENDING",
            paymentStatus: "UNPAID",
          },
        },
        tx
      );

      return { ok: true, reservation: waReservation, bookingSource: "WHATSAPP" };
    });

    if (result.error) {
      return NextResponse.json(
        { success: false, message: result.error },
        { status: result.status }
      );
    }

    return NextResponse.json(
      {
        success: true,
        message:
          result.bookingSource === "WALK_IN"
            ? `Reservasi WALK_IN ${result.reservation.reservationCode} berhasil dibuat, lunas (DP 30% + Pelunasan 70%), dan langsung check-in pada Unit ${result.reservation.roomUnit?.roomNumber}.`
            : `Reservasi WHATSAPP ${result.reservation.reservationCode} berhasil dibuat. Selesaikan pencatatan & verifikasi DP 30% dalam 6 jam.`,
        reservation: serializeReservation(result.reservation),
      },
      { status: 201 }
    );
  } catch (err) {
    const code = err?.code || err?.meta?.code || "";
    if (
      String(code) === "23P01" ||
      String(err?.message || "").includes("overlap") ||
      err?.code === "P2002"
    ) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Konflik ketersediaan kamar (409): slot kamar baru saja diambil transaksi lain. Silakan coba lagi.",
        },
        { status: 409 }
      );
    }
    console.error("[Create Staff Reservation Error]", err?.message || err);
    return NextResponse.json(
      {
        success: false,
        message: "Gagal membuat reservasi staff. Silakan periksa kembali data masukan.",
      },
      { status: 500 }
    );
  }
}
