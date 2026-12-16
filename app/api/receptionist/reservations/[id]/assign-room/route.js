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

  const roomUnitId = Number(body.roomUnitId);
  if (!Number.isInteger(roomUnitId) || roomUnitId <= 0) {
    return NextResponse.json(
      { success: false, message: "ID unit kamar tidak valid." },
      { status: 400 }
    );
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      // Lock order FR-12: rooms -> reservations
      const roomRows = await tx.$queryRaw`
        SELECT id, room_type_id, room_number, status FROM rooms WHERE id = ${roomUnitId} FOR UPDATE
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
        SELECT id, reservation_code, user_id, room_type_id, room_unit_id, status, payment_status
        FROM reservations WHERE id = ${reservationId} FOR UPDATE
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
      if (resv.status === "PENDING" && resv.payment_status !== "DP_PAID" && resv.payment_status !== "PAID") {
        return {
          error: "DP 30% harus diverifikasi terlebih dahulu sebelum mengonfirmasi & menetapkan unit kamar.",
          status: 409,
        };
      }

      const now = new Date();
      const updateData = { roomUnitId: room.id };
      if (resv.status === "PENDING") {
        updateData.status = "CONFIRMED";
        updateData.confirmedBy = guard.auth.user.id;
        updateData.confirmedAt = now;
      }

      await tx.reservation.update({
        where: { id: resv.id },
        data: updateData,
      });

      if (resv.status === "PENDING") {
        await tx.reservationStatusHistory.create({
          data: {
            reservationId: resv.id,
            actorType: "USER",
            changedBy: guard.auth.user.id,
            oldStatus: "PENDING",
            newStatus: "CONFIRMED",
            notes: `Unit kamar ${room.room_number} ditetapkan.`,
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
          action: "ROOM_UNIT_ASSIGNED",
          oldValues: { roomUnitId: resv.room_unit_id, status: resv.status },
          newValues: {
            roomUnitId: room.id,
            status: resv.status === "PENDING" ? "CONFIRMED" : resv.status,
          },
        },
        tx
      );

      return { ok: true, roomNumber: room.room_number };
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
        message: `Unit ${result.roomNumber} berhasil ditetapkan pada reservasi.`,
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
