import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { writeAuthAuditLog } from "@/lib/auth/audit";
import { extractClientMeta, verifySameOrigin } from "@/lib/auth/csrf";
import {
  hashPassword,
  validatePasswordPolicy,
  verifyPassword,
} from "@/lib/auth/password";
import { requireApiAuth } from "@/lib/auth/rbac";
import {
  buildSessionCookieOptions,
  createSession,
  revokeAllUserSessions,
} from "@/lib/auth/session";

export async function POST(request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json(
      { success: false, message: "Permintaan lintas asal tidak diizinkan." },
      { status: 403 }
    );
  }

  const guard = await requireApiAuth();
  if (!guard.ok) return guard.response;

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { success: false, message: "Format permintaan tidak valid." },
      { status: 400 }
    );
  }

  const currentPassword =
    typeof body?.currentPassword === "string" ? body.currentPassword : "";
  const newPassword =
    typeof body?.newPassword === "string" ? body.newPassword : "";
  const confirmPassword =
    typeof body?.confirmPassword === "string" ? body.confirmPassword : "";

  if (!currentPassword) {
    return NextResponse.json(
      { success: false, message: "Kata sandi lama wajib diisi." },
      { status: 400 }
    );
  }

  const policyError = validatePasswordPolicy(newPassword);
  if (policyError) {
    return NextResponse.json(
      { success: false, message: policyError },
      { status: 400 }
    );
  }

  if (newPassword !== confirmPassword) {
    return NextResponse.json(
      { success: false, message: "Konfirmasi kata sandi baru tidak cocok." },
      { status: 400 }
    );
  }

  if (newPassword === currentPassword) {
    return NextResponse.json(
      {
        success: false,
        message: "Kata sandi baru tidak boleh sama dengan kata sandi lama.",
      },
      { status: 400 }
    );
  }

  const { user } = guard.auth;
  const { ipAddress, userAgent } = extractClientMeta(request);

  try {
    const dbUser = await prisma.user.findUnique({
      where: { id: user.id },
      select: { id: true, password: true, isActive: true },
    });

    if (!dbUser || !dbUser.isActive) {
      return NextResponse.json(
        { success: false, message: "Akun tidak aktif." },
        { status: 401 }
      );
    }

    const oldValid = await verifyPassword(currentPassword, dbUser.password);
    if (!oldValid) {
      return NextResponse.json(
        { success: false, message: "Kata sandi lama tidak sesuai." },
        { status: 400 }
      );
    }

    const nextHash = await hashPassword(newPassword);

    // Perbarui password & cabut seluruh sesi lama (termasuk rotasi sesi aktif saat ini)
    await prisma.user.update({
      where: { id: user.id },
      data: { password: nextHash },
    });
    const revokedCount = await revokeAllUserSessions(user.id);

    // Terbitkan sesi baru yang segar bagi perangkat saat ini
    const { rawToken, session: freshSession } = await createSession({
      userId: user.id,
      ipAddress,
      userAgent,
    });

    await writeAuthAuditLog({
      actorType: "USER",
      actorUserId: user.id,
      entityId: user.id,
      action: "AUTH_PASSWORD_CHANGED",
      newValues: { revokedSessions: revokedCount, rotatedSessionId: freshSession.id },
    });

    const response = NextResponse.json(
      {
        success: true,
        message:
          "Kata sandi berhasil diperbarui. Seluruh sesi perangkat lain telah diakhiri.",
      },
      { status: 200 }
    );

    const cookieOpts = buildSessionCookieOptions(freshSession.expiresAt);
    response.cookies.set(cookieOpts.name, rawToken, {
      httpOnly: cookieOpts.httpOnly,
      secure: cookieOpts.secure,
      sameSite: cookieOpts.sameSite,
      path: cookieOpts.path,
      expires: cookieOpts.expires,
    });

    return response;
  } catch (err) {
    console.error("[POST /api/auth/change-password]", err?.message || err);
    return NextResponse.json(
      { success: false, message: "Terjadi kesalahan saat mengganti kata sandi." },
      { status: 500 }
    );
  }
}
