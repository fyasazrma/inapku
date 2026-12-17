import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth/rbac";
import { verifySameOrigin } from "@/lib/auth/csrf";
import { writeDashboardAuditLog } from "@/lib/dashboard/audit";

const ALLOWED_RECEPTIONIST_STATUSES = ["AVAILABLE", "CLEANING", "MAINTENANCE"];

export async function PATCH(request, { params }) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json(
      { success: false, message: "Permintaan lintas asal ditolak." },
      { status: 403 }
    );
  }

  const guard = await requireApiAuth(["RECEPTIONIST"]);
  if (!guard.ok) return guard.response;

  const { id } = await params;
  const roomId = Number(id);
  if (!Number.isInteger(roomId) || roomId <= 0) {
    return NextResponse.json(
      { success: false, message: "ID unit kamar tidak valid." },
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

  const status = String(body.status || "");
  if (!ALLOWED_RECEPTIONIST_STATUSES.includes(status)) {
    return NextResponse.json(
      {
        success: false,
        message:
          "Resepsionis hanya dapat mengatur status AVAILABLE, CLEANING, atau MAINTENANCE.",
      },
      { status: 400 }
    );
  }

  const maintenanceNotes =
    typeof body.maintenanceNotes === "string"
      ? body.maintenanceNotes.trim().slice(0, 500) || null
      : null;

  try {
    const result = await prisma.$transaction(async (tx) => {
      // URUTAN LOCK FR-12: rooms FOR UPDATE -> reservations check -> audit_logs
      const rows = await tx.$queryRaw`
        SELECT id, room_number, status, maintenance_notes
        FROM rooms
        WHERE id = ${roomId}
        FOR UPDATE
      `;
      const existing = rows?.[0];
      if (!existing) {
        return { error: "Unit kamar tidak ditemukan.", status: 404 };
      }

      if (existing.status === "INACTIVE" || existing.status === "OCCUPIED") {
        return {
          error:
            existing.status === "OCCUPIED"
              ? "Kamar sedang terisi (OCCUPIED). Lakukan check-out terlebih dahulu."
              : "Unit kamar dinonaktifkan oleh Administrator.",
          status: 409,
        };
      }

      // Cegah perubahan status unit jika masih ada reservasi aktif CHECKED_IN pada unit ini
      const activeCheckedIn = await tx.reservation.findFirst({
        where: {
          roomUnitId: roomId,
          status: "CHECKED_IN",
        },
        select: { id: true, reservationCode: true },
      });
      if (activeCheckedIn) {
        return {
          error: `Unit ${existing.room_number} sedang dipakai oleh reservasi aktif ${activeCheckedIn.reservationCode} (CHECKED_IN). Selesaikan check-out terlebih dahulu.`,
          status: 409,
        };
      }

      const updated = await tx.room.update({
        where: { id: roomId },
        data: { status, maintenanceNotes },
      });

      await writeDashboardAuditLog(
        {
          actorUserId: guard.auth.user.id,
          entityType: "ROOM",
          entityId: updated.id,
          roomUnitId: updated.id,
          action: "RECEPTIONIST_ROOM_STATUS_UPDATED",
          oldValues: {
            status: existing.status,
            maintenanceNotes: existing.maintenance_notes,
          },
          newValues: {
            status: updated.status,
            maintenanceNotes: updated.maintenanceNotes,
          },
        },
        tx
      );

      return { ok: true, room: updated };
    });

    if (result.error) {
      return NextResponse.json(
        { success: false, message: result.error },
        { status: result.status }
      );
    }

    return NextResponse.json(
      { success: true, room: result.room },
      { status: 200 }
    );
  } catch (err) {
    console.error("[Room Status Update Error]", err?.message || err);
    return NextResponse.json(
      { success: false, message: "Gagal memperbarui status fisik kamar." },
      { status: 400 }
    );
  }
}
