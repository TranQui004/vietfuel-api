import type { Context, Next } from 'hono';
import type { AppEnv } from '../types/index.js';

const ALLOWED_CACHE_PARAMS = new Set([
  'region',
  'q',
  'fuel',
  'source',
  'province',
  'brand',
  'verifiedOnly',
  'from',
  'to',
  'limit',
  'offset',
]);

/**
 * Personal GPS queries (lat/lng/radiusKm) must NEVER be stored in or served from
 * the shared Cloudflare Edge Cache.
 */
export function shouldBypassEdgeCache(url: URL): boolean {
  const path = url.pathname;
  if (
    path.includes('/admin/') ||
    path.endsWith('/health') ||
    url.searchParams.get('refresh') === '1'
  ) {
    return true;
  }
  return (
    url.searchParams.has('lat') ||
    url.searchParams.has('lng') ||
    url.searchParams.has('radiusKm')
  );
}

/**
 * Builds a canonical cache key URL that strips arbitrary cache-busting query params
 * (e.g. ?_=12345 or ?rand=xyz) so abusers cannot bypass Cloudflare's Edge Cache.
 */
export function buildCanonicalCacheUrl(rawUrl: string): string {
  const url = new URL(rawUrl);
  const kept: Array<[string, string]> = [];
  for (const [k, v] of url.searchParams.entries()) {
    if (ALLOWED_CACHE_PARAMS.has(k) && v.trim().length > 0) {
      kept.push([k, v.trim()]);
    }
  }
  kept.sort(([a], [b]) => a.localeCompare(b));
  url.search = '';
  for (const [k, v] of kept) {
    url.searchParams.append(k, v);
  }
  return url.toString();
}

function getEdgeCache(): Cache | null {
  const globalCaches = globalThis as unknown as { caches?: { default?: Cache } };
  return globalCaches.caches?.default ?? null;
}

/**
 * Cloudflare Workers Edge Cache (caches.default) middleware for public GET endpoints.
 * Dramatically cuts KV reads & D1 queries on Cloudflare's Free Tier (0 KV/D1 ops on EDGE-HIT).
 * No-op on Node.js/Vitest where `caches.default` is not present.
 */
export async function edgeCacheMiddleware(c: Context<AppEnv>, next: Next) {
  if (c.req.method !== 'GET') return next();

  const reqUrl = new URL(c.req.url);
  if (shouldBypassEdgeCache(reqUrl)) {
    return next();
  }

  const cache = getEdgeCache();
  if (!cache) return next();

  const cacheKey = new Request(buildCanonicalCacheUrl(c.req.url), { method: 'GET' });
  const hit = await cache.match(cacheKey);
  if (hit) {
    const res = new Response(hit.body, hit);
    res.headers.set('X-Cache', 'EDGE-HIT');
    return res;
  }

  await next();

  const cc = c.res.headers.get('Cache-Control') ?? '';
  if (c.res.status === 200 && !cc.includes('no-store')) {
    const toStore = new Response(c.res.clone().body, c.res);
    // Strip per-client / per-request headers before storing in shared Edge Cache
    toStore.headers.delete('X-RateLimit-Limit');
    toStore.headers.delete('X-RateLimit-Remaining');
    toStore.headers.delete('X-RateLimit-Reset');
    toStore.headers.delete('X-Request-Id');
    // Ensure edge cache stores for at least 60s and at most what Cache-Control allows
    if (!cc.includes('max-age')) {
      toStore.headers.set('Cache-Control', 'public, max-age=300, stale-while-revalidate=60');
    }
    try {
      const execCtx = c.executionCtx;
      if (execCtx && typeof execCtx.waitUntil === 'function') {
        execCtx.waitUntil(cache.put(cacheKey, toStore));
      } else {
        await cache.put(cacheKey, toStore);
      }
    } catch {
      // ignore cache.put failures on non-Workers runtimes
    }
  }
}
