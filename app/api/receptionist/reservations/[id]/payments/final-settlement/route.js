import crypto from "crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth/rbac";
import { verifySameOrigin } from "@/lib/auth/csrf";
import { writeDashboardAuditLog } from "@/lib/dashboard/audit";
import { serializePayment } from "@/lib/dashboard/queries";

const VALID_SETTLEMENT_METHODS = ["CASH", "BANK_TRANSFER", "QRIS"];

/**
 * Pencatatan transaksi pelunasan sisa 70% (FINAL_SETTLEMENT) secara terpisah dari DP.
 * - Tidak mengubah status reservasi ke CHECKED_IN (alur check-in tetap Phase 6).
 * - Wajib DP 30% sudah VERIFIED dan reservasi berstatus CONFIRMED atau CHECKED_IN
 *   sesuai trigger PostgreSQL guard_payments_integrity().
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

  const paymentMethod = String(body?.paymentMethod || "");
  if (!VALID_SETTLEMENT_METHODS.includes(paymentMethod)) {
    return NextResponse.json(
      {
        success: false,
        message: "Metode pelunasan wajib CASH, BANK_TRANSFER, atau QRIS.",
      },
      { status: 400 }
    );
  }

  const referenceNumber =
    typeof body?.referenceNumber === "string"
      ? body.referenceNumber.trim().slice(0, 120) || null
      : null;
  const notes =
    typeof body?.notes === "string"
      ? body.notes.trim().slice(0, 400) || null
      : null;

  try {
    const result = await prisma.$transaction(async (tx) => {
      const resRows = await tx.$queryRaw`
        SELECT id, reservation_code, user_id, status, payment_status, dp_amount_snapshot, remaining_amount_snapshot, total_price
        FROM reservations
        WHERE id = ${reservationId}
        FOR UPDATE
      `;
      const resv = resRows?.[0];
      if (!resv) {
        return { error: "Reservasi tidak ditemukan.", status: 404 };
      }

      // Pastikan DP 30% sudah terverifikasi sebelum pelunasan 70%
      const verifiedDp = await tx.payment.findFirst({
        where: {
          reservationId: resv.id,
          transactionType: "DP",
          verificationStatus: "VERIFIED",
        },
        select: { id: true, amount: true },
      });
      if (!verifiedDp) {
        return {
          error:
            "Pelunasan 70% ditolak: pembayaran DP 30% belum terverifikasi untuk reservasi ini.",
          status: 409,
        };
      }

      if (!["CONFIRMED", "CHECKED_IN"].includes(resv.status)) {
        return {
          error: `Pelunasan 70% hanya sah pada reservasi berstatus CONFIRMED atau CHECKED_IN (saat ini: ${resv.status}).`,
          status: 409,
        };
      }

      const existingFinal = await tx.payment.findFirst({
        where: {
          reservationId: resv.id,
          transactionType: "FINAL_SETTLEMENT",
          verificationStatus: "VERIFIED",
        },
        select: { id: true },
      });
      if (existingFinal) {
        return {
          error: "Pelunasan 70% untuk reservasi ini sudah tercatat dan terverifikasi.",
          status: 409,
        };
      }

      const now = new Date();
      // 1. Insert transaksi FINAL_SETTLEMENT baru (tidak menimpa transaksi DP!)
      const payment = await tx.payment.create({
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
          idempotencyKey: `final-settlement-${resv.id}-${crypto.randomUUID()}`,
          notes,
        },
      });

      // 2. Perbarui payment_status agregat reservasi -> PAID (tanpa mengubah status check-in)
      await tx.reservation.update({
        where: { id: resv.id },
        data: { paymentStatus: "PAID" },
      });

      await writeDashboardAuditLog(
        {
          actorType: "USER",
          actorUserId: guard.auth.user.id,
          entityType: "PAYMENT",
          entityId: payment.id,
          reservationId: resv.id,
          paymentId: payment.id,
          action: "RECEPTIONIST_FINAL_SETTLEMENT_RECORDED",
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

      if (resv.user_id) {
        await tx.notification.create({
          data: {
            userId: resv.user_id,
            reservationId: resv.id,
            type: "FINAL_SETTLEMENT_VERIFIED",
            title: "Pelunasan 70% Tercatat",
            message: `Pelunasan sisa 70% untuk reservasi ${resv.reservation_code} telah dicatat dan diverifikasi oleh resepsionis. Pembayaran Anda kini Lunas.`,
          },
        });
      }

      return { ok: true, payment };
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
        message: "Pelunasan sisa 70% berhasil dicatat. Status pembayaran reservasi kini Lunas.",
        payment: serializePayment(result.payment),
      },
      { status: 201 }
    );
  } catch (err) {
    if (err?.code === "P2002") {
      return NextResponse.json(
        {
          success: false,
          message: "Pelunasan 70% untuk reservasi ini sudah pernah tercatat.",
        },
        { status: 409 }
      );
    }
    console.error("[Final Settlement Error]", err?.message || err);
    return NextResponse.json(
      {
        success: false,
        message: "Gagal mencatat pelunasan 70%. Pastikan DP sudah terverifikasi dan status reservasi sesuai.",
      },
      { status: 400 }
    );
  }
}
