import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth/rbac";
import { verifySameOrigin } from "@/lib/auth/csrf";
import { writeDashboardAuditLog } from "@/lib/dashboard/audit";

export async function GET() {
  const guard = await requireApiAuth(["ADMIN"]);
  if (!guard.ok) return guard.response;

  const settings = await prisma.propertySetting.findMany({
    orderBy: { key: "asc" },
  });
  return NextResponse.json({ success: true, settings }, { status: 200 });
}

export async function PUT(request) {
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

  const key = typeof body.key === "string" ? body.key.trim() : "";
  const value = typeof body.value === "string" ? body.value.trim() : "";

  if (!key || !value) {
    return NextResponse.json(
      { success: false, message: "Key dan value pengaturan wajib diisi." },
      { status: 400 }
    );
  }

  const existing = await prisma.propertySetting.findUnique({ where: { key } });
  if (!existing) {
    return NextResponse.json(
      {
        success: false,
        message: "Key pengaturan tidak terdaftar pada tabel property_settings.",
      },
      { status: 404 }
    );
  }

  const updated = await prisma.propertySetting.update({
    where: { key },
    data: { value, updatedBy: guard.auth.user.id },
  });

  await writeDashboardAuditLog({
    actorUserId: guard.auth.user.id,
    entityType: "PROPERTY_SETTING",
    entityId: key,
    action: "ADMIN_PROPERTY_SETTING_UPDATED",
    oldValues: { value: existing.value },
    newValues: { value: updated.value },
  });

  return NextResponse.json(
    {
      success: true,
      setting: {
        key: updated.key,
        value: updated.value,
        updatedAt: updated.updatedAt.toISOString(),
      },
    },
    { status: 200 }
  );
}
