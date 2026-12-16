import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth/rbac";
import { verifySameOrigin } from "@/lib/auth/csrf";
import { writeDashboardAuditLog } from "@/lib/dashboard/audit";

const VALID_STATUSES = [
  "AVAILABLE",
  "OCCUPIED",
  "CLEANING",
  "MAINTENANCE",
  "INACTIVE",
];

export async function PATCH(request, { params }) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json(
      { success: false, message: "Permintaan lintas asal ditolak." },
      { status: 403 }
    );
  }

  const guard = await requireApiAuth(["ADMIN"]);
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

  const existing = await prisma.room.findUnique({ where: { id: roomId } });
  if (!existing) {
    return NextResponse.json(
      { success: false, message: "Unit kamar tidak ditemukan." },
      { status: 404 }
    );
  }

  const data = {};
  if (typeof body.roomNumber === "string" && body.roomNumber.trim()) {
    data.roomNumber = body.roomNumber.trim();
  }
  if (body.roomTypeId !== undefined) {
    const rtId = Number(body.roomTypeId);
    if (Number.isInteger(rtId) && rtId > 0) data.roomTypeId = rtId;
  }
  if (body.status && VALID_STATUSES.includes(body.status)) {
    data.status = body.status;
  }
  if (Object.prototype.hasOwnProperty.call(body, "maintenanceNotes")) {
    data.maintenanceNotes =
      typeof body.maintenanceNotes === "string"
        ? body.maintenanceNotes.trim() || null
        : null;
  }

  try {
    const updated = await prisma.room.update({
      where: { id: roomId },
      data,
      include: { roomType: { select: { name: true } } },
    });

    await writeDashboardAuditLog({
      actorUserId: guard.auth.user.id,
      entityType: "ROOM",
      entityId: updated.id,
      roomUnitId: updated.id,
      action: "ADMIN_ROOM_UPDATED",
      oldValues: {
        roomNumber: existing.roomNumber,
        roomTypeId: existing.roomTypeId,
        status: existing.status,
      },
      newValues: {
        roomNumber: updated.roomNumber,
        roomTypeId: updated.roomTypeId,
        status: updated.status,
      },
    });

    return NextResponse.json(
      {
        success: true,
        room: {
          id: updated.id,
          roomNumber: updated.roomNumber,
          roomTypeId: updated.roomTypeId,
          roomTypeName: updated.roomType?.name || "—",
          status: updated.status,
          maintenanceNotes: updated.maintenanceNotes,
        },
      },
      { status: 200 }
    );
  } catch (err) {
    if (err?.code === "P2002") {
      return NextResponse.json(
        { success: false, message: "Nomor unit kamar sudah digunakan." },
        { status: 409 }
      );
    }
    return NextResponse.json(
      {
        success: false,
        message:
          "Gagal memperbarui unit kamar (perubahan tipe kamar dibatasi jika sudah terhubung ke histori reservasi).",
      },
      { status: 409 }
    );
  }
}
