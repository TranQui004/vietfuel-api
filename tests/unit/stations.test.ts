import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { createSqliteAdapter } from '../../src/node.js';
import { normalizeStationFuelLabel, resolveProvinceSlug } from '../../src/stations/fuels.js';
import {
  applyStationOverrides,
  parseComecoStationsHtml,
  parsePetrolimexStationsPayload,
  parseSaigonPetroStationsHtml,
} from '../../src/stations/parsers.js';
import { getStationById, listFuelCatalogStats, queryStations, upsertStationsBatch } from '../../src/stations/repository.js';

const SCHEMA_PATH = path.resolve(process.cwd(), 'src/db/schema.sql');

describe('stations domain, parsers & repository', () => {
  it('normalizes station fuel labels and ignores non-fuel items', () => {
    expect(normalizeStationFuelLabel('Xăng RON 95 Mức 5')).toBe('ron-95-v');
    expect(normalizeStationFuelLabel('DO 0,001S Mức 5')).toBe('do-0001s-v');
    expect(normalizeStationFuelLabel('Xăng E10 RON 95-III')).toBe('e10-ron-95-iii');
    expect(normalizeStationFuelLabel('Xăng E5 RON 92 Mức 2')).toBe('e5-ron-92-ii');
    expect(normalizeStationFuelLabel('Dầu nhờn')).toBeNull();
    expect(normalizeStationFuelLabel('Bảo hiểm')).toBeNull();
  });

  it('resolves province aliases cleanly', () => {
    expect(resolveProvinceSlug('TP. HCM').slug).toBe('ho-chi-minh');
    expect(resolveProvinceSlug('Hà Nội').slug).toBe('ha-noi');
    expect(resolveProvinceSlug(null, 'Góc Lý Thái Tổ, TP. Hồ Chí Minh').slug).toBe('ho-chi-minh');
  });

  it('parses Petrolimex stations without manager PII and validates Vietnam GPS', () => {
    const parsed = parsePetrolimexStationsPayload([
      {
        ID: 'plx-001',
        Title: 'PETROLIMEX - CỬA HÀNG 01',
        OwnedBy: 'Petrolimex Hà Nội',
        Address: 'Số 1 Khâm Thiên',
        District: 'Đống Đa',
        Province: 'Hà Nội',
        GPSLocation: '21.018651, 105.840503',
        WorkingTimes: '24/7',
        Phone: '02438512345',
        Goods: 'Xăng RON 95 Mức 5, DO 0,001S Mức 5, Dầu nhờn',
        LeaderName: 'Nguyen Van A',
        LeaderMobile: '0901234567',
        Email: 'private@petrolimex.com.vn',
      },
    ]);

    expect(parsed).toHaveLength(1);
    const st = parsed[0]!;
    expect(st.id).toBe('petrolimex:plx-001');
    expect(st.lat).toBeCloseTo(21.018651, 5);
    expect(st.lng).toBeCloseTo(105.840503, 5);
    expect(st.verificationLevel).toBe('official');
    expect(st.sourceUrl).toBe('https://www.petrolimex.com.vn/stations.html');
    expect(st.fuels.map((f) => f.fuelCode)).toEqual(['ron-95-v', 'do-0001s-v']);
    expect(st.fuels.every((f) => f.verificationLevel === 'official')).toBe(true);
    expect(JSON.stringify(st)).not.toContain('Nguyen Van A');
    expect(JSON.stringify(st)).not.toContain('0901234567');
  });

  it('parses COMECO HTML with nullable lat/lng and official fuels', () => {
    const html = `
      <div id="col-66428969"><div class="col-inner">
        <h3>CHI NHÁNH XĂNG DẦU SỐ 01</h3>
        <p>Địa chỉ: Góc Lý Thái Tổ – Lê Hồng Phong, Thành phố Hồ Chí Minh</p>
        <p>Điện thoại: (028) 38359704</p>
        <p>Các mặt hàng đang bán: Xăng E5 RON 92-II, Xăng E10 RON 95-III, Dầu DO 0,001S-V, dầu nhờn COMECO.</p>
        <p>Thời gian hoạt động: 24/7</p>
      </div></div>
    `;
    const parsed = parseComecoStationsHtml(html);
    expect(parsed).toHaveLength(1);
    expect(parsed[0]!.lat).toBeNull();
    expect(parsed[0]!.lng).toBeNull();
    expect(parsed[0]!.fuels.every((f) => f.verificationLevel === 'official')).toBe(true);
    expect(parsed[0]!.sourceUrl).toContain('comeco.vn/he-thong-chi-nhanh-xang-dau/#:~:text=');
    expect(parsed[0]!.fuels.map((f) => f.fuelCode)).toEqual([
      'e5-ron-92-ii',
      'e10-ron-95-iii',
      'do-0001s-v',
    ]);
  });

  it('parses Saigon Petro HTML with nullable lat/lng and strict brand_default fuels', () => {
    const html = `
      <table><tbody>
        <tr>
          <td>1</td>
          <td class="name">SAIGON PETRO (CHXD SỐ 1)</td>
          <td class="address">259 An Dương Vương, Tp. HCM</td>
          <td class="district">Hồ Chí Minh</td>
          <td class="phone">(028) 39235863</td>
          <td class="link"><a href="https://maps.app.goo.gl/WG6TK5CyUNNHTrtL9">Xem</a></td>
        </tr>
      </tbody></table>
    `;
    const parsed = parseSaigonPetroStationsHtml(html);
    expect(parsed).toHaveLength(1);
    expect(parsed[0]!.lat).toBeNull();
    expect(parsed[0]!.lng).toBeNull();
    expect(parsed[0]!.verificationLevel).toBe('official');
    expect(parsed[0]!.sourceUrl).toContain('saigonpetro.com.vn/dai-ly-xang-dau#:~:text=');
    expect(parsed[0]!.fuels.every((f) => f.verificationLevel === 'brand_default')).toBe(true);
  });

  it('upserts and queries stations in SQLite with verifiedOnly and Haversine GPS filtering', async () => {
    const db = createSqliteAdapter(':memory:', SCHEMA_PATH);
    const plx = parsePetrolimexStationsPayload([
      {
        ID: '1',
        Title: 'PLX 01',
        Address: 'Số 1 Hà Nội',
        Province: 'Hà Nội',
        GPSLocation: '21.0285, 105.8542',
        Goods: 'DO 0,001S Mức 5, Xăng E5 RON 92 Mức 2',
      },
    ]);
    const sgp = parseSaigonPetroStationsHtml(`
      <table><tbody><tr>
        <td>1</td><td class="name">SGP 01</td><td class="address">259 An Dương Vương</td>
        <td class="district">Hồ Chí Minh</td><td class="phone">028</td><td class="link"></td>
      </tr></tbody></table>
    `);

    const res = await upsertStationsBatch(db, [...plx, ...sgp]);
    expect(res.upsertedStations).toBe(2);

    const stats = await listFuelCatalogStats(db);
    expect(stats.get('do-0001s-v')?.official).toBe(1);
    expect(stats.get('e5-ron-92-ii')?.official).toBe(1);
    expect(stats.get('e5-ron-92-ii')?.brandDefault).toBe(1);

    const verifiedOnly = await queryStations(db, {
      fuel: 'e5-ron-92-ii',
      brand: 'saigonpetro',
      verifiedOnly: true,
    });
    expect(verifiedOnly.total).toBe(0);

    const nearby = await queryStations(db, { lat: 21.03, lng: 105.85, radiusKm: 5 });
    expect(nearby.total).toBe(1);
    expect(nearby.items[0]!.id).toBe('petrolimex:1');
    expect(typeof nearby.items[0]!.distanceKm).toBe('number');

    const detail = await getStationById(db, 'petrolimex:1');
    expect(detail?.name).toBe('PLX 01');
  });

  it('gracefully returns empty results when station tables are not yet initialized', async () => {
    const emptyDb = createSqliteAdapter(':memory:');
    expect((await listFuelCatalogStats(emptyDb)).size).toBe(0);
    expect(await queryStations(emptyDb, {})).toEqual({ total: 0, items: [] });
    expect(await getStationById(emptyDb, 'petrolimex:1')).toBeNull();
  });

  it('skips unchanged stations on diff-based upsert and applies community overrides', async () => {
    const db = createSqliteAdapter(':memory:', SCHEMA_PATH);
    const plx = parsePetrolimexStationsPayload([
      {
        ID: 'plx-diff',
        Title: 'PLX Diff Test',
        Address: 'Số 10 Đường A',
        Province: 'Hà Nội',
        GPSLocation: '21.0285, 105.8542',
        Goods: 'DO 0,001S Mức 5, Xăng E5 RON 92 Mức 2',
      },
    ]);
    const first = await upsertStationsBatch(db, plx);
    expect(first.upsertedStations).toBe(1);
    expect(first.skippedUnchanged).toBe(0);

    const second = await upsertStationsBatch(db, plx);
    expect(second.upsertedStations).toBe(0);
    expect(second.upsertedFuels).toBe(0);
    expect(second.skippedUnchanged).toBe(1);

    const overridden = applyStationOverrides(plx, [
      { stationId: 'petrolimex:plx-diff', removeFuels: ['do-0001s-v'] },
    ]);
    expect(overridden[0]!.fuels.map((f) => f.fuelCode)).toEqual(['e5-ron-92-ii']);
  });
});
