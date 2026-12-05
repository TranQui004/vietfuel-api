import { OpenAPIHono, createRoute, z } from '@hono/zod-openapi';
import provincesData from '../config/provinces.json' with { type: 'json' };
import { SOURCES, SOURCE_IDS } from '../config/sources.js';
import { setCacheHeaders, setNoStoreHeaders } from '../middleware/cache-headers.js';
import {
  HealthResponseSchema,
  ProvincesResponseSchema,
  SourcesResponseSchema,
} from '../schemas/api.js';
import { getCacheStats } from '../services/cache.js';
import type { AppEnv, ProvinceInfo } from '../types/index.js';

const PROVINCES = provincesData as ProvinceInfo[];

export const metaRoutes = new OpenAPIHono<AppEnv>();

// ── GET /health ───────────────────────────────────────────────────────────────
const getHealthRoute = createRoute({
  method: 'get',
  path: '/health',
  tags: ['System'],
  summary: 'Check API health, cache population status, and active storage backends',
  responses: {
    200: {
      description: 'Health report',
      content: { 'application/json': { schema: HealthResponseSchema } },
    },
  },
});

metaRoutes.openapi(getHealthRoute, async (c) => {
  const kv = c.env.FUEL_CACHE;
  const entries = await Promise.all(
    SOURCE_IDS.map(async (id) => ({
      id,
      stats: await getCacheStats(kv, id),
    }))
  );

  let allHealthy = true;
  const sources: Record<
    string,
    {
      label: string;
      populated: boolean;
      scrapedAt: string | null;
      ttlRemainingSeconds: number | null;
      isStale: boolean;
    }
  > = {};

  for (const { id, stats } of entries) {
    if (!stats.hit) allHealthy = false;
    sources[id] = {
      label: SOURCES[id].label,
      populated: stats.hit,
      scrapedAt: stats.scrapedAt,
      ttlRemainingSeconds: stats.ttlRemaining,
      isStale: stats.isStale,
    };
  }

  setNoStoreHeaders(c, 'BYPASS');

  return c.json(
    {
      success: true as const,
      status: (allHealthy ? 'healthy' : 'degraded') as 'healthy' | 'degraded',
      version: '2.0.0',
      storage: {
        cacheType:
          c.env.STORAGE_CACHE_LABEL ??
          (kv ? 'Cloudflare KV Namespace (FUEL_CACHE)' : 'Not Configured'),
        dbType:
          c.env.STORAGE_DB_LABEL ??
          (c.env.DB ? 'Cloudflare D1 Database (vietfuel-history)' : 'Not Configured'),
      },
      sources,
      endpoints: {
        nationalSources: SOURCE_IDS,
        provinceCount: PROVINCES.length,
        apiVersion: '2.0.0',
        openapi: '/openapi.json',
      },
      timestamp: new Date().toISOString(),
    },
    200
  );
});

// ── GET /sources ──────────────────────────────────────────────────────────────
const getSourcesRoute = createRoute({
  method: 'get',
  path: '/sources',
  tags: ['Metadata'],
  summary: 'List all 12 supported Vietnam fuel distributors and their cache status',
  responses: {
    200: {
      description: 'List of distributor sources',
      content: { 'application/json': { schema: SourcesResponseSchema } },
    },
  },
});

metaRoutes.openapi(getSourcesRoute, async (c) => {
  const kv = c.env.FUEL_CACHE;

  const data = await Promise.all(
    SOURCE_IDS.map(async (id) => {
      const meta = SOURCES[id];
      const stats = await getCacheStats(kv, id);
      return {
        id,
        label: meta.label,
        shortCode: meta.shortCode,
        url: meta.url,
        isMirror: meta.isMirror,
        populated: stats.hit,
        scrapedAt: stats.scrapedAt,
        ttlRemainingSeconds: stats.ttlRemaining,
        isStale: stats.isStale,
      };
    })
  );

  setCacheHeaders(c, 300, 'HIT');

  return c.json(
    {
      success: true as const,
      status: 'ok' as const,
      meta: {
        total: data.length,
        populated: data.filter((item) => item.populated).length,
      },
      data,
    },
    200
  );
});

// ── GET /provinces ────────────────────────────────────────────────────────────
const getProvincesRoute = createRoute({
  method: 'get',
  path: '/provinces',
  tags: ['Metadata'],
  summary: 'List all 63 legacy Vietnamese provinces/cities (34 post-merger) with Region 1 / Region 2 pricing zones',
  request: {
    query: z.object({
      region: z.enum(['1', '2']).optional().openapi({ description: 'Filter by price zone (1 or 2)' }),
      q: z
        .string()
        .max(60)
        .optional()
        .openapi({ description: 'Search by province name or slug (case-insensitive)' }),
    }),
  },
  responses: {
    200: {
      description: 'List of provinces',
      content: { 'application/json': { schema: ProvincesResponseSchema } },
    },
  },
});

metaRoutes.openapi(getProvincesRoute, (c) => {
  const { region, q } = c.req.valid('query');
  let filtered = PROVINCES;
  const applied: string[] = [];

  if (region) {
    filtered = filtered.filter((p) => p.region === region);
    applied.push(`region=${region}`);
  }

  if (q && q.trim().length > 0) {
    const needle = q.trim().toLowerCase();
    filtered = filtered.filter(
      (p) => p.name.toLowerCase().includes(needle) || p.slug.includes(needle)
    );
    applied.push(`q=${q.trim()}`);
  }

  setCacheHeaders(c, 86400, 'HIT');

  return c.json(
    {
      success: true as const,
      status: 'ok' as const,
      meta: {
        total: filtered.length,
        region1Count: PROVINCES.filter((p) => p.region === '1').length,
        region2Count: PROVINCES.filter((p) => p.region === '2').length,
        filterApplied: applied.length > 0 ? applied.join('&') : null,
      },
      data: filtered,
    },
    200
  );
});
