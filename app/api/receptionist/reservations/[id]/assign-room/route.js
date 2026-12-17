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

  const guard = await requireApiAuth(["RECEPTIONIST", "ADMIN"]);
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
      { success: false, message: "Body JSON tidak valid." },
      { status: 400 }
    );
  }

  const roomUnitId = Number(body?.roomUnitId);
  if (!Number.isInteger(roomUnitId) || roomUnitId <= 0) {
    return NextResponse.json(
      { success: false, message: "ID unit kamar tidak valid." },
      { status: 400 }
    );
  }

  const policy = await getReservationPolicyConfig();

  try {
    const result = await prisma.$transaction(async (tx) => {
      // URUTAN LOCK FR-12: rooms -> reservations -> payments -> audit_logs
      const roomRows = await tx.$queryRaw`
        SELECT id, room_type_id, room_number, status
        FROM rooms
        WHERE id = ${roomUnitId}
        FOR UPDATE
      `;
      const room = roomRows?.[0];
      if (!room) {
        return { error: "Unit kamar tidak ditemukan.", status: 404 };
      }
      if (["MAINTENANCE", "INACTIVE"].includes(room.status)) {
        return {
          error: `Unit ${room.room_number} berstatus ${room.status} dan tidak dapat ditetapkan.`,
          status: 409,
        };
      }

      const resRows = await tx.$queryRaw`
        SELECT r.id, r.reservation_code, r.user_id, r.room_type_id, r.room_unit_id,
               r.check_in_date, r.check_out_date, r.status, r.payment_status,
               rt.name AS room_type_name
        FROM reservations r
        JOIN room_types rt ON rt.id = r.room_type_id
        WHERE r.id = ${reservationId}
        FOR UPDATE OF r
      `;
      const resv = resRows?.[0];
      if (!resv) {
        return { error: "Reservasi tidak ditemukan.", status: 404 };
      }

      if (room.room_type_id !== resv.room_type_id) {
        return {
          error: "Unit kamar yang dipilih tidak sesuai dengan tipe kamar reservasi.",
          status: 400,
        };
      }

      if (!["PENDING", "CONFIRMED"].includes(resv.status)) {
        return {
          error: `Penetapan kamar tidak diizinkan pada status ${resv.status}.`,
          status: 409,
        };
      }

      // Idempoten bila sudah CONFIRMED dengan unit yang sama
      if (resv.status === "CONFIRMED" && Number(resv.room_unit_id) === room.id) {
        return {
          ok: true,
          unchanged: true,
          roomNumber: room.room_number,
        };
      }

      // Jika check-in adalah hari ini, unit wajib AVAILABLE secara fisik
      const isCheckInToday = isDateTodayInTimezone(
        resv.check_in_date,
        policy.timeZone
      );
      if (isCheckInToday && room.status !== "AVAILABLE") {
        return {
          error: `Unit ${room.room_number} berstatus ${room.status}. Untuk check-in hari ini, unit wajib berstatus AVAILABLE.`,
          status: 409,
        };
      }

      // Untuk PENDING: wajib DP 30% sudah VERIFIED secara eksplisit pada ledger payments
      const wasPending = resv.status === "PENDING";
      if (wasPending) {
        const verifiedDp = await tx.payment.findFirst({
          where: {
            reservationId: resv.id,
            transactionType: "DP",
            verificationStatus: "VERIFIED",
          },
          select: { id: true },
        });
        if (!verifiedDp || !["DP_PAID", "PAID"].includes(resv.payment_status)) {
          return {
            error:
              "DP 30% harus berstatus VERIFIED terlebih dahulu sebelum menetapkan unit kamar dan mengonfirmasi reservasi.",
            status: 409,
          };
        }
      }

      // Revalidasi anti-overlap di dalam transaksi sebelum update (selain exclusion constraint DB)
      const conflicting = await tx.reservation.findFirst({
        where: {
          id: { not: resv.id },
          roomUnitId: room.id,
          status: { in: ["CONFIRMED", "CHECKED_IN"] },
          checkInDate: { lt: resv.check_out_date },
          checkOutDate: { gt: resv.check_in_date },
        },
        select: { id: true, reservationCode: true },
      });
      if (conflicting) {
        return {
          error: `Konflik jadwal (409): Unit ${room.room_number} sudah dipakai reservasi ${conflicting.reservationCode} pada rentang tanggal yang bertabrakan.`,
          status: 409,
        };
      }

      const now = new Date();
      const updateData = { roomUnitId: room.id };
      if (wasPending) {
        updateData.status = "CONFIRMED";
        updateData.confirmedBy = guard.auth.user.id;
        updateData.confirmedAt = now;
        updateData.verificationHoldStartedAt = null;
      }

      await tx.reservation.update({
        where: { id: resv.id },
        data: updateData,
      });

      // Hanya catat histori transisi status PENDING -> CONFIRMED bila memang berpindah status
      if (wasPending) {
        await tx.reservationStatusHistory.create({
          data: {
            reservationId: resv.id,
            actorType: "USER",
            changedBy: guard.auth.user.id,
            oldStatus: "PENDING",
            newStatus: "CONFIRMED",
            notes: `Unit kamar ${room.room_number} ditetapkan; reservasi dikonfirmasi.`,
          },
        });
      }

      await writeDashboardAuditLog(
        {
          actorUserId: guard.auth.user.id,
          entityType: "RESERVATION",
          entityId: resv.id,
          reservationId: resv.id,
          roomUnitId: room.id,
          action: wasPending ? "ROOM_UNIT_ASSIGNED" : "ROOM_UNIT_REASSIGNED",
          oldValues: { roomUnitId: resv.room_unit_id, status: resv.status },
          newValues: {
            roomUnitId: room.id,
            status: wasPending ? "CONFIRMED" : resv.status,
          },
        },
        tx
      );

      return {
        ok: true,
        unchanged: false,
        wasPending,
        reservationId: resv.id,
        reservationCode: resv.reservation_code,
        userId: resv.user_id,
        roomTypeName: resv.room_type_name,
        roomNumber: room.room_number,
      };
    });

    if (result.error) {
      return NextResponse.json(
        { success: false, message: result.error },
        { status: result.status }
      );
    }

    // Kirim notifikasi ke Customer SETELAH transaksi berhasil commit (hanya untuk reservasi dengan userId)
    if (!result.unchanged && result.userId) {
      try {
        const notifType = result.wasPending
          ? "RESERVATION_CONFIRMED"
          : "ROOM_UNIT_UPDATED";

        const alreadyExists = result.wasPending
          ? await prisma.notification.findFirst({
              where: {
                userId: result.userId,
                reservationId: result.reservationId,
                type: "RESERVATION_CONFIRMED",
              },
              select: { id: true },
            })
          : null;

        if (!alreadyExists) {
          await prisma.notification.create({
            data: {
              userId: result.userId,
              reservationId: result.reservationId,
              type: notifType,
              title: result.wasPending
                ? "Reservasi Dikonfirmasi & Kamar Ditetapkan"
                : "Perubahan Unit Kamar Reservasi",
              message: result.wasPending
                ? `Reservasi ${result.reservationCode} (${result.roomTypeName}) telah dikonfirmasi dengan Unit ${result.roomNumber}.`
                : `Unit kamar untuk reservasi ${result.reservationCode} (${result.roomTypeName}) diperbarui menjadi Unit ${result.roomNumber}.`,
            },
          });
        }
      } catch (notifErr) {
        // Jangan menggagalkan respons transaksi yang sudah commit
        console.error("[Assign Room Notification Error]", notifErr?.message || notifErr);
      }
    }

    return NextResponse.json(
      {
        success: true,
        message: result.unchanged
          ? `Reservasi sudah menggunakan Unit ${result.roomNumber}.`
          : result.wasPending
            ? `Unit ${result.roomNumber} berhasil ditetapkan dan reservasi dikonfirmasi (CONFIRMED).`
            : `Unit kamar reservasi diperbarui menjadi Unit ${result.roomNumber}.`,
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
            "Konflik jadwal (409): Unit kamar sudah terpakai pada rentang tanggal yang sama.",
        },
        { status: 409 }
      );
    }
    console.error("[Assign Room Error]", err?.message || err);
    return NextResponse.json(
      { success: false, message: "Gagal menetapkan unit kamar." },
      { status: 400 }
    );
  }
}
