import * as cheerio from 'cheerio';
import { fetchText } from '../services/http-client.js';
import type { FuelPriceItem, ScraperResult } from '../types/index.js';
import { createFuelItem, deduplicatePrices, parsePrice } from './utils.js';

const PETROTIMES_API_URL = 'https://petrotimesgroup.com/site/get-petro';

function normalizePetrotimesName(raw: string): string {
  if (/^DO\s/i.test(raw)) return `Dầu ${raw}`;
  let result = raw.replace(/RON(\d)/i, 'RON $1');
  result = result.replace(/Xăng\s+RON\s+92/i, 'Xăng E5 RON 92');
  return result;
}

export function parsePetrotimesHtml(html: string): FuelPriceItem[] {
  const $ = cheerio.load(html);
  const items: FuelPriceItem[] = [];

  $('.table-item').each((_, el) => {
    const ps = $(el).find('p');
    if (ps.length < 3) return;
    const rawName = ps.eq(0).text().trim();
    if (!rawName || /Sản phẩm/i.test(rawName)) return;

    const name = normalizePetrotimesName(rawName);
    const region1 = parsePrice(ps.eq(1).text().trim());
    const region2 = parsePrice(ps.eq(2).text().trim());

    if (region1 !== null && /xăng|dầu|do|ron/i.test(name)) {
      items.push(createFuelItem(name, region1, region2, null));
    }
  });

  return deduplicatePrices(items);
}

export async function scrapePetrotimes(): Promise<ScraperResult> {
  const html = await fetchText(PETROTIMES_API_URL, {
    timeoutMs: 10_000,
    useBrowserUA: false,
    headers: { Referer: 'https://petrotimesgroup.com/' },
  });

  const prices = parsePetrotimesHtml(html);
  if (prices.length === 0) {
    throw new Error('PetroTimes returned empty prices');
  }

  return {
    prices,
    scrapedAt: new Date().toISOString(),
    source: 'https://petrotimesgroup.com',
    priceDate: null,
    priceDateSource: null,
  };
}
