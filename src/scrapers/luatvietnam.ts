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

const LUATVIETNAM_URL = 'https://luatvietnam.vn/bang-gia-xang-dau-hom-nay.html';

export function parseLuatVietnamHtml(html: string): {
  prices: FuelPriceItem[];
  priceDate: string | null;
} {
  const $ = cheerio.load(html);
  const prices: FuelPriceItem[] = [];
  let headerDate: string | null = null;

  // LuatVietnam renders multiple tables: Table 0 = latest adjustment, Table 1 = previous period, Table 2+ = unrelated legal docs.
  // Pick the first table whose header/rows contain retail fuel products.
  $('table').each((_, table) => {
    if (prices.length > 0) return;

    const rows = $(table).find('tr').toArray();
    if (rows.length < 2) return;

    const headerCells = $(rows[0])
      .find('th, td')
      .map((__, c) => $(c).text().replace(/\s+/g, ' ').trim())
      .get();
    const headerJoined = headerCells.join(' ');
    const looksLikeFuelTable =
      /mặt\s*hàng|nhiên\s*liệu|giá\s*điều\s*chỉnh/i.test(headerJoined) ||
      rows.slice(1).some((r) => /xăng|dầu\s*do|dầu\s*hỏa|ron\s*95|ron\s*92/i.test($(r).text()));

    if (!looksLikeFuelTable) return;

    const headerDateMatch = headerJoined.match(/(\d{1,2}\/\d{1,2}\/\d{4})/);
    if (headerDateMatch?.[1]) {
      headerDate = toISODate(headerDateMatch[1]);
    }

    // Detect column indices dynamically (typically: [TT, Mặt hàng, Giá điều chỉnh, Chênh lệch])
    let nameIdx = headerCells.findIndex((h) => /mặt\s*hàng|nhiên\s*liệu|loại/i.test(h));
    let priceIdx = headerCells.findIndex((h) => /giá\s*điều\s*chỉnh|giá\s*bán|đồng\/lít/i.test(h) && !/chênh\s*lệch|tăng\/giảm/i.test(h));
    if (nameIdx < 0) nameIdx = headerCells.length >= 3 && /^tt|stt$/i.test(headerCells[0] ?? '') ? 1 : 0;
    if (priceIdx < 0) priceIdx = nameIdx + 1;

    for (const row of rows.slice(1)) {
      const cells = $(row)
        .find('th, td')
        .map((__, c) => $(c).text().replace(/\s+/g, ' ').trim())
        .get();
      if (cells.length <= Math.max(nameIdx, priceIdx)) continue;

      const rawName = cells[nameIdx] ?? '';
      const rawPrice = cells[priceIdx] ?? '';
      if (!/xăng|dầu|do\s*0|ron|hỏa|mazut/i.test(rawName)) continue;

      const parsed = parsePrice(rawPrice);
      if (parsed !== null) {
        prices.push(createFuelItem(rawName, null, null, parsed));
      }
    }
  });

  let priceDate: string | null = headerDate;
  if (!priceDate) {
    const headingDates = $('h1, h2, h3')
      .map((_, el) => $(el).text())
      .get()
      .flatMap((t) => [...t.matchAll(/(\d{1,2}\/\d{1,2}\/\d{4})/g)].map((m) => m[1] ?? ''));
    priceDate = pickMostLikelyPriceDate(headingDates, { maxAgeDays: 45 });
  }

  return {
    prices: deduplicatePrices(prices),
    priceDate,
  };
}

export async function scrapeLuatVietnam(): Promise<ScraperResult> {
  const html = await fetchText(LUATVIETNAM_URL, { timeoutMs: 12_000, useBrowserUA: true });
  const parsed = parseLuatVietnamHtml(html);

  if (parsed.prices.length === 0) {
    throw new Error('LuatVietnam returned empty prices');
  }

  return {
    prices: parsed.prices,
    scrapedAt: new Date().toISOString(),
    source: LUATVIETNAM_URL,
    priceDate: parsed.priceDate,
    priceDateSource: parsed.priceDate ? 'luatvietnam-html' : null,
  };
}
