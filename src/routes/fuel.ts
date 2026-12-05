import { OpenAPIHono, createRoute, z } from '@hono/zod-openapi';
import provincesData from '../config/provinces.json' with { type: 'json' };
import { DISCLAIMER, isValidSourceId, SOURCES, SOURCE_IDS } from '../config/sources.js';
import { isAdminAuthorized } from '../middleware/auth.js';
import { setCacheHeaders, setNoStoreHeaders } from '../middleware/cache-headers.js';
import { scrapeProvincePrice } from '../scrapers/index.js';
import { formatDateDisplay, normalizePriceDate } from '../scrapers/utils.js';
import {
  AggregatedPricesResponseSchema,
  ErrorResponseSchema,
  ProvincePricesResponseSchema,
  SourcePricesResponseSchema,
} from '../schemas/api.js';
import {
  buildAggregatedPrices,
  getReferencePriceDate,
  sortPrices,
} from '../services/aggregator.js';
import {
  CACHE_TTL_SECONDS,
  computeCacheStats,
  deleteFuelPrices,
  getFuelPrices,
  getProvincePrice,
  PROVINCE_TTL_SECONDS,
  STALE_MAX_AGE_MS,
  updateProvincePrice,
} from '../services/cache.js';
import { ensureSourcesPopulated, sanitizeScraperResult, scrapeAndStoreSource } from '../services/orchestrator.js';
import type { AppEnv, ProvinceInfo, ProvinceScraperResult } from '../types/index.js';

const PROVINCES = provincesData as ProvinceInfo[];
const pendingProvinceScrapes = new Map<string, Promise<ProvinceScraperResult>>();

function deduplicatedProvinceScrape(slug: string): Promise<ProvinceScraperResult> {
  const existing = pendingProvinceScrapes.get(slug);
  if (existing) return existing;
  const promise = (async () => {
    try {
      return sanitizeScraperResult(await scrapeProvincePrice(slug)) as ProvinceScraperResult;
    } finally {
      pendingProvinceScrapes.delete(slug);
    }
  })();
  pendingProvinceScrapes.set(slug, promise);
  return promise;
}

export const fuelRoutes = new OpenAPIHono<AppEnv>();

// ── GET /fuel-prices ──────────────────────────────────────────────────────────
const getAggregatedPricesRoute = createRoute({
  method: 'get',
  path: '/fuel-prices',
  tags: ['Fuel Prices'],
  summary: 'Get aggregated Vietnam retail fuel prices across all 12 distributors',
  responses: {
    200: {
      description: 'Aggregated retail fuel prices grouped by normalized product name',
      content: { 'application/json': { schema: AggregatedPricesResponseSchema } },
    },
    503: {
      description: 'Upstream data temporarily unavailable',
      content: { 'application/json': { schema: ErrorResponseSchema } },
    },
  },
});

fuelRoutes.openapi(getAggregatedPricesRoute, async (c) => {
  const kv = c.env.FUEL_CACHE;

  // Populate any missing or stale sources on-demand via deduplicated orchestrator
  await ensureSourcesPopulated(c.env, { includeStale: true });

  const aggregated = await buildAggregatedPrices(kv);
  if (!aggregated) {
    setNoStoreHeaders(c, 'MISS');
    c.header('Retry-After', '30');
    return c.json(
      {
        success: false as const,
        error: {
          code: 'SERVICE_UNAVAILABLE',
          message: 'Fuel price data is currently unavailable. Please retry shortly.',
        },
      },
      503
    );
  }

  setCacheHeaders(
    c,
    Math.min(aggregated.ttlRemaining, CACHE_TTL_SECONDS),
    aggregated.isStale ? 'STALE' : aggregated.cacheHit ? 'HIT' : 'MISS'
  );

  return c.json(
    {
      success: true as const,
      status: 'ok' as const,
      disclaimer: DISCLAIMER,
      meta: {
        primarySourceId: aggregated.primarySourceId,
        primarySource: SOURCES[aggregated.primarySourceId].label,
        primarySourceUrl: null,
        dataSources: aggregated.dataSources,
        sourceCount: aggregated.sourceCount,
        scrapedAt: aggregated.scrapedAt,
        priceDate: aggregated.priceDate,
        priceDateDisplay: aggregated.priceDateDisplay,
        cacheHit: aggregated.cacheHit,
        cacheTtlRemainingSeconds: aggregated.ttlRemaining,
        isStale: aggregated.isStale,
        totalItems: aggregated.prices.length,
      },
      data: aggregated.prices,
    },
    200
  );
});

// ── GET /fuel-prices/province/{slug} ──────────────────────────────────────────
// Registered BEFORE /fuel-prices/{source} to prevent path collision.
const getProvincePricesRoute = createRoute({
  method: 'get',
  path: '/fuel-prices/province/{slug}',
  tags: ['Fuel Prices'],
  summary: 'Get retail fuel prices for a specific Vietnamese province/city (63 legacy units / 34 post-merger)',
  request: {
    params: z.object({
      slug: z.string().min(1).openapi({ param: { name: 'slug', in: 'path' }, example: 'ha-noi' }),
    }),
  },
  responses: {
    200: {
      description: 'Province fuel prices with Region 1 / Region 2 classification',
      content: { 'application/json': { schema: ProvincePricesResponseSchema } },
    },
    404: {
      description: 'Province slug not found',
      content: { 'application/json': { schema: ErrorResponseSchema } },
    },
    502: {
      description: 'Failed to fetch upstream province prices',
      content: { 'application/json': { schema: ErrorResponseSchema } },
    },
  },
});

fuelRoutes.openapi(getProvincePricesRoute, async (c) => {
  const kv = c.env.FUEL_CACHE;
  const slug = c.req.valid('param').slug.toLowerCase().trim();
  const province = PROVINCES.find((p) => p.slug === slug);

  if (!province) {
    setNoStoreHeaders(c, 'BYPASS');
    return c.json(
      {
        success: false as const,
        error: {
          code: 'PROVINCE_NOT_FOUND',
          message: `Province "${slug}" not found. Check GET /api/v1/provinces for valid slugs.`,
        },
      },
      404
    );
  }

  const cached = await getProvincePrice(kv, slug);
  const stats = computeCacheStats(cached?.scrapedAt, PROVINCE_TTL_SECONDS);

  if (cached && !stats.isStale) {
    const sorted = sortPrices(cached.prices);
    const ttl = stats.ttlRemaining ?? PROVINCE_TTL_SECONDS;
    const priceDate = normalizePriceDate(cached.priceDate);

    setCacheHeaders(c, ttl, 'HIT');
    return c.json(
      {
        success: true as const,
        status: 'ok' as const,
        disclaimer: DISCLAIMER,
        meta: {
          province: province.name,
          slug,
          region: province.region,
          source: 'GiaXangHomNay',
          sourceUrl: `https://giaxanghomnay.com/tinh-tp/${slug}`,
          scrapedAt: cached.scrapedAt,
          priceDate,
          priceDateDisplay: formatDateDisplay(priceDate),
          cacheHit: true,
          cacheTtlRemainingSeconds: ttl,
          totalItems: sorted.length,
        },
        data: sorted,
      },
      200
    );
  }

  try {
    const fresh = await deduplicatedProvinceScrape(slug);
    await updateProvincePrice(kv, slug, fresh);
    const sorted = sortPrices(fresh.prices);
    const priceDate = normalizePriceDate(fresh.priceDate);

    setCacheHeaders(c, PROVINCE_TTL_SECONDS, 'MISS');
    return c.json(
      {
        success: true as const,
        status: 'ok' as const,
        disclaimer: DISCLAIMER,
        meta: {
          province: fresh.provinceName || province.name,
          slug,
          region: fresh.region || province.region,
          source: 'GiaXangHomNay',
          sourceUrl: `https://giaxanghomnay.com/tinh-tp/${slug}`,
          scrapedAt: fresh.scrapedAt,
          priceDate,
          priceDateDisplay: formatDateDisplay(priceDate),
          cacheHit: false,
          cacheTtlRemainingSeconds: PROVINCE_TTL_SECONDS,
          totalItems: sorted.length,
        },
        data: sorted,
      },
      200
    );
  } catch {
    if (cached) {
      const sorted = sortPrices(cached.prices);
      const priceDate = normalizePriceDate(cached.priceDate);
      setCacheHeaders(c, 300, 'STALE');
      return c.json(
        {
          success: true as const,
          status: 'ok' as const,
          disclaimer: DISCLAIMER,
          meta: {
            province: province.name,
            slug,
            region: province.region,
            source: 'GiaXangHomNay',
            sourceUrl: `https://giaxanghomnay.com/tinh-tp/${slug}`,
            scrapedAt: cached.scrapedAt,
            priceDate,
            priceDateDisplay: formatDateDisplay(priceDate),
            cacheHit: true,
            cacheTtlRemainingSeconds: 0,
            totalItems: sorted.length,
          },
          data: sorted,
        },
        200
      );
    }

    setNoStoreHeaders(c, 'MISS');
    return c.json(
      {
        success: false as const,
        error: {
          code: 'UPSTREAM_SCRAPE_ERROR',
          message: `Failed to fetch upstream prices for province "${slug}".`,
        },
      },
      502
    );
  }
});

// ── GET /fuel-prices/{source} ─────────────────────────────────────────────────
const getSourcePricesRoute = createRoute({
  method: 'get',
  path: '/fuel-prices/{source}',
  tags: ['Fuel Prices'],
  summary: 'Get retail fuel prices from a single distributor source',
  request: {
    params: z.object({
      source: z.string().min(1).openapi({ param: { name: 'source', in: 'path' }, example: 'petrolimex' }),
    }),
    query: z.object({
      refresh: z
        .enum(['0', '1'])
        .optional()
        .openapi({ description: 'Set to 1 with valid Bearer ADMIN_TOKEN to force cache refresh' }),
    }),
  },
  responses: {
    200: {
      description: 'Fuel prices from the specified distributor',
      content: { 'application/json': { schema: SourcePricesResponseSchema } },
    },
    400: {
      description: 'Invalid source identifier',
      content: { 'application/json': { schema: ErrorResponseSchema } },
    },
    401: {
      description: 'Unauthorized force refresh attempt',
      content: { 'application/json': { schema: ErrorResponseSchema } },
    },
    503: {
      description: 'Source temporarily unavailable',
      content: { 'application/json': { schema: ErrorResponseSchema } },
    },
  },
});

fuelRoutes.openapi(getSourcePricesRoute, async (c) => {
  const kv = c.env.FUEL_CACHE;
  const rawSource = c.req.valid('param').source.toLowerCase().trim();
  const forceRefresh = c.req.valid('query').refresh === '1';

  if (!isValidSourceId(rawSource)) {
    setNoStoreHeaders(c, 'BYPASS');
    return c.json(
      {
        success: false as const,
        error: {
          code: 'INVALID_SOURCE',
          message: `Invalid source "${rawSource}".`,
          details: { availableSources: SOURCE_IDS },
        },
      },
      400
    );
  }

  if (forceRefresh && !isAdminAuthorized(c)) {
    setNoStoreHeaders(c, 'BYPASS');
    c.header('WWW-Authenticate', 'Bearer');
    return c.json(
      {
        success: false as const,
        error: {
          code: 'UNAUTHORIZED',
          message: 'Query parameter refresh=1 requires valid Bearer ADMIN_TOKEN.',
        },
      },
      401
    );
  }

  if (forceRefresh) {
    await deleteFuelPrices(kv, rawSource);
  }

  let data = await getFuelPrices(kv, rawSource);
  let stats = computeCacheStats(data?.scrapedAt, CACHE_TTL_SECONDS);
  let cacheStatus: 'HIT' | 'MISS' | 'STALE' = 'HIT';

  if (!data || stats.isStale || forceRefresh) {
    try {
      data = await scrapeAndStoreSource(rawSource, c.env);
      stats = computeCacheStats(data.scrapedAt, CACHE_TTL_SECONDS);
      cacheStatus = 'MISS';
    } catch {
      const ageMs = stats.scrapedAt
        ? Date.now() - Date.parse(stats.scrapedAt)
        : Number.POSITIVE_INFINITY;

      if (!data || ageMs > STALE_MAX_AGE_MS) {
        setNoStoreHeaders(c, 'MISS');
        c.header('Retry-After', '30');
        return c.json(
          {
            success: false as const,
            error: {
              code: 'SOURCE_UNAVAILABLE',
              message: `Data source "${SOURCES[rawSource].label}" is temporarily unavailable.`,
            },
          },
          503
        );
      }
      cacheStatus = 'STALE';
    }
  }

  if (!data || data.prices.length === 0) {
    setNoStoreHeaders(c, 'MISS');
    c.header('Retry-After', '30');
    return c.json(
      {
        success: false as const,
        error: {
          code: 'SOURCE_UNAVAILABLE',
          message: `Data source "${SOURCES[rawSource].label}" has no data.`,
        },
      },
      503
    );
  }

  const sorted = sortPrices(data.prices);
  const ttl = stats.ttlRemaining ?? CACHE_TTL_SECONDS;
  setCacheHeaders(c, Math.min(ttl, CACHE_TTL_SECONDS), cacheStatus);

  const sourceDate = normalizePriceDate(data.priceDate);
  const shouldFallbackToReference = !sourceDate && ['mipec', 'pvoil', 'petrotimes', 'luatvietnam'].includes(rawSource);
  const referenceDate = shouldFallbackToReference ? await getReferencePriceDate(kv) : null;
  const effectiveDate = sourceDate ?? referenceDate;

  const priceDateSource =
    data.priceDateSource ??
    (sourceDate ? 'source' : referenceDate ? 'petrolimex-reference-fallback' : null);

  return c.json(
    {
      success: true as const,
      status: 'ok' as const,
      disclaimer: DISCLAIMER,
      meta: {
        sourceId: rawSource,
        source: SOURCES[rawSource].label,
        sourceUrl: SOURCES[rawSource].url,
        scrapedAt: data.scrapedAt,
        priceDate: effectiveDate,
        priceDateDisplay: formatDateDisplay(effectiveDate),
        priceDateSource,
        priceAnnouncedAt: data.priceAnnouncedAt ?? null,
        blockedByProtection: Boolean(data.blockedByProtection),
        cacheHit: cacheStatus === 'HIT',
        cacheTtlRemainingSeconds: stats.ttlRemaining,
        isStale: stats.isStale,
        totalItems: sorted.length,
      },
      data: sorted,
    },
    200
  );
});
