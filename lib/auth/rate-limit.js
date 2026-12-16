const globalStore = globalThis;

if (!globalStore.__inapkuRateLimitBuckets) {
  globalStore.__inapkuRateLimitBuckets = new Map();
}

const buckets = globalStore.__inapkuRateLimitBuckets;
const MAX_BUCKETS = 5000;

function cleanupExpired(now) {
  if (buckets.size < MAX_BUCKETS) return;
  for (const [key, entry] of buckets.entries()) {
    if (entry.resetAt <= now) {
      buckets.delete(key);
    }
  }
}

/**
 * Rate limiter in-memory untuk perlindungan brute-force pada endpoint autentikasi.
 * Catatan produksi: pada deployment multi-instance/serverless produksi, gunakan store
 * terdistribusi (mis. Redis) agar counter terbagi lintas instance.
 */
export function checkRateLimit(key, { limit = 10, windowMs = 15 * 60 * 1000 } = {}) {
  const now = Date.now();
  cleanupExpired(now);

  const current = buckets.get(key);
  if (!current || current.resetAt <= now) {
    const next = { count: 1, resetAt: now + windowMs };
    buckets.set(key, next);
    return {
      allowed: true,
      remaining: Math.max(0, limit - 1),
      retryAfterSeconds: Math.ceil(windowMs / 1000),
    };
  }

  if (current.count >= limit) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil((current.resetAt - now) / 1000)),
    };
  }

  current.count += 1;
  return {
    allowed: true,
    remaining: Math.max(0, limit - current.count),
    retryAfterSeconds: Math.max(1, Math.ceil((current.resetAt - now) / 1000)),
  };
}

export function resetRateLimitKey(key) {
  buckets.delete(key);
}
