import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { writeAuthAuditLog } from "@/lib/auth/audit";
import { extractClientMeta, verifySameOrigin } from "@/lib/auth/csrf";
import { hashPassword, validatePasswordPolicy } from "@/lib/auth/password";
import { checkRateLimit } from "@/lib/auth/rate-limit";
import { hashToken } from "@/lib/auth/token";

const INVALID_TOKEN_MESSAGE =
  "Token reset kata sandi tidak valid, sudah digunakan, atau telah kedaluwarsa.";

export async function POST(request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json(
      { success: false, message: "Permintaan lintas asal tidak diizinkan." },
      { status: 403 }
    );
  }

  const { ipAddress } = extractClientMeta(request);
  const ipLimit = checkRateLimit(`reset:ip:${ipAddress || "unknown"}`, {
    limit: 15,
    windowMs: 15 * 60 * 1000,
  });
  if (!ipLimit.allowed) {
    return NextResponse.json(
      { success: false, message: "Terlalu banyak percobaan reset kata sandi." },
      {
        status: 429,
        headers: { "Retry-After": String(ipLimit.retryAfterSeconds) },
      }
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { success: false, message: "Format permintaan tidak valid." },
      { status: 400 }
    );
  }

  const rawToken = typeof body?.token === "string" ? body.token.trim() : "";
  const newPassword =
    typeof body?.newPassword === "string" ? body.newPassword : "";
  const confirmPassword =
    typeof body?.confirmPassword === "string" ? body.confirmPassword : "";

  if (!rawToken || rawToken.length < 16 || rawToken.length > 256) {
    return NextResponse.json(
      { success: false, message: INVALID_TOKEN_MESSAGE },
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

  try {
    const tokenHash = hashToken(rawToken);
    const nextPasswordHash = await hashPassword(newPassword);
    const now = new Date();

    const result = await prisma.$transaction(async (tx) => {
      const tokenRow = await tx.passwordResetToken.findUnique({
        where: { tokenHash },
        include: {
          user: {
            select: { id: true, isActive: true },
          },
        },
      });

      if (
        !tokenRow ||
        tokenRow.usedAt !== null ||
        tokenRow.revokedAt !== null ||
        tokenRow.expiresAt <= now ||
        !tokenRow.user ||
        !tokenRow.user.isActive
      ) {
        return { ok: false };
      }

      // Update kondisional atomik agar token benar-benar sekali pakai (anti race condition)
      const claimed = await tx.passwordResetToken.updateMany({
        where: {
          id: tokenRow.id,
          usedAt: null,
          revokedAt: null,
          expiresAt: { gt: now },
        },
        data: { usedAt: now },
      });

      if (claimed.count !== 1) {
        return { ok: false };
      }

      await tx.user.update({
        where: { id: tokenRow.user.id },
        data: { password: nextPasswordHash },
      });

      // Cabut seluruh sesi aktif pengguna agar sesi lama tidak lagi berlaku
      const revokedSessions = await tx.session.updateMany({
        where: {
          userId: tokenRow.user.id,
          revokedAt: null,
        },
        data: { revokedAt: now },
      });

      return {
        ok: true,
        userId: tokenRow.user.id,
        revokedSessions: revokedSessions.count,
      };
    });

    if (!result.ok) {
      return NextResponse.json(
        { success: false, message: INVALID_TOKEN_MESSAGE },
        { status: 400 }
      );
    }

    await writeAuthAuditLog({
      actorType: "USER",
      actorUserId: result.userId,
      entityId: result.userId,
      action: "AUTH_PASSWORD_RESET_COMPLETED",
      newValues: { revokedSessions: result.revokedSessions },
    });

    return NextResponse.json(
      {
        success: true,
        message:
          "Kata sandi berhasil diperbarui. Silakan login menggunakan kata sandi baru Anda.",
      },
      { status: 200 }
    );
  } catch (err) {
    console.error("[POST /api/auth/reset-password]", err?.message || err);
    return NextResponse.json(
      { success: false, message: "Terjadi kesalahan saat mereset kata sandi." },
      { status: 500 }
    );
  }
}
