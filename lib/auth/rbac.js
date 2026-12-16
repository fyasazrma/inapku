import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { ALLOWED_ROLES, ROLE_HOME_PATH } from "./constants";
import { getCurrentSession } from "./session";

export function getRoleHomePath(role) {
  if (role && Object.prototype.hasOwnProperty.call(ROLE_HOME_PATH, role)) {
    return ROLE_HOME_PATH[role];
  }
  return "/login";
}

export function hasRole(user, allowedRoles) {
  if (!user || !ALLOWED_ROLES.includes(user.role)) return false;
  if (!allowedRoles || allowedRoles.length === 0) return true;
  return allowedRoles.includes(user.role);
}

/**
 * Validasi autentikasi & RBAC sisi server untuk halaman App Router (Server Components).
 * - Belum login: redirect ke `/login`.
 * - Role tidak sesuai: mengembalikan `{ allowed: false, auth }` agar halaman menampilkan
 *   status penolakan akses (403 Forbidden UI) yang eksplisit.
 */
export async function requirePageAuth(allowedRoles = null, currentPath = null) {
  const auth = await getCurrentSession();
  if (!auth) {
    const nextParam =
      currentPath && currentPath.startsWith("/") && !currentPath.startsWith("//")
        ? `?next=${encodeURIComponent(currentPath)}`
        : "";
    redirect(`/login${nextParam}`);
  }

  if (allowedRoles && !hasRole(auth.user, allowedRoles)) {
    return { allowed: false, auth };
  }

  return { allowed: true, auth };
}

/**
 * Validasi autentikasi & RBAC sisi server untuk Next.js Route Handlers (`app/api/*`).
 */
export async function requireApiAuth(allowedRoles = null) {
  const auth = await getCurrentSession();
  if (!auth) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          success: false,
          message: "Sesi tidak ditemukan atau sudah berakhir. Silakan login kembali.",
        },
        { status: 401 }
      ),
    };
  }

  if (allowedRoles && !hasRole(auth.user, allowedRoles)) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          success: false,
          message: "Anda tidak memiliki izin untuk mengakses sumber daya ini.",
        },
        { status: 403 }
      ),
    };
  }

  return { ok: true, auth };
}

/**
 * Proteksi anti-IDOR: memastikan pengguna hanya mengakses data miliknya sendiri
 * (kecuali role istimewa yang secara eksplisit diizinkan oleh caller).
 */
export function assertResourceOwner(user, ownerUserId, bypassRoles = []) {
  if (!user) return false;
  if (bypassRoles.includes(user.role)) return true;
  return Number(user.id) === Number(ownerUserId);
}
