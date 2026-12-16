import crypto from "crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth/rbac";
import { verifySameOrigin } from "@/lib/auth/csrf";
import { writeDashboardAuditLog } from "@/lib/dashboard/audit";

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
    body = await request.json();
  } catch {
    body = {};
  }

  const paymentMethod = VALID_METHODS.includes(body.paymentMethod)
    ? body.paymentMethod
    : "CASH";
  const referenceNumber =
    typeof body.referenceNumber === "string"
      ? body.referenceNumber.trim() || null
      : null;

  try {
    const result = await prisma.$transaction(async (tx) => {
      const resRows = await tx.$queryRaw`
        SELECT id, reservation_code, user_id, room_unit_id, status, payment_status, remaining_amount_snapshot
        FROM reservations WHERE id = ${reservationId} FOR UPDATE
      `;
      const resv = resRows?.[0];
      if (!resv) return { error: "Reservasi tidak ditemukan.", status: 404 };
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

      const now = new Date();
      // Jika belum PAID, catat pelunasan 70% terlebih dahulu sebelum update payment_status -> PAID
      if (resv.payment_status !== "PAID" && Number(resv.remaining_amount_snapshot) > 0) {
        await tx.payment.create({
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
            idempotencyKey: `final-${resv.id}-${crypto.randomUUID()}`,
          },
        });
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
        where: { id: resv.room_unit_id },
        data: { status: "OCCUPIED" },
      });

      await tx.reservationStatusHistory.create({
        data: {
          reservationId: resv.id,
          actorType: "USER",
          changedBy: guard.auth.user.id,
          oldStatus: "CONFIRMED",
          newStatus: "CHECKED_IN",
          notes: `Check-in diproses (${paymentMethod}).`,
        },
      });

      await writeDashboardAuditLog(
        {
          actorUserId: guard.auth.user.id,
          entityType: "RESERVATION",
          entityId: resv.id,
          reservationId: resv.id,
          roomUnitId: resv.room_unit_id,
          action: "RESERVATION_CHECKED_IN",
          oldValues: { status: "CONFIRMED", paymentStatus: resv.payment_status },
          newValues: { status: "CHECKED_IN", paymentStatus: "PAID" },
        },
        tx
      );

      return { ok: true, code: resv.reservation_code };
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
        message: `Check-in untuk reservasi ${result.code} berhasil diproses.`,
      },
      { status: 200 }
    );
  } catch (err) {
    console.error("[Check-in Error]", err?.message || err);
    return NextResponse.json(
      { success: false, message: "Gagal memproses check-in." },
      { status: 400 }
    );
  }
}
