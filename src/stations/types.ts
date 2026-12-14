import { z } from '@hono/zod-openapi';

export const StationBrandSchema = z.enum(['petrolimex', 'comeco', 'saigonpetro', 'pvoil', 'mipec']);
export type StationBrand = z.infer<typeof StationBrandSchema>;

export const VerificationLevelSchema = z.enum(['official', 'brand_default']);
export type VerificationLevel = z.infer<typeof VerificationLevelSchema>;

export const FuelCodeSchema = z.enum([
  'ron-95-v',
  'e10-ron-95-v',
  'e10-ron-95-iii',
  'ron-95-iii',
  'e5-ron-92-ii',
  'do-0001s-v',
  'do-005s-ii',
  'dau-hoa-2k',
]);
export type FuelCode = z.infer<typeof FuelCodeSchema>;

export const StationFuelInputSchema = z.object({
  fuelCode: FuelCodeSchema,
  rawLabel: z.string().max(120).nullable().optional(),
  verificationLevel: VerificationLevelSchema,
});
export type StationFuelInput = z.infer<typeof StationFuelInputSchema>;

/**
 * Validated station payload for D1 upsert.
 * Manager PII (LeaderName, LeaderMobile, personal Email) is intentionally excluded.
 */
export const StationUpsertInputSchema = z.object({
  id: z.string().min(3).max(120),
  externalId: z.string().max(80).nullable().optional(),
  name: z.string().min(2).max(200),
  brand: StationBrandSchema,
  ownedBy: z.string().max(160).nullable().optional(),
  provinceSlug: z.string().max(60).nullable().optional(),
  provinceName: z.string().max(80).nullable().optional(),
  district: z.string().max(100).nullable().optional(),
  address: z.string().min(2).max(320),
  lat: z.number().min(-90).max(90).nullable(),
  lng: z.number().min(-180).max(180).nullable(),
  phone: z.string().max(60).nullable().optional(),
  openHours: z.string().max(80).nullable().optional(),
  googleMapsUrl: z.string().max(400).nullable().optional(),
  hasAutoPumps: z.boolean().default(false),
  hasSelfService: z.boolean().default(false),
  services: z.array(z.string().max(80)).max(20).default([]),
  verificationLevel: VerificationLevelSchema,
  sourceUrl: z.string().url().max(500),
  updatedAt: z.string().min(10).max(40),
  fuels: z.array(StationFuelInputSchema).max(20),
});
export type StationUpsertInput = z.infer<typeof StationUpsertInputSchema>;

export interface StationFuelView {
  fuelCode: FuelCode;
  nameVi: string;
  nameEn: string;
  rawLabel: string | null;
  verificationLevel: VerificationLevel;
}

export interface StationSummary {
  id: string;
  name: string;
  brand: StationBrand;
  brandLabel: string;
  ownedBy: string | null;
  provinceSlug: string | null;
  provinceName: string | null;
  district: string | null;
  address: string;
  lat: number | null;
  lng: number | null;
  distanceKm?: number | null;
  phone: string | null;
  openHours: string | null;
  googleMapsUrl: string;
  hasAutoPumps: boolean;
  hasSelfService: boolean;
  services: string[];
  verificationLevel: VerificationLevel;
  sourceUrl: string;
  updatedAt: string;
  fuels: StationFuelView[];
}

export interface StationQueryFilters {
  fuel?: FuelCode;
  province?: string;
  brand?: StationBrand;
  q?: string;
  verifiedOnly?: boolean;
  lat?: number;
  lng?: number;
  radiusKm?: number;
  limit?: number;
  offset?: number;
}
