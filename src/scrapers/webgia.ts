import { fetchText } from '../services/http-client.js';
import type { ScraperResult } from '../types/index.js';
import { parseWebGiaHtml } from './petrolimex.js';

const WEBGIA_URL = 'https://webgia.com/gia-xang-dau/petrolimex/';

export async function scrapeWebGia(): Promise<ScraperResult> {
  const html = await fetchText(WEBGIA_URL, { timeoutMs: 10_000 });
  const parsed = parseWebGiaHtml(html);

  if (parsed.prices.length === 0) {
    throw new Error('WebGia returned empty price table');
  }

  return {
    prices: parsed.prices,
    scrapedAt: new Date().toISOString(),
    source: WEBGIA_URL,
    priceDate: parsed.priceDate,
    priceDateSource: parsed.priceDate ? 'webgia-html' : null,
  };
}
