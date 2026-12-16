import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth/rbac";
import { verifySameOrigin } from "@/lib/auth/csrf";
import { serializeDecimal } from "@/lib/dashboard/queries";
import { writeDashboardAuditLog } from "@/lib/dashboard/audit";

export async function GET() {
  const guard = await requireApiAuth(["ADMIN"]);
  if (!guard.ok) return guard.response;

  const list = await prisma.roomType.findMany({
    orderBy: { pricePerNight: "asc" },
    include: {
      facilities: { select: { facilityId: true } },
      _count: { select: { rooms: true } },
    },
  });

  return NextResponse.json(
    {
      success: true,
      roomTypes: list.map((rt) => ({
        id: rt.id,
        name: rt.name,
        description: rt.description,
        pricePerNight: serializeDecimal(rt.pricePerNight),
        capacity: rt.capacity,
        isActive: rt.isActive,
        roomsCount: rt._count.rooms,
        facilityIds: rt.facilities.map((f) => f.facilityId),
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

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const description =
    typeof body.description === "string" ? body.description.trim() || null : null;
  const pricePerNight = Number(body.pricePerNight);
  const capacity = Number(body.capacity);
  const isActive = body.isActive !== false;
  const facilityIds = Array.isArray(body.facilityIds)
    ? body.facilityIds.map(Number).filter((n) => Number.isInteger(n) && n > 0)
    : [];

  if (name.length < 2 || name.length > 80) {
    return NextResponse.json(
      { success: false, message: "Nama tipe kamar wajib 2–80 karakter." },
      { status: 400 }
    );
  }
  if (!Number.isFinite(pricePerNight) || pricePerNight <= 0) {
    return NextResponse.json(
      { success: false, message: "Harga per malam harus lebih dari 0." },
      { status: 400 }
    );
  }
  if (!Number.isInteger(capacity) || capacity <= 0 || capacity > 20) {
    return NextResponse.json(
      { success: false, message: "Kapasitas tamu harus antara 1–20." },
      { status: 400 }
    );
  }

  try {
    const created = await prisma.$transaction(async (tx) => {
      const rt = await tx.roomType.create({
        data: {
          name,
          description,
          pricePerNight: Math.round(pricePerNight),
          capacity,
          isActive,
          facilities:
            facilityIds.length > 0
              ? { create: facilityIds.map((facilityId) => ({ facilityId })) }
              : undefined,
        },
        include: {
          facilities: { select: { facilityId: true } },
          _count: { select: { rooms: true } },
        },
      });

      await writeDashboardAuditLog(
        {
          actorUserId: guard.auth.user.id,
          entityType: "ROOM_TYPE",
          entityId: rt.id,
          action: "ADMIN_ROOM_TYPE_CREATED",
          newValues: {
            name: rt.name,
            pricePerNight: serializeDecimal(rt.pricePerNight),
            capacity: rt.capacity,
          },
        },
        tx
      );
      return rt;
    });

    return NextResponse.json(
      {
        success: true,
        roomType: {
          id: created.id,
          name: created.name,
          description: created.description,
          pricePerNight: serializeDecimal(created.pricePerNight),
          capacity: created.capacity,
          isActive: created.isActive,
          roomsCount: created._count.rooms,
          facilityIds: created.facilities.map((f) => f.facilityId),
        },
      },
      { status: 201 }
    );
  } catch (err) {
    if (err?.code === "P2002") {
      return NextResponse.json(
        { success: false, message: "Nama tipe kamar sudah digunakan." },
        { status: 409 }
      );
    }
    console.error("[Create RoomType Error]", err?.message || err);
    return NextResponse.json(
      { success: false, message: "Gagal membuat tipe kamar." },
      { status: 400 }
    );
  }
}
