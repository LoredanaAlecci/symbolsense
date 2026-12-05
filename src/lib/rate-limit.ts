type RateLimitResult = { allowed: true } | { allowed: false; retryAfterSeconds: number };

interface RateLimitOptions {
  limit: number;
  windowMs: number;
  now?: () => number;
}

/**
 * Sliding-window limit per key (SPEC 5.4): at most `limit` requests in any
 * `windowMs`. Kept in server memory, like the cache.
 */
export function createRateLimiter({ limit, windowMs, now = Date.now }: RateLimitOptions) {
  const requests = new Map<string, number[]>();
  let lastSweep = now();

  // Forgets keys with no recent requests, so the map cannot grow forever.
  function sweep(time: number) {
    if (time - lastSweep < windowMs) return;
    lastSweep = time;
    for (const [key, times] of requests) {
      if (times.every((t) => time - t >= windowMs)) requests.delete(key);
    }
  }

  return function check(key: string): RateLimitResult {
    const time = now();
    sweep(time);
    const recent = (requests.get(key) ?? []).filter((t) => time - t < windowMs);
    if (recent.length >= limit) {
      requests.set(key, recent);
      return { allowed: false, retryAfterSeconds: Math.ceil((recent[0] + windowMs - time) / 1000) };
    }
    recent.push(time);
    requests.set(key, recent);
    return { allowed: true };
  };
}

/** The caller's IP as reported by the hosting proxy; one shared bucket if unknown. */
export function clientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || headers.get("x-real-ip")?.trim() || "unknown";
}
