import { NextResponse } from "next/server";
import { writeAuthAuditLog } from "@/lib/auth/audit";
import { verifySameOrigin } from "@/lib/auth/csrf";
import {
  buildClearSessionCookieOptions,
  getRawSessionTokenFromCookies,
  revokeSessionByRawToken,
} from "@/lib/auth/session";

export async function POST(request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json(
      { success: false, message: "Permintaan lintas asal tidak diizinkan." },
      { status: 403 }
    );
  }

  try {
    const rawToken = await getRawSessionTokenFromCookies();
    if (rawToken) {
      const { revoked, userId } = await revokeSessionByRawToken(rawToken);
      if (revoked && userId) {
        await writeAuthAuditLog({
          actorType: "USER",
          actorUserId: userId,
          entityId: userId,
          action: "AUTH_LOGOUT",
        });
      }
    }
  } catch (err) {
    // Logout tetap aman dan menghapus cookie meskipun sesi sudah tidak berlaku
    console.error("[POST /api/auth/logout]", err?.message || err);
  }

  const response = NextResponse.json(
    { success: true, message: "Berhasil keluar dari akun." },
    { status: 200 }
  );
  const clearOpts = buildClearSessionCookieOptions();
  response.cookies.set(clearOpts.name, "", {
    httpOnly: clearOpts.httpOnly,
    secure: clearOpts.secure,
    sameSite: clearOpts.sameSite,
    path: clearOpts.path,
    expires: clearOpts.expires,
    maxAge: clearOpts.maxAge,
  });

  return response;
}
