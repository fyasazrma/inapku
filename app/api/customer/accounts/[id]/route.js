import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { assertResourceOwner, requireApiAuth } from "@/lib/auth/rbac";
import { sanitizeUser } from "@/lib/auth/session";

export async function GET(_request, context) {
  const guard = await requireApiAuth(["CUSTOMER"]);
  if (!guard.ok) return guard.response;

  const params = await context.params;
  const targetId = Number(params?.id);
  if (!Number.isInteger(targetId) || targetId <= 0) {
    return NextResponse.json(
      { success: false, message: "ID akun tidak valid." },
      { status: 400 }
    );
  }

  // Proteksi Anti-IDOR ketat: Customer tidak boleh mengakses data pengguna lain
  if (!assertResourceOwner(guard.auth.user, targetId)) {
    return NextResponse.json(
      {
        success: false,
        message: "Akses ditolak. Anda hanya dapat mengakses data akun milik Anda sendiri.",
      },
      { status: 403 }
    );
  }

  const record = await prisma.user.findUnique({
    where: { id: targetId },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      address: true,
      role: true,
      isActive: true,
    },
  });

  if (!record) {
    return NextResponse.json(
      { success: false, message: "Data akun tidak ditemukan." },
      { status: 404 }
    );
  }

  return NextResponse.json(
    { success: true, user: sanitizeUser(record) },
    { status: 200 }
  );
}
