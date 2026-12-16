import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import {
  ALLOWED_ROLES,
  SESSION_COOKIE_NAME,
  SESSION_DURATION_MS,
} from "./constants";
import { generateSecureToken, hashToken } from "./token";

export function sanitizeUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    address: user.address,
    role: user.role,
    isActive: user.isActive,
  };
}

export function buildSessionCookieOptions(expiresAt) {
  return {
    name: SESSION_COOKIE_NAME,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  };
}

export function buildClearSessionCookieOptions() {
  return {
    name: SESSION_COOKIE_NAME,
    value: "",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: new Date(0),
    maxAge: 0,
  };
}

export async function createSession({ userId, ipAddress = null, userAgent = null }) {
  const rawToken = generateSecureToken(32);
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);

  const session = await prisma.session.create({
    data: {
      userId,
      tokenHash,
      expiresAt,
      ipAddress,
      userAgent,
    },
    select: {
      id: true,
      userId: true,
      expiresAt: true,
      createdAt: true,
    },
  });

  return { rawToken, session };
}

export async function validateSessionByRawToken(rawToken) {
  if (!rawToken || typeof rawToken !== "string") {
    return null;
  }

  const tokenHash = hashToken(rawToken);
  const now = new Date();

  const record = await prisma.session.findUnique({
    where: { tokenHash },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          address: true,
          role: true,
          isActive: true,
        },
      },
    },
  });

  if (!record) return null;
  if (record.revokedAt !== null) return null;
  if (record.expiresAt <= now) return null;
  if (!record.user || !record.user.isActive) return null;
  if (!ALLOWED_ROLES.includes(record.user.role)) return null;

  return {
    session: {
      id: record.id,
      userId: record.userId,
      expiresAt: record.expiresAt,
      createdAt: record.createdAt,
    },
    user: sanitizeUser(record.user),
  };
}

export async function getCurrentSession() {
  const cookieStore = await cookies();
  const cookie = cookieStore.get(SESSION_COOKIE_NAME);
  if (!cookie?.value) return null;
  return validateSessionByRawToken(cookie.value);
}

export async function getRawSessionTokenFromCookies() {
  const cookieStore = await cookies();
  return cookieStore.get(SESSION_COOKIE_NAME)?.value || null;
}

export async function revokeSessionByRawToken(rawToken) {
  if (!rawToken || typeof rawToken !== "string") {
    return { revoked: false, userId: null };
  }

  const tokenHash = hashToken(rawToken);
  const existing = await prisma.session.findUnique({
    where: { tokenHash },
    select: { id: true, userId: true, revokedAt: true },
  });

  if (!existing || existing.revokedAt !== null) {
    return { revoked: false, userId: existing?.userId ?? null };
  }

  await prisma.session.update({
    where: { id: existing.id },
    data: { revokedAt: new Date() },
  });

  return { revoked: true, userId: existing.userId };
}

export async function revokeAllUserSessions(userId, exceptSessionId = null) {
  const where = {
    userId,
    revokedAt: null,
  };
  if (exceptSessionId !== null) {
    where.id = { not: exceptSessionId };
  }

  const res = await prisma.session.updateMany({
    where,
    data: { revokedAt: new Date() },
  });
  return res.count;
}
