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
    const result = await prisma.$transaction(async (tx) => {
      const resRows = await tx.$queryRaw`
        SELECT id, reservation_code, room_unit_id, status
        FROM reservations WHERE id = ${reservationId} FOR UPDATE
      `;
      const resv = resRows?.[0];
      if (!resv) return { error: "Reservasi tidak ditemukan.", status: 404 };
      if (resv.status !== "CHECKED_IN") {
        return {
          error: `Check-out hanya dapat dilakukan pada status CHECKED_IN (saat ini: ${resv.status}).`,
          status: 409,
        };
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

      if (resv.room_unit_id) {
        await tx.room.update({
          where: { id: resv.room_unit_id },
          data: { status: "CLEANING" },
        });
      }

      await tx.reservationStatusHistory.create({
        data: {
          reservationId: resv.id,
          actorType: "USER",
          changedBy: guard.auth.user.id,
          oldStatus: "CHECKED_IN",
          newStatus: "CHECKED_OUT",
          notes: "Check-out diproses; unit kamar dipindahkan ke CLEANING.",
        },
      });

      await writeDashboardAuditLog(
        {
          actorUserId: guard.auth.user.id,
          entityType: "RESERVATION",
          entityId: resv.id,
          reservationId: resv.id,
          roomUnitId: resv.room_unit_id,
          action: "RESERVATION_CHECKED_OUT",
          oldValues: { status: "CHECKED_IN" },
          newValues: { status: "CHECKED_OUT", roomStatus: "CLEANING" },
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
        message: `Check-out untuk ${result.code} selesai. Status kamar menjadi CLEANING.`,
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
