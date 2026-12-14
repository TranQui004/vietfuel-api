import fs from 'node:fs';
import path from 'node:path';
import { createSqliteAdapter } from '../src/node.js';
import {
  applyStationOverrides,
  parseComecoStationsHtml,
  parsePetrolimexStationsPayload,
  parseSaigonPetroStationsHtml,
  type StationOverrideEntry,
} from '../src/stations/parsers.js';
import { upsertStationsBatch } from '../src/stations/repository.js';
import { StationUpsertInputSchema, type StationUpsertInput } from '../src/stations/types.js';

const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

interface PlxSearchResponse {
  Pagination?: {
    TotalRecords?: number;
    TotalPages?: number;
  };
  Objects?: unknown[];
}

function toBase64Url(str: string): string {
  return Buffer.from(str, 'utf8')
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

async function fetchPetrolimexStations(): Promise<StationUpsertInput[]> {
  const PageSize = 100;
  let pageNumber = 1;
  let totalPages = 1;
  const allObjects: unknown[] = [];

  do {
    const reqPayload = {
      FilterBy: {
        And: [
          { SystemID: { Equals: '6783dc1271ff449e95b74a9520964169' } },
          { RepositoryID: { Equals: 'a95451e23b474fe5886bfb7cf843f53c' } },
          { RepositoryEntityID: { Equals: 'fc001e95204947538c944d3e8195d2dd' } },
          { Status: { Equals: 'Published' } },
        ],
      },
      SortBy: { Created: 'Ascending' },
      Pagination: { TotalRecords: -1, TotalPages: 0, PageSize, PageNumber: pageNumber },
    };
    const encoded = toBase64Url(JSON.stringify(reqPayload));
    const url = `https://portals.petrolimex.com.vn/~apis/portals/cms.item/search?x-request=${encoded}`;
    const res = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
      signal: AbortSignal.timeout(20_000),
    });
    if (!res.ok) {
      throw new Error(`Petrolimex stations API HTTP ${res.status} on page ${pageNumber}`);
    }
    const body = (await res.json()) as PlxSearchResponse;
    if (typeof body.Pagination?.TotalPages === 'number' && body.Pagination.TotalPages > 0) {
      totalPages = body.Pagination.TotalPages;
    }
    if (Array.isArray(body.Objects)) {
      allObjects.push(...body.Objects);
    }
    pageNumber += 1;
    if (pageNumber <= totalPages) {
      await new Promise((r) => setTimeout(r, 120));
    }
  } while (pageNumber <= totalPages);

  return parsePetrolimexStationsPayload(allObjects);
}

async function fetchComecoStations(): Promise<StationUpsertInput[]> {
  const res = await fetch('https://comeco.vn/he-thong-chi-nhanh-xang-dau/', {
    headers: { 'User-Agent': USER_AGENT, Accept: 'text/html' },
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) throw new Error(`COMECO HTTP ${res.status}`);
  return parseComecoStationsHtml(await res.text());
}

async function fetchSaigonPetroStations(): Promise<StationUpsertInput[]> {
  const res = await fetch('https://saigonpetro.com.vn/dai-ly-xang-dau', {
    headers: { 'User-Agent': USER_AGENT, Accept: 'text/html' },
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) throw new Error(`Saigon Petro HTTP ${res.status}`);
  return parseSaigonPetroStationsHtml(await res.text());
}

function sqlStr(v: string | null | undefined): string {
  if (v === null || v === undefined) return 'NULL';
  return `'${v.replace(/'/g, "''")}'`;
}

function sqlNum(v: number | null | undefined): string {
  if (typeof v !== 'number' || !Number.isFinite(v)) return 'NULL';
  return String(v);
}

function writeD1SqlChunks(stations: StationUpsertInput[], outDir: string): string[] {
  fs.mkdirSync(outDir, { recursive: true });
  const CHUNK_SIZE = 250;
  const files: string[] = [];

  for (let i = 0; i < stations.length; i += CHUNK_SIZE) {
    const chunk = stations.slice(i, i + CHUNK_SIZE);
    const lines: string[] = [];
    for (const s of chunk) {
      lines.push(
        `INSERT INTO fuel_stations (id, external_id, name, brand, owned_by, province_slug, province_name, district, address, lat, lng, phone, open_hours, google_maps_url, has_auto_pumps, has_self_service, services_json, verification_level, source_url, updated_at) VALUES (${sqlStr(s.id)}, ${sqlStr(s.externalId)}, ${sqlStr(s.name)}, ${sqlStr(s.brand)}, ${sqlStr(s.ownedBy)}, ${sqlStr(s.provinceSlug)}, ${sqlStr(s.provinceName)}, ${sqlStr(s.district)}, ${sqlStr(s.address)}, ${sqlNum(s.lat)}, ${sqlNum(s.lng)}, ${sqlStr(s.phone)}, ${sqlStr(s.openHours)}, ${sqlStr(s.googleMapsUrl)}, ${s.hasAutoPumps ? 1 : 0}, ${s.hasSelfService ? 1 : 0}, ${sqlStr(JSON.stringify(s.services))}, ${sqlStr(s.verificationLevel)}, ${sqlStr(s.sourceUrl)}, ${sqlStr(s.updatedAt)}) ON CONFLICT(id) DO UPDATE SET external_id=excluded.external_id, name=excluded.name, brand=excluded.brand, owned_by=excluded.owned_by, province_slug=excluded.province_slug, province_name=excluded.province_name, district=excluded.district, address=excluded.address, lat=excluded.lat, lng=excluded.lng, phone=excluded.phone, open_hours=excluded.open_hours, google_maps_url=excluded.google_maps_url, has_auto_pumps=excluded.has_auto_pumps, has_self_service=excluded.has_self_service, services_json=excluded.services_json, verification_level=excluded.verification_level, source_url=excluded.source_url, updated_at=excluded.updated_at WHERE excluded.name IS NOT fuel_stations.name OR excluded.address IS NOT fuel_stations.address OR excluded.source_url IS NOT fuel_stations.source_url OR excluded.lat IS NOT fuel_stations.lat OR excluded.lng IS NOT fuel_stations.lng OR excluded.phone IS NOT fuel_stations.phone OR excluded.open_hours IS NOT fuel_stations.open_hours OR excluded.google_maps_url IS NOT fuel_stations.google_maps_url OR excluded.verification_level IS NOT fuel_stations.verification_level;`
      );
      lines.push(`DELETE FROM station_fuels WHERE station_id = ${sqlStr(s.id)};`);
      for (const f of s.fuels) {
        lines.push(
          `INSERT OR REPLACE INTO station_fuels (station_id, fuel_code, raw_label, verification_level) VALUES (${sqlStr(s.id)}, ${sqlStr(f.fuelCode)}, ${sqlStr(f.rawLabel)}, ${sqlStr(f.verificationLevel)});`
        );
      }
    }
    const filePath = path.join(outDir, `stations-part-${String(files.length + 1).padStart(2, '0')}.sql`);
    fs.writeFileSync(filePath, lines.join('\n') + '\n', 'utf8');
    files.push(filePath);
  }
  return files;
}

async function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes('--dry-run');
  const local = args.includes('--local');
  const d1SqlIdx = args.indexOf('--d1-sql');
  const d1SqlDir = d1SqlIdx >= 0 ? args[d1SqlIdx + 1] : undefined;
  const apiUrlIdx = args.indexOf('--api-url');
  const apiUrl = apiUrlIdx >= 0 ? args[apiUrlIdx + 1]?.replace(/\/+$/, '') : undefined;

  const importJsonIdx = args.indexOf('--import-json');
  const importJsonPath = importJsonIdx >= 0 ? args[importJsonIdx + 1] : undefined;

  let allRaw: StationUpsertInput[];
  if (importJsonPath) {
    const resolved = path.resolve(process.cwd(), importJsonPath);
    const rawText = fs.readFileSync(resolved, 'utf8');
    const parsedJson = JSON.parse(rawText);
    const items = Array.isArray(parsedJson) ? parsedJson : parsedJson?.stations;
    if (!Array.isArray(items)) {
      throw new Error(`Invalid JSON in ${resolved}: expected an array or { stations: [...] }`);
    }
    allRaw = items;
    console.log(`[sync-stations] Loaded ${allRaw.length} stations from ${importJsonPath}`);
  } else {
    console.log('[sync-stations] Fetching official station lists (Petrolimex, COMECO, Saigon Petro)...');
    const [plx, comeco, sgp] = await Promise.all([
      fetchPetrolimexStations(),
      fetchComecoStations(),
      fetchSaigonPetroStations(),
    ]);
    allRaw = [...plx, ...comeco, ...sgp];
    console.log(
      `[sync-stations] Parsed sources: Petrolimex=${plx.length}, COMECO=${comeco.length}, SaigonPetro=${sgp.length}`
    );
  }

  const overridesPath = path.resolve(process.cwd(), 'src', 'stations', 'overrides.json');
  const overrides: StationOverrideEntry[] = fs.existsSync(overridesPath)
    ? (JSON.parse(fs.readFileSync(overridesPath, 'utf8')) as StationOverrideEntry[])
    : [];
  const withOverrides = applyStationOverrides(allRaw, overrides);
  const validated = withOverrides.map((item) => StationUpsertInputSchema.parse(item));

  const withGps = validated.filter((s) => s.lat !== null && s.lng !== null).length;
  const officialFuelRows = validated.reduce(
    (sum, s) => sum + s.fuels.filter((f) => f.verificationLevel === 'official').length,
    0
  );
  const brandDefaultFuelRows = validated.reduce(
    (sum, s) => sum + s.fuels.filter((f) => f.verificationLevel === 'brand_default').length,
    0
  );

  console.log(
    `[sync-stations] Validated ${validated.length} stations total`
  );
  console.log(
    `[sync-stations] GPS=${withGps}/${validated.length} | FuelRows: official=${officialFuelRows}, brand_default=${brandDefaultFuelRows}`
  );

  if (dryRun) {
    console.log('[sync-stations] --dry-run complete.');
    return;
  }

  if (local) {
    const dbPath = process.env.DB_FILE
      ? path.resolve(process.cwd(), process.env.DB_FILE)
      : path.resolve(process.cwd(), 'data', 'history.db');
    const schemaPath = path.resolve(process.cwd(), 'src', 'db', 'schema.sql');
    const db = createSqliteAdapter(dbPath, schemaPath);
    const res = await upsertStationsBatch(db, validated);
    console.log(`[sync-stations] Local SQLite upserted: ${res.upsertedStations} stations, ${res.upsertedFuels} fuel rows.`);
  }

  if (d1SqlDir) {
    const files = writeD1SqlChunks(validated, path.resolve(process.cwd(), d1SqlDir));
    console.log(`[sync-stations] Generated ${files.length} D1 SQL chunk files in ${d1SqlDir}`);
  }

  if (apiUrl) {
    const token = process.env.ADMIN_TOKEN;
    if (!token) throw new Error('ADMIN_TOKEN environment variable is required with --api-url');
    const BATCH = 100;
    for (let i = 0; i < validated.length; i += BATCH) {
      const slice = validated.slice(i, i + BATCH);
      const res = await fetch(`${apiUrl}/api/v1/admin/stations/sync`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ stations: slice }),
      });
      if (!res.ok) {
        throw new Error(`API sync failed at batch ${i}: HTTP ${res.status} ${await res.text()}`);
      }
    }
    console.log(`[sync-stations] Pushed ${validated.length} stations to ${apiUrl}`);
  }
}

main().catch((err) => {
  console.error('[sync-stations] Error:', err);
  process.exit(1);
});
