import * as cheerio from 'cheerio';
import { fetchText } from '../services/http-client.js';
import type { FuelPriceItem, ProvinceScraperResult, ScraperResult } from '../types/index.js';
import { parseGxhnNationalHtml } from './petrolimex.js';
import { createFuelItem, deduplicatePrices, parsePrice, toISODate } from './utils.js';

const GXHN_BASE_URL = 'https://giaxanghomnay.com';

export async function scrapeGiaxanghomnay(): Promise<ScraperResult> {
  const html = await fetchText(GXHN_BASE_URL, { timeoutMs: 10_000 });
  const parsed = parseGxhnNationalHtml(html);

  if (parsed.prices.length === 0) {
    throw new Error('GiaXangHomNay returned empty price table');
  }

  return {
    prices: parsed.prices,
    scrapedAt: new Date().toISOString(),
    source: GXHN_BASE_URL,
    priceDate: parsed.priceDate,
    priceDateSource: parsed.priceDate ? 'gxhn-html' : null,
  };
}

export function parseGxhnProvinceHtml(
  html: string,
  slug: string
): Omit<ProvinceScraperResult, 'scrapedAt' | 'source'> {
  const $ = cheerio.load(html);
  const provinceName =
    $('h1')
      .first()
      .text()
      .replace(/giá xăng dầu/gi, '')
      .replace(/hôm nay/gi, '')
      .trim() || slug;

  const bodyText = $('body').text();
  const region: '1' | '2' = /vùng 2/i.test(bodyText) ? '2' : '1';

  const dateInputVal = $('input[type="date"]').val();
  const dateInput = typeof dateInputVal === 'string' ? dateInputVal : null;
  const priceDateRaw = dateInput ?? bodyText.match(/(\d{1,2}\/\d{1,2}\/\d{4})/)?.[1] ?? null;

  const items: FuelPriceItem[] = [];
  $('table').each((_, table) => {
    if (items.length > 0) return;
    $(table)
      .find('tbody tr, tr')
      .each((__, row) => {
        const cells = $(row).find('td');
        if (cells.length < 2) return;
        const name = $(cells[0]).text().trim();
        if (!/xăng|dầu|ron|do\b|diesel|hỏa/i.test(name)) return;
        const price = parsePrice($(cells[cells.length - 1]).text());
        if (price !== null) {
          items.push(
            createFuelItem(
              name,
              region === '1' ? price : null,
              region === '2' ? price : null,
              null
            )
          );
        }
      });
  });

  return {
    prices: deduplicatePrices(items),
    priceDate: toISODate(priceDateRaw),
    priceDateSource: 'gxhn-province',
    provinceName,
    region,
  };
}

export async function scrapeProvincePrice(slug: string): Promise<ProvinceScraperResult> {
  const url = `${GXHN_BASE_URL}/tinh-tp/${encodeURIComponent(slug)}`;
  const html = await fetchText(url, { timeoutMs: 10_000 });
  const parsed = parseGxhnProvinceHtml(html, slug);

  if (parsed.prices.length === 0) {
    throw new Error(`No prices found for province "${slug}"`);
  }

  return {
    ...parsed,
    scrapedAt: new Date().toISOString(),
    source: url,
  };
}
