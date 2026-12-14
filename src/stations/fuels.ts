import provincesData from '../config/provinces.json' with { type: 'json' };
import type { ProvinceInfo } from '../types/index.js';
import type { FuelCode, StationBrand } from './types.js';

export interface FuelCatalogEntry {
  code: FuelCode;
  nameVi: string;
  nameEn: string;
  category: 'gasoline' | 'diesel' | 'kerosene';
  isHighlight: boolean;
}

export const FUEL_CATALOG: readonly FuelCatalogEntry[] = [
  {
    code: 'do-0001s-v',
    nameVi: 'Dầu DO 0,001S-V (Euro 5)',
    nameEn: 'Diesel DO 0,001S-V (Euro 5)',
    category: 'diesel',
    isHighlight: true,
  },
  {
    code: 'ron-95-v',
    nameVi: 'Xăng RON 95-V (Euro 5)',
    nameEn: 'Gasoline RON 95-V (Euro 5)',
    category: 'gasoline',
    isHighlight: true,
  },
  {
    code: 'e10-ron-95-v',
    nameVi: 'Xăng E10 RON 95-V',
    nameEn: 'Gasoline E10 RON 95-V',
    category: 'gasoline',
    isHighlight: true,
  },
  {
    code: 'e10-ron-95-iii',
    nameVi: 'Xăng E10 RON 95-III',
    nameEn: 'Gasoline E10 RON 95-III',
    category: 'gasoline',
    isHighlight: true,
  },
  {
    code: 'ron-95-iii',
    nameVi: 'Xăng RON 95-III',
    nameEn: 'Gasoline RON 95-III',
    category: 'gasoline',
    isHighlight: false,
  },
  {
    code: 'e5-ron-92-ii',
    nameVi: 'Xăng E5 RON 92-II',
    nameEn: 'Gasoline E5 RON 92-II',
    category: 'gasoline',
    isHighlight: false,
  },
  {
    code: 'do-005s-ii',
    nameVi: 'Dầu DO 0,05S-II',
    nameEn: 'Diesel DO 0,05S-II',
    category: 'diesel',
    isHighlight: false,
  },
  {
    code: 'dau-hoa-2k',
    nameVi: 'Dầu hỏa 2-K',
    nameEn: 'Kerosene 2-K',
    category: 'kerosene',
    isHighlight: false,
  },
] as const;

const FUEL_BY_CODE = new Map<FuelCode, FuelCatalogEntry>(FUEL_CATALOG.map((f) => [f.code, f]));

export function getFuelCatalogEntry(code: FuelCode): FuelCatalogEntry {
  return FUEL_BY_CODE.get(code)!;
}

export const BRAND_LABELS: Record<StationBrand, string> = {
  petrolimex: 'Petrolimex',
  comeco: 'COMECO',
  saigonpetro: 'Saigon Petro',
  pvoil: 'PVOil',
  mipec: 'Mipec',
};

/**
 * Saigon Petro does not list per-station fuels on its public table.
 * These are strictly marked `verificationLevel: 'brand_default'` (never `'official'`).
 */
export const SAIGON_PETRO_DEFAULT_FUELS: readonly FuelCode[] = [
  'e5-ron-92-ii',
  'ron-95-iii',
  'do-005s-ii',
];

export const REFERENCE_PRICE_DISCLAIMER = {
  vi: 'Giá bán lẻ tham khảo theo thương hiệu và khu vực, không phải giá thực tế đã xác minh tại cột bơm của trạm.',
  en: 'Reference retail prices by brand and pricing zone only, not verified pump prices at this specific station.',
} as const;

export function normalizeAscii(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Normalizes raw station fuel labels from Petrolimex (`Goods`) and COMECO into canonical `FuelCode`.
 * Returns `null` for non-fuel goods (lubricants, insurance, etc.).
 */
export function normalizeStationFuelLabel(raw: string): FuelCode | null {
  const s = normalizeAscii(raw);
  if (!s) return null;

  if (
    s.includes('dau nhon') ||
    s.includes('nhot') ||
    s.includes('bao hiem') ||
    s.includes('castrol') ||
    s.includes('mobil') ||
    s.includes('nuoc giat') ||
    s.includes('gas')
  ) {
    return null;
  }

  if (s.includes('0,001s') || s.includes('0.001s') || s.includes('do-v') || s.includes('do v')) {
    return 'do-0001s-v';
  }
  if (s.includes('0,05s') || s.includes('0.05s') || (s.includes('do') && s.includes('muc 2'))) {
    return 'do-005s-ii';
  }
  if (s.includes('dau hoa') || s.includes('2-k') || s.includes('2k')) {
    return 'dau-hoa-2k';
  }
  if (s.includes('e10')) {
    if (s.includes('95-v') || s.includes('95 v') || s.includes('muc 5')) return 'e10-ron-95-v';
    return 'e10-ron-95-iii';
  }
  if (s.includes('e5') || s.includes('ron 92')) {
    return 'e5-ron-92-ii';
  }
  if (s.includes('95')) {
    if (s.includes('95-v') || s.includes('95 v') || s.includes('muc 5')) return 'ron-95-v';
    return 'ron-95-iii';
  }

  return null;
}

const PROVINCE_LIST = provincesData as ProvinceInfo[];
const PROVINCE_BY_SLUG = new Map<string, ProvinceInfo>(PROVINCE_LIST.map((p) => [p.slug, p]));
const PROVINCE_BY_NORM_NAME = new Map<string, ProvinceInfo>(
  PROVINCE_LIST.map((p) => [normalizeAscii(p.name), p])
);

const PROVINCE_ALIASES: Record<string, string> = {
  'hcm': 'ho-chi-minh',
  'tp hcm': 'ho-chi-minh',
  'tp. hcm': 'ho-chi-minh',
  'tp.hcm': 'ho-chi-minh',
  'tphcm': 'ho-chi-minh',
  'thanh pho ho chi minh': 'ho-chi-minh',
  'tp ho chi minh': 'ho-chi-minh',
  'sai gon': 'ho-chi-minh',
  'ha noi': 'ha-noi',
  'tp ha noi': 'ha-noi',
  'thanh pho ha noi': 'ha-noi',
  'da nang': 'da-nang',
  'hai phong': 'hai-phong',
  'can tho': 'can-tho',
  'ba ria vung tau': 'ba-ria-vung-tau',
  'ba ria - vung tau': 'ba-ria-vung-tau',
  'thua thien hue': 'thua-thien-hue',
  'thua thien - hue': 'thua-thien-hue',
  'hue': 'thua-thien-hue',
  'dac lac': 'dak-lak',
  'dak lak': 'dak-lak',
  'dac nong': 'dak-nong',
  'dak nong': 'dak-nong',
  'kon tum': 'kon-tum',
  'khanh hoa': 'khanh-hoa',
};

export function resolveProvinceSlug(
  rawProvince: string | null | undefined,
  fallbackAddress?: string
): { slug: string | null; name: string | null; region: '1' | '2' | null } {
  const candidates = [rawProvince, fallbackAddress].filter((v): v is string => Boolean(v && v.trim()));

  for (const candidate of candidates) {
    const norm = normalizeAscii(candidate).replace(/^(tinh|thanh pho|tp\.?)\s+/, '');
    const aliasSlug = PROVINCE_ALIASES[norm];
    if (aliasSlug) {
      const p = PROVINCE_BY_SLUG.get(aliasSlug);
      if (p) return { slug: p.slug, name: p.name, region: p.region };
    }
    const direct = PROVINCE_BY_NORM_NAME.get(norm);
    if (direct) return { slug: direct.slug, name: direct.name, region: direct.region };

    for (const [aliasKey, slug] of Object.entries(PROVINCE_ALIASES)) {
      if (norm.includes(aliasKey)) {
        const p = PROVINCE_BY_SLUG.get(slug);
        if (p) return { slug: p.slug, name: p.name, region: p.region };
      }
    }
    for (const p of PROVINCE_LIST) {
      if (norm.includes(normalizeAscii(p.name))) {
        return { slug: p.slug, name: p.name, region: p.region };
      }
    }
  }

  return { slug: null, name: rawProvince?.trim() || null, region: null };
}

export function getProvinceRegion(slug: string | null | undefined): '1' | '2' | null {
  if (!slug) return null;
  return PROVINCE_BY_SLUG.get(slug)?.region ?? null;
}

export function buildGoogleMapsUrl(station: {
  googleMapsUrl?: string | null;
  lat?: number | null;
  lng?: number | null;
  name: string;
  address: string;
}): string {
  if (station.googleMapsUrl && /^https?:\/\//i.test(station.googleMapsUrl)) {
    return station.googleMapsUrl;
  }
  if (typeof station.lat === 'number' && typeof station.lng === 'number') {
    return `https://www.google.com/maps/search/?api=1&query=${station.lat},${station.lng}`;
  }
  const q = encodeURIComponent(`${station.name}, ${station.address}`);
  return `https://www.google.com/maps/search/?api=1&query=${q}`;
}
