import { describe, expect, it } from 'vitest';
import {
  scrapeComeco,
  scrapeGiaxanghomnay,
  scrapeLuatVietnam,
  scrapeMipec,
  scrapePetrolimex,
  scrapePetrotimes,
  scrapeProvincePrice,
  scrapePVOil,
  scrapeSaigonPetro,
  scrapeWebGia,
} from '../../src/scrapers/index.js';

describe('Live Upstream Scraper Smoke Tests', () => {
  const cases = [
    ['petrolimex', scrapePetrolimex],
    ['pvoil', scrapePVOil],
    ['mipec', scrapeMipec],
    ['comeco', scrapeComeco],
    ['saigonpetro', scrapeSaigonPetro],
    ['petrotimes', scrapePetrotimes],
    ['webgia', scrapeWebGia],
    ['giaxanghomnay', scrapeGiaxanghomnay],
    ['luatvietnam', scrapeLuatVietnam],
  ] as const;

  for (const [name, fn] of cases) {
    it(
      `scrapes ${name} live with valid items`,
      async () => {
        const start = Date.now();
        const result = await fn();
        const ms = Date.now() - start;
        console.log(
          `[LIVE] ${name}: ${result.prices.length} items, priceDate=${result.priceDate}, tier=${result.sourceTier ?? 'direct'} (${ms}ms)`
        );
        expect(result.prices.length).toBeGreaterThan(0);
        expect(result.prices.every((p) => p.unit === 'VND/lít')).toBe(true);
      },
      25_000
    );
  }

  it(
    'scrapes province ha-noi live',
    async () => {
      const start = Date.now();
      const result = await scrapeProvincePrice('ha-noi');
      console.log(`[LIVE] province/ha-noi: ${result.prices.length} items, region=${result.region} (${Date.now() - start}ms)`);
      expect(result.prices.length).toBeGreaterThan(0);
      expect(result.region).toBe('1');
    },
    25_000
  );
});
