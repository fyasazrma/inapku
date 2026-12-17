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

  const rawReason =
    typeof body?.rejectionReason === "string"
      ? body.rejectionReason
      : typeof body?.reason === "string"
        ? body.reason
        : "";
  const reason = rawReason.trim().slice(0, 500);
  if (reason.length < 5) {
    return NextResponse.json(
      { success: false, message: "Alasan penolakan wajib minimal 5 karakter." },
      { status: 400 }
    );
  }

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
        SELECT id, reservation_code, user_id, status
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
        SELECT id, reservation_id, transaction_type, verification_status, requested_by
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
          error: `Permohonan refund sudah diproses sebelumnya (status: ${payment.verification_status}).`,
          code: "REFUND_ALREADY_PROCESSED",
          status: 409,
        };
      }

      const now = new Date();
      // Hanya ubah kolom yang diizinkan trigger (nilai immutable tetap utuh)
      await tx.payment.update({
        where: { id: payment.id },
        data: {
          verificationStatus: "REJECTED",
          approvedBy: adminId,
          approvedAt: now,
          rejectionReason: reason,
        },
      });

      await writeDashboardAuditLog(
        {
          actorType: "USER",
          actorUserId: adminId,
          entityType: "PAYMENT",
          entityId: payment.id,
          reservationId: resv.id,
          paymentId: payment.id,
          action: "ADMIN_REFUND_REJECTED",
          oldValues: { verificationStatus: "PENDING_APPROVAL" },
          newValues: { verificationStatus: "REJECTED" },
          reason,
        },
        tx
      );

      return {
        ok: true,
        reservationId: resv.id,
        reservationCode: resv.reservation_code,
        userId: resv.user_id,
        requestedBy: payment.requested_by,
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
      if (result.requestedBy) {
        await prisma.notification.create({
          data: {
            userId: result.requestedBy,
            reservationId: result.reservationId,
            type: "REFUND_REJECTED_BY_ADMIN",
            title: "Pengajuan Refund Ditolak Administrator",
            message: `Pengajuan refund untuk reservasi ${result.reservationCode} ditolak oleh Administrator. Alasan: ${reason}`,
          },
        });
      }
      if (result.userId) {
        await prisma.notification.create({
          data: {
            userId: result.userId,
            reservationId: result.reservationId,
            type: "REFUND_REJECTED",
            title: "Permohonan Refund Ditolak",
            message: `Permohonan pengembalian dana untuk reservasi ${result.reservationCode} ditolak oleh Administrator. Alasan: ${reason}`,
          },
        });
      }
    } catch (notifErr) {
      console.error("[Reject Refund Notification Error]", notifErr?.message || notifErr);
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
