import { SOURCE_IDS } from '../config/sources.js';
import type { CacheStats, KVStore, ProvinceScraperResult, ScraperResult, SourceId } from '../types/index.js';

export const CACHE_TTL_SECONDS = 3600;
export const PROVINCE_TTL_SECONDS = 3600;
export const STALE_MAX_AGE_MS = 6 * 60 * 60 * 1000;
const FUEL_CACHE_PREFIX = 'fuel:v2:';

function fuelKey(source: SourceId): string {
  return `${FUEL_CACHE_PREFIX}${source}`;
}

function provinceKey(slug: string): string {
  return `province:${slug}`;
}

export async function getFuelPrices(kv: KVStore | undefined, source: SourceId): Promise<ScraperResult | null> {
  if (!kv) return null;
  try {
    const data = await kv.get<ScraperResult>(fuelKey(source), { type: 'json' });
    if (!data || typeof data !== 'object' || !Array.isArray(data.prices)) return null;
    // Guard against corrupted cached prices (e.g. concatenated DOM spans > 500,000 VND/lít)
    const hasCorruptPrice = data.prices.some((p) => {
      const vals = [p.region1, p.region2, p.price].filter((v): v is number => typeof v === 'number');
      return vals.some((v) => v <= 0 || v > 500_000);
    });
    return hasCorruptPrice ? null : (data as ScraperResult);
  } catch {
    return null;
  }
}

export async function updateFuelPrices(
  kv: KVStore | undefined,
  source: SourceId,
  data: ScraperResult
): Promise<void> {
  if (!kv) return;
  await kv.put(fuelKey(source), JSON.stringify(data));
}

export async function deleteFuelPrices(kv: KVStore | undefined, source: SourceId): Promise<void> {
  if (!kv) return;
  try {
    await kv.delete(fuelKey(source));
  } catch {
    // ignore delete errors
  }
}

export function computeCacheStats(
  scrapedAt: string | null | undefined,
  ttlSeconds: number
): CacheStats {
  if (!scrapedAt) {
    return { hit: false, scrapedAt: null, ttlRemaining: null, isStale: false };
  }

  const parsedMs = Date.parse(scrapedAt);
  if (Number.isNaN(parsedMs)) {
    return { hit: true, scrapedAt, ttlRemaining: 0, isStale: true };
  }

  const ageMs = Math.max(0, Date.now() - parsedMs);
  const ttlRemaining = Math.max(0, ttlSeconds - Math.round(ageMs / 1000));
  const isStale = ageMs > ttlSeconds * 1000;

  return { hit: true, scrapedAt, ttlRemaining, isStale };
}

export async function getCacheStats(kv: KVStore | undefined, source: SourceId): Promise<CacheStats> {
  const data = await getFuelPrices(kv, source);
  if (!data) return { hit: false, scrapedAt: null, ttlRemaining: null, isStale: false };
  return computeCacheStats(data.scrapedAt, CACHE_TTL_SECONDS);
}

export async function getProvincePrice(
  kv: KVStore | undefined,
  slug: string
): Promise<ProvinceScraperResult | null> {
  if (!kv) return null;
  try {
    const data = await kv.get<ProvinceScraperResult>(provinceKey(slug), { type: 'json' });
    if (!data || typeof data !== 'object' || !Array.isArray(data.prices)) return null;
    const hasCorruptPrice = data.prices.some((p) => {
      const vals = [p.region1, p.region2, p.price].filter((v): v is number => typeof v === 'number');
      return vals.some((v) => v <= 0 || v > 500_000);
    });
    return hasCorruptPrice ? null : (data as ProvinceScraperResult);
  } catch {
    return null;
  }
}

export async function updateProvincePrice(
  kv: KVStore | undefined,
  slug: string,
  data: ProvinceScraperResult
): Promise<void> {
  if (!kv) return;
  // Keep province entries in KV up to STALE_MAX_AGE_MS (6h) so stale fallback works when upstream fails
  await kv.put(provinceKey(slug), JSON.stringify(data), {
    expirationTtl: Math.round(STALE_MAX_AGE_MS / 1000),
  });
}

export async function getProvinceCacheStats(
  kv: KVStore | undefined,
  slug: string
): Promise<CacheStats> {
  const data = await getProvincePrice(kv, slug);
  if (!data) return { hit: false, scrapedAt: null, ttlRemaining: null, isStale: false };
  return computeCacheStats(data.scrapedAt, PROVINCE_TTL_SECONDS);
}

export async function clearAllCache(kv: KVStore | undefined): Promise<string[]> {
  if (!kv) return [];
  const cleared: string[] = [];

  await Promise.all(
    SOURCE_IDS.map(async (src) => {
      await deleteFuelPrices(kv, src);
      cleared.push(fuelKey(src));
    })
  );

  if (typeof kv.list === 'function') {
    try {
      const list = await kv.list({ prefix: 'province:' });
      if (list?.keys?.length) {
        await Promise.all(
          list.keys.map(async (entry) => {
            await kv.delete(entry.name);
            cleared.push(entry.name);
          })
        );
      }
    } catch {
      // ignore listing error on partial adapters
    }
  }

  return cleared;
}
