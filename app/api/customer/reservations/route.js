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
  validateStayDates,
} from "@/lib/reservations/pricing";
import {
  computeRoomTypeAvailabilityInTx,
  expireOverduePendingReservations,
} from "@/lib/reservations/availability";

const FORBIDDEN_CLIENT_FIELDS = [
  "totalPrice",
  "total_price",
  "pricePerNight",
  "pricePerNightSnapshot",
  "price_per_night_snapshot",
  "dpAmount",
  "dpAmountSnapshot",
  "dp_amount_snapshot",
  "remainingAmount",
  "remainingAmountSnapshot",
  "remaining_amount_snapshot",
  "status",
  "paymentStatus",
  "payment_status",
  "userId",
  "user_id",
  "createdBy",
  "created_by",
  "bookingSource",
  "booking_source",
  "roomUnitId",
  "room_unit_id",
  "dpDueAt",
  "dp_due_at",
];

const PHONE_CHAR_REGEX = /^\+?[0-9\s\-()]{8,20}$/;

export async function GET(request) {
  const guard = await requireApiAuth(["CUSTOMER"]);
  if (!guard.ok) return guard.response;

  await expireOverduePendingReservations({ userId: guard.auth.user.id });

  const { searchParams } = new URL(request.url);
  const page = Math.max(1, Number(searchParams.get("page") || 1));
  const limit = Math.min(50, Math.max(1, Number(searchParams.get("limit") || 10)));

  const where = { userId: guard.auth.user.id };

  const [total, rows] = await Promise.all([
    prisma.reservation.count({ where }),
    prisma.reservation.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
      include: { roomType: true, roomUnit: true },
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
    },
    { status: 200 }
  );
}

export async function POST(request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json(
      { success: false, message: "Permintaan lintas asal ditolak." },
      { status: 403 }
    );
  }

  const guard = await requireApiAuth(["CUSTOMER"]);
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

  // Tolak manipulasi harga, status, userId, bookingSource, atau pemilihan nomor kamar langsung
  for (const field of FORBIDDEN_CLIENT_FIELDS) {
    if (Object.prototype.hasOwnProperty.call(body, field)) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Permintaan ditolak: harga, status, sumber reservasi, identitas akun, dan unit kamar ditentukan secara otomatis oleh server.",
        },
        { status: 400 }
      );
    }
  }

  const roomTypeId = Number(body.roomTypeId);
  const guestCount = Number(body.guestCount);
  const guestName =
    typeof body.guestName === "string" ? body.guestName.trim() : "";
  const guestPhone =
    typeof body.guestPhone === "string" ? body.guestPhone.trim() : "";
  const rawGuestEmail =
    typeof body.guestEmail === "string" ? body.guestEmail.trim() : "";
  const guestEmail = rawGuestEmail ? normalizeEmail(rawGuestEmail) : null;
  const notes =
    typeof body.notes === "string"
      ? body.notes.trim().slice(0, 500) || null
      : null;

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

  try {
    const result = await prisma.$transaction(async (tx) => {
      // URUTAN LOCK FR-12: Kunci baris room_types FOR UPDATE terlebih dahulu
      // Mencegah 2 reservasi paralel memperebutkan kapasitas tipe kamar terakhir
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

      const availability = await computeRoomTypeAvailabilityInTx(
        tx,
        roomTypeId,
        dateCheck.checkInDate,
        dateCheck.checkOutDate
      );

      if (!availability.isAvailable) {
        return {
          error: `Maaf, kamar tipe ${rt.name} sudah penuh pada tanggal ${dateCheck.checkInIso} hingga ${dateCheck.checkOutIso}.`,
          status: 409,
        };
      }

      const snapshot = calculatePriceSnapshot(
        rt.price_per_night,
        dateCheck.nights,
        policy.dpPercentage
      );

      const now = new Date();
      const dpDueAt = new Date(
        now.getTime() + policy.dpDeadlineHours * 60 * 60 * 1000
      );

      let reservation = null;
      for (let attempt = 0; attempt < 3; attempt += 1) {
        const reservationCode = generateReservationCode(now);
        try {
          reservation = await tx.reservation.create({
            data: {
              reservationCode,
              userId: guard.auth.user.id,
              createdBy: guard.auth.user.id,
              bookingSource: "ONLINE",
              roomTypeId: rt.id,
              roomUnitId: null,
              guestName,
              guestPhone,
              guestEmail: guestEmail || guard.auth.user.email,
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
          reservationId: reservation.id,
          actorType: "USER",
          changedBy: guard.auth.user.id,
          oldStatus: null,
          newStatus: "PENDING",
          notes: `Permintaan reservasi online dibuat (${dateCheck.nights} malam).`,
        },
      });

      await writeDashboardAuditLog(
        {
          actorType: "USER",
          actorUserId: guard.auth.user.id,
          entityType: "RESERVATION",
          entityId: reservation.id,
          reservationId: reservation.id,
          action: "CUSTOMER_RESERVATION_CREATED",
          newValues: {
            reservationCode: reservation.reservationCode,
            roomTypeId: reservation.roomTypeId,
            checkInDate: dateCheck.checkInIso,
            checkOutDate: dateCheck.checkOutIso,
            guestCount,
            totalPrice: snapshot.totalPrice,
            dpAmountSnapshot: snapshot.dpAmountSnapshot,
            dpDueAt: dpDueAt.toISOString(),
            bookingSource: "ONLINE",
            status: "PENDING",
          },
        },
        tx
      );

      await tx.notification.create({
        data: {
          userId: guard.auth.user.id,
          reservationId: reservation.id,
          type: "RESERVATION_CREATED",
          title: "Permintaan Reservasi Terkirim",
          message: `Reservasi ${reservation.reservationCode} untuk kamar ${rt.name} berhasil dibuat. Selesaikan pembayaran DP 30% sebelum tenggat 6 jam.`,
        },
      });

      return { ok: true, reservation };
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
        message: "Reservasi berhasil dibuat. Lanjutkan pembayaran uang muka 30% sebelum batas waktu 6 jam.",
        reservation: serializeReservation(result.reservation),
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("[Create Customer Reservation Error]", err?.message || err);
    return NextResponse.json(
      {
        success: false,
        message: "Gagal membuat reservasi. Silakan periksa kembali data Anda dan coba lagi.",
      },
      { status: 500 }
    );
  }
}
