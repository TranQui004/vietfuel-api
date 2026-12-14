import type { DBAdapter, HistoryRecord, ScraperResult, SourceId } from '../types/index.js';
import { getVietnamTodayISO, isPlausiblePrice, toCanonicalFuelName } from '../scrapers/utils.js';

export interface HistoryQueryFilters {
  fuelName?: string;
  source?: string;
  from?: string;
  to?: string;
  limit?: number;
  offset?: number;
}

interface RawHistoryRow {
  id: number;
  fuel_name: string;
  region1: number | null;
  region2: number | null;
  source: string;
  price_date: string | null;
  scraped_at: string | null;
  created_at: string;
}

/**
 * Upserts scraped prices into fuel_prices_history.
 * - One row per (canonical fuel name, source, price date); NULL dates are matched safely via COALESCE.
 * - An existing row is UPDATED with the latest values, so a bad scrape is corrected on the next run.
 * - Flat-price distributors store their price in region_1 with region_2 = NULL.
 */
export async function insertFuelPricesHistory(
  db: DBAdapter | undefined,
  sourceKey: SourceId,
  data: ScraperResult
): Promise<number> {
  if (!db || !data.prices.length) return 0;

  const priceDate = data.priceDate ?? getVietnamTodayISO();
  const scrapedAt = data.scrapedAt || new Date().toISOString();

  const updateSql = `
    UPDATE fuel_prices_history
    SET region_1 = ?, region_2 = ?, scraped_at = ?
    WHERE fuel_name = ? AND source = ? AND COALESCE(price_date, '') = COALESCE(?, '')
      AND (region_1 IS NOT ? OR region_2 IS NOT ?)
  `;
  const insertSql = `
    INSERT INTO fuel_prices_history (fuel_name, region_1, region_2, source, price_date, scraped_at)
    SELECT ?, ?, ?, ?, ?, ?
    WHERE NOT EXISTS (
      SELECT 1 FROM fuel_prices_history
      WHERE fuel_name = ? AND source = ? AND COALESCE(price_date, '') = COALESCE(?, '')
    )
  `;

  const statements = data.prices.flatMap((item) => {
    const name = toCanonicalFuelName(item.name);
    const rawR1 = item.region1 ?? item.price ?? null;
    const r1 = isPlausiblePrice(rawR1) ? rawR1 : null;
    const r2 = isPlausiblePrice(item.region2) ? item.region2 : null;
    if (r1 === null && r2 === null) return [];
    return [
      db.prepare(updateSql).bind(r1, r2, scrapedAt, name, sourceKey, priceDate, r1, r2),
      db
        .prepare(insertSql)
        .bind(name, r1, r2, sourceKey, priceDate, scrapedAt, name, sourceKey, priceDate),
    ];
  });

  if (typeof db.batch === 'function') {
    await db.batch(statements);
  } else {
    for (const stmt of statements) {
      await stmt.run();
    }
  }

  return statements.length / 2;
}

/**
 * Queries fuel price history with validated filters and safe bounds.
 * Legacy rows (raw distributor spellings, corrupted values) are normalized and
 * de-duplicated on read so the API always returns one clean row per fuel/source/date.
 */
export async function getFuelPriceHistory(
  db: DBAdapter | undefined,
  filters: HistoryQueryFilters = {}
): Promise<HistoryRecord[]> {
  if (!db) return [];

  const conditions: string[] = [
    '(region_1 IS NULL OR (region_1 >= 1000 AND region_1 <= 500000))',
    '(region_2 IS NULL OR (region_2 >= 1000 AND region_2 <= 500000))',
  ];
  const params: unknown[] = [];

  if (filters.source && filters.source.trim().length > 0) {
    conditions.push('source = ?');
    params.push(filters.source.trim().toLowerCase());
  }
  if (filters.from) {
    conditions.push('price_date >= ?');
    params.push(filters.from);
  }
  if (filters.to) {
    conditions.push('price_date <= ?');
    params.push(filters.to);
  }

  const limit = Math.min(Math.max(Math.trunc(filters.limit ?? 100), 1), 500);
  const offset = Math.max(Math.trunc(filters.offset ?? 0), 0);

  // Fetch a wider window, then normalize + filter + dedupe in code (legacy names vary).
  const sql = `
    SELECT id, fuel_name, region_1 AS region1, region_2 AS region2, source, price_date, scraped_at, created_at
    FROM fuel_prices_history
    WHERE ${conditions.join(' AND ')}
    ORDER BY price_date DESC, id DESC
    LIMIT ?
  `;

  const windowSize = Math.min(5000, (offset + limit) * 6 + 200);
  const raw = await db.prepare(sql).bind(...params, windowSize).all<RawHistoryRow>();
  const rows = Array.isArray(raw) ? raw : (raw.results ?? []);

  const fuelNeedle = filters.fuelName?.trim().toLowerCase();
  const seen = new Set<string>();
  const cleaned: HistoryRecord[] = [];

  for (const row of rows) {
    const fuelName = toCanonicalFuelName(row.fuel_name);
    if (fuelNeedle && !fuelName.toLowerCase().includes(fuelNeedle) && !row.fuel_name.toLowerCase().includes(fuelNeedle)) {
      continue;
    }
    const key = `${row.source}|${fuelName}|${row.price_date ?? ''}`;
    if (seen.has(key)) continue;
    seen.add(key);

    const region1 = row.region1 ?? null;
    const region2 = row.region2 ?? null;
    cleaned.push({
      id: row.id,
      fuelName,
      region1,
      region2,
      isFlat: region1 !== null && region2 === null,
      source: row.source,
      priceDate: row.price_date ?? null,
      scrapedAt: row.scraped_at ?? null,
      createdAt: row.created_at,
    });
  }

  return cleaned.slice(offset, offset + limit);
}

/**
 * Prunes records older than maxAgeDays (Vietnam calendar date) and removes
 * corrupted rows with implausible prices. Runs once per scheduled sync.
 */
export async function pruneFuelPricesHistory(
  db: DBAdapter | undefined,
  maxAgeDays = 90
): Promise<boolean> {
  if (!db) return false;

  const cutoff = new Date(Date.now() - maxAgeDays * 24 * 60 * 60 * 1000);
  const cutoffStr = getVietnamTodayISO(cutoff);

  await db
    .prepare(`DELETE FROM fuel_prices_history WHERE price_date IS NOT NULL AND price_date < ?`)
    .bind(cutoffStr)
    .run();

  await db
    .prepare(`DELETE FROM fuel_prices_history WHERE region_1 > 500000 OR region_2 > 500000`)
    .run();

  return true;
}
