import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth/rbac";
import { verifySameOrigin } from "@/lib/auth/csrf";
import { writeDashboardAuditLog } from "@/lib/dashboard/audit";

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
  const paymentId = Number(id);
  if (!Number.isInteger(paymentId) || paymentId <= 0) {
    return NextResponse.json(
      { success: false, message: "ID pembayaran tidak valid." },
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

  const reason = typeof body.reason === "string" ? body.reason.trim() : "";
  if (reason.length < 5) {
    return NextResponse.json(
      { success: false, message: "Alasan penolakan wajib diisi minimal 5 karakter." },
      { status: 400 }
    );
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const payment = await tx.payment.findUnique({ where: { id: paymentId } });
      if (!payment || payment.transactionType !== "DP") {
        return { error: "Transaksi DP tidak ditemukan.", status: 404 };
      }
      if (payment.verificationStatus !== "PENDING_VERIFICATION") {
        return { error: "Transaksi DP sudah diproses.", status: 409 };
      }

      const resRows = await tx.$queryRaw`
        SELECT id, reservation_code, user_id, payment_status
        FROM reservations WHERE id = ${payment.reservationId} FOR UPDATE
      `;
      const reservation = resRows?.[0];
      if (!reservation) {
        return { error: "Reservasi tidak ditemukan.", status: 404 };
      }

      const now = new Date();
      await tx.payment.update({
        where: { id: payment.id },
        data: {
          verificationStatus: "REJECTED",
          verifiedBy: guard.auth.user.id,
          verifiedAt: now,
          rejectionReason: reason,
        },
      });

      await tx.reservation.update({
        where: { id: reservation.id },
        data: {
          paymentStatus: "UNPAID",
          verificationHoldStartedAt: null,
        },
      });

      await writeDashboardAuditLog(
        {
          actorUserId: guard.auth.user.id,
          entityType: "PAYMENT",
          entityId: payment.id,
          reservationId: reservation.id,
          paymentId: payment.id,
          action: "DP_REJECTED",
          oldValues: { verificationStatus: "PENDING_VERIFICATION" },
          newValues: { verificationStatus: "REJECTED" },
          reason,
        },
        tx
      );

      if (reservation.user_id) {
        await tx.notification.create({
          data: {
            userId: reservation.user_id,
            reservationId: reservation.id,
            type: "DP_REJECTED",
            title: "Bukti Pembayaran DP Ditolak",
            message: `Bukti DP untuk reservasi ${reservation.reservation_code} ditolak dengan alasan: ${reason}`,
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
      { success: true, message: "Bukti pembayaran DP ditolak dan dicatat." },
      { status: 200 }
    );
  } catch (err) {
    console.error("[Reject DP Error]", err?.message || err);
    return NextResponse.json(
      { success: false, message: "Gagal menolak pembayaran DP." },
      { status: 400 }
    );
  }
}
