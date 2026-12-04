import * as cheerio from 'cheerio';
import { fetchJson, fetchText } from '../services/http-client.js';
import type { FuelPriceItem, ScraperResult } from '../types/index.js';
import {
  createFuelItem,
  deduplicatePrices,
  getVietnamTodayISO,
  parsePrice,
  toISODate,
} from './utils.js';
import {
  extractDateFromText,
  extractPvoilPricesFromText,
  isAntiBotPage,
  mapLineToCanonical,
} from './pvoil-parser.js';

interface GxhnPvDateItem {
  title?: string;
  price?: number | string | null;
  zone1_price?: number | string | null;
  date?: string;
}

export function parsePvoilTableHtml(html: string): {
  prices: FuelPriceItem[];
  priceDate: string | null;
} {
  const $ = cheerio.load(html);
  const bodyText = $.root().text();
  if (isAntiBotPage(bodyText, $('title').text())) {
    throw new Error('PVOil blocked by anti-bot challenge');
  }

  const results: FuelPriceItem[] = [];
  $('tbody tr').each((_, row) => {
    const cols = $(row).find('td');
    if (cols.length < 3) return;
    const rawName = cols.eq(1).text().trim();
    const parsed = parsePrice(cols.eq(2).text().trim());
    if (!rawName || parsed === null) return;
    const canonicalName = mapLineToCanonical(rawName);
    if (!canonicalName) return;
    results.push(createFuelItem(canonicalName, null, null, parsed));
  });

  const prices = results.length > 0 ? deduplicatePrices(results) : extractPvoilPricesFromText(bodyText);
  return {
    prices,
    priceDate: extractDateFromText(bodyText),
  };
}

/**
 * Parses the dedicated PVOil single-price table rendered SSR on giaxanghomnay.com.
 */
export function parseGxhnPvoilTableHtml(html: string): {
  prices: FuelPriceItem[];
  priceDate: string | null;
} {
  const $ = cheerio.load(html);
  const results: FuelPriceItem[] = [];

  $('table').each((_, table) => {
    if (results.length > 0) return;
    const headers = $(table)
      .find('thead th, thead td')
      .map((__, el) => $(el).text().trim().toLowerCase())
      .get();
    // PVOil table has single "Giá" column and does NOT have "Giá vùng 1" / "Giá vùng 2"
    const hasSinglePrice = headers.some((h) => h === 'giá');
    const hasRegion = headers.some((h) => h.includes('vùng'));
    if (!hasSinglePrice || hasRegion) return;

    $(table)
      .find('tbody tr')
      .each((__, row) => {
        const cols = $(row).find('td');
        if (cols.length < 2) return;
        const rawName = cols.eq(0).text().trim();
        const price = parsePrice(cols.eq(cols.length - 1).text().trim());
        const canonicalName = mapLineToCanonical(rawName);
        if (canonicalName && price !== null) {
          results.push(createFuelItem(canonicalName, null, null, price));
        }
      });
  });

  return {
    prices: deduplicatePrices(results),
    priceDate: extractDateFromText($('body').text()),
  };
}

/**
 * Tier 1: Direct PVOil endpoints (load-view API + homepage) with strict timeout.
 */
async function scrapeFromPvoilDirect(): Promise<ScraperResult> {
  const targets = [
    'https://www.pvoil.com.vn/api/oilprice/load-view',
    'https://www.pvoil.com.vn',
  ];

  let lastError: unknown;
  for (const url of targets) {
    try {
      const html = await fetchText(url, {
        timeoutMs: 5_000,
        retries: 0,
        headers: { Referer: 'https://www.pvoil.com.vn/' },
      });
      const parsed = parsePvoilTableHtml(html);
      if (parsed.prices.length < 2) {
        throw new Error(`PVOil direct returned only ${parsed.prices.length} items`);
      }
      return {
        prices: parsed.prices,
        scrapedAt: new Date().toISOString(),
        source: 'https://www.pvoil.com.vn',
        priceDate: parsed.priceDate,
        priceDateSource: 'pvoil-direct-http',
        priceAnnouncedAt: null,
        blockedByProtection: false,
        sourceTier: 'pvoil-direct',
      };
    } catch (err) {
      lastError = err;
    }
  }

  throw lastError instanceof Error ? lastError : new Error('PVOil direct fetch failed');
}

/**
 * Tier 2: GiaXangHomNay JSON API (/api/pvdate/{YYYY-MM-DD}) — returns actual PVOil items (data[1]).
 */
async function scrapeFromGxhnApi(): Promise<ScraperResult> {
  const baseMs = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;
  const datesToTry: string[] = [];

  for (let i = 0; i <= 7; i++) {
    datesToTry.push(getVietnamTodayISO(new Date(baseMs - i * dayMs)));
  }

  for (const dateStr of datesToTry) {
    try {
      const data = await fetchJson<unknown>(
        `https://giaxanghomnay.com/api/pvdate/${dateStr}`,
        {
          timeoutMs: 6_000,
          retries: 0,
          headers: {
            Referer: 'https://giaxanghomnay.com/',
            'X-Requested-With': 'XMLHttpRequest',
          },
        }
      );

      if (!Array.isArray(data) || !Array.isArray(data[1]) || data[1].length < 2) continue;

      const pvoilItems = data[1] as GxhnPvDateItem[];
      const results: FuelPriceItem[] = [];

      for (const item of pvoilItems) {
        if (!item.title || item.price == null) continue;
        const canonicalName = mapLineToCanonical(item.title) ?? item.title.trim();
        const parsed = parsePrice(item.price);
        if (!canonicalName || parsed === null) continue;
        results.push(createFuelItem(canonicalName, null, null, parsed));
      }

      const deduped = deduplicatePrices(results);
      if (deduped.length < 2) continue;

      const rawDate = pvoilItems[0]?.date ? String(pvoilItems[0].date).slice(0, 10) : dateStr;

      return {
        prices: deduped,
        scrapedAt: new Date().toISOString(),
        source: 'https://www.pvoil.com.vn',
        priceDate: toISODate(rawDate),
        priceDateSource: 'pvoil-gxhn-api',
        priceAnnouncedAt: null,
        blockedByProtection: true,
        sourceTier: 'pvoil-gxhn-api',
      };
    } catch {
      // try previous date
    }
  }

  throw new Error('PVOil GXHN JSON API returned no data for the past 7 days');
}

/**
 * Tier 3: GiaXangHomNay SSR HTML PVOil table (exact PVOil single-price table).
 */
async function scrapeFromGxhnHtml(): Promise<ScraperResult> {
  const html = await fetchText('https://giaxanghomnay.com', { timeoutMs: 8_000 });
  const parsed = parseGxhnPvoilTableHtml(html);
  if (parsed.prices.length < 2) {
    throw new Error(`PVOil GXHN HTML returned only ${parsed.prices.length} items`);
  }
  return {
    prices: parsed.prices,
    scrapedAt: new Date().toISOString(),
    source: 'https://www.pvoil.com.vn',
    priceDate: parsed.priceDate,
    priceDateSource: 'pvoil-gxhn-html',
    priceAnnouncedAt: null,
    blockedByProtection: true,
    sourceTier: 'pvoil-gxhn-html',
  };
}

export async function scrapePVOil(): Promise<ScraperResult> {
  const tiers = [scrapeFromPvoilDirect, scrapeFromGxhnApi, scrapeFromGxhnHtml];
  let lastError: unknown;

  for (const fn of tiers) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
    }
  }

  throw lastError instanceof Error ? lastError : new Error('All PVOil tiers failed');
}
