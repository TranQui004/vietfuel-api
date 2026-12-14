import type { Context, Next } from 'hono';
import type { AppEnv } from '../types/index.js';

interface Bucket {
  count: number;
  resetAt: number;
}

const WINDOW_MS = 60_000;
const GENERAL_LIMIT = 60;
const HEAVY_LIMIT = 25;
const MAX_TRACKED_KEYS = 5_000;

const buckets = new Map<string, Bucket>();

function isHeavyEndpoint(path: string): boolean {
  return (
    path.includes('/history') ||
    path.includes('/fuel-prices/province/') ||
    path.includes('/stations')
  );
}

function getClientIp(c: Context<AppEnv>): string | null {
  const cfIp = c.req.header('CF-Connecting-IP')?.trim();
  if (cfIp) return cfIp;
  const xff = c.req.header('X-Forwarded-For')?.split(',')[0]?.trim();
  return xff || null;
}

/**
 * Zero-KV-write per-IP burst rate limiter (protects Cloudflare Free Tier KV/D1 quotas).
 * Complements Cloudflare Dashboard WAF Rate Limiting Rules (which block before Worker execution).
 */
export async function rateLimitMiddleware(c: Context<AppEnv>, next: Next) {
  if (c.req.method === 'OPTIONS') return next();

  const ip = getClientIp(c);
  if (!ip) return next();

  const heavy = isHeavyEndpoint(c.req.path);
  const limit = heavy ? HEAVY_LIMIT : GENERAL_LIMIT;
  const key = `${heavy ? 'h' : 'g'}:${ip}`;
  const now = Date.now();

  let bucket = buckets.get(key);
  if (!bucket || now >= bucket.resetAt) {
    if (buckets.size >= MAX_TRACKED_KEYS) {
      // Evict oldest entry to keep Worker memory strictly bounded
      const oldestKey = buckets.keys().next().value;
      if (oldestKey) buckets.delete(oldestKey);
    }
    bucket = { count: 0, resetAt: now + WINDOW_MS };
    buckets.set(key, bucket);
  }

  bucket.count += 1;
  const remaining = Math.max(0, limit - bucket.count);
  const resetEpochSec = Math.ceil(bucket.resetAt / 1000);

  if (bucket.count > limit) {
    const retryAfterSec = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));
    c.header('X-RateLimit-Limit', String(limit));
    c.header('X-RateLimit-Remaining', '0');
    c.header('X-RateLimit-Reset', String(resetEpochSec));
    c.header('Retry-After', String(retryAfterSec));
    c.header('Cache-Control', 'no-store');
    return c.json(
      {
        success: false,
        error: {
          code: 'RATE_LIMIT_EXCEEDED',
          message: `Rate limit exceeded (${limit} requests/minute). Please retry in ${retryAfterSec} seconds.`,
        },
      },
      429
    );
  }

  await next();

  c.res.headers.set('X-RateLimit-Limit', String(limit));
  c.res.headers.set('X-RateLimit-Remaining', String(remaining));
  c.res.headers.set('X-RateLimit-Reset', String(resetEpochSec));
}

export function resetRateLimiterForTests(): void {
  buckets.clear();
}
