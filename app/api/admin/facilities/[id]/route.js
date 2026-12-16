import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth/rbac";
import { verifySameOrigin } from "@/lib/auth/csrf";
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
  const facilityId = Number(id);
  if (!Number.isInteger(facilityId) || facilityId <= 0) {
    return NextResponse.json(
      { success: false, message: "ID fasilitas tidak valid." },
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

  const existing = await prisma.facility.findUnique({ where: { id: facilityId } });
  if (!existing) {
    return NextResponse.json(
      { success: false, message: "Fasilitas tidak ditemukan." },
      { status: 404 }
    );
  }

  const data = {};
  if (typeof body.name === "string" && body.name.trim().length >= 2) {
    data.name = body.name.trim();
  }
  if (Object.prototype.hasOwnProperty.call(body, "description")) {
    data.description =
      typeof body.description === "string" ? body.description.trim() || null : null;
  }
  if (typeof body.isActive === "boolean") {
    data.isActive = body.isActive;
  }

  try {
    const facility = await prisma.facility.update({
      where: { id: facilityId },
      data,
    });

    await writeDashboardAuditLog({
      actorUserId: guard.auth.user.id,
      entityType: "PROPERTY_SETTING",
      entityId: `facility:${facility.id}`,
      action: "ADMIN_FACILITY_UPDATED",
      oldValues: { name: existing.name, isActive: existing.isActive },
      newValues: { name: facility.name, isActive: facility.isActive },
    });

    return NextResponse.json({ success: true, facility }, { status: 200 });
  } catch (err) {
    if (err?.code === "P2002") {
      return NextResponse.json(
        { success: false, message: "Nama fasilitas sudah digunakan." },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { success: false, message: "Gagal memperbarui fasilitas." },
      { status: 400 }
    );
  }
}
