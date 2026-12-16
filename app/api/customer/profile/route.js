import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth/rbac";
import { verifySameOrigin } from "@/lib/auth/csrf";
import { writeDashboardAuditLog } from "@/lib/dashboard/audit";

export async function GET() {
  const guard = await requireApiAuth(["CUSTOMER"]);
  if (!guard.ok) return guard.response;

  const user = await prisma.user.findUnique({
    where: { id: guard.auth.user.id },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      address: true,
      role: true,
      isActive: true,
      createdAt: true,
    },
  });

  return NextResponse.json({ success: true, user }, { status: 200 });
}

export async function PATCH(request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json(
      { success: false, message: "Permintaan lintas asal ditolak." },
      { status: 403 }
    );
  }

  const guard = await requireApiAuth(["CUSTOMER"]);
  if (!guard.ok) return guard.response;

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { success: false, message: "Format body JSON tidak valid." },
      { status: 400 }
    );
  }

  // Tolak eksplisit bila client mencoba mengirim perubahan role atau isActive
  if (
    Object.prototype.hasOwnProperty.call(body, "role") ||
    Object.prototype.hasOwnProperty.call(body, "isActive") ||
    Object.prototype.hasOwnProperty.call(body, "is_active")
  ) {
    return NextResponse.json(
      {
        success: false,
        message: "Pelanggan tidak diizinkan mengubah role atau status akun.",
      },
      { status: 403 }
    );
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const phone =
    typeof body.phone === "string" ? body.phone.trim() || null : null;
  const address =
    typeof body.address === "string" ? body.address.trim() || null : null;

  if (name.length < 2 || name.length > 120) {
    return NextResponse.json(
      { success: false, message: "Nama lengkap harus antara 2–120 karakter." },
      { status: 400 }
    );
  }

  if (phone && phone.length > 32) {
    return NextResponse.json(
      { success: false, message: "Nomor telepon terlalu panjang." },
      { status: 400 }
    );
  }

  const existing = await prisma.user.findUnique({
    where: { id: guard.auth.user.id },
    select: { name: true, phone: true, address: true },
  });

  const updated = await prisma.user.update({
    where: { id: guard.auth.user.id },
    data: { name, phone, address },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      address: true,
      role: true,
      isActive: true,
      createdAt: true,
    },
  });

  await writeDashboardAuditLog({
    actorUserId: guard.auth.user.id,
    entityType: "USER",
    entityId: updated.id,
    action: "CUSTOMER_PROFILE_UPDATED",
    oldValues: existing,
    newValues: { name: updated.name, phone: updated.phone, address: updated.address },
  });

  return NextResponse.json({ success: true, user: updated }, { status: 200 });
}
