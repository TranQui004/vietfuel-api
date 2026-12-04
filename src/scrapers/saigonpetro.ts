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

const SP_BASE_URL = 'https://saigonpetro.com.vn';
const SP_PAGE_URL = `${SP_BASE_URL}/ban-le-xang-dau`;

export function parseSaigonPetroFragment(
  fragmentHtml: string,
  pageFallbackText = ''
): { prices: FuelPriceItem[]; priceDate: string | null } {
  const $p = cheerio.load(`<table>${fragmentHtml}</table>`);
  const items: FuelPriceItem[] = [];

  $p('tbody tr').each((_, row) => {
    const cols = $p(row).find('td');
    if (cols.length < 3 || $p(cols[0]).attr('colspan')) return;
    const name = cols.eq(1).text().trim();
    const price = parsePrice(cols.eq(2).text().trim());
    if (name && price !== null && /xăng|dầu|ron|do/i.test(name)) {
      items.push(createFuelItem(name, null, null, price));
    }
  });

  const apiText = $p.root().text();
  let apiDate: string | null = null;
  const dmyMatch = apiText.match(/ngày\s*(\d{1,2})[./](\d{1,2})[./](\d{4})/i);
  if (dmyMatch?.[1] && dmyMatch[2] && dmyMatch[3]) {
    apiDate = `${dmyMatch[1].padStart(2, '0')}/${dmyMatch[2].padStart(2, '0')}/${dmyMatch[3]}`;
  } else {
    const wordMatch = apiText.match(/ngày\s*(\d{1,2})\s*tháng\s*(\d{1,2})\s*năm\s*(\d{4})/i);
    if (wordMatch?.[1] && wordMatch[2] && wordMatch[3]) {
      apiDate = `${wordMatch[1].padStart(2, '0')}/${wordMatch[2].padStart(2, '0')}/${wordMatch[3]}`;
    }
  }

  const contextualDate = pageFallbackText.match(
    /Kể\s*[Tt]ừ[^\n]{0,120}?(\d{1,2}\/\d{1,2}\/\d{4})/
  );
  const dateCandidates = [...pageFallbackText.matchAll(/(\d{1,2}\/\d{1,2}\/\d{4})/g)].map(
    (m) => m[1] ?? ''
  );

  const priceDate =
    toISODate(apiDate ?? contextualDate?.[1]) ??
    pickMostLikelyPriceDate(dateCandidates, { maxAgeDays: 45 });

  return {
    prices: deduplicatePrices(items),
    priceDate,
  };
}

export async function scrapeSaigonPetro(): Promise<ScraperResult> {
  const pageHtml = await fetchText(SP_PAGE_URL, {
    timeoutMs: 10_000,
    useBrowserUA: false,
    headers: { Referer: SP_BASE_URL },
  });

  const $ = cheerio.load(pageHtml);
  const dataList = $('select[id="time"]').attr('data-list');
  if (!dataList) {
    throw new Error('SaigonPetro missing select#time[data-list]');
  }

  const apiUrl = `${SP_BASE_URL}/load-time?idtime=${encodeURIComponent(dataList)}&type=ban-le-xang-dau&eShow=.data-tb`;
  const fragmentHtml = await fetchText(apiUrl, {
    timeoutMs: 10_000,
    useBrowserUA: false,
    headers: { Referer: SP_PAGE_URL },
  });

  const parsed = parseSaigonPetroFragment(fragmentHtml, $.root().text());
  if (parsed.prices.length === 0) {
    throw new Error('SaigonPetro returned empty dataset');
  }

  return {
    prices: parsed.prices,
    scrapedAt: new Date().toISOString(),
    source: SP_PAGE_URL,
    priceDate: parsed.priceDate,
    priceDateSource: parsed.priceDate ? 'saigonpetro-api' : null,
  };
}
