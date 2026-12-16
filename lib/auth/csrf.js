const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeEmail(raw) {
  if (typeof raw !== "string") return "";
  return raw.trim().toLowerCase();
}

export function isValidEmail(email) {
  return typeof email === "string" && email.length <= 254 && EMAIL_REGEX.test(email);
}

export function extractClientMeta(request) {
  const forwarded = request.headers.get("x-forwarded-for");
  const realIp = request.headers.get("x-real-ip");
  const ipAddress = forwarded
    ? forwarded.split(",")[0].trim().slice(0, 64)
    : realIp
      ? realIp.trim().slice(0, 64)
      : null;

  const ua = request.headers.get("user-agent");
  const userAgent = ua ? ua.slice(0, 500) : null;

  return { ipAddress, userAgent };
}

/**
 * Perlindungan CSRF defense-in-depth untuk endpoint mutasi (POST/PUT/PATCH/DELETE)
 * di samping cookie HTTP-only SameSite=Lax.
 */
export function verifySameOrigin(request) {
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host");
  if (!host) return true;

  const origin = request.headers.get("origin");
  if (origin) {
    try {
      const originHost = new URL(origin).host;
      return originHost === host;
    } catch {
      return false;
    }
  }

  const referer = request.headers.get("referer");
  if (referer) {
    try {
      const refererHost = new URL(referer).host;
      return refererHost === host;
    } catch {
      return false;
    }
  }

  // Permintaan non-browser langsung (mis. server-to-server atau curl uji) tanpa Origin/Referer
  // tetap dilindungi karena browser selalu mengirim Origin/Referer pada cross-site POST.
  return true;
}
