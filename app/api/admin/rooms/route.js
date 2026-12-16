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

export async function GET() {
  const guard = await requireApiAuth(["ADMIN"]);
  if (!guard.ok) return guard.response;

  const rooms = await prisma.room.findMany({
    orderBy: [{ roomTypeId: "asc" }, { roomNumber: "asc" }],
    include: { roomType: { select: { name: true } } },
  });

  return NextResponse.json(
    {
      success: true,
      rooms: rooms.map((r) => ({
        id: r.id,
        roomNumber: r.roomNumber,
        roomTypeId: r.roomTypeId,
        roomTypeName: r.roomType?.name || "—",
        status: r.status,
        maintenanceNotes: r.maintenanceNotes,
      })),
    },
    { status: 200 }
  );
}

export async function POST(request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json(
      { success: false, message: "Permintaan lintas asal ditolak." },
      { status: 403 }
    );
  }

  const guard = await requireApiAuth(["ADMIN"]);
  if (!guard.ok) return guard.response;

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { success: false, message: "Body JSON tidak valid." },
      { status: 400 }
    );
  }

  const roomNumber =
    typeof body.roomNumber === "string" ? body.roomNumber.trim() : "";
  const roomTypeId = Number(body.roomTypeId);
  const status = VALID_STATUSES.includes(body.status)
    ? body.status
    : "AVAILABLE";
  const maintenanceNotes =
    typeof body.maintenanceNotes === "string"
      ? body.maintenanceNotes.trim() || null
      : null;

  if (roomNumber.length < 1 || roomNumber.length > 20) {
    return NextResponse.json(
      { success: false, message: "Nomor unit kamar wajib diisi (1–20 karakter)." },
      { status: 400 }
    );
  }
  if (!Number.isInteger(roomTypeId) || roomTypeId <= 0) {
    return NextResponse.json(
      { success: false, message: "Tipe kamar tidak valid." },
      { status: 400 }
    );
  }

  try {
    const created = await prisma.room.create({
      data: { roomNumber, roomTypeId, status, maintenanceNotes },
      include: { roomType: { select: { name: true } } },
    });

    await writeDashboardAuditLog({
      actorUserId: guard.auth.user.id,
      entityType: "ROOM",
      entityId: created.id,
      roomUnitId: created.id,
      action: "ADMIN_ROOM_CREATED",
      newValues: {
        roomNumber: created.roomNumber,
        roomTypeId: created.roomTypeId,
        status: created.status,
      },
    });

    return NextResponse.json(
      {
        success: true,
        room: {
          id: created.id,
          roomNumber: created.roomNumber,
          roomTypeId: created.roomTypeId,
          roomTypeName: created.roomType?.name || "—",
          status: created.status,
          maintenanceNotes: created.maintenanceNotes,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    if (err?.code === "P2002") {
      return NextResponse.json(
        { success: false, message: "Nomor unit kamar sudah digunakan." },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { success: false, message: "Gagal menambahkan unit kamar." },
      { status: 400 }
    );
  }
}
