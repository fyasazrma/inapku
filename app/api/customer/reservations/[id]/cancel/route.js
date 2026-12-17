import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { assertResourceOwner, requireApiAuth } from "@/lib/auth/rbac";
import { verifySameOrigin } from "@/lib/auth/csrf";
import { writeDashboardAuditLog } from "@/lib/dashboard/audit";
import {
  CANCELLABLE_RESERVATION_STATUSES,
  evaluateRefundEligibility,
  hasPendingVerificationDp,
} from "@/lib/reservations/cancellation";

const FORBIDDEN_FIELDS = [
  "userId",
  "user_id",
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
 * POST /api/customer/reservations/[id]/cancel
 * Pembatalan reservasi mandiri oleh Customer (status PENDING / CONFIRMED).
 * - Anti-IDOR ketat berdasarkan user session.
 * - Ditolak (409 PAYMENT_VERIFICATION_PENDING) jika ada DP PENDING_VERIFICATION.
 * - Tidak menghapus transaksi pembayaran asli & tidak membuat refund bernilai 0.
 * - Urutan lock FR-12: rooms (jika ada roomUnitId) -> reservations -> payments -> audit_logs.
 */
export async function POST(request, { params }) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json(
      { success: false, message: "Permintaan lintas asal ditolak." },
      { status: 403 }
    );
  }

  const guard = await requireApiAuth(["CUSTOMER"]);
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
            "Permintaan ditolak: identitas pembatalan, status, dan perhitungan refund ditentukan otomatis oleh server.",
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
        message: "Alasan pembatalan wajib diisi minimal 5 karakter.",
      },
      { status: 400 }
    );
  }

  const customerId = guard.auth.user.id;

  try {
    let result = null;

    for (let attempt = 0; attempt < 2; attempt += 1) {
      const snapshot = await prisma.reservation.findUnique({
        where: { id: reservationId },
        select: { id: true, userId: true, roomUnitId: true },
      });

      if (!snapshot) {
        return NextResponse.json(
          { success: false, message: "Reservasi tidak ditemukan." },
          { status: 404 }
        );
      }

      if (!assertResourceOwner(guard.auth.user, snapshot.userId)) {
        return NextResponse.json(
          {
            success: false,
            message:
              "Anda tidak memiliki izin membatalkan reservasi milik pengguna lain.",
          },
          { status: 403 }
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

        if (!assertResourceOwner(guard.auth.user, resv.user_id)) {
          return {
            error:
              "Anda tidak memiliki izin membatalkan reservasi milik pengguna lain.",
            status: 403,
          };
        }

        // Revalidasi unit kamar bila berubah paralel sebelum lock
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
              "Pembatalan ditolak sementara karena terdapat bukti pembayaran DP yang sedang menunggu verifikasi resepsionis. Tunggu hasil verifikasi atau hubungi resepsionis.",
            code: "PAYMENT_VERIFICATION_PENDING",
            status: 409,
          };
        }

        const now = new Date();
        const refundAssessment = evaluateRefundEligibility({
          status: "CANCELLED",
          cancellationSource: "CUSTOMER",
          checkInDate: resv.check_in_date,
          cancelledAt: now,
          payments,
        });

        await tx.reservation.update({
          where: { id: resv.id },
          data: {
            status: "CANCELLED",
            cancellationSource: "CUSTOMER",
            cancelledBy: customerId,
            cancelledAt: now,
            cancellationReason,
            verificationHoldStartedAt: null,
          },
        });

        await tx.reservationStatusHistory.create({
          data: {
            reservationId: resv.id,
            actorType: "USER",
            changedBy: customerId,
            oldStatus: resv.status,
            newStatus: "CANCELLED",
            notes: `Dibatalkan oleh pelanggan. Alasan: ${cancellationReason}`,
          },
        });

        await writeDashboardAuditLog(
          {
            actorType: "USER",
            actorUserId: customerId,
            entityType: "RESERVATION",
            entityId: resv.id,
            reservationId: resv.id,
            roomUnitId: resv.room_unit_id,
            action: "CUSTOMER_RESERVATION_CANCELLED",
            oldValues: {
              status: resv.status,
              paymentStatus: resv.payment_status,
            },
            newValues: {
              status: "CANCELLED",
              cancellationSource: "CUSTOMER",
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
          roomTypeName: resv.room_type_name,
          cancelledAt: now.toISOString(),
          refundAssessment: {
            eligible: refundAssessment.eligible,
            code: refundAssessment.code,
            verifiedPaidTotal: refundAssessment.verifiedPaidTotal,
            refundableAmount: refundAssessment.refundableAmount,
            refundDeadlineAt: refundAssessment.refundDeadlineAt
              ? refundAssessment.refundDeadlineAt.toISOString()
              : null,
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

    // Kirim notifikasi SETELAH transaksi commit (best-effort)
    try {
      await prisma.notification.create({
        data: {
          userId: customerId,
          reservationId: result.reservationId,
          type: "RESERVATION_CANCELLED",
          title: "Reservasi Dibatalkan",
          message: result.refundAssessment.eligible
            ? `Reservasi ${result.reservationCode} (${result.roomTypeName}) telah dibatalkan. Anda memenuhi syarat refund 100% sebesar Rp${result.refundAssessment.refundableAmount.toLocaleString("id-ID")} dari pembayaran terverifikasi dan akan diproses melalui pengajuan resepsionis.`
            : `Reservasi ${result.reservationCode} (${result.roomTypeName}) telah dibatalkan. ${result.refundAssessment.reason}`,
        },
      });

      const receptionists = await prisma.user.findMany({
        where: { role: "RECEPTIONIST", isActive: true },
        select: { id: true },
      });
      if (receptionists.length > 0) {
        await prisma.notification.createMany({
          data: receptionists.map((rec) => ({
            userId: rec.id,
            reservationId: result.reservationId,
            type: "RESERVATION_CANCELLED_BY_CUSTOMER",
            title: "Pembatalan Reservasi oleh Pelanggan",
            message: result.refundAssessment.eligible
              ? `Pelanggan membatalkan reservasi ${result.reservationCode}. Reservasi memenuhi syarat pengajuan refund 100% (Rp${result.refundAssessment.refundableAmount.toLocaleString("id-ID")}).`
              : `Pelanggan membatalkan reservasi ${result.reservationCode}. Tidak memerlukan pengajuan refund (${result.refundAssessment.code}).`,
          })),
        });
      }
    } catch (notifErr) {
      console.error("[Customer Cancel Notification Error]", notifErr?.message || notifErr);
    }

    return NextResponse.json(
      {
        success: true,
        message: `Reservasi ${result.reservationCode} berhasil dibatalkan.`,
        cancellation: {
          reservationId: result.reservationId,
          reservationCode: result.reservationCode,
          status: "CANCELLED",
          cancellationSource: "CUSTOMER",
          cancelledAt: result.cancelledAt,
          refundEligibility: result.refundAssessment,
        },
      },
      { status: 200 }
    );
  } catch (err) {
    console.error("[Customer Cancel Reservation Error]", err?.message || err);
    return NextResponse.json(
      {
        success: false,
        message: "Gagal membatalkan reservasi. Silakan coba lagi.",
      },
      { status: 400 }
    );
  }
}
