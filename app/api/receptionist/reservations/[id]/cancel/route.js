import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth/rbac";
import { verifySameOrigin } from "@/lib/auth/csrf";
import { writeDashboardAuditLog } from "@/lib/dashboard/audit";
import {
  CANCELLABLE_RESERVATION_STATUSES,
  evaluateRefundEligibility,
  hasPendingVerificationDp,
} from "@/lib/reservations/cancellation";

const FORBIDDEN_FIELDS = [
  "cancelledBy",
  "cancelled_by",
  "cancellationSource",
  "cancellation_source",
  "status",
  "paymentStatus",
  "payment_status",
  "refundAmount",
  "amount",
];

/**
 * POST /api/receptionist/reservations/[id]/cancel
 * Pembatalan administratif atas nama properti oleh Receptionist (PENDING / CONFIRMED).
 * - cancellationSource = RECEPTIONIST_ADMIN, cancelledBy = receptionist.id.
 * - Ditolak (409 PAYMENT_VERIFICATION_PENDING) jika ada DP PENDING_VERIFICATION.
 * - Pembatalan properti selalu eligible refund 100% atas pembayaran VERIFIED (tanpa batas 24 jam).
 * - Urutan lock FR-12: rooms (jika ada roomUnitId) -> reservations -> payments -> audit_logs.
 */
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

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { success: false, message: "Format body JSON tidak valid." },
      { status: 400 }
    );
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json(
      { success: false, message: "Format permintaan tidak valid." },
      { status: 400 }
    );
  }

  for (const field of FORBIDDEN_FIELDS) {
    if (Object.prototype.hasOwnProperty.call(body, field)) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Permintaan ditolak: sumber pembatalan, identitas petugas, status, dan nilai refund ditentukan server.",
        },
        { status: 400 }
      );
    }
  }

  const rawReason =
    typeof body.cancellationReason === "string"
      ? body.cancellationReason
      : typeof body.reason === "string"
        ? body.reason
        : "";
  const cancellationReason = rawReason.trim().slice(0, 500);
  if (cancellationReason.length < 5) {
    return NextResponse.json(
      {
        success: false,
        message: "Alasan pembatalan properti wajib diisi minimal 5 karakter.",
      },
      { status: 400 }
    );
  }

  const receptionistId = guard.auth.user.id;

  try {
    let result = null;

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
        // URUTAN LOCK FR-12: rooms (jika ada roomUnitId) -> reservations -> payments -> audit_logs
        let lockedRoom = null;
        if (snapshot.roomUnitId) {
          const roomRows = await tx.$queryRaw`
            SELECT id, room_number, status
            FROM rooms
            WHERE id = ${snapshot.roomUnitId}
            FOR UPDATE
          `;
          lockedRoom = roomRows?.[0] || null;
        }

        const resRows = await tx.$queryRaw`
          SELECT r.id, r.reservation_code, r.user_id, r.room_type_id, r.room_unit_id,
                 r.check_in_date, r.check_out_date, r.status, r.payment_status,
                 rt.name AS room_type_name
          FROM reservations r
          JOIN room_types rt ON rt.id = r.room_type_id
          WHERE r.id = ${reservationId}
          FOR UPDATE OF r
        `;
        const resv = resRows?.[0];
        if (!resv) {
          return { error: "Reservasi tidak ditemukan.", status: 404 };
        }

        if (Number(resv.room_unit_id || 0) !== Number(lockedRoom?.id || 0)) {
          return { retry: true };
        }

        if (!CANCELLABLE_RESERVATION_STATUSES.includes(resv.status)) {
          return {
            error: `Reservasi berstatus ${resv.status} tidak dapat dibatalkan.`,
            code: "RESERVATION_NOT_CANCELLABLE",
            status: 409,
          };
        }

        const payments = await tx.payment.findMany({
          where: { reservationId: resv.id },
          select: {
            id: true,
            transactionType: true,
            verificationStatus: true,
            amount: true,
          },
        });

        if (hasPendingVerificationDp(payments)) {
          return {
            error:
              "Pembatalan properti ditolak karena masih terdapat transaksi DP berstatus PENDING_VERIFICATION. Verifikasi atau tolak bukti DP terlebih dahulu.",
            code: "PAYMENT_VERIFICATION_PENDING",
            status: 409,
          };
        }

        const now = new Date();
        const refundAssessment = evaluateRefundEligibility({
          status: "CANCELLED",
          cancellationSource: "RECEPTIONIST_ADMIN",
          checkInDate: resv.check_in_date,
          cancelledAt: now,
          payments,
        });

        await tx.reservation.update({
          where: { id: resv.id },
          data: {
            status: "CANCELLED",
            cancellationSource: "RECEPTIONIST_ADMIN",
            cancelledBy: receptionistId,
            cancelledAt: now,
            cancellationReason,
            verificationHoldStartedAt: null,
          },
        });

        await tx.reservationStatusHistory.create({
          data: {
            reservationId: resv.id,
            actorType: "USER",
            changedBy: receptionistId,
            oldStatus: resv.status,
            newStatus: "CANCELLED",
            notes: `Dibatalkan atas nama properti oleh resepsionis. Alasan: ${cancellationReason}`,
          },
        });

        await writeDashboardAuditLog(
          {
            actorType: "USER",
            actorUserId: receptionistId,
            entityType: "RESERVATION",
            entityId: resv.id,
            reservationId: resv.id,
            roomUnitId: resv.room_unit_id,
            action: "PROPERTY_RESERVATION_CANCELLED",
            oldValues: {
              status: resv.status,
              paymentStatus: resv.payment_status,
            },
            newValues: {
              status: "CANCELLED",
              cancellationSource: "RECEPTIONIST_ADMIN",
              refundEligible: refundAssessment.eligible,
              refundableAmount: refundAssessment.refundableAmount,
              refundEligibilityCode: refundAssessment.code,
            },
            reason: cancellationReason,
          },
          tx
        );

        return {
          ok: true,
          reservationId: resv.id,
          reservationCode: resv.reservation_code,
          userId: resv.user_id,
          roomTypeName: resv.room_type_name,
          cancelledAt: now.toISOString(),
          refundAssessment: {
            eligible: refundAssessment.eligible,
            code: refundAssessment.code,
            verifiedPaidTotal: refundAssessment.verifiedPaidTotal,
            refundableAmount: refundAssessment.refundableAmount,
            reason: refundAssessment.reason,
          },
        };
      });

      if (!result?.retry) break;
    }

    if (result?.retry) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Data reservasi baru saja berubah oleh proses lain. Silakan coba lagi.",
        },
        { status: 409 }
      );
    }

    if (result?.error) {
      return NextResponse.json(
        {
          success: false,
          ...(result.code ? { code: result.code } : {}),
          message: result.error,
        },
        { status: result.status }
      );
    }

    // Kirim notifikasi ke Customer SETELAH commit (jika reservasi memiliki akun Customer)
    if (result.userId) {
      try {
        await prisma.notification.create({
          data: {
            userId: result.userId,
            reservationId: result.reservationId,
            type: "RESERVATION_CANCELLED_BY_PROPERTY",
            title: "Reservasi Dibatalkan oleh Penginapan",
            message: result.refundAssessment.eligible
              ? `Reservasi ${result.reservationCode} (${result.roomTypeName}) dibatalkan oleh pihak penginapan (Alasan: ${cancellationReason}). Anda berhak menerima refund 100% sebesar Rp${result.refundAssessment.refundableAmount.toLocaleString("id-ID")} dari pembayaran terverifikasi.`
              : `Reservasi ${result.reservationCode} (${result.roomTypeName}) dibatalkan oleh pihak penginapan (Alasan: ${cancellationReason}).`,
          },
        });
      } catch (notifErr) {
        console.error("[Property Cancel Notification Error]", notifErr?.message || notifErr);
      }
    }

    return NextResponse.json(
      {
        success: true,
        message: `Reservasi ${result.reservationCode} berhasil dibatalkan atas nama properti.`,
        cancellation: {
          reservationId: result.reservationId,
          reservationCode: result.reservationCode,
          status: "CANCELLED",
          cancellationSource: "RECEPTIONIST_ADMIN",
          cancelledAt: result.cancelledAt,
          refundEligibility: result.refundAssessment,
        },
      },
      { status: 200 }
    );
  } catch (err) {
    console.error("[Property Cancel Reservation Error]", err?.message || err);
    return NextResponse.json(
      {
        success: false,
        message: "Gagal membatalkan reservasi properti. Silakan coba lagi.",
      },
      { status: 400 }
    );
  }
}
