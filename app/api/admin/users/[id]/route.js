import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth/rbac";
import { verifySameOrigin } from "@/lib/auth/csrf";
import { writeDashboardAuditLog } from "@/lib/dashboard/audit";

export async function GET(_request, { params }) {
  const guard = await requireApiAuth(["ADMIN"]);
  if (!guard.ok) return guard.response;

  const { id } = await params;
  const userId = Number(id);
  if (!Number.isInteger(userId) || userId <= 0) {
    return NextResponse.json(
      { success: false, message: "ID pengguna tidak valid." },
      { status: 400 }
    );
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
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

  if (!user) {
    return NextResponse.json(
      { success: false, message: "Pengguna tidak ditemukan." },
      { status: 404 }
    );
  }

  return NextResponse.json({ success: true, user }, { status: 200 });
}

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
  const userId = Number(id);
  if (!Number.isInteger(userId) || userId <= 0) {
    return NextResponse.json(
      { success: false, message: "ID pengguna tidak valid." },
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

  const existing = await prisma.user.findUnique({ where: { id: userId } });
  if (!existing) {
    return NextResponse.json(
      { success: false, message: "Pengguna tidak ditemukan." },
      { status: 404 }
    );
  }

  const updateData = {};
  if (typeof body.name === "string") {
    const trimmed = body.name.trim();
    if (trimmed.length < 2 || trimmed.length > 120) {
      return NextResponse.json(
        { success: false, message: "Nama harus antara 2–120 karakter." },
        { status: 400 }
      );
    }
    updateData.name = trimmed;
  }
  if (Object.prototype.hasOwnProperty.call(body, "phone")) {
    updateData.phone =
      typeof body.phone === "string" ? body.phone.trim() || null : null;
  }
  if (Object.prototype.hasOwnProperty.call(body, "address")) {
    updateData.address =
      typeof body.address === "string" ? body.address.trim() || null : null;
  }
  if (typeof body.isActive === "boolean") {
    if (userId === guard.auth.user.id && body.isActive === false) {
      return NextResponse.json(
        {
          success: false,
          message: "Administrator tidak dapat menonaktifkan akunnya sendiri.",
        },
        { status: 400 }
      );
    }
    updateData.isActive = body.isActive;
  }

  const updated = await prisma.$transaction(async (tx) => {
    const u = await tx.user.update({
      where: { id: userId },
      data: updateData,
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

    // Cabut seluruh sesi aktif bila akun dinonaktifkan
    if (updateData.isActive === false) {
      await tx.session.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }

    await writeDashboardAuditLog(
      {
        actorUserId: guard.auth.user.id,
        entityType: "USER",
        entityId: u.id,
        action: "ADMIN_USER_UPDATED",
        oldValues: {
          name: existing.name,
          phone: existing.phone,
          isActive: existing.isActive,
        },
        newValues: {
          name: u.name,
          phone: u.phone,
          isActive: u.isActive,
        },
      },
      tx
    );

    return u;
  });

  return NextResponse.json({ success: true, user: updated }, { status: 200 });
}
