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

  const reason = typeof body.reason === "string" ? body.reason.trim() : "";
  if (reason.length < 5) {
    return NextResponse.json(
      { success: false, message: "Alasan penolakan wajib minimal 5 karakter." },
      { status: 400 }
    );
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const payment = await tx.payment.findUnique({ where: { id: paymentId } });
      if (!payment || payment.transactionType !== "REFUND") {
        return { error: "Permohonan refund tidak ditemukan.", status: 404 };
      }
      if (payment.verificationStatus !== "PENDING_APPROVAL") {
        return { error: "Permohonan refund sudah diproses.", status: 409 };
      }

      const now = new Date();
      await tx.payment.update({
        where: { id: payment.id },
        data: {
          verificationStatus: "REJECTED",
          approvedBy: guard.auth.user.id,
          approvedAt: now,
          rejectionReason: reason,
        },
      });

      await writeDashboardAuditLog(
        {
          actorUserId: guard.auth.user.id,
          entityType: "PAYMENT",
          entityId: payment.id,
          reservationId: payment.reservationId,
          paymentId: payment.id,
          action: "ADMIN_REFUND_REJECTED",
          oldValues: { verificationStatus: "PENDING_APPROVAL" },
          newValues: { verificationStatus: "REJECTED" },
          reason,
        },
        tx
      );

      return { ok: true };
    });

    if (result.error) {
      return NextResponse.json(
        { success: false, message: result.error },
        { status: result.status }
      );
    }

    return NextResponse.json(
      { success: true, message: "Permohonan refund ditolak dan tercatat di audit log." },
      { status: 200 }
    );
  } catch (err) {
    console.error("[Reject Refund Error]", err?.message || err);
    return NextResponse.json(
      { success: false, message: "Gagal menolak permohonan refund." },
      { status: 400 }
    );
  }
}
