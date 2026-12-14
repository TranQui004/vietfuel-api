import path from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { insertFuelPricesHistory } from '../../src/db/repository.js';
import { buildCanonicalCacheUrl, shouldBypassEdgeCache } from '../../src/middleware/edge-cache.js';
import { resetRateLimiterForTests } from '../../src/middleware/rate-limit.js';
import { createSqliteAdapter } from '../../src/node.js';
import { updateFuelPrices, updateProvincePrice } from '../../src/services/cache.js';
import type { AppBindings, KVStore } from '../../src/types/index.js';

const SCHEMA_PATH = path.resolve(process.cwd(), 'src/db/schema.sql');

class InMemoryKV implements KVStore {
  private readonly store = new Map<string, string>();

  async get<T = unknown>(
    key: string,
    options: { type?: 'text' | 'json' } | 'text' | 'json' = 'text'
  ): Promise<T | string | null> {
    const val = this.store.get(key);
    if (val === undefined) return null;
    const type = typeof options === 'object' ? options.type : options;
    return type === 'json' ? (JSON.parse(val) as T) : val;
  }

  async put(key: string, value: string): Promise<void> {
    this.store.set(key, value);
  }

  async delete(key: string): Promise<void> {
    this.store.delete(key);
  }

  async list(options: { prefix?: string } = {}) {
    const prefix = options.prefix ?? '';
    const keys = [...this.store.keys()]
      .filter((k) => k.startsWith(prefix))
      .map((name) => ({ name }));
    return { keys, list_complete: true };
  }
}

describe('VietFuel API v2 Integration', () => {
  const app = createApp();
  let kv: InMemoryKV;
  let env: AppBindings;

  beforeEach(async () => {
    resetRateLimiterForTests();
    kv = new InMemoryKV();
    const db = createSqliteAdapter(':memory:', SCHEMA_PATH);
    env = {
      FUEL_CACHE: kv,
      DB: db,
      ADMIN_TOKEN: 'secret-test-token',
      ENVIRONMENT: 'production',
      STORAGE_CACHE_LABEL: 'InMemoryKV (test)',
      STORAGE_DB_LABEL: 'SQLite :memory: (test)',
    };

    const now = new Date().toISOString();
    const today = now.slice(0, 10);

    const plxData = {
      source: 'https://www.petrolimex.com.vn',
      scrapedAt: now,
      priceDate: today,
      prices: [
        { name: 'Xăng RON 95-III', region1: 20540, region2: 20950, price: null, unit: 'VND/lít' },
        { name: 'DO 0,05S-II', region1: 18500, region2: 18870, price: null, unit: 'VND/lít' },
      ],
    };

    await updateFuelPrices(kv, 'petrolimex', plxData);
    await insertFuelPricesHistory(db, 'petrolimex', plxData);

    await updateProvincePrice(kv, 'ha-noi', {
      source: 'https://giaxanghomnay.com/tinh-tp/ha-noi',
      scrapedAt: now,
      priceDate: today,
      provinceName: 'Hà Nội',
      region: '1',
      prices: [
        { name: 'Xăng RON 95-III', region1: 20540, region2: null, price: null, unit: 'VND/lít' },
      ],
    });
  });

  it('serves API discovery root and valid OpenAPI 3.1 document', async () => {
    const rootRes = await app.request('/', {}, env);
    expect(rootRes.status).toBe(200);
    const rootJson = (await rootRes.json()) as { version: string };
    expect(rootJson.version).toBe('2.0.0');

    const docRes = await app.request('/openapi.json', {}, env);
    expect(docRes.status).toBe(200);
    const doc = (await docRes.json()) as { openapi: string; paths: Record<string, unknown> };
    expect(doc.openapi).toBe('3.1.0');
    expect(doc.paths['/api/v1/fuel-prices']).toBeDefined();
    expect(doc.paths['/api/v1/admin/cache/clear']).toBeDefined();
  });

  it('returns health, sources, and filtered provinces (v1 + legacy /api alias)', async () => {
    const healthRes = await app.request('/api/v1/health', {}, env);
    expect(healthRes.status).toBe(200);
    const health = (await healthRes.json()) as { success: boolean; version: string };
    expect(health.success).toBe(true);
    expect(health.version).toBe('2.0.0');

    const legacyProvinces = await app.request('/api/provinces?region=2', {}, env);
    expect(legacyProvinces.status).toBe(200);
    const provJson = (await legacyProvinces.json()) as {
      data: Array<{ region: string }>;
      meta: { filterApplied: string };
    };
    expect(provJson.data.every((p) => p.region === '2')).toBe(true);
    expect(provJson.meta.filterApplied).toBe('region=2');

    const searchProv = await app.request('/api/v1/provinces?q=ha-noi', {}, env);
    const searchJson = (await searchProv.json()) as { data: Array<{ slug: string }> };
    expect(searchJson.data.some((p) => p.slug === 'ha-noi')).toBe(true);
  });

  it('returns cached source and province prices and validates bad params', async () => {
    const plxRes = await app.request('/api/v1/fuel-prices/petrolimex', {}, env);
    expect(plxRes.status).toBe(200);
    expect(plxRes.headers.get('X-Cache')).toBe('HIT');
    const plx = (await plxRes.json()) as { data: Array<{ name: string }> };
    expect(plx.data).toHaveLength(2);

    const invalidSrc = await app.request('/api/v1/fuel-prices/nonexistent', {}, env);
    expect(invalidSrc.status).toBe(400);

    const provRes = await app.request('/api/v1/fuel-prices/province/ha-noi', {}, env);
    expect(provRes.status).toBe(200);
    expect(provRes.headers.get('X-Cache')).toBe('HIT');

    const badProv = await app.request('/api/v1/fuel-prices/province/atlantis', {}, env);
    expect(badProv.status).toBe(404);
  });

  it('queries history with filters and returns 501 when DB is missing', async () => {
    const res = await app.request('/api/v1/history?fuel=RON&limit=10', {}, env);
    expect(res.status).toBe(200);
    const body = (await res.json()) as { data: Array<{ fuelName: string }> };
    expect(body.data).toHaveLength(1);
    expect(body.data[0]?.fuelName).toContain('RON 95');

    const noDbRes = await app.request('/api/v1/history', {}, { ...env, DB: undefined });
    expect(noDbRes.status).toBe(501);
  });

  it('protects admin endpoints and ?refresh=1 with Bearer ADMIN_TOKEN', async () => {
    // Missing token -> 401
    const unauthClear = await app.request(
      '/api/v1/admin/cache/clear',
      { method: 'POST' },
      env
    );
    expect(unauthClear.status).toBe(401);

    // Wrong token -> 401
    const wrongClear = await app.request(
      '/api/v1/admin/cache/clear',
      { method: 'POST', headers: { Authorization: 'Bearer wrong-token' } },
      env
    );
    expect(wrongClear.status).toBe(401);

    // Unauthenticated ?refresh=1 -> 401
    const unauthRefresh = await app.request('/api/v1/fuel-prices/petrolimex?refresh=1', {}, env);
    expect(unauthRefresh.status).toBe(401);

    // Valid token -> 200 and clears KV
    const okClear = await app.request(
      '/api/v1/admin/cache/clear',
      { method: 'POST', headers: { Authorization: 'Bearer secret-test-token' } },
      env
    );
    expect(okClear.status).toBe(200);
    expect(await kv.get('fuel:v2:petrolimex')).toBeNull();

    // Production without ADMIN_TOKEN -> fail-closed 401
    const failClosed = await app.request(
      '/api/v1/admin/cache/clear',
      { method: 'POST' },
      { ...env, ADMIN_TOKEN: undefined, ENVIRONMENT: 'production' }
    );
    expect(failClosed.status).toBe(401);
  });

  it('enforces security middleware (blocked UA, disallowed method, payload size, headers)', async () => {
    const botRes = await app.request(
      '/api/v1/health',
      { headers: { 'User-Agent': 'sqlmap/1.7' } },
      env
    );
    expect(botRes.status).toBe(403);

    const methodRes = await app.request('/api/v1/fuel-prices', { method: 'DELETE' }, env);
    expect(methodRes.status).toBe(405);

    const bigPayloadRes = await app.request(
      '/api/v1/health',
      { headers: { 'Content-Length': '8192' } },
      env
    );
    expect(bigPayloadRes.status).toBe(413);

    const okRes = await app.request('/api/v1/health', {}, env);
    expect(okRes.headers.get('Content-Type')).toBe('application/json; charset=utf-8');
    expect(okRes.headers.get('X-Robots-Tag')).toBe('noindex, nofollow');
    expect(okRes.headers.get('X-Frame-Options')).toBe('DENY');
    expect(okRes.headers.get('Permissions-Policy')).toContain('geolocation=()');
    expect(okRes.headers.get('X-Request-Id')).toBeTruthy();

    // Negative Content-Length -> 400
    const badCl = await app.request('/api/v1/health', { headers: { 'Content-Length': '-5' } }, env);
    expect(badCl.status).toBe(400);
  });

  it('rejects inverted date ranges, invalid calendar dates, and malformed URI encoding on history', async () => {
    const inverted = await app.request('/api/v1/history?from=2026-12-10&to=2026-12-01', {}, env);
    expect(inverted.status).toBe(400);

    const invalidDate = await app.request('/api/v1/history?from=2026-02-31', {}, env);
    expect(invalidDate.status).toBe(400);

    const malformed = await app.request('/api/v1/history/%E0%A4%A', {}, env);
    expect(malformed.status).toBe(400);

    const docRes = await app.request('/openapi.json', {}, env);
    const doc = (await docRes.json()) as {
      components?: { securitySchemes?: Record<string, unknown> };
    };
    expect(doc.components?.securitySchemes?.bearerAuth).toBeDefined();
  });

  it('normalizes canonical edge cache URLs by stripping cache-busting params and sorting whitelisted params', () => {
    const raw =
      'https://vietfuel-api.tranqui.workers.dev/api/v1/history?rand=999&_=1700000&to=2026-12-05&from=2026-12-01&foo=bar&limit=10';
    expect(buildCanonicalCacheUrl(raw)).toBe(
      'https://vietfuel-api.tranqui.workers.dev/api/v1/history?from=2026-12-01&limit=10&to=2026-12-05'
    );

    const plain = 'https://vietfuel-api.tranqui.workers.dev/api/v1/fuel-prices?bust=12345';
    expect(buildCanonicalCacheUrl(plain)).toBe(
      'https://vietfuel-api.tranqui.workers.dev/api/v1/fuel-prices'
    );
  });

  it('enforces per-IP rate limits with X-RateLimit headers and 429 Retry-After', async () => {
    const clientHeaders = { 'CF-Connecting-IP': '203.0.113.42' };

    const first = await app.request('/api/v1/history?limit=1', { headers: clientHeaders }, env);
    expect(first.status).toBe(200);
    expect(first.headers.get('X-RateLimit-Limit')).toBe('25');
    expect(first.headers.get('X-RateLimit-Remaining')).toBe('24');
    expect(first.headers.get('X-RateLimit-Reset')).toBeTruthy();

    // Exhaust the 25/min heavy endpoint budget
    for (let i = 0; i < 24; i++) {
      const r = await app.request('/api/v1/history?limit=1', { headers: clientHeaders }, env);
      expect(r.status).toBe(200);
    }

    const blocked = await app.request('/api/v1/history?limit=1', { headers: clientHeaders }, env);
    expect(blocked.status).toBe(429);
    expect(blocked.headers.get('Retry-After')).toBeTruthy();
    expect(blocked.headers.get('X-RateLimit-Remaining')).toBe('0');
    const body = (await blocked.json()) as { success: boolean; error: { code: string } };
    expect(body.success).toBe(false);
    expect(body.error.code).toBe('RATE_LIMIT_EXCEEDED');

    // Different IP is unaffected
    const otherIp = await app.request(
      '/api/v1/history?limit=1',
      { headers: { 'CF-Connecting-IP': '203.0.113.99' } },
      env
    );
    expect(otherIp.status).toBe(200);
    expect(otherIp.headers.get('X-RateLimit-Remaining')).toBe('24');
  });

  it('bypasses shared edge cache for personal GPS queries and exposes station & fuel endpoints', async () => {
    expect(
      shouldBypassEdgeCache(new URL('https://vietfuel-api.tranqui.workers.dev/api/v1/stations?lat=21.02&lng=105.85'))
    ).toBe(true);
    expect(
      shouldBypassEdgeCache(new URL('https://vietfuel-api.tranqui.workers.dev/api/v1/stations?fuel=do-0001s-v&province=ha-noi'))
    ).toBe(false);

    const syncRes = await app.request(
      '/api/v1/admin/stations/sync',
      {
        method: 'POST',
        headers: {
          Authorization: 'Bearer secret-test-token',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          stations: [
            {
              id: 'petrolimex:test-1',
              name: 'PLX Test 1',
              brand: 'petrolimex',
              provinceSlug: 'ha-noi',
              provinceName: 'Hà Nội',
              address: 'Số 1 Hà Nội',
              lat: 21.0285,
              lng: 105.8542,
              verificationLevel: 'official',
              sourceUrl: 'https://www.petrolimex.com.vn/stations.html',
              updatedAt: new Date().toISOString(),
              fuels: [{ fuelCode: 'do-0001s-v', rawLabel: 'DO 0,001S Mức 5', verificationLevel: 'official' }],
            },
            {
              id: 'saigonpetro:test-1',
              name: 'SGP Test 1',
              brand: 'saigonpetro',
              provinceSlug: 'ho-chi-minh',
              provinceName: 'TP. Hồ Chí Minh',
              address: '259 An Dương Vương',
              lat: null,
              lng: null,
              verificationLevel: 'official',
              sourceUrl: 'https://saigonpetro.com.vn/dai-ly-xang-dau',
              updatedAt: new Date().toISOString(),
              fuels: [{ fuelCode: 'e5-ron-92-ii', rawLabel: null, verificationLevel: 'brand_default' }],
            },
          ],
        }),
      },
      env
    );
    expect(syncRes.status).toBe(200);

    const fuelsRes = await app.request('/api/v1/fuels', {}, env);
    expect(fuelsRes.status).toBe(200);

    const gpsRes = await app.request('/api/v1/stations?lat=21.0285&lng=105.8542&radiusKm=5', {}, env);
    expect(gpsRes.status).toBe(200);
    expect(gpsRes.headers.get('Cache-Control')).toBe('private, no-store');

    const badGps = await app.request('/api/v1/stations?lat=21.0285', {}, env);
    expect(badGps.status).toBe(400);

    const verifiedOnlySgp = await app.request(
      '/api/v1/stations?fuel=e5-ron-92-ii&brand=saigonpetro&verifiedOnly=true',
      {},
      env
    );
    expect(verifiedOnlySgp.status).toBe(200);
    const verifiedJson = (await verifiedOnlySgp.json()) as { meta: { total: number } };
    expect(verifiedJson.meta.total).toBe(0);

    const detailRes = await app.request('/api/v1/stations/petrolimex%3Atest-1', {}, env);
    expect(detailRes.status).toBe(200);
    const detailJson = (await detailRes.json()) as {
      isReferenceOnly: boolean;
      referencePriceDisclaimer: { vi: string; en: string };
    };
    expect(detailJson.isReferenceOnly).toBe(true);
    expect(detailJson.referencePriceDisclaimer.vi).toContain('tham khảo');
  });
});
