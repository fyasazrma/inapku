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

  const existing = await prisma.room.findUnique({ where: { id: roomId } });
  if (!existing) {
    return NextResponse.json(
      { success: false, message: "Unit kamar tidak ditemukan." },
      { status: 404 }
    );
  }

  if (existing.status === "INACTIVE" || existing.status === "OCCUPIED") {
    return NextResponse.json(
      {
        success: false,
        message:
          existing.status === "OCCUPIED"
            ? "Kamar sedang terisi (OCCUPIED). Lakukan check-out terlebih dahulu."
            : "Unit kamar dinonaktifkan oleh Administrator.",
      },
      { status: 409 }
    );
  }

  const updated = await prisma.room.update({
    where: { id: roomId },
    data: { status, maintenanceNotes },
  });

  await writeDashboardAuditLog({
    actorUserId: guard.auth.user.id,
    entityType: "ROOM",
    entityId: updated.id,
    roomUnitId: updated.id,
    action: "RECEPTIONIST_ROOM_STATUS_UPDATED",
    oldValues: { status: existing.status, maintenanceNotes: existing.maintenanceNotes },
    newValues: { status: updated.status, maintenanceNotes: updated.maintenanceNotes },
  });

  return NextResponse.json({ success: true, room: updated }, { status: 200 });
}
