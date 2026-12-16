import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { writeAuthAuditLog } from "@/lib/auth/audit";
import {
  extractClientMeta,
  isValidEmail,
  normalizeEmail,
  verifySameOrigin,
} from "@/lib/auth/csrf";
import { dummyVerifyPassword, verifyPassword } from "@/lib/auth/password";
import { checkRateLimit, resetRateLimitKey } from "@/lib/auth/rate-limit";
import { getRoleHomePath } from "@/lib/auth/rbac";
import {
  buildSessionCookieOptions,
  createSession,
  getRawSessionTokenFromCookies,
  revokeSessionByRawToken,
  sanitizeUser,
} from "@/lib/auth/session";
import { ALLOWED_ROLES } from "@/lib/auth/constants";

const GENERIC_AUTH_ERROR = "Email atau kata sandi tidak valid.";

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
  const password = typeof body?.password === "string" ? body.password : "";

  if (!isValidEmail(email) || password.length === 0 || password.length > 128) {
    return NextResponse.json(
      {
        success: false,
        message: "Email dan kata sandi wajib diisi dengan format yang benar.",
      },
      { status: 400 }
    );
  }

  const { ipAddress, userAgent } = extractClientMeta(request);
  const ipKey = `login:ip:${ipAddress || "unknown"}`;
  const accountKey = `login:acct:${ipAddress || "unknown"}:${email}`;

  const ipLimit = checkRateLimit(ipKey, { limit: 30, windowMs: 15 * 60 * 1000 });
  const acctLimit = checkRateLimit(accountKey, { limit: 10, windowMs: 15 * 60 * 1000 });
  if (!ipLimit.allowed || !acctLimit.allowed) {
    const retryAfter = Math.max(ipLimit.retryAfterSeconds, acctLimit.retryAfterSeconds);
    return NextResponse.json(
      {
        success: false,
        message: "Terlalu banyak percobaan login. Silakan coba lagi beberapa menit lagi.",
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
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        address: true,
        password: true,
        role: true,
        isActive: true,
      },
    });

    // Jangan bocorkan apakah email terdaftar atau nonaktif
    if (!user || !user.isActive || !ALLOWED_ROLES.includes(user.role)) {
      await dummyVerifyPassword(password);
      return NextResponse.json(
        { success: false, message: GENERIC_AUTH_ERROR },
        { status: 401 }
      );
    }

    const valid = await verifyPassword(password, user.password);
    if (!valid) {
      return NextResponse.json(
        { success: false, message: GENERIC_AUTH_ERROR },
        { status: 401 }
      );
    }

    // Anti session fixation: cabut sesi lama jika browser masih membawa cookie lama
    const existingRawToken = await getRawSessionTokenFromCookies();
    if (existingRawToken) {
      await revokeSessionByRawToken(existingRawToken);
    }

    const { rawToken, session } = await createSession({
      userId: user.id,
      ipAddress,
      userAgent,
    });

    resetRateLimitKey(accountKey);

    await writeAuthAuditLog({
      actorType: "USER",
      actorUserId: user.id,
      entityId: user.id,
      action: "AUTH_LOGIN",
      newValues: { sessionId: session.id, role: user.role },
    });

    const safeUser = sanitizeUser(user);
    const redirectTo = getRoleHomePath(user.role);

    const response = NextResponse.json(
      {
        success: true,
        user: safeUser,
        redirectTo,
      },
      { status: 200 }
    );

    const cookieOpts = buildSessionCookieOptions(session.expiresAt);
    response.cookies.set(cookieOpts.name, rawToken, {
      httpOnly: cookieOpts.httpOnly,
      secure: cookieOpts.secure,
      sameSite: cookieOpts.sameSite,
      path: cookieOpts.path,
      expires: cookieOpts.expires,
    });

    return response;
  } catch (err) {
    console.error("[POST /api/auth/login]", err?.message || err);
    return NextResponse.json(
      { success: false, message: "Terjadi kesalahan saat memproses login." },
      { status: 500 }
    );
  }
}
