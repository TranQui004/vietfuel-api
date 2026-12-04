import { FUEL_ORDER, SOURCE_IDS } from '../config/sources.js';
import { computeCacheStats, CACHE_TTL_SECONDS, getFuelPrices } from './cache.js';
import { formatDateDisplay, normalizeFuelName, normalizePriceDate } from '../scrapers/utils.js';
import type {
  AggregatedFuelItem,
  KVStore,
  ScraperResult,
  SourceId,
} from '../types/index.js';

const PREFERRED_PRIMARY_SOURCES: readonly SourceId[] = [
  'petrolimex',
  'kv2_petrolimex',
  'saigon_petrolimex',
  'vungtau_petrolimex',
  'giaxanghomnay',
  'webgia',
];

export function sortPrices<T extends { name: string }>(prices: readonly T[]): T[] {
  return [...prices].sort((a, b) => {
    const ia = FUEL_ORDER.indexOf(normalizeFuelName(a.name));
    const ib = FUEL_ORDER.indexOf(normalizeFuelName(b.name));
    if (ia === -1 && ib === -1) return a.name.localeCompare(b.name, 'vi');
    if (ia === -1) return 1;
    if (ib === -1) return -1;
    return ia - ib;
  });
}

export async function getReferencePriceDate(kv: KVStore | undefined): Promise<string | null> {
  const entries = await Promise.all(
    PREFERRED_PRIMARY_SOURCES.map(async (key) => ({
      key,
      data: await getFuelPrices(kv, key),
    }))
  );

  for (const entry of entries) {
    const normalized = normalizePriceDate(entry.data?.priceDate);
    if (normalized) return normalized;
  }
  return null;
}

export interface AggregatedResult {
  prices: AggregatedFuelItem[];
  primarySourceId: SourceId;
  dataSources: SourceId[];
  sourceCount: number;
  priceDate: string | null;
  priceDateDisplay: string | null;
  scrapedAt: string;
  cacheHit: boolean;
  ttlRemaining: number;
  isStale: boolean;
}

/**
 * Fetches all 11 sources from KV in parallel and merges them by canonical fuel name.
 */
export async function buildAggregatedPrices(
  kv: KVStore | undefined
): Promise<AggregatedResult | null> {
  const fetched = await Promise.all(
    SOURCE_IDS.map(async (id) => ({
      id,
      data: await getFuelPrices(kv, id),
    }))
  );

  const fuelMap = new Map<string, AggregatedFuelItem>();
  const dataSources: SourceId[] = [];

  let primarySourceId: SourceId | null = null;
  let primaryData: ScraperResult | null = null;
  let priceDate: string | null = null;

  for (const { id, data } of fetched) {
    if (!data || !data.prices || data.prices.length === 0) continue;

    dataSources.push(id);

    if (!primarySourceId && PREFERRED_PRIMARY_SOURCES.includes(id)) {
      primarySourceId = id;
      primaryData = data;
    }

    if (!priceDate && data.priceDate) {
      priceDate = normalizePriceDate(data.priceDate);
    }

    for (const item of data.prices) {
      const normKey = normalizeFuelName(item.name);
      if (!normKey) continue;

      let existing = fuelMap.get(normKey);
      if (!existing) {
        existing = {
          name: item.name,
          unit: item.unit || 'VND/lít',
          region1: null,
          region2: null,
          sources: [],
        };
        fuelMap.set(normKey, existing);
      }

      if (id === primarySourceId || (existing.region1 === null && item.region1 !== null)) {
        existing.region1 = item.region1 ?? existing.region1;
        existing.region2 = item.region2 ?? existing.region2;
      }

      existing.sources.push({
        source: id,
        region1: item.region1 ?? null,
        region2: item.region2 ?? null,
        price: item.price ?? null,
      });
    }
  }

  if (fuelMap.size === 0 || dataSources.length === 0) return null;

  const resolvedPrimary = primarySourceId ?? dataSources[0]!;
  const resolvedPrimaryData =
    primaryData ?? fetched.find((f) => f.id === resolvedPrimary)?.data ?? null;
  const stats = computeCacheStats(resolvedPrimaryData?.scrapedAt, CACHE_TTL_SECONDS);

  return {
    prices: sortPrices(Array.from(fuelMap.values())),
    primarySourceId: resolvedPrimary,
    dataSources,
    sourceCount: dataSources.length,
    priceDate,
    priceDateDisplay: formatDateDisplay(priceDate),
    scrapedAt: resolvedPrimaryData?.scrapedAt ?? new Date().toISOString(),
    cacheHit: stats.hit,
    ttlRemaining: stats.ttlRemaining ?? CACHE_TTL_SECONDS,
    isStale: stats.isStale,
  };
}
