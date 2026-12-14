import { OpenAPIHono, createRoute, z } from '@hono/zod-openapi';
import { isValidSourceId, SOURCE_IDS } from '../config/sources.js';
import { requireAdminAuth } from '../middleware/auth.js';
import { setNoStoreHeaders } from '../middleware/cache-headers.js';
import { ErrorResponseSchema } from '../schemas/api.js';
import { clearAllCache } from '../services/cache.js';
import { runScheduledSync, scrapeAndStoreSource } from '../services/orchestrator.js';
import { upsertStationsBatch } from '../stations/repository.js';
import { StationUpsertInputSchema } from '../stations/types.js';
import type { AppEnv } from '../types/index.js';

export const adminRoutes = new OpenAPIHono<AppEnv>();

adminRoutes.use('/admin/*', requireAdminAuth);

// ── POST /admin/cache/clear ───────────────────────────────────────────────────
const clearCacheRoute = createRoute({
  method: 'post',
  path: '/admin/cache/clear',
  tags: ['Admin'],
  summary: 'Clear all cached fuel and province entries (requires Bearer ADMIN_TOKEN)',
  responses: {
    200: {
      description: 'Cache cleared',
      content: {
        'application/json': {
          schema: z.object({
            success: z.literal(true),
            clearedCount: z.number().int(),
            clearedKeys: z.array(z.string()),
            timestamp: z.string(),
          }),
        },
      },
    },
    401: {
      description: 'Unauthorized',
      content: { 'application/json': { schema: ErrorResponseSchema } },
    },
  },
});

adminRoutes.openapi(clearCacheRoute, async (c) => {
  const clearedKeys = await clearAllCache(c.env.FUEL_CACHE);
  setNoStoreHeaders(c, 'BYPASS');

  return c.json(
    {
      success: true as const,
      clearedCount: clearedKeys.length,
      clearedKeys,
      timestamp: new Date().toISOString(),
    },
    200
  );
});

// ── POST /admin/scrape ────────────────────────────────────────────────────────
const triggerScrapeRoute = createRoute({
  method: 'post',
  path: '/admin/scrape',
  tags: ['Admin'],
  summary: 'Force scrape all sources or a single source (requires Bearer ADMIN_TOKEN)',
  request: {
    query: z.object({
      source: z.string().optional().openapi({ description: 'Optional single source ID to refresh' }),
    }),
  },
  responses: {
    200: {
      description: 'Scrape completed',
      content: {
        'application/json': {
          schema: z.object({
            success: z.literal(true),
            succeeded: z.array(z.string()),
            failed: z.array(z.object({ source: z.string(), error: z.string() })),
            durationMs: z.number().int(),
          }),
        },
      },
    },
    400: {
      description: 'Invalid source ID',
      content: { 'application/json': { schema: ErrorResponseSchema } },
    },
    401: {
      description: 'Unauthorized',
      content: { 'application/json': { schema: ErrorResponseSchema } },
    },
  },
});

adminRoutes.openapi(triggerScrapeRoute, async (c) => {
  setNoStoreHeaders(c, 'BYPASS');
  const requestedSource = c.req.valid('query').source?.toLowerCase().trim();

  if (requestedSource) {
    if (!isValidSourceId(requestedSource)) {
      return c.json(
        {
          success: false as const,
          error: {
            code: 'INVALID_SOURCE',
            message: `Invalid source "${requestedSource}".`,
            details: { availableSources: SOURCE_IDS },
          },
        },
        400
      );
    }

    const startedAt = Date.now();
    try {
      await scrapeAndStoreSource(requestedSource, c.env);
      return c.json(
        {
          success: true as const,
          succeeded: [requestedSource],
          failed: [],
          durationMs: Date.now() - startedAt,
        },
        200
      );
    } catch (err) {
      return c.json(
        {
          success: true as const,
          succeeded: [],
          failed: [
            {
              source: requestedSource,
              error: err instanceof Error ? err.message : String(err),
            },
          ],
          durationMs: Date.now() - startedAt,
        },
        200
      );
    }
  }

  const report = await runScheduledSync(c.env);
  return c.json(
    {
      success: true as const,
      succeeded: report.succeeded,
      failed: report.failed,
      durationMs: report.durationMs,
    },
    200
  );
});

// ── POST /admin/stations/sync ─────────────────────────────────────────────────
const syncStationsRoute = createRoute({
  method: 'post',
  path: '/admin/stations/sync',
  tags: ['Admin'],
  summary: 'Batch upsert validated fuel stations into D1 (requires Bearer ADMIN_TOKEN)',
  request: {
    body: {
      content: {
        'application/json': {
          schema: z.object({
            stations: z.array(StationUpsertInputSchema).min(1).max(200),
          }),
        },
      },
    },
  },
  responses: {
    200: {
      description: 'Stations batch upserted',
      content: {
        'application/json': {
          schema: z.object({
            success: z.literal(true),
            upsertedStations: z.number().int(),
            upsertedFuels: z.number().int(),
            skippedUnchanged: z.number().int(),
            timestamp: z.string(),
          }),
        },
      },
    },
    401: { description: 'Unauthorized', content: { 'application/json': { schema: ErrorResponseSchema } } },
    501: { description: 'Database not configured', content: { 'application/json': { schema: ErrorResponseSchema } } },
    503: { description: 'D1 write limit exceeded', content: { 'application/json': { schema: ErrorResponseSchema } } },
  },
});

adminRoutes.openapi(syncStationsRoute, async (c) => {
  setNoStoreHeaders(c, 'BYPASS');
  if (!c.env.DB) {
    return c.json(
      {
        success: false as const,
        error: { code: 'DATABASE_NOT_CONFIGURED', message: 'D1/SQLite database is not configured.' },
      },
      501
    );
  }
  const { stations } = c.req.valid('json');
  try {
    const result = await upsertStationsBatch(c.env.DB, stations);
    return c.json(
      {
        success: true as const,
        upsertedStations: result.upsertedStations,
        upsertedFuels: result.upsertedFuels,
        skippedUnchanged: result.skippedUnchanged,
        timestamp: new Date().toISOString(),
      },
      200
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (/limit|exceeded|quota|blocked/i.test(msg)) {
      return c.json(
        {
          success: false as const,
          error: { code: 'D1_WRITE_LIMIT_EXCEEDED', message: msg },
        },
        503
      );
    }
    throw err;
  }
});
