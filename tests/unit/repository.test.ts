import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  getFuelPriceHistory,
  insertFuelPricesHistory,
  pruneFuelPricesHistory,
} from '../../src/db/repository.js';
import { createSqliteAdapter } from '../../src/node.js';
import type { ScraperResult } from '../../src/types/index.js';

const SCHEMA_PATH = path.resolve(process.cwd(), 'src/db/schema.sql');

describe('db/repository (SQLite adapter)', () => {
  it('inserts history rows and prevents duplicates including null priceDate', async () => {
    const db = createSqliteAdapter(':memory:', SCHEMA_PATH);

    const sampleWithDate: ScraperResult = {
      source: 'https://www.petrolimex.com.vn',
      scrapedAt: '2026-05-15T08:00:00.000Z',
      priceDate: '2026-05-15',
      prices: [
        { name: 'Xăng RON 95-III', region1: 20540, region2: 20950, price: null, unit: 'VND/lít' },
        { name: 'DO 0,05S-II', region1: 18500, region2: 18870, price: null, unit: 'VND/lít' },
      ],
    };

    const sampleNullDate: ScraperResult = {
      source: 'https://petrotimesgroup.com',
      scrapedAt: '2026-05-15T08:00:00.000Z',
      priceDate: null,
      prices: [
        { name: 'Xăng RON 95-III', region1: 20540, region2: 20950, price: null, unit: 'VND/lít' },
      ],
    };

    await insertFuelPricesHistory(db, 'petrolimex', sampleWithDate);
    // Insert duplicate again — must be ignored
    await insertFuelPricesHistory(db, 'petrolimex', sampleWithDate);

    // Insert null-date record twice — must NOT duplicate
    await insertFuelPricesHistory(db, 'petrotimes', sampleNullDate);
    await insertFuelPricesHistory(db, 'petrotimes', sampleNullDate);

    const allRows = await getFuelPriceHistory(db, { limit: 50 });
    expect(allRows).toHaveLength(3);

    const plxRows = await getFuelPriceHistory(db, { source: 'petrolimex' });
    expect(plxRows).toHaveLength(2);

    const ron95Rows = await getFuelPriceHistory(db, { fuelName: 'ron 95' });
    expect(ron95Rows).toHaveLength(2);
  });

  it('corrects bad rows on re-scrape and normalizes legacy names on read', async () => {
    const db = createSqliteAdapter(':memory:', SCHEMA_PATH);

    // Legacy corrupted row written before the COMECO fix, with a raw distributor spelling
    await db
      .prepare(
        `INSERT INTO fuel_prices_history (fuel_name, region_1, region_2, source, price_date, scraped_at)
         VALUES ('Xăng E10 RON 95 Mức 3', 1858018580, NULL, 'comeco', '2026-12-03', '2026-12-03T08:00:00Z')`
      )
      .run();
    // Legacy valid row with another spelling for the same product
    await db
      .prepare(
        `INSERT INTO fuel_prices_history (fuel_name, region_1, region_2, source, price_date, scraped_at)
         VALUES ('Dầu Điêzen 0.05S mức 2', 24780, 25270, 'petrolimex', '2026-12-03', '2026-12-03T08:00:00Z')`
      )
      .run();

    const legacy = await getFuelPriceHistory(db, {});
    expect(legacy).toHaveLength(1); // corrupted row hidden
    expect(legacy[0]?.fuelName).toBe('DO 0,05S-II');
    expect(legacy[0]?.isFlat).toBe(false);

    // Fresh scrape writes canonical name, flat price stored in region1
    await insertFuelPricesHistory(db, 'comeco', {
      source: 'https://comeco.vn',
      scrapedAt: '2026-12-04T08:00:00Z',
      priceDate: '2026-12-03',
      prices: [{ name: 'Xăng E10 RON 95 Mức 3', region1: null, region2: null, price: 18580, unit: 'VND/lít' }],
    });

    const comeco = await getFuelPriceHistory(db, { source: 'comeco' });
    expect(comeco).toHaveLength(1);
    expect(comeco[0]?.fuelName).toBe('Xăng E10 RON 95-III');
    expect(comeco[0]?.region1).toBe(18580);
    expect(comeco[0]?.isFlat).toBe(true);

    // Re-scrape with a corrected value updates the same row instead of keeping the first one
    await insertFuelPricesHistory(db, 'comeco', {
      source: 'https://comeco.vn',
      scrapedAt: '2026-12-04T09:00:00Z',
      priceDate: '2026-12-03',
      prices: [{ name: 'Xăng E10 RON 95-III', region1: null, region2: null, price: 18600, unit: 'VND/lít' }],
    });
    const updated = await getFuelPriceHistory(db, { source: 'comeco' });
    expect(updated).toHaveLength(1);
    expect(updated[0]?.region1).toBe(18600);

    await pruneFuelPricesHistory(db, 3650);
    const all = await db.prepare('SELECT COUNT(*) AS n FROM fuel_prices_history').all<{ n: number }>();
    const rowsAll = Array.isArray(all) ? all : (all.results ?? []);
    expect(rowsAll[0]?.n).toBe(2); // corrupted legacy row deleted by prune
  });

  it('prunes records older than maxAgeDays while keeping recent ones', async () => {
    const db = createSqliteAdapter(':memory:', SCHEMA_PATH);

    await insertFuelPricesHistory(db, 'petrolimex', {
      source: 'https://www.petrolimex.com.vn',
      scrapedAt: '2020-01-01T00:00:00.000Z',
      priceDate: '2020-01-01',
      prices: [{ name: 'Xăng RON 95-III', region1: 19000, region2: 19380, price: null, unit: 'VND/lít' }],
    });

    await insertFuelPricesHistory(db, 'petrolimex', {
      source: 'https://www.petrolimex.com.vn',
      scrapedAt: new Date().toISOString(),
      priceDate: new Date().toISOString().slice(0, 10),
      prices: [{ name: 'Xăng RON 95-III', region1: 20540, region2: 20950, price: null, unit: 'VND/lít' }],
    });

    await pruneFuelPricesHistory(db, 90);
    const remaining = await getFuelPriceHistory(db, {});
    expect(remaining).toHaveLength(1);
    expect(remaining[0]?.region1).toBe(20540);
  });
});
