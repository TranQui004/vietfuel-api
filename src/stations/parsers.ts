import * as cheerio from 'cheerio';
import {
  buildGoogleMapsUrl,
  normalizeStationFuelLabel,
  resolveProvinceSlug,
  SAIGON_PETRO_DEFAULT_FUELS,
} from './fuels.js';
import type { FuelCode, StationFuelInput, StationUpsertInput } from './types.js';

interface RawPetrolimexStation {
  ID?: string;
  Title?: string;
  OwnedBy?: string;
  Address?: string;
  County?: string;
  District?: string;
  Province?: string;
  GPSLocation?: string;
  WorkingTimes?: string;
  Phone?: string;
  Goods?: string;
  Services?: string;
  PumpsForAutos?: boolean;
  SelfService?: boolean;
  // LeaderName, LeaderMobile, Email are intentionally omitted (zero PII).
}

function splitDelimited(raw: string | null | undefined): string[] {
  if (!raw || !raw.trim()) return [];
  if (raw.includes('#')) {
    return raw
      .split('#')
      .map((s) => s.trim())
      .filter(Boolean);
  }
  // Split by comma only when followed by whitespace/letter (avoid splitting "DO 0,001S")
  return raw
    .split(/,\s*(?=[A-Za-zÀ-ỹĐđ])/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function parseVietnamGps(raw: string | null | undefined): { lat: number | null; lng: number | null } {
  if (!raw || !raw.trim()) return { lat: null, lng: null };
  const parts = raw.split(',').map((p) => Number.parseFloat(p.trim()));
  if (parts.length < 2) return { lat: null, lng: null };
  const [lat, lng] = parts;
  if (
    typeof lat !== 'number' ||
    typeof lng !== 'number' ||
    !Number.isFinite(lat) ||
    !Number.isFinite(lng)
  ) {
    return { lat: null, lng: null };
  }
  // Vietnam bounding box sanity check (lat ~7..24, lng ~101..115)
  if (lat < 7 || lat > 25 || lng < 100 || lng > 115) {
    return { lat: null, lng: null };
  }
  return { lat, lng };
}

function dedupeStationFuels(items: StationFuelInput[]): StationFuelInput[] {
  const seen = new Set<FuelCode>();
  const out: StationFuelInput[] = [];
  for (const item of items) {
    if (seen.has(item.fuelCode)) continue;
    seen.add(item.fuelCode);
    out.push(item);
  }
  return out;
}

/**
 * Parses Petrolimex VIEApps CMS station objects (`portals.petrolimex.com.vn`).
 * Station & per-station fuels are `official`. Manager PII is never read or stored.
 */
export function parsePetrolimexStationsPayload(
  objects: unknown[],
  updatedAt = new Date().toISOString()
): StationUpsertInput[] {
  const results: StationUpsertInput[] = [];

  for (const entry of objects) {
    if (!entry || typeof entry !== 'object') continue;
    const raw = entry as RawPetrolimexStation;
    const extId = raw.ID?.trim();
    const name = raw.Title?.trim();
    if (!extId || !name) continue;

    const addressParts = [raw.Address, raw.County, raw.District, raw.Province]
      .map((s) => s?.trim())
      .filter((s): s is string => Boolean(s));
    const address = addressParts.join(', ') || name;

    const prov = resolveProvinceSlug(raw.Province, address);
    const { lat, lng } = parseVietnamGps(raw.GPSLocation);

    const fuels: StationFuelInput[] = [];
    for (const label of splitDelimited(raw.Goods)) {
      const code = normalizeStationFuelLabel(label);
      if (code) {
        fuels.push({
          fuelCode: code,
          rawLabel: label.slice(0, 120),
          verificationLevel: 'official',
        });
      }
    }

    const services = splitDelimited(raw.Services).slice(0, 20);

    results.push({
      id: `petrolimex:${extId}`,
      externalId: extId,
      name: name.slice(0, 200),
      brand: 'petrolimex',
      ownedBy: raw.OwnedBy?.trim().slice(0, 160) || null,
      provinceSlug: prov.slug,
      provinceName: prov.name,
      district: (raw.District?.trim() || raw.County?.trim() || null)?.slice(0, 100) ?? null,
      address: address.slice(0, 320),
      lat,
      lng,
      phone: raw.Phone?.trim().slice(0, 60) || null,
      openHours: raw.WorkingTimes?.trim().slice(0, 80) || '24/7',
      googleMapsUrl: buildGoogleMapsUrl({ lat, lng, name, address }),
      hasAutoPumps: Boolean(raw.PumpsForAutos),
      hasSelfService: Boolean(raw.SelfService),
      services,
      verificationLevel: 'official',
      sourceUrl: 'https://www.petrolimex.com.vn/stations.html',
      updatedAt,
      fuels: dedupeStationFuels(fuels),
    });
  }

  return results;
}

/**
 * Parses COMECO static HTML (`https://comeco.vn/he-thong-chi-nhanh-xang-dau/`).
 * Coordinates are kept `null` (never fabricated). Fuels are `official`.
 */
export function parseComecoStationsHtml(
  html: string,
  updatedAt = new Date().toISOString()
): StationUpsertInput[] {
  const $ = cheerio.load(html);
  const results: StationUpsertInput[] = [];
  const seenIds = new Set<string>();

  $('h3').each((idx, el) => {
    const title = $(el).text().replace(/\s+/g, ' ').trim();
    if (!/chi nhánh xăng dầu|cửa hàng xăng dầu|chxd/i.test(title)) return;

    const container = $(el).parent();
    const comecoSourceUrl = `https://comeco.vn/he-thong-chi-nhanh-xang-dau/#:~:text=${encodeURIComponent(title)}`;
    const paragraphs = container
      .find('p')
      .map((_, p) => $(p).text().replace(/\s+/g, ' ').trim())
      .get();

    let address = '';
    let phone: string | null = null;
    let openHours: string | null = null;
    let rawFuelLine = '';

    for (const line of paragraphs) {
      if (/^địa chỉ\s*:/i.test(line)) {
        address = line.replace(/^địa chỉ\s*:/i, '').trim();
      } else if (/^điện thoại\s*:/i.test(line)) {
        phone = line.replace(/^điện thoại\s*:/i, '').trim() || null;
      } else if (/^thời gian hoạt động\s*:/i.test(line)) {
        openHours = line.replace(/^thời gian hoạt động\s*:/i, '').trim() || null;
      } else if (/^các mặt hàng đang bán\s*:/i.test(line)) {
        rawFuelLine = line.replace(/^các mặt hàng đang bán\s*:/i, '').trim();
      }
    }

    if (!address) return;

    const numMatch = title.match(/\b(\d{1,3})\b/);
    const slugKey = numMatch?.[1] ? `cn-${numMatch[1].padStart(2, '0')}` : `idx-${idx + 1}`;
    const id = `comeco:${slugKey}`;
    if (seenIds.has(id)) return;
    seenIds.add(id);

    const mapHref = container.find('a[href*="google.com/maps"], a[href*="maps.app.goo.gl"]').attr('href')?.trim() || null;
    const prov = resolveProvinceSlug(null, address);

    const fuels: StationFuelInput[] = [];
    for (const label of splitDelimited(rawFuelLine)) {
      const code = normalizeStationFuelLabel(label);
      if (code) {
        fuels.push({
          fuelCode: code,
          rawLabel: label.slice(0, 120),
          verificationLevel: 'official',
        });
      }
    }

    results.push({
      id,
      externalId: slugKey,
      name: `COMECO — ${title}`.slice(0, 200),
      brand: 'comeco',
      ownedBy: 'COMECO',
      provinceSlug: prov.slug ?? 'ho-chi-minh',
      provinceName: prov.name ?? 'TP. Hồ Chí Minh',
      district: null,
      address: address.slice(0, 320),
      lat: null,
      lng: null,
      phone: phone?.slice(0, 60) ?? null,
      openHours: openHours?.slice(0, 80) ?? null,
      googleMapsUrl: buildGoogleMapsUrl({ googleMapsUrl: mapHref, name: title, address }),
      hasAutoPumps: false,
      hasSelfService: false,
      services: [],
      verificationLevel: 'official',
      sourceUrl: comecoSourceUrl,
      updatedAt,
      fuels: dedupeStationFuels(fuels),
    });
  });

  return results;
}

/**
 * Parses Saigon Petro static HTML (`https://saigonpetro.com.vn/dai-ly-xang-dau`).
 * Location is `official`; coordinates are `null`; fuels are strictly `brand_default`.
 */
export function parseSaigonPetroStationsHtml(
  html: string,
  updatedAt = new Date().toISOString()
): StationUpsertInput[] {
  const $ = cheerio.load(html);
  const results: StationUpsertInput[] = [];
  const seenIds = new Set<string>();

  $('tbody tr').each((idx, row) => {
    const name = $(row).find('td.name').text().replace(/\s+/g, ' ').trim();
    const address = $(row).find('td.address').text().replace(/\s+/g, ' ').trim();
    if (!name || !address) return;

    const rawProvince = $(row).find('td.district').text().replace(/\s+/g, ' ').trim();
    const phone = $(row).find('td.phone').text().replace(/\s+/g, ' ').trim() || null;
    const mapHref = $(row).find('td.link a').attr('href')?.trim() || null;
    const rowNum = $(row).find('td').first().text().trim();
    const extId = rowNum && /^\d+$/.test(rowNum) ? rowNum : String(idx + 1);
    const id = `saigonpetro:${extId}`;
    if (seenIds.has(id)) return;
    seenIds.add(id);

    const prov = resolveProvinceSlug(rawProvince, address);

    const fuels: StationFuelInput[] = SAIGON_PETRO_DEFAULT_FUELS.map((fuelCode) => ({
      fuelCode,
      rawLabel: null,
      verificationLevel: 'brand_default',
    }));

    results.push({
      id,
      externalId: extId,
      name: name.slice(0, 200),
      brand: 'saigonpetro',
      ownedBy: 'Saigon Petro',
      provinceSlug: prov.slug,
      provinceName: prov.name,
      district: null,
      address: address.slice(0, 320),
      lat: null,
      lng: null,
      phone: phone?.slice(0, 60) ?? null,
      openHours: null,
      googleMapsUrl: buildGoogleMapsUrl({ googleMapsUrl: mapHref, name, address }),
      hasAutoPumps: false,
      hasSelfService: false,
      services: [],
      verificationLevel: 'official',
      sourceUrl: `https://saigonpetro.com.vn/dai-ly-xang-dau#:~:text=${encodeURIComponent(name)}`,
      updatedAt,
      fuels,
    });
  });

  return results;
}

export interface StationOverrideEntry {
  stationId: string;
  removeFuels?: string[];
  addFuels?: StationFuelInput[];
  openHours?: string;
  note?: string;
  verifiedAt?: string;
}

/**
 * Applies verified community overrides (e.g., discontinued fuels) without mutating inputs.
 */
export function applyStationOverrides(
  stations: StationUpsertInput[],
  overrides: StationOverrideEntry[]
): StationUpsertInput[] {
  if (!overrides.length) return stations;
  const byId = new Map<string, StationOverrideEntry>(overrides.map((o) => [o.stationId, o]));

  return stations.map((s) => {
    const ov = byId.get(s.id);
    if (!ov) return s;

    const removeSet = new Set(ov.removeFuels ?? []);
    let fuels = s.fuels.filter((f) => !removeSet.has(f.fuelCode));
    if (ov.addFuels?.length) {
      const existingCodes = new Set(fuels.map((f) => f.fuelCode));
      for (const af of ov.addFuels) {
        if (!existingCodes.has(af.fuelCode)) {
          fuels = [...fuels, af];
          existingCodes.add(af.fuelCode);
        }
      }
    }

    return {
      ...s,
      openHours: ov.openHours ?? s.openHours,
      fuels,
    };
  });
}
