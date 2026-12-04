import type { FuelPriceItem } from '../types/index.js';

const VN_OFFSET_MS = 7 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Returns today's calendar date in Vietnam timezone (UTC+7) as YYYY-MM-DD.
 */
export function getVietnamTodayISO(now: Date = new Date()): string {
  const vnTime = new Date(now.getTime() + VN_OFFSET_MS);
  const y = vnTime.getUTCFullYear();
  const m = String(vnTime.getUTCMonth() + 1).padStart(2, '0');
  const d = String(vnTime.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Parses a Vietnamese currency string into an integer (VND/lít).
 * Example: "24.730 đ" -> 24730, "24,730" -> 24730.
 * Enforces a realistic retail ceiling (<= 500,000 VND/lít) to guard against concatenated DOM spans.
 */
export function parsePrice(raw: string | number | null | undefined): number | null {
  if (typeof raw === 'number') {
    return Number.isFinite(raw) && raw >= 1000 && raw <= 500_000 ? Math.round(raw) : null;
  }
  if (!raw || typeof raw !== 'string') return null;
  const cleaned = raw.replace(/[^\d]/g, '');
  if (!cleaned) return null;
  const num = Number.parseInt(cleaned, 10);
  return Number.isNaN(num) || num < 1000 || num > 500_000 ? null : num;
}

/**
 * Deduplicates fuel price items by trimmed lowercase name, preserving the first occurrence.
 */
export function deduplicatePrices<T extends { name: string }>(prices: T[]): T[] {
  const seen = new Set<string>();
  return prices.filter((item) => {
    const key = item.name.trim().toLowerCase();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function isValidCalendarDate(year: number, month: number, day: number): boolean {
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

/**
 * Converts DD/MM/YYYY, DD-MM-YYYY, DD.MM.YYYY, or YYYY-MM-DD to strict ISO YYYY-MM-DD.
 */
export function toISODate(raw: string | null | undefined): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const isoMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    const y = Number(isoMatch[1]);
    const mo = Number(isoMatch[2]);
    const d = Number(isoMatch[3]);
    return isValidCalendarDate(y, mo, d)
      ? `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`
      : null;
  }

  const dmyMatch = trimmed.match(/(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})/);
  if (!dmyMatch) return null;

  const d = Number(dmyMatch[1]);
  const mo = Number(dmyMatch[2]);
  const y = Number(dmyMatch[3]);
  if (!isValidCalendarDate(y, mo, d)) return null;

  return `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

export interface DateValidationOptions {
  maxAgeDays?: number;
  minYear?: number;
  now?: Date;
}

/**
 * Validates and normalizes a fuel price effective date against Vietnam timezone (UTC+7).
 * Rejects future dates (> VN today) and overly stale dates (> maxAgeDays, default 35).
 */
export function normalizePriceDate(
  raw: string | null | undefined,
  options: DateValidationOptions = {}
): string | null {
  const iso = toISODate(raw);
  if (!iso) return null;

  const maxAgeDays = options.maxAgeDays ?? 35;
  const minYear = options.minYear ?? 2020;
  const year = Number(iso.slice(0, 4));
  if (year < minYear) return null;

  const vnTodayISO = getVietnamTodayISO(options.now);
  const candidateMs = Date.parse(`${iso}T00:00:00.000Z`);
  const todayMs = Date.parse(`${vnTodayISO}T00:00:00.000Z`);

  if (Number.isNaN(candidateMs) || Number.isNaN(todayMs)) return null;

  const ageDays = Math.floor((todayMs - candidateMs) / DAY_MS);
  if (ageDays < 0 || ageDays > maxAgeDays) return null;

  return iso;
}

/**
 * Picks the most recent plausible effective price date from a list of date strings.
 */
export function pickMostLikelyPriceDate(
  candidates: readonly string[],
  options: DateValidationOptions = {}
): string | null {
  const maxAgeDays = options.maxAgeDays ?? 45;
  const valid: string[] = [];

  for (const raw of candidates) {
    const normalized = normalizePriceDate(raw, { ...options, maxAgeDays });
    if (normalized) valid.push(normalized);
  }

  if (valid.length === 0) return null;
  valid.sort((a, b) => b.localeCompare(a));
  return valid[0] ?? null;
}

/**
 * Formats YYYY-MM-DD -> DD/MM/YYYY for human display.
 */
export function formatDateDisplay(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  const [y, m, d] = parts;
  return d && m && y ? `${d}/${m}/${y}` : iso;
}

/**
 * Normalizes a Vietnamese fuel product name for reliable cross-distributor grouping.
 */
export function normalizeFuelName(name = ''): string {
  let n = name.toLowerCase().replace(/\s+/g, ' ').trim();
  if (n.includes('sinh học') || n.includes('không chì')) {
    n = n.replace(/sinh học\s*/g, '').replace(/không chì\s*/g, '');
  }
  n = n.replace(/ mức 2\b/g, '-ii').replace(/ mức 3\b/g, '-iii').replace(/ mức 5\b/g, '-v');
  n = n.replace(/-2\b/g, '-ii').replace(/-3\b/g, '-iii').replace(/-5\b/g, '-v');
  if (n.includes('điêzen') || n.includes('diezel') || n.includes('diesel') || n.includes('dầu do')) {
    n = n.replace(/dầu điêzen|dầu diesel|điêzen|diezel|diesel|dầu do/g, 'do');
  }
  n = n.replace(/0\.05/g, '0,05').replace(/0\.001/g, '0,001');
  return n.replace(/\s+-/g, '-').replace(/\s+/g, ' ').trim();
}

export function createFuelItem(
  name: string,
  region1: number | null,
  region2: number | null,
  price: number | null
): FuelPriceItem {
  return {
    name: name.trim(),
    region1,
    region2,
    price,
    unit: 'VND/lít',
  };
}

/** Canonical display names keyed by normalizeFuelName() output. */
const CANONICAL_FUEL_NAMES: Record<string, string> = {
  'xăng ron 95-v': 'Xăng RON 95-V',
  'xăng ron 95-iii': 'Xăng RON 95-III',
  'xăng e10 ron 95-v': 'Xăng E10 RON 95-V',
  'xăng e10 ron 95-iii': 'Xăng E10 RON 95-III',
  'xăng e5 ron 92-ii': 'Xăng E5 RON 92-II',
  'do 0,001s-v': 'DO 0,001S-V',
  'do 0,05s-ii': 'DO 0,05S-II',
  'dầu hỏa 2-k': 'Dầu hỏa 2-K',
  'dầu hỏa': 'Dầu hỏa 2-K',
  'dầu ko': 'Dầu hỏa 2-K',
  'dầu mazut 180cst 3.5s': 'Dầu Mazut 180CST 3.5S',
};

/**
 * Maps every distributor spelling ("Xăng E10 RON 95 Mức 3", "Xăng sinh học E10 RON 95-3",
 * "Dầu Điêzen 0.05S mức 2"…) to one canonical name so history and comparisons group correctly.
 */
export function toCanonicalFuelName(name: string): string {
  const key = normalizeFuelName(name).replace(/^dầu do /, 'do ');
  return CANONICAL_FUEL_NAMES[key] ?? name.trim().replace(/\s+/g, ' ');
}

/** Realistic retail bounds (VND/lít); anything outside is a parsing error. */
export function isPlausiblePrice(value: number | null | undefined): boolean {
  return typeof value === 'number' && Number.isFinite(value) && value >= 1000 && value <= 500_000;
}
