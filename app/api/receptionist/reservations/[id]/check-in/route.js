import crypto from "crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth/rbac";
import { verifySameOrigin } from "@/lib/auth/csrf";
import { writeDashboardAuditLog } from "@/lib/dashboard/audit";
import {
  getReservationPolicyConfig,
  getTodayIsoInTimezone,
} from "@/lib/reservations/pricing";
import { toUtcDateIso } from "@/lib/reservations/operations";

const VALID_METHODS = ["CASH", "BANK_TRANSFER", "QRIS"];

export async function POST(request, { params }) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json(
      { success: false, message: "Permintaan lintas asal ditolak." },
      { status: 403 }
    );
  }

  const guard = await requireApiAuth(["RECEPTIONIST"]);
  if (!guard.ok) return guard.response;

  const { id } = await params;
  const reservationId = Number(id);
  if (!Number.isInteger(reservationId) || reservationId <= 0) {
    return NextResponse.json(
      { success: false, message: "ID reservasi tidak valid." },
      { status: 400 }
    );
  }

  let body = {};
  try {
    const rawText = await request.text();
    if (rawText.trim()) {
      body = JSON.parse(rawText);
    }
  } catch {
    return NextResponse.json(
      { success: false, message: "Format body JSON tidak valid." },
      { status: 400 }
    );
  }

  let paymentMethod = "CASH";
  if (body?.paymentMethod !== undefined && body?.paymentMethod !== null && body?.paymentMethod !== "") {
    if (!VALID_METHODS.includes(body.paymentMethod)) {
      return NextResponse.json(
        {
          success: false,
          message: "Metode pelunasan 70% wajib CASH, BANK_TRANSFER, atau QRIS.",
        },
        { status: 400 }
      );
    }
    paymentMethod = body.paymentMethod;
  }

  const referenceNumber =
    typeof body?.referenceNumber === "string"
      ? body.referenceNumber.trim().slice(0, 120) || null
      : null;

  const policy = await getReservationPolicyConfig();

  try {
    let result = null;

    // Retry sekali bila room_unit_id berubah antara snapshot read dan lock
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const snapshot = await prisma.reservation.findUnique({
        where: { id: reservationId },
        select: { id: true, roomUnitId: true },
      });

      if (!snapshot) {
        return NextResponse.json(
          { success: false, message: "Reservasi tidak ditemukan." },
          { status: 404 }
        );
      }

      result = await prisma.$transaction(async (tx) => {
        // URUTAN LOCK FR-12: rooms -> reservations -> payments -> audit_logs
        let lockedRoom = null;
        if (snapshot.roomUnitId) {
          const roomRows = await tx.$queryRaw`
            SELECT id, room_type_id, room_number, status
            FROM rooms
            WHERE id = ${snapshot.roomUnitId}
            FOR UPDATE
          `;
          lockedRoom = roomRows?.[0] || null;
        }

        const resRows = await tx.$queryRaw`
          SELECT r.id, r.reservation_code, r.user_id, r.room_type_id, r.room_unit_id,
                 r.check_in_date, r.check_out_date, r.status, r.payment_status,
                 r.remaining_amount_snapshot, rt.name AS room_type_name
          FROM reservations r
          JOIN room_types rt ON rt.id = r.room_type_id
          WHERE r.id = ${reservationId}
          FOR UPDATE OF r
        `;
        const resv = resRows?.[0];
        if (!resv) {
          return { error: "Reservasi tidak ditemukan.", status: 404 };
        }

        if (resv.status !== "CONFIRMED") {
          return {
            error: `Check-in hanya dapat dilakukan pada status CONFIRMED (saat ini: ${resv.status}).`,
            status: 409,
          };
        }

        if (!resv.room_unit_id) {
          return {
            error: "Unit kamar belum ditetapkan untuk reservasi ini.",
            status: 409,
          };
        }

        // Revalidasi kesesuaian unit yang dikunci dengan unit reservasi aktual
        if (!lockedRoom || Number(lockedRoom.id) !== Number(resv.room_unit_id)) {
          return { retry: true };
        }

        // Validasi tanggal check-in harus tepat pada hari ini (zona waktu properti)
        const todayIso = getTodayIsoInTimezone(policy.timeZone);
        const checkInIso = toUtcDateIso(resv.check_in_date);
        if (checkInIso > todayIso) {
          return {
            error: `Check-in belum dapat diproses sebelum tanggal kedatangan (${checkInIso}). Hari ini: ${todayIso}.`,
            status: 409,
          };
        }
        if (checkInIso < todayIso) {
          return {
            error: `Check-in ditolak karena tanggal kedatangan (${checkInIso}) sudah terlewat (hari ini: ${todayIso}).`,
            status: 409,
          };
        }

        // Validasi status fisik unit kamar wajib AVAILABLE
        if (lockedRoom.status !== "AVAILABLE") {
          return {
            error: `Unit ${lockedRoom.room_number} berstatus ${lockedRoom.status}. Unit kamar wajib berstatus AVAILABLE untuk proses check-in.`,
            status: 409,
          };
        }

        // Validasi eksplisit DP 30% sudah VERIFIED pada ledger payments
        const verifiedDp = await tx.payment.findFirst({
          where: {
            reservationId: resv.id,
            transactionType: "DP",
            verificationStatus: "VERIFIED",
          },
          select: { id: true },
        });
        if (!verifiedDp) {
          return {
            error:
              "Check-in ditolak: pembayaran DP 30% belum berstatus VERIFIED pada ledger pembayaran.",
            status: 409,
          };
        }

        const now = new Date();

        // Pelunasan sisa 70% (FINAL_SETTLEMENT) secara atomik dalam transaksi check-in
        const existingFinal = await tx.payment.findFirst({
          where: {
            reservationId: resv.id,
            transactionType: "FINAL_SETTLEMENT",
            verificationStatus: "VERIFIED",
          },
          select: { id: true },
        });

        let createdFinalPaymentId = null;
        if (!existingFinal && Number(resv.remaining_amount_snapshot) > 0) {
          const finalPayment = await tx.payment.create({
            data: {
              reservationId: resv.id,
              transactionType: "FINAL_SETTLEMENT",
              verificationStatus: "VERIFIED",
              amount: resv.remaining_amount_snapshot,
              paymentMethod,
              referenceNumber,
              verifiedBy: guard.auth.user.id,
              verifiedAt: now,
              recordedBy: guard.auth.user.id,
              paidAt: now,
              idempotencyKey: `final-checkin-${resv.id}-${crypto.randomUUID()}`,
            },
          });
          createdFinalPaymentId = finalPayment.id;

          await writeDashboardAuditLog(
            {
              actorUserId: guard.auth.user.id,
              entityType: "PAYMENT",
              entityId: finalPayment.id,
              reservationId: resv.id,
              paymentId: finalPayment.id,
              roomUnitId: lockedRoom.id,
              action: "FINAL_SETTLEMENT_RECORDED_AT_CHECK_IN",
              oldValues: { paymentStatus: resv.payment_status },
              newValues: {
                transactionType: "FINAL_SETTLEMENT",
                verificationStatus: "VERIFIED",
                paymentMethod,
                amount: Number(resv.remaining_amount_snapshot),
                paymentStatus: "PAID",
              },
            },
            tx
          );
        }

        await tx.reservation.update({
          where: { id: resv.id },
          data: {
            status: "CHECKED_IN",
            paymentStatus: "PAID",
            checkedInAt: now,
            checkedInBy: guard.auth.user.id,
          },
        });

        await tx.room.update({
          where: { id: lockedRoom.id },
          data: { status: "OCCUPIED" },
        });

        await tx.reservationStatusHistory.create({
          data: {
            reservationId: resv.id,
            actorType: "USER",
            changedBy: guard.auth.user.id,
            oldStatus: "CONFIRMED",
            newStatus: "CHECKED_IN",
            notes: `Check-in diproses pada Unit ${lockedRoom.room_number} beserta pelunasan 70% (${paymentMethod}).`,
          },
        });

        await writeDashboardAuditLog(
          {
            actorUserId: guard.auth.user.id,
            entityType: "RESERVATION",
            entityId: resv.id,
            reservationId: resv.id,
            roomUnitId: lockedRoom.id,
            paymentId: createdFinalPaymentId,
            action: "RESERVATION_CHECKED_IN",
            oldValues: {
              status: "CONFIRMED",
              paymentStatus: resv.payment_status,
              roomStatus: lockedRoom.status,
            },
            newValues: {
              status: "CHECKED_IN",
              paymentStatus: "PAID",
              roomStatus: "OCCUPIED",
            },
          },
          tx
        );

        return {
          ok: true,
          reservationId: resv.id,
          code: resv.reservation_code,
          userId: resv.user_id,
          roomNumber: lockedRoom.room_number,
          roomTypeName: resv.room_type_name,
        };
      });

      if (!result?.retry) break;
    }

    if (result?.retry) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Unit kamar reservasi baru saja diperbarui oleh proses lain. Silakan muat ulang dan coba lagi.",
        },
        { status: 409 }
      );
    }

    if (result?.error) {
      return NextResponse.json(
        { success: false, message: result.error },
        { status: result.status }
      );
    }

    // Kirim notifikasi ke Customer SETELAH transaksi berhasil commit
    if (result?.userId) {
      try {
        const existingNotif = await prisma.notification.findFirst({
          where: {
            userId: result.userId,
            reservationId: result.reservationId,
            type: "RESERVATION_CHECKED_IN",
          },
          select: { id: true },
        });
        if (!existingNotif) {
          await prisma.notification.create({
            data: {
              userId: result.userId,
              reservationId: result.reservationId,
              type: "RESERVATION_CHECKED_IN",
              title: "Check-in Berhasil & Pembayaran Lunas",
              message: `Selamat datang di InapKu! Check-in untuk reservasi ${result.code} (${result.roomTypeName}, Unit ${result.roomNumber}) telah selesai dan pelunasan 70% tercatat lunas.`,
            },
          });
        }
      } catch (notifErr) {
        console.error("[Check-in Notification Error]", notifErr?.message || notifErr);
      }
    }

    return NextResponse.json(
      {
        success: true,
        message: `Check-in untuk reservasi ${result.code} (Unit ${result.roomNumber}) berhasil diproses beserta pelunasan 70%.`,
      },
      { status: 200 }
    );
  } catch (err) {
    if (err?.code === "P2002") {
      return NextResponse.json(
        {
          success: false,
          message:
            "Konflik transaksi: pelunasan 70% atau check-in untuk reservasi ini sudah diproses.",
        },
        { status: 409 }
      );
    }
    console.error("[Check-in Error]", err?.message || err);
    return NextResponse.json(
      { success: false, message: "Gagal memproses check-in." },
      { status: 400 }
    );
  }
}
