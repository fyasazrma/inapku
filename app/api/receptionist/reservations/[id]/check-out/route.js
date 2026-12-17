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
  const reservationId = Number(id);
  if (!Number.isInteger(reservationId) || reservationId <= 0) {
    return NextResponse.json(
      { success: false, message: "ID reservasi tidak valid." },
      { status: 400 }
    );
  }

  try {
    let result = null;

    for (let attempt = 0; attempt < 2; attempt += 1) {
      const snapshot = await prisma.reservation.findUnique({
        where: { id: reservationId },
        select: { id: true, roomUnitId: true },
      });

      if (!snapshot) {
        return NextResponse.json(
          { success: false, message: "Reservasi tidak ditemukan." },
          { status: 404 }
        );
      }

      result = await prisma.$transaction(async (tx) => {
        // URUTAN LOCK FR-12: rooms -> reservations -> audit_logs
        let lockedRoom = null;
        if (snapshot.roomUnitId) {
          const roomRows = await tx.$queryRaw`
            SELECT id, room_number, status
            FROM rooms
            WHERE id = ${snapshot.roomUnitId}
            FOR UPDATE
          `;
          lockedRoom = roomRows?.[0] || null;
        }

        const resRows = await tx.$queryRaw`
          SELECT r.id, r.reservation_code, r.user_id, r.room_unit_id, r.status,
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
        if (resv.status !== "CHECKED_IN") {
          return {
            error: `Check-out hanya dapat dilakukan pada status CHECKED_IN (saat ini: ${resv.status}).`,
            status: 409,
          };
        }
        if (!resv.room_unit_id) {
          return {
            error: "Reservasi tidak memiliki unit kamar terkait.",
            status: 409,
          };
        }
        if (!lockedRoom || Number(lockedRoom.id) !== Number(resv.room_unit_id)) {
          return { retry: true };
        }

        const now = new Date();
        await tx.reservation.update({
          where: { id: resv.id },
          data: {
            status: "CHECKED_OUT",
            checkedOutAt: now,
            checkedOutBy: guard.auth.user.id,
          },
        });

        await tx.room.update({
          where: { id: lockedRoom.id },
          data: { status: "CLEANING" },
        });

        await tx.reservationStatusHistory.create({
          data: {
            reservationId: resv.id,
            actorType: "USER",
            changedBy: guard.auth.user.id,
            oldStatus: "CHECKED_IN",
            newStatus: "CHECKED_OUT",
            notes: `Check-out diproses; Unit ${lockedRoom.room_number} dipindahkan ke CLEANING.`,
          },
        });

        await writeDashboardAuditLog(
          {
            actorUserId: guard.auth.user.id,
            entityType: "RESERVATION",
            entityId: resv.id,
            reservationId: resv.id,
            roomUnitId: lockedRoom.id,
            action: "RESERVATION_CHECKED_OUT",
            oldValues: {
              status: "CHECKED_IN",
              roomStatus: lockedRoom.status,
            },
            newValues: {
              status: "CHECKED_OUT",
              roomStatus: "CLEANING",
            },
          },
          tx
        );

        return {
          ok: true,
          reservationId: resv.id,
          code: resv.reservation_code,
          userId: resv.user_id,
          roomNumber: lockedRoom.room_number,
          roomTypeName: resv.room_type_name,
        };
      });

      if (!result?.retry) break;
    }

    if (result?.retry) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Unit kamar reservasi baru saja berubah. Silakan muat ulang dan coba lagi.",
        },
        { status: 409 }
      );
    }

    if (result?.error) {
      return NextResponse.json(
        { success: false, message: result.error },
        { status: result.status }
      );
    }

    // Kirim notifikasi ke Customer SETELAH transaksi berhasil commit
    if (result?.userId) {
      try {
        const existingNotif = await prisma.notification.findFirst({
          where: {
            userId: result.userId,
            reservationId: result.reservationId,
            type: "RESERVATION_CHECKED_OUT",
          },
          select: { id: true },
        });
        if (!existingNotif) {
          await prisma.notification.create({
            data: {
              userId: result.userId,
              reservationId: result.reservationId,
              type: "RESERVATION_CHECKED_OUT",
              title: "Check-out Selesai",
              message: `Terima kasih telah menginap di InapKu! Check-out untuk reservasi ${result.code} (${result.roomTypeName}, Unit ${result.roomNumber}) telah selesai diproses.`,
            },
          });
        }
      } catch (notifErr) {
        console.error("[Check-out Notification Error]", notifErr?.message || notifErr);
      }
    }

    return NextResponse.json(
      {
        success: true,
        message: `Check-out untuk ${result.code} (Unit ${result.roomNumber}) selesai. Status kamar menjadi CLEANING.`,
      },
      { status: 200 }
    );
  } catch (err) {
    console.error("[Check-out Error]", err?.message || err);
    return NextResponse.json(
      { success: false, message: "Gagal memproses check-out." },
      { status: 400 }
    );
  }
}
