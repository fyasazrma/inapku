import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth/rbac";
import { verifySameOrigin } from "@/lib/auth/csrf";
import { writeDashboardAuditLog } from "@/lib/dashboard/audit";
import { evaluateRefundEligibility } from "@/lib/reservations/cancellation";

const VALID_METHODS = ["BANK_TRANSFER", "CASH", "QRIS"];

export async function POST(request, { params }) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json(
      { success: false, message: "Permintaan lintas asal ditolak." },
      { status: 403 }
    );
  }

  const guard = await requireApiAuth(["ADMIN"]);
  if (!guard.ok) return guard.response;

  const { id } = await params;
  const paymentId = Number(id);
  if (!Number.isInteger(paymentId) || paymentId <= 0) {
    return NextResponse.json(
      { success: false, message: "ID transaksi refund tidak valid." },
      { status: 400 }
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { success: false, message: "Body JSON tidak valid." },
      { status: 400 }
    );
  }

  const paymentMethod = String(body?.paymentMethod || "").trim().toUpperCase();
  if (!VALID_METHODS.includes(paymentMethod)) {
    return NextResponse.json(
      {
        success: false,
        message: "Metode pengembalian wajib BANK_TRANSFER, CASH, atau QRIS.",
      },
      { status: 400 }
    );
  }
  const referenceNumber =
    typeof body?.referenceNumber === "string"
      ? body.referenceNumber.trim().slice(0, 120) || null
      : null;

  // Snapshot read untuk mengetahui reservationId agar urutan lock FR-12 (reservations -> payments) terjaga
  const paymentSnapshot = await prisma.payment.findUnique({
    where: { id: paymentId },
    select: { id: true, reservationId: true, transactionType: true },
  });
  if (!paymentSnapshot || paymentSnapshot.transactionType !== "REFUND") {
    return NextResponse.json(
      { success: false, message: "Permohonan refund tidak ditemukan." },
      { status: 404 }
    );
  }

  const adminId = guard.auth.user.id;

  try {
    const result = await prisma.$transaction(async (tx) => {
      // 1. URUTAN LOCK FR-12: Kunci baris reservations terlebih dahulu
      const resRows = await tx.$queryRaw`
        SELECT id, reservation_code, user_id, status, payment_status,
               cancellation_source, check_in_date, cancelled_at
        FROM reservations
        WHERE id = ${paymentSnapshot.reservationId}
        FOR UPDATE
      `;
      const resv = resRows?.[0];
      if (!resv) {
        return { error: "Reservasi terkait tidak ditemukan.", status: 404 };
      }

      // 2. Kunci dan re-read baris payment refund di dalam transaksi
      const payRows = await tx.$queryRaw`
        SELECT id, reservation_id, transaction_type, verification_status,
               amount, requested_by, refund_reason
        FROM payments
        WHERE id = ${paymentId}
        FOR UPDATE
      `;
      const payment = payRows?.[0];
      if (!payment || payment.transaction_type !== "REFUND") {
        return { error: "Permohonan refund tidak ditemukan.", status: 404 };
      }
      if (payment.verification_status !== "PENDING_APPROVAL") {
        return {
          error: `Permohonan refund ini sudah diproses sebelumnya (status: ${payment.verification_status}).`,
          code: "REFUND_ALREADY_PROCESSED",
          status: 409,
        };
      }

      if (resv.status === "NO_SHOW") {
        return {
          error: "Refund dilarang pada reservasi berstatus NO_SHOW (DP 30% hangus).",
          code: "NO_SHOW_NO_REFUND",
          status: 409,
        };
      }
      if (resv.status !== "CANCELLED") {
        return {
          error: `Refund hanya dapat disetujui untuk reservasi berstatus CANCELLED (status saat ini: ${resv.status}).`,
          code: "RESERVATION_NOT_CANCELLED",
          status: 409,
        };
      }

      // 3. Revalidasi penuh kelayakan refund (batas 24 jam Customer / properti) & nominal VERIFIED
      const allPayments = await tx.payment.findMany({
        where: { reservationId: resv.id },
        select: {
          id: true,
          transactionType: true,
          verificationStatus: true,
          amount: true,
        },
      });

      const eligibility = evaluateRefundEligibility({
        status: resv.status,
        cancellationSource: resv.cancellation_source,
        checkInDate: resv.check_in_date,
        cancelledAt: resv.cancelled_at,
        payments: allPayments,
      });

      if (!eligibility.eligible) {
        return {
          error: eligibility.reason,
          code: eligibility.code,
          status: 409,
        };
      }

      const refundAmount = Number(payment.amount);
      if (refundAmount !== eligibility.refundableAmount) {
        return {
          error: `Nominal permohonan refund (Rp${refundAmount.toLocaleString("id-ID")}) tidak sesuai dengan total pembayaran terverifikasi saat ini (Rp${eligibility.refundableAmount.toLocaleString("id-ID")}).`,
          code: "REFUND_AMOUNT_MISMATCH",
          status: 409,
        };
      }

      const now = new Date();
      // 4. Update payment FIRST (syarat trigger GAP-PAY-STATUS)
      await tx.payment.update({
        where: { id: payment.id },
        data: {
          verificationStatus: "VERIFIED",
          paymentMethod,
          referenceNumber,
          approvedBy: adminId,
          approvedAt: now,
          paidAt: now,
        },
      });

      const nextAggregateStatus =
        refundAmount >= eligibility.verifiedPaidTotal
          ? "REFUNDED"
          : "PARTIALLY_REFUNDED";

      // 5. Update aggregate payment_status reservasi
      await tx.reservation.update({
        where: { id: resv.id },
        data: { paymentStatus: nextAggregateStatus },
      });

      await writeDashboardAuditLog(
        {
          actorType: "USER",
          actorUserId: adminId,
          entityType: "PAYMENT",
          entityId: payment.id,
          reservationId: resv.id,
          paymentId: payment.id,
          action: "ADMIN_REFUND_APPROVED",
          oldValues: {
            verificationStatus: "PENDING_APPROVAL",
            paymentStatus: resv.payment_status,
          },
          newValues: {
            verificationStatus: "VERIFIED",
            paymentStatus: nextAggregateStatus,
            paymentMethod,
            referenceNumber,
            amount: refundAmount,
            eligibilityCode: eligibility.code,
          },
        },
        tx
      );

      return {
        ok: true,
        reservationId: resv.id,
        reservationCode: resv.reservation_code,
        userId: resv.user_id,
        requestedBy: payment.requested_by,
        amount: refundAmount,
        paymentStatus: nextAggregateStatus,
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

    // Kirim notifikasi SETELAH transaksi commit (best-effort)
    try {
      if (result.userId) {
        await prisma.notification.create({
          data: {
            userId: result.userId,
            reservationId: result.reservationId,
            type: "REFUND_APPROVED",
            title: "Pengembalian Dana (Refund) Disetujui",
            message: `Permohonan refund sebesar Rp${result.amount.toLocaleString("id-ID")} untuk reservasi ${result.reservationCode} telah disetujui oleh Administrator (${paymentMethod}).`,
          },
        });
      }
      if (result.requestedBy) {
        await prisma.notification.create({
          data: {
            userId: result.requestedBy,
            reservationId: result.reservationId,
            type: "REFUND_APPROVED_BY_ADMIN",
            title: "Pengajuan Refund Disetujui Admin",
            message: `Pengajuan refund untuk reservasi ${result.reservationCode} (Rp${result.amount.toLocaleString("id-ID")}) telah disetujui Administrator.`,
          },
        });
      }
    } catch (notifErr) {
      console.error("[Approve Refund Notification Error]", notifErr?.message || notifErr);
    }

    return NextResponse.json(
      {
        success: true,
        message: "Refund berhasil disetujui dan tercatat di audit log.",
        paymentStatus: result.paymentStatus,
      },
      { status: 200 }
    );
  } catch (err) {
    console.error("[Approve Refund Error]", err?.message || err);
    return NextResponse.json(
      {
        success: false,
        message:
          "Gagal menyetujui refund. Pastikan saldo terverifikasi mencukupi dan kebijakan terpenuhi.",
      },
      { status: 400 }
    );
  }
}
