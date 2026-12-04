import * as cheerio from 'cheerio';
import { fetchText } from '../services/http-client.js';
import type { FuelPriceItem, ScraperResult } from '../types/index.js';
import { createFuelItem, deduplicatePrices, parsePrice, toISODate } from './utils.js';

const MIPEC_PRICE_URL = 'https://www.mipec.com.vn/pages/gia-xang-dau-ban-le';
const MIPEC_NEWS_URL = 'https://www.mipec.com.vn/blogs/tin-tuc';

export function parseMipecPriceHtml(html: string): FuelPriceItem[] {
  const $ = cheerio.load(html);
  const items: FuelPriceItem[] = [];

  $('table tr')
    .slice(1)
    .each((_, row) => {
      const cells = $(row).find('td');
      if (cells.length < 3) return;
      const name = $(cells[0]).text().trim();
      const r1 = parsePrice($(cells[1]).text());
      const r2 = parsePrice($(cells[2]).text());
      if (name && r1 !== null) {
        items.push(createFuelItem(name, r1, r2, null));
      }
    });

  return deduplicatePrices(items);
}

export function parseMipecNewsDate(html: string): string | null {
  const $ = cheerio.load(html);
  const bodyText = $('body').text();
  const match = bodyText.match(/ĐIỀU CHỈNH GIÁ XĂNG DẦU[^0-9]*?(\d{1,2}\/\d{1,2}\/\d{4})/i);
  return toISODate(match?.[1]);
}

export async function scrapeMipec(): Promise<ScraperResult> {
  const [priceHtml, newsResult] = await Promise.all([
    fetchText(MIPEC_PRICE_URL, { timeoutMs: 10_000 }),
    fetchText(MIPEC_NEWS_URL, { timeoutMs: 6_000, retries: 0 }).catch(() => null),
  ]);

  const prices = parseMipecPriceHtml(priceHtml);
  if (prices.length === 0) {
    throw new Error('Mipec returned empty price table');
  }

  const priceDate = newsResult ? parseMipecNewsDate(newsResult) : null;

  return {
    prices,
    scrapedAt: new Date().toISOString(),
    source: MIPEC_PRICE_URL,
    priceDate,
    priceDateSource: priceDate ? 'mipec-news' : null,
  };
}
