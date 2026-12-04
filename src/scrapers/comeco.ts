import * as cheerio from 'cheerio';
import { fetchText } from '../services/http-client.js';
import type { FuelPriceItem, ScraperResult } from '../types/index.js';
import {
  createFuelItem,
  deduplicatePrices,
  parsePrice,
  pickMostLikelyPriceDate,
  toISODate,
} from './utils.js';

const COMECO_URL = 'https://comeco.vn';

export function parseComecoHtml(html: string): {
  prices: FuelPriceItem[];
  priceDate: string | null;
} {
  const $ = cheerio.load(html);
  const rawItems: Array<{ name: string; rawPrice: string }> = [];

  const heading = $('span.section-title-main')
    .filter((_, el) => $(el).text().includes('Giá bán lẻ xăng dầu'))
    .first();

  if (heading.length > 0) {
    const section = heading.closest('.col-inner');
    section.find('.col-inner').each((_, col) => {
      const name = $(col).find('h5').first().text().trim();
      // Read h2 directly (not "h2 span") because COMECO sometimes nests <span><span>18.580</span></span>
      const h2Text = $(col).find('h2').first().text().trim();
      const firstPriceToken = h2Text.match(/\d{2}[.,]\d{3}/)?.[0] ?? h2Text;
      if (name && firstPriceToken && /\d{4,}/.test(firstPriceToken.replace(/[.,]/g, ''))) {
        rawItems.push({ name, rawPrice: firstPriceToken });
      }
    });
  }

  if (rawItems.length === 0) {
    const textBlocks = $.root().text().split(/\n/);
    let currentName = '';
    for (let i = 0; i < textBlocks.length; i++) {
      const line = (textBlocks[i] ?? '').trim();
      if (line === 'Xăng' || line === 'Dầu') {
        const nextLine = (textBlocks[i + 1] ?? '').trim();
        currentName = `${line} ${nextLine}`.trim();
        i++;
      } else if (currentName && /^[\d.,]{5,}$/.test(line)) {
        rawItems.push({ name: currentName, rawPrice: line });
        currentName = '';
      } else {
        currentName = '';
      }
    }
  }

  const prices: FuelPriceItem[] = [];
  for (const item of rawItems) {
    const parsed = parsePrice(item.rawPrice);
    if (parsed !== null) {
      prices.push(createFuelItem(item.name, null, null, parsed));
    }
  }

  const fullText = $.root().text();
  const ctxMatch =
    fullText.match(
      /Gi[aá]\s*b[aá]n\s*lẻ\s*xăng\s*d[aầ]u[\s\S]{0,300}?Gi[aá]\s*điều\s*chỉnh\s*từ[^\n]{0,100}?(\d{1,2}\/\d{1,2}\/\d{4})/i
    ) ??
    fullText.match(/Gi[aá]\s*điều\s*chỉnh\s*từ[^\n]{0,100}?(\d{1,2}\/\d{1,2}\/\d{4})/i);
  const dateCandidates = [...fullText.matchAll(/(\d{1,2}\/\d{1,2}\/\d{4})/g)].map((m) => m[1] ?? '');

  const priceDate =
    toISODate(ctxMatch?.[1]) ?? pickMostLikelyPriceDate(dateCandidates, { maxAgeDays: 45 });

  return {
    prices: deduplicatePrices(prices),
    priceDate,
  };
}

export async function scrapeComeco(): Promise<ScraperResult> {
  const html = await fetchText(COMECO_URL, { timeoutMs: 12_000, useBrowserUA: false });
  const parsed = parseComecoHtml(html);

  if (parsed.prices.length === 0) {
    throw new Error('COMECO returned empty prices');
  }

  return {
    prices: parsed.prices,
    scrapedAt: new Date().toISOString(),
    source: COMECO_URL,
    priceDate: parsed.priceDate,
    priceDateSource: parsed.priceDate ? 'comeco-html' : null,
  };
}
