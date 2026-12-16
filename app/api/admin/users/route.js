import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth/rbac";
import { hashPassword } from "@/lib/auth/password";
import { isValidEmail, normalizeEmail, verifySameOrigin } from "@/lib/auth/csrf";
import { writeDashboardAuditLog } from "@/lib/dashboard/audit";

const CREATABLE_ROLES = ["CUSTOMER", "RECEPTIONIST"];

export async function GET() {
  const guard = await requireApiAuth(["ADMIN"]);
  if (!guard.ok) return guard.response;

  const users = await prisma.user.findMany({
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      role: true,
      isActive: true,
      createdAt: true,
    },
    orderBy: { id: "asc" },
  });

  return NextResponse.json({ success: true, users }, { status: 200 });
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
      { success: false, message: "Format body JSON tidak valid." },
      { status: 400 }
    );
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email = normalizeEmail(body.email);
  const phone =
    typeof body.phone === "string" ? body.phone.trim() || null : null;
  const role = String(body.role || "");
  const password = typeof body.password === "string" ? body.password : "";

  if (name.length < 2 || name.length > 120) {
    return NextResponse.json(
      { success: false, message: "Nama lengkap wajib 2–120 karakter." },
      { status: 400 }
    );
  }
  if (!isValidEmail(email)) {
    return NextResponse.json(
      { success: false, message: "Format alamat email tidak valid." },
      { status: 400 }
    );
  }
  if (!CREATABLE_ROLES.includes(role)) {
    return NextResponse.json(
      {
        success: false,
        message: "Role yang dapat dibuat melalui form ini hanya CUSTOMER atau RECEPTIONIST.",
      },
      { status: 400 }
    );
  }
  if (password.length < 8 || password.length > 128) {
    return NextResponse.json(
      { success: false, message: "Kata sandi minimal 8 karakter." },
      { status: 400 }
    );
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return NextResponse.json(
      { success: false, message: "Email sudah terdaftar pada akun lain." },
      { status: 409 }
    );
  }

  const passwordHash = await hashPassword(password);
  const created = await prisma.user.create({
    data: {
      name,
      email,
      phone,
      role,
      password: passwordHash,
      isActive: true,
    },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      role: true,
      isActive: true,
      createdAt: true,
    },
  });

  await writeDashboardAuditLog({
    actorUserId: guard.auth.user.id,
    entityType: "USER",
    entityId: created.id,
    action: "ADMIN_USER_CREATED",
    newValues: { email: created.email, role: created.role, isActive: true },
  });

  return NextResponse.json(
    {
      success: true,
      user: { ...created, createdAt: created.createdAt.toISOString() },
    },
    { status: 201 }
  );
}
