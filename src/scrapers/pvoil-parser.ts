import type { FuelPriceItem } from '../types/index.js';
import { createFuelItem, deduplicatePrices, parsePrice, pickMostLikelyPriceDate } from './utils.js';

export interface ProductSpec {
  name: string;
  matcher: RegExp;
}

/**
 * Matches both Roman numeral notation (-V, -III, -II) and Vietnamese "Mức 5 / Mức 3 / Mức 2"
 * notation adopted by Petrolimex, PVOil, and GiaXangHomNay.
 */
export const PRODUCT_SPECS: readonly ProductSpec[] = [
  {
    name: 'Xăng E10 RON 95-V',
    matcher: /xăng\s*(?:sinh\s*học\s*)?e10\s*ron\s*95\s*(?:[-–]\s*(?:v|5)|mức\s*5)\b/i,
  },
  {
    name: 'Xăng E10 RON 95-III',
    matcher: /xăng\s*(?:sinh\s*học\s*)?e10\s*ron\s*95\s*(?:[-–]\s*(?:iii|3)|mức\s*3)\b/i,
  },
  {
    name: 'Xăng RON 95-V',
    matcher: /xăng\s*(?:không\s*chì\s*)?ron\s*95\s*(?:[-–]\s*(?:v|5)|mức\s*5)\b/i,
  },
  {
    name: 'Xăng RON 95-III',
    matcher: /xăng\s*(?:không\s*chì\s*)?ron\s*95\s*(?:[-–]\s*(?:iii|3)|mức\s*3)\b/i,
  },
  {
    name: 'Xăng E5 RON 92-II',
    matcher: /xăng\s*(?:sinh\s*học\s*)?e5\s*ron\s*92\s*(?:[-–]\s*(?:ii|2)|mức\s*2)\b/i,
  },
  {
    name: 'DO 0,05S-II',
    matcher: /(?:dầu\s*)?do\s*0[,.]?05\s*s?\s*(?:[-–]\s*(?:ii|2)|mức\s*2)\b/i,
  },
  {
    name: 'DO 0,001S-V',
    matcher: /(?:dầu\s*)?do\s*0[,.]?001\s*s?\s*(?:[-–]\s*(?:v|5)|mức\s*5)\b/i,
  },
  {
    name: 'Dầu hỏa 2-K',
    matcher: /(?:dầu\s*(?:hỏa|hoa|2\s*[-–]?\s*k|ko)|kerosene\s*2[-–]?k)\b/i,
  },
  {
    name: 'Dầu Mazut 180CST 3.5S',
    matcher: /(?:mazut|fo\s*180|180\s*cst)\b/i,
  },
];

const PRICE_PATTERN = /\d{2}[,.]\d{3}(?:[,.]\d{3})?/g;
const DATE_PATTERN = /(\d{1,2}[/-]\d{1,2}[/-]\d{4})/g;

export function isAntiBotPage(text = '', title = ''): boolean {
  const combined = `${title}\n${text}`.toLowerCase();
  return [
    'just a moment',
    'security verification',
    'enable javascript and cookies to continue',
    '__cf_chl',
  ].some((marker) => combined.includes(marker));
}

export function extractDateFromText(text: string): string | null {
  const candidates = [...String(text || '').matchAll(DATE_PATTERN)].map((m) => m[1] ?? '');
  return pickMostLikelyPriceDate(candidates, { maxAgeDays: 35 });
}

export function mapLineToCanonical(line: string): string | null {
  for (const spec of PRODUCT_SPECS) {
    if (spec.matcher.test(line)) return spec.name;
  }
  return null;
}

export function extractPvoilPricesFromText(text: string): FuelPriceItem[] {
  const lines = String(text || '')
    .split('\n')
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter(Boolean);

  const rawPrices: FuelPriceItem[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i] ?? '';
    const nextLine = lines[i + 1] ?? '';

    const canonicalName = mapLineToCanonical(line);
    if (!canonicalName) continue;

    const pricesInLine = line.match(PRICE_PATTERN) ?? [];
    const pricesInNextLine = nextLine.match(PRICE_PATTERN) ?? [];
    const candidate = pricesInLine.at(-1) ?? pricesInNextLine.at(0) ?? null;
    const parsed = parsePrice(candidate);

    if (parsed !== null) {
      rawPrices.push(createFuelItem(canonicalName, null, null, parsed));
    }
  }

  if (rawPrices.length === 0) {
    const whole = String(text || '');
    for (const spec of PRODUCT_SPECS) {
      const nearRegex = new RegExp(`${spec.matcher.source}[\\s\\S]{0,110}?(${PRICE_PATTERN.source})`, 'gi');
      let match: RegExpExecArray | null;
      while ((match = nearRegex.exec(whole)) !== null) {
        const parsed = parsePrice(match[1]);
        if (parsed !== null) {
          rawPrices.push(createFuelItem(spec.name, null, null, parsed));
        }
      }
    }
  }

  const finalPrices = deduplicatePrices(rawPrices);
  return finalPrices.length >= 3 ? finalPrices : [];
}
