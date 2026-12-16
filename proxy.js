import { NextResponse } from "next/server";
import { SESSION_COOKIE_NAME } from "@/lib/auth/constants";

/**
 * Gerbang awal sisi server (Next.js 16 Proxy) untuk route terproteksi.
 * - Mengembalikan HTTP 307 redirect langsung ke `/login?next=...` bila cookie sesi tidak ada
 *   sebelum shell HTML dirender.
 * - Validasi sesi database (hash, expiry, revoked, isActive) dan RBAC role tetap ditegakkan
 *   secara otoritatif pada Server Components (`requirePageAuth`) dan Route Handlers (`requireApiAuth`).
 */
export function proxy(request) {
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!token) {
    const loginUrl = new URL("/login", request.url);
    const { pathname, search } = request.nextUrl;
    loginUrl.searchParams.set("next", `${pathname}${search}`);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/customer/:path*",
    "/receptionist/:path*",
    "/admin/:path*",
    "/change-password",
  ],
};
