import crypto from "crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth/rbac";
import { verifySameOrigin } from "@/lib/auth/csrf";
import { serializePayment } from "@/lib/dashboard/queries";
import { writeDashboardAuditLog } from "@/lib/dashboard/audit";
import {
  evaluateRefundEligibility,
  hasActiveRefund,
} from "@/lib/reservations/cancellation";

const VALID_METHODS = ["BANK_TRANSFER", "CASH", "QRIS"];
const FORBIDDEN_FIELDS = [
  "amount",
  "requestedBy",
  "requested_by",
  "approvedBy",
  "approved_by",
  "approvedAt",
  "approved_at",
  "paidAt",
  "paid_at",
  "verifiedBy",
  "verified_by",
  "verifiedAt",
  "verified_at",
  "verificationStatus",
  "verification_status",
  "transactionType",
  "transaction_type",
];

/**
 * POST /api/receptionist/reservations/[id]/refunds
 * Pengajuan refund 2-tahap oleh Receptionist (status awal PENDING_APPROVAL).
 * - Hanya untuk reservasi CANCELLED (NO_SHOW ditolak).
 * - Validasi kelayakan menggunakan shared helper (CUSTOMER >= 24 jam vs RECEPTIONIST_ADMIN 100%).
 * - Nominal dihitung 100% dari total DP + FINAL_SETTLEMENT VERIFIED di database.
 * - Maksimal 1 refund aktif (PENDING_APPROVAL / VERIFIED) per reservasi; pengajuan ulang
 *   hanya sah bila pengajuan sebelumnya REJECTED atau VOID.
 * - Urutan lock FR-12: reservations FOR UPDATE -> payments -> audit_logs.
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
            "Permintaan ditolak: nominal refund, jenis transaksi, status verifikasi, dan identitas pengaju ditetapkan oleh server.",
        },
        { status: 400 }
      );
    }
  }

  const rawReason =
    typeof body.refundReason === "string"
      ? body.refundReason
      : typeof body.reason === "string"
        ? body.reason
        : "";
  const refundReason = rawReason.trim().slice(0, 500);
  if (refundReason.length < 5) {
    return NextResponse.json(
      {
        success: false,
        message: "Alasan pengajuan refund wajib diisi minimal 5 karakter.",
      },
      { status: 400 }
    );
  }

  // paymentMethod boleh null saat PENDING_APPROVAL; jika diisi, wajib valid
  let paymentMethod = null;
  if (
    body.paymentMethod !== undefined &&
    body.paymentMethod !== null &&
    body.paymentMethod !== ""
  ) {
    const normalizedMethod = String(body.paymentMethod).trim().toUpperCase();
    if (!VALID_METHODS.includes(normalizedMethod)) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Metode pengembalian opsional hanya boleh BANK_TRANSFER, CASH, atau QRIS.",
        },
        { status: 400 }
      );
    }
    paymentMethod = normalizedMethod;
  }

  const notes =
    typeof body.notes === "string" ? body.notes.trim().slice(0, 400) || null : null;

  const clientIdemKey =
    typeof body.idempotencyKey === "string"
      ? body.idempotencyKey.trim().slice(0, 80)
      : "";
  const idempotencyKey = clientIdemKey
    ? `refund-req-${reservationId}-${clientIdemKey}`
    : `refund-req-${reservationId}-${crypto.randomUUID()}`;

  const receptionistId = guard.auth.user.id;

  try {
    const result = await prisma.$transaction(async (tx) => {
      // URUTAN LOCK FR-12: reservations FOR UPDATE -> payments -> audit_logs
      const resRows = await tx.$queryRaw`
        SELECT id, reservation_code, user_id, status, payment_status,
               cancellation_source, check_in_date, cancelled_at
        FROM reservations
        WHERE id = ${reservationId}
        FOR UPDATE
      `;
      const resv = resRows?.[0];
      if (!resv) {
        return { error: "Reservasi tidak ditemukan.", status: 404 };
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

      if (hasActiveRefund(payments)) {
        return {
          error:
            "Sudah terdapat permohonan refund aktif (PENDING_APPROVAL) atau terverifikasi (VERIFIED) untuk reservasi ini.",
          code: "REFUND_ALREADY_ACTIVE",
          status: 409,
        };
      }

      const eligibility = evaluateRefundEligibility({
        status: resv.status,
        cancellationSource: resv.cancellation_source,
        checkInDate: resv.check_in_date,
        cancelledAt: resv.cancelled_at,
        payments,
      });

      if (!eligibility.eligible) {
        return {
          error: eligibility.reason,
          code: eligibility.code,
          status: 409,
        };
      }

      const refundPayment = await tx.payment.create({
        data: {
          reservationId: resv.id,
          transactionType: "REFUND",
          verificationStatus: "PENDING_APPROVAL",
          amount: eligibility.refundableAmount,
          paymentMethod,
          requestedBy: receptionistId,
          refundReason,
          idempotencyKey,
          notes,
        },
      });

      await writeDashboardAuditLog(
        {
          actorType: "USER",
          actorUserId: receptionistId,
          entityType: "PAYMENT",
          entityId: refundPayment.id,
          reservationId: resv.id,
          paymentId: refundPayment.id,
          action: "RECEPTIONIST_REFUND_REQUESTED",
          newValues: {
            transactionType: "REFUND",
            verificationStatus: "PENDING_APPROVAL",
            amount: eligibility.refundableAmount,
            cancellationSource: resv.cancellation_source,
            eligibilityCode: eligibility.code,
          },
          reason: refundReason,
        },
        tx
      );

      return {
        ok: true,
        payment: refundPayment,
        reservationId: resv.id,
        reservationCode: resv.reservation_code,
        amount: eligibility.refundableAmount,
        eligibilityCode: eligibility.code,
      };
    });

    if (result.error) {
      return NextResponse.json(
        {
          success: false,
          ...(result.code ? { code: result.code } : {}),
          message: result.error,
        },
        { status: result.status }
      );
    }

    // Kirim notifikasi ke seluruh ADMIN aktif SETELAH transaksi commit
    try {
      const admins = await prisma.user.findMany({
        where: { role: "ADMIN", isActive: true },
        select: { id: true },
      });
      if (admins.length > 0) {
        await prisma.notification.createMany({
          data: admins.map((adm) => ({
            userId: adm.id,
            reservationId: result.reservationId,
            type: "REFUND_APPROVAL_REQUESTED",
            title: "Permohonan Persetujuan Refund Baru",
            message: `Resepsionis mengajukan refund 100% sebesar Rp${result.amount.toLocaleString("id-ID")} untuk reservasi ${result.reservationCode}. Menunggu persetujuan Administrator.`,
          })),
        });
      }
    } catch (notifErr) {
      console.error("[Refund Request Notification Error]", notifErr?.message || notifErr);
    }

    return NextResponse.json(
      {
        success: true,
        message: `Permohonan refund untuk ${result.reservationCode} berhasil diajukan (PENDING_APPROVAL) dan menunggu persetujuan Administrator.`,
        refund: serializePayment(result.payment),
        eligibilityCode: result.eligibilityCode,
      },
      { status: 201 }
    );
  } catch (err) {
    if (err?.code === "P2002") {
      return NextResponse.json(
        {
          success: false,
          code: "REFUND_ALREADY_ACTIVE",
          message:
            "Konflik pengajuan (409): permohonan refund aktif atau kunci idempotensi yang sama sudah tercatat.",
        },
        { status: 409 }
      );
    }
    console.error("[Receptionist Refund Request Error]", err?.message || err);
    return NextResponse.json(
      {
        success: false,
        message:
          "Gagal mengajukan permohonan refund. Pastikan reservasi berstatus CANCELLED dan memiliki pembayaran terverifikasi.",
      },
      { status: 400 }
    );
  }
}
