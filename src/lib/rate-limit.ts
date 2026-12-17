/**
 * Fixed-window rate limiter kept in server memory.
 * Good enough for one instance and for the demo; on Vercel each instance has
 * its own memory, so production would move this to Redis (e.g. Upstash).
 */
const hits = new Map<string, { count: number; resetAt: number }>();

export function rateLimit(key: string, max: number, windowMs: number, now = Date.now()) {
  const entry = hits.get(key);
  if (!entry || entry.resetAt <= now) {
    hits.set(key, { count: 1, resetAt: now + windowMs });
    if (hits.size > 10_000) for (const [k, v] of hits) if (v.resetAt <= now) hits.delete(k);
    return { ok: true, remaining: max - 1, retryAfterMs: 0 };
  }
  entry.count += 1;
  return entry.count > max
    ? { ok: false, remaining: 0, retryAfterMs: entry.resetAt - now }
    : { ok: true, remaining: max - entry.count, retryAfterMs: 0 };
}
