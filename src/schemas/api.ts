import { z } from '@hono/zod-openapi';

export const DisclaimerSchema = z
  .object({
    vi: z.string(),
    en: z.string(),
  })
  .openapi('Disclaimer');

export const ErrorResponseSchema = z
  .object({
    success: z.literal(false),
    error: z.object({
      code: z.string(),
      message: z.string(),
      details: z.unknown().optional(),
    }),
  })
  .openapi('ErrorResponse');

export const FuelPriceItemSchema = z
  .object({
    name: z.string().openapi({ example: 'Xăng RON 95-III' }),
    region1: z.number().nullable().openapi({ example: 20540 }),
    region2: z.number().nullable().openapi({ example: 20950 }),
    price: z.number().nullable().openapi({ example: null }),
    unit: z.string().openapi({ example: 'VND/lít' }),
  })
  .openapi('FuelPriceItem');

export const AggregatedSourcePriceSchema = z.object({
  source: z.string().openapi({ example: 'petrolimex' }),
  region1: z.number().nullable(),
  region2: z.number().nullable(),
  price: z.number().nullable(),
});

export const AggregatedFuelItemSchema = z
  .object({
    name: z.string().openapi({ example: 'Xăng RON 95-III' }),
    unit: z.string().openapi({ example: 'VND/lít' }),
    region1: z.number().nullable().openapi({ example: 20540 }),
    region2: z.number().nullable().openapi({ example: 20950 }),
    sources: z.array(AggregatedSourcePriceSchema),
  })
  .openapi('AggregatedFuelItem');

export const AggregatedPricesResponseSchema = z
  .object({
    success: z.literal(true),
    status: z.literal('ok'),
    disclaimer: DisclaimerSchema,
    meta: z.object({
      primarySourceId: z.string(),
      primarySource: z.string(),
      primarySourceUrl: z.string().nullable(),
      dataSources: z.array(z.string()),
      sourceCount: z.number().int(),
      scrapedAt: z.string(),
      priceDate: z.string().nullable(),
      priceDateDisplay: z.string().nullable(),
      cacheHit: z.boolean(),
      cacheTtlRemainingSeconds: z.number().int(),
      isStale: z.boolean(),
      totalItems: z.number().int(),
    }),
    data: z.array(AggregatedFuelItemSchema),
  })
  .openapi('AggregatedPricesResponse');

export const SourcePricesResponseSchema = z
  .object({
    success: z.literal(true),
    status: z.literal('ok'),
    disclaimer: DisclaimerSchema,
    meta: z.object({
      sourceId: z.string(),
      source: z.string(),
      sourceUrl: z.string().nullable(),
      scrapedAt: z.string(),
      priceDate: z.string().nullable(),
      priceDateDisplay: z.string().nullable(),
      priceDateSource: z.string().nullable(),
      priceAnnouncedAt: z.string().nullable(),
      blockedByProtection: z.boolean(),
      cacheHit: z.boolean(),
      cacheTtlRemainingSeconds: z.number().int().nullable(),
      isStale: z.boolean(),
      totalItems: z.number().int(),
    }),
    data: z.array(FuelPriceItemSchema),
  })
  .openapi('SourcePricesResponse');

export const ProvincePricesResponseSchema = z
  .object({
    success: z.literal(true),
    status: z.literal('ok'),
    disclaimer: DisclaimerSchema,
    meta: z.object({
      province: z.string(),
      slug: z.string(),
      region: z.enum(['1', '2']),
      source: z.string(),
      sourceUrl: z.string(),
      scrapedAt: z.string(),
      priceDate: z.string().nullable(),
      priceDateDisplay: z.string().nullable(),
      cacheHit: z.boolean(),
      cacheTtlRemainingSeconds: z.number().int(),
      totalItems: z.number().int(),
    }),
    data: z.array(FuelPriceItemSchema),
  })
  .openapi('ProvincePricesResponse');

export const SourceSummarySchema = z
  .object({
    id: z.string(),
    label: z.string(),
    shortCode: z.string(),
    url: z.string(),
    isMirror: z.boolean(),
    populated: z.boolean(),
    scrapedAt: z.string().nullable(),
    ttlRemainingSeconds: z.number().int().nullable(),
    isStale: z.boolean(),
  })
  .openapi('SourceSummary');

export const SourcesResponseSchema = z
  .object({
    success: z.literal(true),
    status: z.literal('ok'),
    meta: z.object({
      total: z.number().int(),
      populated: z.number().int(),
    }),
    data: z.array(SourceSummarySchema),
  })
  .openapi('SourcesResponse');

export const ProvinceItemSchema = z
  .object({
    id: z.string(),
    name: z.string(),
    slug: z.string(),
    region: z.enum(['1', '2']),
    partial: z.boolean().optional(),
    region2Districts: z.array(z.string()).optional(),
  })
  .openapi('ProvinceItem');

export const ProvincesResponseSchema = z
  .object({
    success: z.literal(true),
    status: z.literal('ok'),
    meta: z.object({
      total: z.number().int(),
      region1Count: z.number().int(),
      region2Count: z.number().int(),
      filterApplied: z.string().nullable(),
    }),
    data: z.array(ProvinceItemSchema),
  })
  .openapi('ProvincesResponse');

export const HealthResponseSchema = z
  .object({
    success: z.literal(true),
    status: z.enum(['healthy', 'degraded']),
    version: z.string(),
    storage: z.object({
      cacheType: z.string(),
      dbType: z.string(),
    }),
    sources: z.record(
      z.string(),
      z.object({
        label: z.string(),
        populated: z.boolean(),
        scrapedAt: z.string().nullable(),
        ttlRemainingSeconds: z.number().int().nullable(),
        isStale: z.boolean(),
      })
    ),
    endpoints: z.object({
      nationalSources: z.array(z.string()),
      provinceCount: z.number().int(),
      apiVersion: z.string(),
      openapi: z.string(),
    }),
    timestamp: z.string(),
  })
  .openapi('HealthResponse');

export const HistoryRecordSchema = z
  .object({
    id: z.number().int(),
    fuelName: z.string(),
    region1: z.number().nullable(),
    region2: z.number().nullable(),
    isFlat: z.boolean().openapi({ description: 'True when the source publishes one flat price (value in region1)' }),
    source: z.string(),
    priceDate: z.string().nullable(),
    scrapedAt: z.string().nullable(),
    createdAt: z.string(),
  })
  .openapi('HistoryRecord');

export const HistoryResponseSchema = z
  .object({
    success: z.literal(true),
    meta: z.object({
      fuelName: z.string(),
      source: z.string().nullable(),
      from: z.string().nullable(),
      to: z.string().nullable(),
      limit: z.number().int(),
      offset: z.number().int(),
      count: z.number().int(),
    }),
    data: z.array(HistoryRecordSchema),
  })
  .openapi('HistoryResponse');
