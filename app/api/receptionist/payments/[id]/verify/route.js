import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth/rbac";
import { verifySameOrigin } from "@/lib/auth/csrf";
import { writeDashboardAuditLog } from "@/lib/dashboard/audit";
import { getReservationPolicyConfig } from "@/lib/reservations/pricing";
import { isDateTodayInTimezone } from "@/lib/reservations/operations";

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
  const roomUnitId = body?.roomUnitId ? Number(body.roomUnitId) : null;
  if (roomUnitId !== null && (!Number.isInteger(roomUnitId) || roomUnitId <= 0)) {
    return NextResponse.json(
      { success: false, message: "ID unit kamar tidak valid." },
      { status: 400 }
    );
  }

  const policy = await getReservationPolicyConfig();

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

      // URUTAN LOCK FR-12: rooms (jika dipilih) -> reservations -> payments
      let lockedRoom = null;
      if (roomUnitId) {
        const roomRows = await tx.$queryRaw`
          SELECT id, room_type_id, room_number, status
          FROM rooms
          WHERE id = ${roomUnitId}
          FOR UPDATE
        `;
        lockedRoom = roomRows?.[0] || null;
        if (!lockedRoom) {
          return { error: "Unit kamar tidak ditemukan.", status: 404 };
        }
        if (["MAINTENANCE", "INACTIVE"].includes(lockedRoom.status)) {
          return {
            error: `Unit ${lockedRoom.room_number} dalam status ${lockedRoom.status} dan tidak dapat ditetapkan.`,
            status: 409,
          };
        }
      }

      const resRows = await tx.$queryRaw`
        SELECT r.id, r.reservation_code, r.user_id, r.room_type_id,
               r.check_in_date, r.check_out_date, r.status, r.payment_status,
               rt.name AS room_type_name
        FROM reservations r
        JOIN room_types rt ON rt.id = r.room_type_id
        WHERE r.id = ${payment.reservationId}
        FOR UPDATE OF r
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

      // Validasi eksplisit seluruh aturan assignment bila roomUnitId diberikan
      if (lockedRoom) {
        if (lockedRoom.room_type_id !== reservation.room_type_id) {
          return {
            error: "Unit kamar yang dipilih tidak sesuai dengan tipe kamar reservasi.",
            status: 400,
          };
        }

        const isCheckInToday = isDateTodayInTimezone(
          reservation.check_in_date,
          policy.timeZone
        );
        if (isCheckInToday && lockedRoom.status !== "AVAILABLE") {
          return {
            error: `Unit ${lockedRoom.room_number} berstatus ${lockedRoom.status}. Untuk check-in hari ini, unit wajib AVAILABLE.`,
            status: 409,
          };
        }

        const conflicting = await tx.reservation.findFirst({
          where: {
            id: { not: reservation.id },
            roomUnitId: lockedRoom.id,
            status: { in: ["CONFIRMED", "CHECKED_IN"] },
            checkInDate: { lt: reservation.check_out_date },
            checkOutDate: { gt: reservation.check_in_date },
          },
          select: { id: true, reservationCode: true },
        });
        if (conflicting) {
          return {
            error: `Konflik jadwal (409): Unit ${lockedRoom.room_number} sudah terpakai oleh reservasi ${conflicting.reservationCode}.`,
            status: 409,
          };
        }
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

      // 2. Update reservation payment_status & bersihkan verificationHoldStartedAt
      const updateData = {
        paymentStatus: "DP_PAID",
        verificationHoldStartedAt: null,
      };
      if (lockedRoom) {
        updateData.roomUnitId = lockedRoom.id;
        updateData.status = "CONFIRMED";
        updateData.confirmedBy = guard.auth.user.id;
        updateData.confirmedAt = now;
      }

      await tx.reservation.update({
        where: { id: reservation.id },
        data: updateData,
      });

      if (lockedRoom) {
        await tx.reservationStatusHistory.create({
          data: {
            reservationId: reservation.id,
            actorType: "USER",
            changedBy: guard.auth.user.id,
            oldStatus: "PENDING",
            newStatus: "CONFIRMED",
            notes: `DP 30% diverifikasi & Unit ${lockedRoom.room_number} ditetapkan.`,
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
          roomUnitId: lockedRoom ? lockedRoom.id : null,
          action: lockedRoom
            ? "DP_VERIFIED_AND_RESERVATION_CONFIRMED"
            : "DP_VERIFIED",
          oldValues: { verificationStatus: "PENDING_VERIFICATION" },
          newValues: {
            verificationStatus: "VERIFIED",
            roomUnitId: lockedRoom ? lockedRoom.id : null,
            reservationStatus: lockedRoom ? "CONFIRMED" : "PENDING",
          },
        },
        tx
      );

      return {
        ok: true,
        confirmed: Boolean(lockedRoom),
        reservationId: reservation.id,
        reservationCode: reservation.reservation_code,
        roomTypeName: reservation.room_type_name,
        roomNumber: lockedRoom?.room_number || null,
        userId: reservation.user_id,
      };
    });

    if (result.error) {
      return NextResponse.json(
        { success: false, message: result.error },
        { status: result.status }
      );
    }

    // Kirim notifikasi Customer setelah commit transaksi berhasil
    if (result.userId) {
      try {
        await prisma.notification.create({
          data: {
            userId: result.userId,
            reservationId: result.reservationId,
            type: result.confirmed ? "RESERVATION_CONFIRMED" : "DP_VERIFIED",
            title: result.confirmed
              ? "DP Terverifikasi & Reservasi Dikonfirmasi"
              : "Pembayaran DP 30% Terverifikasi",
            message: result.confirmed
              ? `Pembayaran DP untuk reservasi ${result.reservationCode} (${result.roomTypeName}) telah diverifikasi dan ditetapkan ke Unit ${result.roomNumber}.`
              : `Pembayaran DP untuk reservasi ${result.reservationCode} (${result.roomTypeName}) telah diverifikasi oleh resepsionis. Penetapan unit kamar sedang diproses.`,
          },
        });
      } catch (notifErr) {
        console.error("[Verify DP Notification Error]", notifErr?.message || notifErr);
      }
    }

    return NextResponse.json(
      {
        success: true,
        message: result.confirmed
          ? `Pembayaran DP terverifikasi dan reservasi dikonfirmasi dengan Unit ${result.roomNumber}.`
          : "Pembayaran DP berhasil diverifikasi (status tetap PENDING + DP_PAID hingga unit kamar ditetapkan).",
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
        message:
          "Gagal memverifikasi pembayaran DP. Periksa kesesuaian tipe kamar dan status reservasi.",
      },
      { status: 400 }
    );
  }
}
