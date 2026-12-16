import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { writeAuthAuditLog } from "@/lib/auth/audit";
import { RESET_TOKEN_DURATION_MS } from "@/lib/auth/constants";
import {
  extractClientMeta,
  isValidEmail,
  normalizeEmail,
  verifySameOrigin,
} from "@/lib/auth/csrf";
import { sendPasswordResetEmail } from "@/lib/auth/mailer";
import { checkRateLimit } from "@/lib/auth/rate-limit";
import { generateSecureToken, hashToken } from "@/lib/auth/token";

const GENERIC_RESET_RESPONSE =
  "Jika email terdaftar dan aktif, permintaan reset kata sandi telah diproses.";

export async function POST(request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json(
      { success: false, message: "Permintaan lintas asal tidak diizinkan." },
      { status: 403 }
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

  const email = normalizeEmail(body?.email);
  if (!isValidEmail(email)) {
    return NextResponse.json(
      { success: false, message: "Masukkan alamat email yang valid." },
      { status: 400 }
    );
  }

  const { ipAddress } = extractClientMeta(request);
  const ipLimit = checkRateLimit(`forgot:ip:${ipAddress || "unknown"}`, {
    limit: 10,
    windowMs: 15 * 60 * 1000,
  });
  const emailLimit = checkRateLimit(`forgot:email:${email}`, {
    limit: 5,
    windowMs: 15 * 60 * 1000,
  });

  if (!ipLimit.allowed || !emailLimit.allowed) {
    const retryAfter = Math.max(ipLimit.retryAfterSeconds, emailLimit.retryAfterSeconds);
    return NextResponse.json(
      {
        success: false,
        message: "Terlalu banyak permintaan reset kata sandi. Coba lagi nanti.",
      },
      {
        status: 429,
        headers: { "Retry-After": String(retryAfter) },
      }
    );
  }

  try {
    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true, name: true, email: true, isActive: true },
    });

    if (user && user.isActive) {
      const rawToken = generateSecureToken(32);
      const tokenHash = hashToken(rawToken);
      const now = new Date();
      const expiresAt = new Date(now.getTime() + RESET_TOKEN_DURATION_MS);

      await prisma.$transaction(async (tx) => {
        // Cabut token reset sebelumnya yang belum dipakai agar hanya 1 token aktif
        await tx.passwordResetToken.updateMany({
          where: {
            userId: user.id,
            usedAt: null,
            revokedAt: null,
          },
          data: { revokedAt: now },
        });

        await tx.passwordResetToken.create({
          data: {
            userId: user.id,
            tokenHash,
            expiresAt,
            requestedIp: ipAddress,
          },
        });
      });

      const baseUrl =
        process.env.NEXT_PUBLIC_APP_URL ||
        request.headers.get("origin") ||
        "http://localhost:3000";
      const resetUrl = `${baseUrl.replace(/\/$/, "")}/reset-password?token=${encodeURIComponent(
        rawToken
      )}`;

      const mailResult = await sendPasswordResetEmail({
        to: user.email,
        name: user.name,
        resetUrl,
        expiresMinutes: Math.round(RESET_TOKEN_DURATION_MS / 60000),
      });

      await writeAuthAuditLog({
        actorType: "USER",
        actorUserId: user.id,
        entityId: user.id,
        action: "AUTH_PASSWORD_RESET_REQUESTED",
        newValues: {
          emailSent: mailResult.sent,
          emailProviderConfigured: mailResult.configured,
          reason: mailResult.reason || null,
        },
      });
    }

    // Response publik selalu identik — TIDAK membocorkan eksistensi email & TIDAK mengirim token
    return NextResponse.json(
      {
        success: true,
        message: GENERIC_RESET_RESPONSE,
      },
      { status: 200 }
    );
  } catch (err) {
    console.error("[POST /api/auth/forgot-password]", err?.message || err);
    return NextResponse.json(
      { success: false, message: "Terjadi kesalahan saat memproses permintaan." },
      { status: 500 }
    );
  }
}
