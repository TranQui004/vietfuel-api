import type { Context } from 'hono';

export type CacheStatus = 'HIT' | 'MISS' | 'STALE' | 'BYPASS';

export function setCacheHeaders(
  c: Context,
  ttlSeconds = 3600,
  cacheStatus: CacheStatus = 'HIT'
): void {
  const safeTtl = Math.max(0, Math.min(Math.trunc(ttlSeconds), 86400));
  c.header('Cache-Control', `public, max-age=${safeTtl}, stale-while-revalidate=60`);
  c.header('Vary', 'Accept-Encoding');
  c.header('X-Cache', cacheStatus);
}

export function setNoStoreHeaders(c: Context, cacheStatus: CacheStatus = 'BYPASS'): void {
  c.header('Cache-Control', 'no-store');
  c.header('X-Cache', cacheStatus);
}
