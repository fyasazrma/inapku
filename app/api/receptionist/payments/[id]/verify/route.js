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

  let body = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }
  const roomUnitId = body.roomUnitId ? Number(body.roomUnitId) : null;

  try {
    const result = await prisma.$transaction(async (tx) => {
      const payment = await tx.payment.findUnique({
        where: { id: paymentId },
      });
      if (!payment || payment.transactionType !== "DP") {
        return { error: "Transaksi DP tidak ditemukan.", status: 404 };
      }
      if (payment.verificationStatus !== "PENDING_VERIFICATION") {
        return {
          error: "Transaksi DP ini sudah diproses sebelumnya.",
          status: 409,
        };
      }

      // Lock ordering FR-12: rooms (jika dipilih) -> reservations -> payments
      if (roomUnitId) {
        const roomRows = await tx.$queryRaw`
          SELECT id, room_type_id, room_number, status FROM rooms WHERE id = ${roomUnitId} FOR UPDATE
        `;
        if (!roomRows || roomRows.length === 0) {
          return { error: "Unit kamar tidak ditemukan.", status: 404 };
        }
        if (["MAINTENANCE", "INACTIVE"].includes(roomRows[0].status)) {
          return {
            error: "Unit kamar dalam status perawatan atau nonaktif.",
            status: 409,
          };
        }
      }

      const resRows = await tx.$queryRaw`
        SELECT id, reservation_code, user_id, room_type_id, status, payment_status
        FROM reservations WHERE id = ${payment.reservationId} FOR UPDATE
      `;
      const reservation = resRows?.[0];
      if (!reservation) {
        return { error: "Reservasi terkait tidak ditemukan.", status: 404 };
      }
      if (reservation.status !== "PENDING") {
        return {
          error: `Reservasi berstatus ${reservation.status} tidak dapat diverifikasi DP.`,
          status: 409,
        };
      }

      const now = new Date();
      // 1. Update payment FIRST (syarat GAP-PAY-STATUS trigger)
      await tx.payment.update({
        where: { id: payment.id },
        data: {
          verificationStatus: "VERIFIED",
          verifiedBy: guard.auth.user.id,
          verifiedAt: now,
          paidAt: payment.paidAt || now,
        },
      });

      // 2. Update reservation payment_status (+ konfirmasi + penetapan unit bila dipilih)
      const updateData = {
        paymentStatus: "DP_PAID",
      };
      if (roomUnitId) {
        updateData.roomUnitId = roomUnitId;
        updateData.status = "CONFIRMED";
        updateData.confirmedBy = guard.auth.user.id;
        updateData.confirmedAt = now;
      }

      await tx.reservation.update({
        where: { id: reservation.id },
        data: updateData,
      });

      if (roomUnitId) {
        await tx.reservationStatusHistory.create({
          data: {
            reservationId: reservation.id,
            actorType: "USER",
            changedBy: guard.auth.user.id,
            oldStatus: "PENDING",
            newStatus: "CONFIRMED",
            notes: `DP 30% diverifikasi & unit kamar #${roomUnitId} ditetapkan.`,
          },
        });
      }

      await writeDashboardAuditLog(
        {
          actorUserId: guard.auth.user.id,
          entityType: "PAYMENT",
          entityId: payment.id,
          reservationId: reservation.id,
          paymentId: payment.id,
          roomUnitId: roomUnitId || null,
          action: roomUnitId
            ? "DP_VERIFIED_AND_RESERVATION_CONFIRMED"
            : "DP_VERIFIED",
          oldValues: { verificationStatus: "PENDING_VERIFICATION" },
          newValues: {
            verificationStatus: "VERIFIED",
            roomUnitId: roomUnitId || null,
          },
        },
        tx
      );

      if (reservation.user_id) {
        await tx.notification.create({
          data: {
            userId: reservation.user_id,
            reservationId: reservation.id,
            type: "DP_VERIFIED",
            title: "Pembayaran DP 30% Terverifikasi",
            message: roomUnitId
              ? `Pembayaran DP untuk reservasi ${reservation.reservation_code} telah diverifikasi dan reservasi Anda dikonfirmasi.`
              : `Pembayaran DP untuk reservasi ${reservation.reservation_code} telah diverifikasi oleh resepsionis.`,
          },
        });
      }

      return { ok: true, confirmed: Boolean(roomUnitId) };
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
        message: result.confirmed
          ? "Pembayaran DP terverifikasi dan reservasi berhasil dikonfirmasi."
          : "Pembayaran DP berhasil diverifikasi. Lanjutkan penetapan unit kamar.",
      },
      { status: 200 }
    );
  } catch (err) {
    const code = err?.code || err?.meta?.code || "";
    if (String(code) === "23P01" || String(err?.message || "").includes("overlap")) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Unit kamar tersebut sudah dipakai reservasi lain pada rentang tanggal yang bertabrakan (409 Conflict).",
        },
        { status: 409 }
      );
    }
    console.error("[Verify DP Error]", err?.message || err);
    return NextResponse.json(
      {
        success: false,
        message: "Gagal memverifikasi pembayaran DP. Periksa kesesuaian tipe kamar dan status reservasi.",
      },
      { status: 400 }
    );
  }
}
