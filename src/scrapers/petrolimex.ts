import * as cheerio from 'cheerio';
import { fetchJson, fetchText } from '../services/http-client.js';
import type { FuelPriceItem, ScraperResult } from '../types/index.js';
import {
  createFuelItem,
  deduplicatePrices,
  parsePrice,
  pickMostLikelyPriceDate,
  toISODate,
} from './utils.js';

const PLX_API_URL =
  'https://portals.petrolimex.com.vn/~apis/portals/cms.item/search?x-request=eyJGaWx0ZXJCeSI6eyJBbmQiOlt7IlN5c3RlbUlEIjp7IkVxdWFscyI6IjY3ODNkYzEyNzFmZjQ0OWU5NWI3NGE5NTIwOTY0MTY5In19LHsiUmVwb3NpdG9yeUlEIjp7IkVxdWFscyI6ImE5NTQ1MWUyM2I0NzRmZTU4ODZiZmI3Y2Y4NDNmNTNjIn19LHsiUmVwb3NpdG9yeUVudGl0eUlEIjp7IkVxdWFscyI6IjM4MDEzNzhmZTFlMDQ1YjFhZmExMGRlN2M1Nzc2MTI0In19LHsiU3RhdHVzIjp7IkVxdWFscyI6IlB1Ymxpc2hlZCJ9fV19LCJTb3J0QnkiOnsiTGFzdE1vZGlmaWVkIjoiRGVzY2VuZGluZyJ9LCJQYWdpbmF0aW9uIjp7IlRvdGFsUmVjb3JkcyI6LTEsIlRvdGFsUGFnZXMiOjAsIlBhZ2VTaXplIjowLCJQYWdlTnVtYmVyIjowfX0';

interface PlxApiObject {
  Title?: string;
  Zone1Price?: number | string;
  Zone2Price?: number | string;
  LastModified?: string;
  DIsplayOrder?: number;
  OrderIndex?: number;
}

interface PlxApiResponse {
  Objects?: PlxApiObject[];
}

export function parsePetrolimexApiPayload(data: PlxApiResponse): {
  prices: FuelPriceItem[];
  priceDate: string | null;
} {
  const objects = [...(data.Objects ?? [])].sort(
    (a, b) => (a.DIsplayOrder ?? a.OrderIndex ?? 99) - (b.DIsplayOrder ?? b.OrderIndex ?? 99)
  );

  const items: FuelPriceItem[] = [];
  for (const item of objects) {
    if (!item.Title) continue;
    const r1 = parsePrice(item.Zone1Price);
    const r2 = parsePrice(item.Zone2Price);
    if (r1 === null) continue;
    items.push(createFuelItem(item.Title, r1, r2, null));
  }

  const latestModified = objects
    .map((o) => o.LastModified)
    .filter((v): v is string => Boolean(v))
    .sort()
    .reverse()[0];

  return {
    prices: deduplicatePrices(items),
    priceDate: latestModified ? toISODate(latestModified.slice(0, 10)) : null,
  };
}

export function parseGxhnNationalHtml(html: string): {
  prices: FuelPriceItem[];
  priceDate: string | null;
} {
  const $ = cheerio.load(html);
  const items: FuelPriceItem[] = [];

  $('table').each((_, table) => {
    if (items.length > 0) return;
    const headers = $(table)
      .find('thead th, thead td')
      .map((__, el) => $(el).text().toLowerCase())
      .get();
    if (!headers.some((h) => h.includes('vùng') || h.includes('vu'))) return;

    $(table)
      .find('tbody tr')
      .each((__, row) => {
        const cells = $(row).find('td');
        if (cells.length < 2) return;
        const name = $(cells[0]).text().trim();
        if (!/xăng|dầu|ron|do\b|diesel|hỏa/i.test(name)) return;

        const r1 = parsePrice($(cells[cells.length - 2]).text());
        const r2 = parsePrice($(cells[cells.length - 1]).text());
        if (r1 !== null) {
          items.push(createFuelItem(name, r1, r2, null));
        }
      });
  });

  const bodyText = $('body').text();
  const ctxMatch =
    bodyText.match(/Lịch sử thay đổi giá xăng dầu[\s\S]{0,220}?Ngày\s*(\d{1,2}\/\d{1,2}\/\d{4})/i) ??
    bodyText.match(/Giá\s*điều\s*chỉnh\s*từ[^\n]{0,120}?(\d{1,2}\/\d{1,2}\/\d{4})/i);
  const allDates = [...bodyText.matchAll(/(\d{1,2}\/\d{1,2}\/\d{4})/g)].map((m) => m[1] ?? '');

  const strictDate = toISODate(ctxMatch?.[1]);
  const fallbackDate = pickMostLikelyPriceDate(allDates, { maxAgeDays: 45, minYear: 2020 });

  return {
    prices: deduplicatePrices(items),
    priceDate: strictDate ?? fallbackDate,
  };
}

export function parseWebGiaHtml(html: string): {
  prices: FuelPriceItem[];
  priceDate: string | null;
} {
  const $ = cheerio.load(html);
  const items: FuelPriceItem[] = [];

  $('table').each((_, table) => {
    if (items.length > 0) return;
    const headers = $(table)
      .find('th')
      .map((__, el) => $(el).text().trim())
      .get();
    if (!headers.some((h) => /sản phẩm/i.test(h)) || !headers.some((h) => /vùng 1/i.test(h))) return;

    const productNames = headers.slice(3).filter((h) => /xăng|dầu|ron|do\b|hỏa/i.test(h));
    const priceRows: Array<{ r1: number | null; r2: number | null }> = [];

    $(table)
      .find('tr')
      .each((__, row) => {
        const cells = $(row).find('td');
        if (cells.length < 2) return;
        const r1Raw = $(cells[0]).text().trim();
        const r2Raw = $(cells[1]).text().trim();
        if (/[\d.,]+/.test(r1Raw)) {
          priceRows.push({ r1: parsePrice(r1Raw), r2: parsePrice(r2Raw) });
        }
      });

    productNames.forEach((name, idx) => {
      const row = priceRows[idx];
      if (row && row.r1 !== null) {
        items.push(createFuelItem(name, row.r1, row.r2, null));
      }
    });
  });

  const bodyText = $('body').text();
  const dateMatch =
    bodyText.match(/Cập nhật lúc\s*\d{1,2}:\d{2}(?::\d{2})?\s*(\d{1,2}\/\d{1,2}\/\d{4})/i) ??
    bodyText.match(/(\d{1,2}\/\d{1,2}\/\d{4})/);

  return {
    prices: deduplicatePrices(items),
    priceDate: toISODate(dateMatch?.[1]),
  };
}

async function fetchFromPlxApi(): Promise<{ prices: FuelPriceItem[]; priceDate: string | null; tier: string }> {
  const payload = await fetchJson<PlxApiResponse>(PLX_API_URL, {
    timeoutMs: 8_000,
    headers: { Referer: 'https://www.petrolimex.com.vn/' },
  });
  const parsed = parsePetrolimexApiPayload(payload);
  if (parsed.prices.length === 0) throw new Error('Petrolimex API returned empty list');
  return { ...parsed, tier: 'plx-api' };
}

async function fetchFromGxhn(): Promise<{ prices: FuelPriceItem[]; priceDate: string | null; tier: string }> {
  const html = await fetchText('https://giaxanghomnay.com', { timeoutMs: 8_000 });
  const parsed = parseGxhnNationalHtml(html);
  if (parsed.prices.length === 0) throw new Error('GiaXangHomNay fallback returned empty table');
  return { ...parsed, tier: 'gxhn' };
}

async function fetchFromWebGia(): Promise<{ prices: FuelPriceItem[]; priceDate: string | null; tier: string }> {
  const html = await fetchText('https://webgia.com/gia-xang-dau/petrolimex/', { timeoutMs: 8_000 });
  const parsed = parseWebGiaHtml(html);
  if (parsed.prices.length === 0) throw new Error('WebGia fallback returned empty table');
  return { ...parsed, tier: 'webgia' };
}

export async function scrapePetrolimex(): Promise<ScraperResult> {
  const tiers = [fetchFromPlxApi, fetchFromGxhn, fetchFromWebGia];
  let lastError: unknown;

  for (const fn of tiers) {
    try {
      const result = await fn();
      return {
        prices: result.prices,
        scrapedAt: new Date().toISOString(),
        source: 'https://www.petrolimex.com.vn',
        priceDate: result.priceDate,
        priceDateSource: result.tier,
        sourceTier: result.tier,
      };
    } catch (error) {
      lastError = error;
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error('All Petrolimex tiers failed');
}
