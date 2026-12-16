import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth/rbac";
import { verifySameOrigin } from "@/lib/auth/csrf";
import { writeDashboardAuditLog } from "@/lib/dashboard/audit";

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

  const paymentMethod = String(body.paymentMethod || "");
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
    typeof body.referenceNumber === "string"
      ? body.referenceNumber.trim() || null
      : null;

  try {
    const result = await prisma.$transaction(async (tx) => {
      const payment = await tx.payment.findUnique({ where: { id: paymentId } });
      if (!payment || payment.transactionType !== "REFUND") {
        return { error: "Permohonan refund tidak ditemukan.", status: 404 };
      }
      if (payment.verificationStatus !== "PENDING_APPROVAL") {
        return { error: "Permohonan refund ini sudah diproses.", status: 409 };
      }

      const resRows = await tx.$queryRaw`
        SELECT id, reservation_code, user_id, status, payment_status
        FROM reservations WHERE id = ${payment.reservationId} FOR UPDATE
      `;
      const resv = resRows?.[0];
      if (!resv) return { error: "Reservasi terkait tidak ditemukan.", status: 404 };
      if (resv.status === "NO_SHOW") {
        return {
          error: "Refund dilarang pada reservasi berstatus NO_SHOW (DP 30% hangus).",
          status: 409,
        };
      }
      if (resv.status !== "CANCELLED") {
        return {
          error: "Refund hanya dapat disetujui untuk reservasi berstatus CANCELLED.",
          status: 409,
        };
      }

      const now = new Date();
      // 1. Update payment FIRST (syarat trigger GAP-PAY-STATUS)
      await tx.payment.update({
        where: { id: payment.id },
        data: {
          verificationStatus: "VERIFIED",
          paymentMethod,
          referenceNumber,
          approvedBy: guard.auth.user.id,
          approvedAt: now,
          paidAt: now,
        },
      });

      // 2. Update aggregate payment_status reservasi -> REFUNDED
      await tx.reservation.update({
        where: { id: resv.id },
        data: { paymentStatus: "REFUNDED" },
      });

      await writeDashboardAuditLog(
        {
          actorUserId: guard.auth.user.id,
          entityType: "PAYMENT",
          entityId: payment.id,
          reservationId: resv.id,
          paymentId: payment.id,
          action: "ADMIN_REFUND_APPROVED",
          oldValues: { verificationStatus: "PENDING_APPROVAL" },
          newValues: {
            verificationStatus: "VERIFIED",
            paymentMethod,
            referenceNumber,
          },
        },
        tx
      );

      if (resv.user_id) {
        await tx.notification.create({
          data: {
            userId: resv.user_id,
            reservationId: resv.id,
            type: "REFUND_APPROVED",
            title: "Pengembalian Dana (Refund) Disetujui",
            message: `Permohonan refund untuk reservasi ${resv.reservation_code} telah disetujui oleh Administrator.`,
          },
        });
      }

      return { ok: true };
    });

    if (result.error) {
      return NextResponse.json(
        { success: false, message: result.error },
        { status: result.status }
      );
    }

    return NextResponse.json(
      { success: true, message: "Refund berhasil disetujui dan tercatat di audit log." },
      { status: 200 }
    );
  } catch (err) {
    console.error("[Approve Refund Error]", err?.message || err);
    return NextResponse.json(
      {
        success: false,
        message: "Gagal menyetujui refund. Pastikan saldo terverifikasi mencukupi dan kebijakan terpenuhi.",
      },
      { status: 400 }
    );
  }
}
