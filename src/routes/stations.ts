import { OpenAPIHono, createRoute, z } from '@hono/zod-openapi';
import { setCacheHeaders, setNoStoreHeaders } from '../middleware/cache-headers.js';
import { ErrorResponseSchema } from '../schemas/api.js';
import { getFuelPrices } from '../services/cache.js';
import {
  FUEL_CATALOG,
  getProvinceRegion,
  normalizeStationFuelLabel,
  REFERENCE_PRICE_DISCLAIMER,
} from '../stations/fuels.js';
import { getStationById, listFuelCatalogStats, queryStations } from '../stations/repository.js';
import { FuelCodeSchema, StationBrandSchema } from '../stations/types.js';
import type { AppEnv, SourceId } from '../types/index.js';

export const stationRoutes = new OpenAPIHono<AppEnv>();

const StationsQuerySchema = z.object({
  fuel: FuelCodeSchema.optional().openapi({ description: 'Filter by canonical fuel code (e.g. do-0001s-v, ron-95-v)' }),
  province: z.string().max(60).optional().openapi({ description: 'Filter by province slug (e.g. ha-noi, ho-chi-minh)' }),
  brand: StationBrandSchema.optional().openapi({ description: 'Filter by distributor brand' }),
  q: z.string().max(80).optional().openapi({ description: 'Search station name, address, or district' }),
  verifiedOnly: z.enum(['true', 'false', '1', '0']).optional().openapi({
    description: 'When true, only return stations where the fuel is officially verified at station level (excludes brand_default)',
  }),
  lat: z.coerce.number().min(-90).max(90).optional().openapi({ description: 'User latitude for nearby search (never cached/logged)' }),
  lng: z.coerce.number().min(-180).max(180).optional().openapi({ description: 'User longitude for nearby search (never cached/logged)' }),
  radiusKm: z.coerce.number().min(1).max(50).default(10).openapi({ description: 'Search radius in km (1-50, default 10)' }),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  offset: z.coerce.number().int().min(0).default(0),
});

// ── GET /fuels ────────────────────────────────────────────────────────────────
const listFuelsRoute = createRoute({
  method: 'get',
  path: '/fuels',
  tags: ['Stations'],
  summary: 'List normalized fuel products with verified vs brand-default station counts',
  responses: {
    200: {
      description: 'Fuel product catalog',
      content: {
        'application/json': {
          schema: z.object({
            success: z.literal(true),
            status: z.literal('ok'),
            data: z.array(z.record(z.string(), z.unknown())),
          }),
        },
      },
    },
  },
});

stationRoutes.openapi(listFuelsRoute, async (c) => {
  const stats = c.env.DB ? await listFuelCatalogStats(c.env.DB) : new Map();
  const data = FUEL_CATALOG.map((item) => {
    const s = stats.get(item.code) ?? { total: 0, official: 0, brandDefault: 0 };
    return {
      ...item,
      totalStations: s.total,
      officialStations: s.official,
      brandDefaultStations: s.brandDefault,
    };
  });

  setCacheHeaders(c, 300, 'HIT');
  return c.json({ success: true as const, status: 'ok' as const, data }, 200);
});

// ── GET /stations ─────────────────────────────────────────────────────────────
const listStationsRoute = createRoute({
  method: 'get',
  path: '/stations',
  tags: ['Stations'],
  summary: 'Search fuel stations by fuel product, province, brand, text query, or GPS coordinates',
  request: { query: StationsQuerySchema },
  responses: {
    200: {
      description: 'Paginated station list',
      content: {
        'application/json': {
          schema: z.object({
            success: z.literal(true),
            status: z.literal('ok'),
            meta: z.record(z.string(), z.unknown()),
            data: z.array(z.record(z.string(), z.unknown())),
          }),
        },
      },
    },
    400: {
      description: 'Invalid query parameters',
      content: { 'application/json': { schema: ErrorResponseSchema } },
    },
    501: {
      description: 'Database binding not configured',
      content: { 'application/json': { schema: ErrorResponseSchema } },
    },
  },
});

stationRoutes.openapi(listStationsRoute, async (c) => {
  const db = c.env.DB;
  if (!db) {
    setNoStoreHeaders(c, 'BYPASS');
    return c.json(
      {
        success: false as const,
        error: {
          code: 'DATABASE_NOT_CONFIGURED',
          message: 'Stations database (D1/SQLite) is not configured for this instance.',
        },
      },
      501
    );
  }

  const q = c.req.valid('query');
  const hasLat = typeof q.lat === 'number';
  const hasLng = typeof q.lng === 'number';
  if (hasLat !== hasLng) {
    setNoStoreHeaders(c, 'BYPASS');
    return c.json(
      {
        success: false as const,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Both "lat" and "lng" must be provided together for GPS lookup.',
        },
      },
      400
    );
  }

  const verifiedOnly = q.verifiedOnly === 'true' || q.verifiedOnly === '1';
  const result = await queryStations(db, {
    fuel: q.fuel,
    province: q.province?.trim().toLowerCase() || undefined,
    brand: q.brand,
    q: q.q?.trim() || undefined,
    verifiedOnly,
    lat: q.lat,
    lng: q.lng,
    radiusKm: q.radiusKm,
    limit: q.limit,
    offset: q.offset,
  });

  if (hasLat && hasLng) {
    setNoStoreHeaders(c, 'BYPASS');
    c.header('Cache-Control', 'private, no-store');
  } else {
    setCacheHeaders(c, 300, 'HIT');
  }

  return c.json(
    {
      success: true as const,
      status: 'ok' as const,
      meta: {
        total: result.total,
        limit: q.limit,
        offset: q.offset,
        verifiedOnly,
        gpsFiltered: hasLat && hasLng,
      },
      data: result.items,
    },
    200
  );
});

// ── GET /stations/:id ─────────────────────────────────────────────────────────
const getStationRoute = createRoute({
  method: 'get',
  path: '/stations/{id}',
  tags: ['Stations'],
  summary: 'Get station details, available fuels, and brand/zone reference retail prices',
  request: {
    params: z.object({
      id: z.string().min(3).max(120),
    }),
  },
  responses: {
    200: {
      description: 'Station details with reference prices',
      content: {
        'application/json': {
          schema: z.object({
            success: z.literal(true),
            status: z.literal('ok'),
            isReferenceOnly: z.literal(true),
            referencePriceDisclaimer: z.object({ vi: z.string(), en: z.string() }),
            data: z.record(z.string(), z.unknown()),
            referencePrices: z.record(z.string(), z.unknown()).nullable(),
          }),
        },
      },
    },
    400: {
      description: 'Invalid station ID',
      content: { 'application/json': { schema: ErrorResponseSchema } },
    },
    404: {
      description: 'Station not found',
      content: { 'application/json': { schema: ErrorResponseSchema } },
    },
    501: {
      description: 'Database binding not configured',
      content: { 'application/json': { schema: ErrorResponseSchema } },
    },
  },
});

stationRoutes.openapi(getStationRoute, async (c) => {
  const db = c.env.DB;
  if (!db) {
    setNoStoreHeaders(c, 'BYPASS');
    return c.json(
      {
        success: false as const,
        error: {
          code: 'DATABASE_NOT_CONFIGURED',
          message: 'Stations database (D1/SQLite) is not configured for this instance.',
        },
      },
      501
    );
  }

  const rawId = c.req.valid('param').id;
  let id = rawId;
  try {
    id = decodeURIComponent(rawId);
  } catch {
    setNoStoreHeaders(c, 'BYPASS');
    return c.json(
      {
        success: false as const,
        error: { code: 'VALIDATION_ERROR', message: 'Malformed station ID.' },
      },
      400
    );
  }

  const station = await getStationById(db, id);
  if (!station) {
    setNoStoreHeaders(c, 'BYPASS');
    return c.json(
      {
        success: false as const,
        error: { code: 'STATION_NOT_FOUND', message: `Station "${id}" not found.` },
      },
      404
    );
  }

  // Attach brand/zone reference retail prices from KV cache (explicitly marked as reference-only)
  let referencePrices: Record<string, unknown> | null = null;
  if (c.env.FUEL_CACHE) {
    const sourceId = station.brand as SourceId;
    const cached = await getFuelPrices(c.env.FUEL_CACHE, sourceId);
    if (cached && Array.isArray(cached.prices)) {
      const region = getProvinceRegion(station.provinceSlug);
      const stationCodes = new Set(station.fuels.map((f) => f.fuelCode));
      const matchedItems = cached.prices
        .map((p) => {
          const code = normalizeStationFuelLabel(p.name);
          const applicablePrice =
            p.price !== null ? p.price : region === '2' ? (p.region2 ?? p.region1) : (p.region1 ?? p.region2);
          return {
            fuelCode: code,
            name: p.name,
            region1: p.region1,
            region2: p.region2,
            price: p.price,
            applicableZonePrice: applicablePrice,
            unit: p.unit,
            matchesStationFuel: code ? stationCodes.has(code) : false,
          };
        })
        .filter((p) => p.matchesStationFuel || stationCodes.size === 0);

      referencePrices = {
        isReferenceOnly: true,
        brand: station.brand,
        region: region ?? '1',
        priceDate: cached.priceDate,
        sourceUrl: cached.source,
        items: matchedItems,
      };
    }
  }

  setCacheHeaders(c, 300, 'HIT');
  return c.json(
    {
      success: true as const,
      status: 'ok' as const,
      isReferenceOnly: true as const,
      referencePriceDisclaimer: REFERENCE_PRICE_DISCLAIMER,
      data: station,
      referencePrices,
    },
    200
  );
});
