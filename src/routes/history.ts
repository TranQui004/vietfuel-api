import { OpenAPIHono, createRoute, z } from '@hono/zod-openapi';
import { getFuelPriceHistory } from '../db/repository.js';
import { setCacheHeaders, setNoStoreHeaders } from '../middleware/cache-headers.js';
import { toISODate } from '../scrapers/utils.js';
import { ErrorResponseSchema, HistoryResponseSchema } from '../schemas/api.js';
import type { AppEnv } from '../types/index.js';

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const ValidIsoDateSchema = z
  .string()
  .regex(ISO_DATE_REGEX, 'Expected YYYY-MM-DD')
  .refine((v) => toISODate(v) === v, 'Invalid calendar date');

const HistoryQuerySchema = z.object({
  fuel: z.string().max(80).optional().openapi({ description: 'Filter by fuel name substring' }),
  source: z.string().max(40).optional().openapi({ description: 'Filter by distributor source ID' }),
  from: ValidIsoDateSchema.optional().openapi({ example: '2026-01-01' }),
  to: ValidIsoDateSchema.optional().openapi({ example: '2026-12-31' }),
  limit: z.coerce.number().int().min(1).max(500).default(100),
  offset: z.coerce.number().int().min(0).default(0),
});

export const historyRoutes = new OpenAPIHono<AppEnv>();

const getHistoryRoute = createRoute({
  method: 'get',
  path: '/history',
  tags: ['History'],
  summary: 'Query historical fuel prices with filtering and pagination',
  request: {
    query: HistoryQuerySchema,
  },
  responses: {
    200: {
      description: 'Historical fuel price records',
      content: { 'application/json': { schema: HistoryResponseSchema } },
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

historyRoutes.openapi(getHistoryRoute, async (c) => {
  const db = c.env.DB;
  if (!db) {
    setNoStoreHeaders(c, 'BYPASS');
    return c.json(
      {
        success: false as const,
        error: {
          code: 'DATABASE_NOT_CONFIGURED',
          message: 'History database (D1/SQLite) is not configured for this instance.',
        },
      },
      501
    );
  }

  const { fuel, source, from, to, limit, offset } = c.req.valid('query');
  if (from && to && from > to) {
    setNoStoreHeaders(c, 'BYPASS');
    return c.json(
      {
        success: false as const,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Query parameter "from" must be earlier than or equal to "to".',
        },
      },
      400
    );
  }
  const rows = await getFuelPriceHistory(db, {
    fuelName: fuel,
    source,
    from,
    to,
    limit,
    offset,
  });

  setCacheHeaders(c, 300, 'HIT');
  return c.json(
    {
      success: true as const,
      meta: {
        fuelName: fuel || 'all',
        source: source ?? null,
        from: from ?? null,
        to: to ?? null,
        limit,
        offset,
        count: rows.length,
      },
      data: rows,
    },
    200
  );
});

const getHistoryByFuelRoute = createRoute({
  method: 'get',
  path: '/history/{fuel_name}',
  tags: ['History'],
  summary: 'Query historical fuel prices filtered by fuel name path parameter',
  request: {
    params: z.object({
      fuel_name: z.string().min(1).max(80).openapi({
        param: { name: 'fuel_name', in: 'path' },
        example: 'RON 95',
      }),
    }),
    query: HistoryQuerySchema.omit({ fuel: true }),
  },
  responses: {
    200: {
      description: 'Historical fuel price records',
      content: { 'application/json': { schema: HistoryResponseSchema } },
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

historyRoutes.openapi(getHistoryByFuelRoute, async (c) => {
  const db = c.env.DB;
  if (!db) {
    setNoStoreHeaders(c, 'BYPASS');
    return c.json(
      {
        success: false as const,
        error: {
          code: 'DATABASE_NOT_CONFIGURED',
          message: 'History database (D1/SQLite) is not configured for this instance.',
        },
      },
      501
    );
  }

  const { fuel_name } = c.req.valid('param');
  const { source, from, to, limit, offset } = c.req.valid('query');
  if (from && to && from > to) {
    setNoStoreHeaders(c, 'BYPASS');
    return c.json(
      {
        success: false as const,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Query parameter "from" must be earlier than or equal to "to".',
        },
      },
      400
    );
  }

  let decodedFuel: string;
  try {
    decodedFuel = decodeURIComponent(fuel_name);
  } catch {
    setNoStoreHeaders(c, 'BYPASS');
    return c.json(
      {
        success: false as const,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Malformed URL encoding in fuel_name parameter.',
        },
      },
      400
    );
  }

  const rows = await getFuelPriceHistory(db, {
    fuelName: decodedFuel,
    source,
    from,
    to,
    limit,
    offset,
  });

  setCacheHeaders(c, 300, 'HIT');
  return c.json(
    {
      success: true as const,
      meta: {
        fuelName: decodedFuel,
        source: source ?? null,
        from: from ?? null,
        to: to ?? null,
        limit,
        offset,
        count: rows.length,
      },
      data: rows,
    },
    200
  );
});
