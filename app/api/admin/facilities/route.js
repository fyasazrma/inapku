import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth/rbac";
import { verifySameOrigin } from "@/lib/auth/csrf";
import { writeDashboardAuditLog } from "@/lib/dashboard/audit";

export async function GET() {
  const guard = await requireApiAuth(["ADMIN"]);
  if (!guard.ok) return guard.response;

  const facilities = await prisma.facility.findMany({
    orderBy: { name: "asc" },
  });
  return NextResponse.json({ success: true, facilities }, { status: 200 });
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
  const isActive = body.isActive !== false;

  if (name.length < 2 || name.length > 80) {
    return NextResponse.json(
      { success: false, message: "Nama fasilitas wajib 2–80 karakter." },
      { status: 400 }
    );
  }

  try {
    const facility = await prisma.facility.create({
      data: { name, description, isActive },
    });

    await writeDashboardAuditLog({
      actorUserId: guard.auth.user.id,
      entityType: "PROPERTY_SETTING",
      entityId: `facility:${facility.id}`,
      action: "ADMIN_FACILITY_CREATED",
      newValues: { name: facility.name, isActive: facility.isActive },
    });

    return NextResponse.json({ success: true, facility }, { status: 201 });
  } catch (err) {
    if (err?.code === "P2002") {
      return NextResponse.json(
        { success: false, message: "Nama fasilitas sudah ada." },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { success: false, message: "Gagal menambahkan fasilitas." },
      { status: 400 }
    );
  }
}
