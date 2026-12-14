import type { DBAdapter } from '../types/index.js';
import { BRAND_LABELS, buildGoogleMapsUrl, getFuelCatalogEntry } from './fuels.js';
import {
  StationUpsertInputSchema,
  type FuelCode,
  type StationBrand,
  type StationFuelView,
  type StationQueryFilters,
  type StationSummary,
  type StationUpsertInput,
  type VerificationLevel,
} from './types.js';

interface RawStationRow {
  id: string;
  name: string;
  brand: StationBrand;
  owned_by: string | null;
  province_slug: string | null;
  province_name: string | null;
  district: string | null;
  address: string;
  lat: number | null;
  lng: number | null;
  phone: string | null;
  open_hours: string | null;
  google_maps_url: string | null;
  has_auto_pumps: number;
  has_self_service: number;
  services_json: string | null;
  verification_level: VerificationLevel;
  source_url: string;
  updated_at: string;
}

interface RawStationFuelRow {
  station_id: string;
  fuel_code: FuelCode;
  raw_label: string | null;
  verification_level: VerificationLevel;
}

interface RawFuelStatsRow {
  fuel_code: FuelCode;
  total: number;
  official: number;
  brand_default: number;
}

async function runAll<T>(stmt: { all<U = T>(): Promise<{ results?: U[] } | U[]> | { results?: U[] } | U[] }): Promise<T[]> {
  const res = await stmt.all<T>();
  return Array.isArray(res) ? res : res.results ?? [];
}

function isMissingTableError(err: unknown): boolean {
  return String(err).toLowerCase().includes('no such table');
}

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(a)));
}

function mapStationRow(
  row: RawStationRow,
  fuels: StationFuelView[],
  distanceKm?: number | null
): StationSummary {
  let services: string[] = [];
  if (row.services_json) {
    try {
      const parsed = JSON.parse(row.services_json) as unknown;
      if (Array.isArray(parsed)) {
        services = parsed.filter((x): x is string => typeof x === 'string');
      }
    } catch {
      services = [];
    }
  }

  return {
    id: row.id,
    name: row.name,
    brand: row.brand,
    brandLabel: BRAND_LABELS[row.brand] ?? row.brand,
    ownedBy: row.owned_by,
    provinceSlug: row.province_slug,
    provinceName: row.province_name,
    district: row.district,
    address: row.address,
    lat: row.lat,
    lng: row.lng,
    ...(distanceKm !== undefined ? { distanceKm } : {}),
    phone: row.phone,
    openHours: row.open_hours,
    googleMapsUrl: buildGoogleMapsUrl({
      googleMapsUrl: row.google_maps_url,
      lat: row.lat,
      lng: row.lng,
      name: row.name,
      address: row.address,
    }),
    hasAutoPumps: Boolean(row.has_auto_pumps),
    hasSelfService: Boolean(row.has_self_service),
    services,
    verificationLevel: row.verification_level,
    sourceUrl: row.source_url,
    updatedAt: row.updated_at,
    fuels,
  };
}

export async function upsertStationsBatch(
  db: DBAdapter,
  stations: StationUpsertInput[]
): Promise<{ upsertedStations: number; upsertedFuels: number; skippedUnchanged: number }> {
  if (!stations.length) return { upsertedStations: 0, upsertedFuels: 0, skippedUnchanged: 0 };

  const validated = stations.map((raw) => StationUpsertInputSchema.parse(raw));
  const ids = validated.map((s) => s.id);

  // Fetch existing stations & fuels in batches of 90 to stay well under SQLite's 999 bind-param limit
  const existingStations = new Map<string, Record<string, unknown>>();
  const existingFuels = new Map<string, string>();
  const ID_CHUNK = 90;
  for (let i = 0; i < ids.length; i += ID_CHUNK) {
    const slice = ids.slice(i, i + ID_CHUNK);
    const placeholders = slice.map(() => '?').join(',');
    const stRows = await runAll<Record<string, unknown>>(
      db
        .prepare(
          `SELECT id, external_id, name, brand, owned_by, province_slug, province_name, district, address, lat, lng, phone, open_hours, google_maps_url, has_auto_pumps, has_self_service, services_json, verification_level, source_url FROM fuel_stations WHERE id IN (${placeholders})`
        )
        .bind(...slice)
    );
    for (const r of stRows) {
      existingStations.set(String(r.id), r);
    }

    const fRows = await runAll<RawStationFuelRow>(
      db
        .prepare(
          `SELECT station_id, fuel_code, raw_label, verification_level FROM station_fuels WHERE station_id IN (${placeholders})`
        )
        .bind(...slice)
    );
    const byStation = new Map<string, string[]>();
    for (const f of fRows) {
      const list = byStation.get(f.station_id) ?? [];
      list.push(`${f.fuel_code}|${f.raw_label ?? ''}|${f.verification_level}`);
      byStation.set(f.station_id, list);
    }
    for (const [sid, list] of byStation.entries()) {
      existingFuels.set(sid, list.sort().join('\n'));
    }
  }

  const upsertStationSql = `
    INSERT INTO fuel_stations (
      id, external_id, name, brand, owned_by, province_slug, province_name,
      district, address, lat, lng, phone, open_hours, google_maps_url,
      has_auto_pumps, has_self_service, services_json, verification_level,
      source_url, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      external_id = excluded.external_id,
      name = excluded.name,
      brand = excluded.brand,
      owned_by = excluded.owned_by,
      province_slug = excluded.province_slug,
      province_name = excluded.province_name,
      district = excluded.district,
      address = excluded.address,
      lat = excluded.lat,
      lng = excluded.lng,
      phone = excluded.phone,
      open_hours = excluded.open_hours,
      google_maps_url = excluded.google_maps_url,
      has_auto_pumps = excluded.has_auto_pumps,
      has_self_service = excluded.has_self_service,
      services_json = excluded.services_json,
      verification_level = excluded.verification_level,
      source_url = excluded.source_url,
      updated_at = excluded.updated_at
  `;
  const deleteFuelsSql = `DELETE FROM station_fuels WHERE station_id = ?`;
  const insertFuelSql = `
    INSERT OR REPLACE INTO station_fuels (station_id, fuel_code, raw_label, verification_level)
    VALUES (?, ?, ?, ?)
  `;

  let upsertedStations = 0;
  let upsertedFuels = 0;
  let skippedUnchanged = 0;
  const statements = [];

  for (const s of validated) {
    const prev = existingStations.get(s.id);
    const servicesJson = JSON.stringify(s.services);
    const stationChanged =
      !prev ||
      (prev.external_id ?? null) !== (s.externalId ?? null) ||
      prev.name !== s.name ||
      prev.brand !== s.brand ||
      (prev.owned_by ?? null) !== (s.ownedBy ?? null) ||
      (prev.province_slug ?? null) !== (s.provinceSlug ?? null) ||
      (prev.province_name ?? null) !== (s.provinceName ?? null) ||
      (prev.district ?? null) !== (s.district ?? null) ||
      prev.address !== s.address ||
      (prev.lat ?? null) !== s.lat ||
      (prev.lng ?? null) !== s.lng ||
      (prev.phone ?? null) !== (s.phone ?? null) ||
      (prev.open_hours ?? null) !== (s.openHours ?? null) ||
      (prev.google_maps_url ?? null) !== (s.googleMapsUrl ?? null) ||
      Boolean(prev.has_auto_pumps) !== Boolean(s.hasAutoPumps) ||
      Boolean(prev.has_self_service) !== Boolean(s.hasSelfService) ||
      (prev.services_json ?? '[]') !== servicesJson ||
      prev.verification_level !== s.verificationLevel ||
      prev.source_url !== s.sourceUrl;

    const newFuelSig = s.fuels
      .map((f) => `${f.fuelCode}|${f.rawLabel ?? ''}|${f.verificationLevel}`)
      .sort()
      .join('\n');
    const fuelsChanged = !prev || (existingFuels.get(s.id) ?? '') !== newFuelSig;

    if (!stationChanged && !fuelsChanged) {
      skippedUnchanged += 1;
      continue;
    }

    if (stationChanged) {
      statements.push(
        db.prepare(upsertStationSql).bind(
          s.id,
          s.externalId ?? null,
          s.name,
          s.brand,
          s.ownedBy ?? null,
          s.provinceSlug ?? null,
          s.provinceName ?? null,
          s.district ?? null,
          s.address,
          s.lat,
          s.lng,
          s.phone ?? null,
          s.openHours ?? null,
          s.googleMapsUrl ?? null,
          s.hasAutoPumps ? 1 : 0,
          s.hasSelfService ? 1 : 0,
          servicesJson,
          s.verificationLevel,
          s.sourceUrl,
          s.updatedAt
        )
      );
      upsertedStations += 1;
    }

    if (fuelsChanged) {
      statements.push(db.prepare(deleteFuelsSql).bind(s.id));
      for (const f of s.fuels) {
        statements.push(
          db.prepare(insertFuelSql).bind(s.id, f.fuelCode, f.rawLabel ?? null, f.verificationLevel)
        );
        upsertedFuels += 1;
      }
    }
  }

  if (statements.length > 0) {
    if (db.batch) {
      const CHUNK = 100;
      for (let i = 0; i < statements.length; i += CHUNK) {
        await db.batch(statements.slice(i, i + CHUNK));
      }
    } else {
      for (const stmt of statements) {
        await stmt.run();
      }
    }
  }

  return { upsertedStations, upsertedFuels, skippedUnchanged };
}

export async function listFuelCatalogStats(
  db: DBAdapter
): Promise<Map<FuelCode, { total: number; official: number; brandDefault: number }>> {
  try {
    const rows = await runAll<RawFuelStatsRow>(
      db.prepare(`
        SELECT
          fuel_code,
          COUNT(*) AS total,
          SUM(CASE WHEN verification_level = 'official' THEN 1 ELSE 0 END) AS official,
          SUM(CASE WHEN verification_level = 'brand_default' THEN 1 ELSE 0 END) AS brand_default
        FROM station_fuels
        GROUP BY fuel_code
      `)
    );

    const map = new Map<FuelCode, { total: number; official: number; brandDefault: number }>();
    for (const r of rows) {
      map.set(r.fuel_code, {
        total: Number(r.total) || 0,
        official: Number(r.official) || 0,
        brandDefault: Number(r.brand_default) || 0,
      });
    }
    return map;
  } catch (err) {
    if (isMissingTableError(err)) {
      console.warn('[StationsRepo] station_fuels table missing. Run `npm run db:init:local` to initialize D1.');
      return new Map();
    }
    throw err;
  }
}

async function loadFuelsForStations(
  db: DBAdapter,
  stationIds: string[]
): Promise<Map<string, StationFuelView[]>> {
  const map = new Map<string, StationFuelView[]>();
  if (!stationIds.length) return map;

  const placeholders = stationIds.map(() => '?').join(', ');
  const rows = await runAll<RawStationFuelRow>(
    db
      .prepare(
        `SELECT station_id, fuel_code, raw_label, verification_level FROM station_fuels WHERE station_id IN (${placeholders})`
      )
      .bind(...stationIds)
  );

  for (const r of rows) {
    const meta = getFuelCatalogEntry(r.fuel_code);
    const list = map.get(r.station_id) ?? [];
    list.push({
      fuelCode: r.fuel_code,
      nameVi: meta.nameVi,
      nameEn: meta.nameEn,
      rawLabel: r.raw_label,
      verificationLevel: r.verification_level,
    });
    map.set(r.station_id, list);
  }

  return map;
}

export async function queryStations(
  db: DBAdapter,
  filters: StationQueryFilters
): Promise<{ total: number; items: StationSummary[] }> {
  try {
    const conditions: string[] = [];
    const params: unknown[] = [];

    if (filters.province) {
      conditions.push('s.province_slug = ?');
      params.push(filters.province);
    }

    if (filters.brand) {
      conditions.push('s.brand = ?');
      params.push(filters.brand);
    }

    if (filters.q) {
      const like = `%${filters.q.trim()}%`;
      conditions.push('(s.name LIKE ? OR s.address LIKE ? OR COALESCE(s.district, \'\') LIKE ?)');
      params.push(like, like, like);
    }

    if (filters.fuel) {
      if (filters.verifiedOnly) {
        conditions.push(
          `EXISTS (SELECT 1 FROM station_fuels sf WHERE sf.station_id = s.id AND sf.fuel_code = ? AND sf.verification_level = 'official')`
        );
      } else {
        conditions.push(
          `EXISTS (SELECT 1 FROM station_fuels sf WHERE sf.station_id = s.id AND sf.fuel_code = ?)`
        );
      }
      params.push(filters.fuel);
    } else if (filters.verifiedOnly) {
      conditions.push(
        `EXISTS (SELECT 1 FROM station_fuels sf WHERE sf.station_id = s.id AND sf.verification_level = 'official')`
      );
    }

    const hasGps = typeof filters.lat === 'number' && typeof filters.lng === 'number';
    const radiusKm = filters.radiusKm ?? 10;
    if (hasGps) {
      const lat = filters.lat as number;
      const lng = filters.lng as number;
      const latDelta = radiusKm / 111.32;
      const cosLat = Math.max(0.2, Math.cos((lat * Math.PI) / 180));
      const lngDelta = radiusKm / (111.32 * cosLat);
      conditions.push('s.lat IS NOT NULL AND s.lng IS NOT NULL');
      conditions.push('s.lat BETWEEN ? AND ?');
      conditions.push('s.lng BETWEEN ? AND ?');
      params.push(lat - latDelta, lat + latDelta, lng - lngDelta, lng + lngDelta);
    }

    const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const limit = Math.min(100, Math.max(1, filters.limit ?? 20));
    const offset = Math.max(0, filters.offset ?? 0);

    if (hasGps) {
      const lat = filters.lat as number;
      const lng = filters.lng as number;
      const candidates = await runAll<RawStationRow>(
        db.prepare(`SELECT s.* FROM fuel_stations s ${whereSql}`).bind(...params)
      );

      const withDist = candidates
        .map((row) => ({
          row,
          distanceKm: Math.round(haversineKm(lat, lng, row.lat!, row.lng!) * 100) / 100,
        }))
        .filter((x) => x.distanceKm <= radiusKm)
        .sort((a, b) => a.distanceKm - b.distanceKm);

      const total = withDist.length;
      const page = withDist.slice(offset, offset + limit);
      const fuelMap = await loadFuelsForStations(
        db,
        page.map((p) => p.row.id)
      );

      return {
        total,
        items: page.map((p) => mapStationRow(p.row, fuelMap.get(p.row.id) ?? [], p.distanceKm)),
      };
    }

    const countRows = await runAll<{ total: number }>(
      db.prepare(`SELECT COUNT(*) AS total FROM fuel_stations s ${whereSql}`).bind(...params)
    );
    const total = Number(countRows[0]?.total ?? 0);

    const rows = await runAll<RawStationRow>(
      db
        .prepare(`SELECT s.* FROM fuel_stations s ${whereSql} ORDER BY s.brand ASC, s.name ASC LIMIT ? OFFSET ?`)
        .bind(...params, limit, offset)
    );

    const fuelMap = await loadFuelsForStations(
      db,
      rows.map((r) => r.id)
    );

    return {
      total,
      items: rows.map((r) => mapStationRow(r, fuelMap.get(r.id) ?? [])),
    };
  } catch (err) {
    if (isMissingTableError(err)) {
      console.warn('[StationsRepo] fuel_stations table missing. Run `npm run db:init:local` to initialize D1.');
      return { total: 0, items: [] };
    }
    throw err;
  }
}

export async function getStationById(db: DBAdapter, id: string): Promise<StationSummary | null> {
  try {
    const rows = await runAll<RawStationRow>(
      db.prepare(`SELECT * FROM fuel_stations WHERE id = ? LIMIT 1`).bind(id)
    );
    const row = rows[0];
    if (!row) return null;

    const fuelMap = await loadFuelsForStations(db, [row.id]);
    return mapStationRow(row, fuelMap.get(row.id) ?? []);
  } catch (err) {
    if (isMissingTableError(err)) {
      console.warn('[StationsRepo] fuel_stations table missing. Run `npm run db:init:local` to initialize D1.');
      return null;
    }
    throw err;
  }
}
