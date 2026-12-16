import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth/rbac";
import { verifySameOrigin } from "@/lib/auth/csrf";
import { serializeDecimal } from "@/lib/dashboard/queries";
import { writeDashboardAuditLog } from "@/lib/dashboard/audit";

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
  const roomTypeId = Number(id);
  if (!Number.isInteger(roomTypeId) || roomTypeId <= 0) {
    return NextResponse.json(
      { success: false, message: "ID tipe kamar tidak valid." },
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

  const existing = await prisma.roomType.findUnique({ where: { id: roomTypeId } });
  if (!existing) {
    return NextResponse.json(
      { success: false, message: "Tipe kamar tidak ditemukan." },
      { status: 404 }
    );
  }

  const data = {};
  if (typeof body.name === "string") {
    const trimmed = body.name.trim();
    if (trimmed.length < 2) {
      return NextResponse.json(
        { success: false, message: "Nama tipe kamar terlalu pendek." },
        { status: 400 }
      );
    }
    data.name = trimmed;
  }
  if (Object.prototype.hasOwnProperty.call(body, "description")) {
    data.description =
      typeof body.description === "string" ? body.description.trim() || null : null;
  }
  if (body.pricePerNight !== undefined) {
    const price = Number(body.pricePerNight);
    if (!Number.isFinite(price) || price <= 0) {
      return NextResponse.json(
        { success: false, message: "Harga per malam harus lebih dari 0." },
        { status: 400 }
      );
    }
    data.pricePerNight = Math.round(price);
  }
  if (body.capacity !== undefined) {
    const cap = Number(body.capacity);
    if (!Number.isInteger(cap) || cap <= 0 || cap > 20) {
      return NextResponse.json(
        { success: false, message: "Kapasitas tamu harus 1–20." },
        { status: 400 }
      );
    }
    data.capacity = cap;
  }
  if (typeof body.isActive === "boolean") {
    data.isActive = body.isActive;
  }

  const facilityIds = Array.isArray(body.facilityIds)
    ? body.facilityIds.map(Number).filter((n) => Number.isInteger(n) && n > 0)
    : null;

  try {
    const updated = await prisma.$transaction(async (tx) => {
      if (facilityIds !== null) {
        await tx.roomTypeFacility.deleteMany({ where: { roomTypeId } });
        if (facilityIds.length > 0) {
          await tx.roomTypeFacility.createMany({
            data: facilityIds.map((facilityId) => ({ roomTypeId, facilityId })),
            skipDuplicates: true,
          });
        }
      }

      const rt = await tx.roomType.update({
        where: { id: roomTypeId },
        data,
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
          action: "ADMIN_ROOM_TYPE_UPDATED",
          oldValues: {
            name: existing.name,
            pricePerNight: serializeDecimal(existing.pricePerNight),
            capacity: existing.capacity,
            isActive: existing.isActive,
          },
          newValues: {
            name: rt.name,
            pricePerNight: serializeDecimal(rt.pricePerNight),
            capacity: rt.capacity,
            isActive: rt.isActive,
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
          id: updated.id,
          name: updated.name,
          description: updated.description,
          pricePerNight: serializeDecimal(updated.pricePerNight),
          capacity: updated.capacity,
          isActive: updated.isActive,
          roomsCount: updated._count.rooms,
          facilityIds: updated.facilities.map((f) => f.facilityId),
        },
      },
      { status: 200 }
    );
  } catch (err) {
    if (err?.code === "P2002") {
      return NextResponse.json(
        { success: false, message: "Nama tipe kamar sudah digunakan." },
        { status: 409 }
      );
    }
    console.error("[Update RoomType Error]", err?.message || err);
    return NextResponse.json(
      { success: false, message: "Gagal memperbarui tipe kamar." },
      { status: 400 }
    );
  }
}
