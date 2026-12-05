import {
  INDEPENDENT_SOURCES,
  PETROLIMEX_MIRRORS,
  SOURCES,
} from '../config/sources.js';
import { insertFuelPricesHistory, pruneFuelPricesHistory } from '../db/repository.js';
import { SOURCE_SCRAPERS } from '../scrapers/index.js';
import { deduplicatePrices, isPlausiblePrice, toCanonicalFuelName } from '../scrapers/utils.js';
import type { AppBindings, ScraperResult, SourceId } from '../types/index.js';
import { CACHE_TTL_SECONDS, computeCacheStats, getFuelPrices, updateFuelPrices } from './cache.js';

const pendingScrapes = new Map<SourceId, Promise<ScraperResult>>();

/** Canonical names + drop implausible values before anything is cached or recorded. */
export function sanitizeScraperResult(result: ScraperResult): ScraperResult {
  const prices = result.prices
    .map((p) => ({
      ...p,
      name: toCanonicalFuelName(p.name),
      region1: isPlausiblePrice(p.region1) ? p.region1 : null,
      region2: isPlausiblePrice(p.region2) ? p.region2 : null,
      price: isPlausiblePrice(p.price) ? p.price : null,
    }))
    .filter((p) => p.region1 !== null || p.region2 !== null || p.price !== null);
  return { ...result, prices: deduplicatePrices(prices) };
}

async function persistMirrorsFromPetrolimex(
  env: AppBindings,
  petrolimexData: ScraperResult
): Promise<void> {
  const now = new Date().toISOString();
  await Promise.all(
    PETROLIMEX_MIRRORS.map(async (mirrorId) => {
      const mirrorData: ScraperResult = {
        ...petrolimexData,
        scrapedAt: now,
        source: SOURCES[mirrorId].url,
      };
      await updateFuelPrices(env.FUEL_CACHE, mirrorId, mirrorData);
      if (env.DB) {
        await insertFuelPricesHistory(env.DB, mirrorId, mirrorData).catch((err) => {
          console.error(`[Orchestrator] DB history error for ${mirrorId}:`, err);
        });
      }
    })
  );
}

/**
 * Deduplicated scrape & store for any source (including Petrolimex mirrors).
 * Prevents cache stampede, updates KV, persists history to D1/SQLite, and syncs mirrors.
 */
export async function scrapeAndStoreSource(
  sourceId: SourceId,
  env: AppBindings
): Promise<ScraperResult> {
  const meta = SOURCES[sourceId];

  // Mirror sources reuse Petrolimex data (cached or freshly scraped)
  if (meta.isMirror && meta.mirrorOf) {
    let baseData = await getFuelPrices(env.FUEL_CACHE, meta.mirrorOf);
    if (!baseData || baseData.prices.length === 0) {
      baseData = await scrapeAndStoreSource(meta.mirrorOf, env);
    }
    const mirrorData: ScraperResult = {
      ...baseData,
      scrapedAt: new Date().toISOString(),
      source: meta.url,
    };
    await updateFuelPrices(env.FUEL_CACHE, sourceId, mirrorData);
    return mirrorData;
  }

  const existing = pendingScrapes.get(sourceId);
  if (existing) return existing;

  const scrapeFn = SOURCE_SCRAPERS[sourceId];
  if (!scrapeFn) {
    throw new Error(`No scraper registered for source "${sourceId}"`);
  }

  const promise = (async (): Promise<ScraperResult> => {
    try {
      const fresh = sanitizeScraperResult(await scrapeFn());
      await updateFuelPrices(env.FUEL_CACHE, sourceId, fresh);

      if (env.DB) {
        await insertFuelPricesHistory(env.DB, sourceId, fresh).catch((err) => {
          console.error(`[Orchestrator] DB history error for ${sourceId}:`, err);
        });
      }

      if (sourceId === 'petrolimex') {
        await persistMirrorsFromPetrolimex(env, fresh);
      }

      return fresh;
    } finally {
      pendingScrapes.delete(sourceId);
    }
  })();

  pendingScrapes.set(sourceId, promise);
  return promise;
}

export interface SyncReport {
  succeeded: SourceId[];
  failed: Array<{ source: SourceId; error: string }>;
  durationMs: number;
}

/**
 * Ensures missing (or stale, when includeStale=true) sources are populated in KV.
 * Runs Petrolimex first (to populate mirrors), then all remaining sources in parallel.
 */
export async function ensureSourcesPopulated(
  env: AppBindings,
  options: { includeStale?: boolean; forceAll?: boolean } = {}
): Promise<SyncReport> {
  const startedAt = Date.now();
  const { includeStale = false, forceAll = false } = options;
  const succeeded: SourceId[] = [];
  const failed: Array<{ source: SourceId; error: string }> = [];

  const needsRefresh = async (id: SourceId): Promise<boolean> => {
    if (forceAll) return true;
    const data = await getFuelPrices(env.FUEL_CACHE, id);
    if (!data || data.prices.length === 0) return true;
    if (!includeStale) return false;
    return computeCacheStats(data.scrapedAt, CACHE_TTL_SECONDS).isStale;
  };

  // Step 1: Petrolimex first (populates 3 mirrors as well)
  if (await needsRefresh('petrolimex')) {
    try {
      await scrapeAndStoreSource('petrolimex', env);
      succeeded.push('petrolimex', ...PETROLIMEX_MIRRORS);
    } catch (err) {
      failed.push({
        source: 'petrolimex',
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  // Step 2: All remaining independent sources in parallel
  const secondary = INDEPENDENT_SOURCES.filter((id) => id !== 'petrolimex');
  const checks = await Promise.all(
    secondary.map(async (id) => ({ id, refresh: await needsRefresh(id) }))
  );
  const toScrape = checks.filter((c) => c.refresh).map((c) => c.id);

  if (toScrape.length > 0) {
    const settled = await Promise.allSettled(
      toScrape.map(async (id) => {
        await scrapeAndStoreSource(id, env);
        return id;
      })
    );

    settled.forEach((res, idx) => {
      const id = toScrape[idx]!;
      if (res.status === 'fulfilled') {
        succeeded.push(id);
      } else {
        failed.push({
          source: id,
          error: res.reason instanceof Error ? res.reason.message : String(res.reason),
        });
      }
    });
  }

  return {
    succeeded,
    failed,
    durationMs: Date.now() - startedAt,
  };
}

/**
 * Full scheduled sync (Cloudflare Cron Trigger or Node.js interval).
 * Runs all independent scrapers in parallel, records history, and prunes records > 90 days once.
 */
export async function runScheduledSync(env: AppBindings): Promise<SyncReport> {
  const report = await ensureSourcesPopulated(env, { forceAll: true });

  if (env.DB) {
    await pruneFuelPricesHistory(env.DB, 90).catch((err) => {
      console.error('[Orchestrator] Failed to prune history:', err);
    });
  }

  return report;
}
