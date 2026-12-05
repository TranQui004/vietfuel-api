import { describe, expect, it } from 'vitest';
import { parseComecoHtml } from '../../src/scrapers/comeco.js';
import { parseGxhnProvinceHtml } from '../../src/scrapers/giaxanghomnay.js';
import { parseLuatVietnamHtml } from '../../src/scrapers/luatvietnam.js';
import { parseMipecNewsDate, parseMipecPriceHtml } from '../../src/scrapers/mipec.js';
import {
  parseGxhnNationalHtml,
  parsePetrolimexApiPayload,
  parseWebGiaHtml,
} from '../../src/scrapers/petrolimex.js';
import { parsePetrotimesHtml } from '../../src/scrapers/petrotimes.js';
import {
  extractPvoilPricesFromText,
  isAntiBotPage,
  mapLineToCanonical,
} from '../../src/scrapers/pvoil-parser.js';
import { parsePvoilTableHtml, parseGxhnPvoilTableHtml } from '../../src/scrapers/pvoil.js';
import { parseSaigonPetroFragment } from '../../src/scrapers/saigonpetro.js';

describe('scraper pure parsers', () => {
  it('parses Petrolimex VIEApps CMS JSON payload', () => {
    const parsed = parsePetrolimexApiPayload({
      Objects: [
        { Title: 'DO 0,05S-II', Zone1Price: 18500, Zone2Price: 18870, DIsplayOrder: 2, LastModified: '2026-05-15T08:00:00Z' },
        { Title: 'Xăng RON 95-III', Zone1Price: 20540, Zone2Price: 20950, DIsplayOrder: 1, LastModified: '2026-05-15T08:05:00Z' },
      ],
    });
    expect(parsed.prices).toHaveLength(2);
    expect(parsed.prices[0]?.name).toBe('Xăng RON 95-III');
    expect(parsed.prices[0]?.region1).toBe(20540);
    expect(parsed.prices[0]?.unit).toBe('VND/lít');
    expect(parsed.priceDate).toBe('2026-05-15');
  });

  it('parses GiaXangHomNay national HTML table', () => {
    const html = `
      <body>
        <p>Giá điều chỉnh từ 15h00 ngày 15/05/2026</p>
        <table>
          <thead><tr><th>Sản phẩm</th><th>Vùng 1</th><th>Vùng 2</th></tr></thead>
          <tbody>
            <tr><td>Xăng RON 95-III</td><td>20.540</td><td>20.950</td></tr>
            <tr><td>DO 0,05S-II</td><td>18.500</td><td>18.870</td></tr>
          </tbody>
        </table>
      </body>
    `;
    const parsed = parseGxhnNationalHtml(html);
    expect(parsed.prices).toHaveLength(2);
    expect(parsed.prices[0]?.region1).toBe(20540);
    expect(parsed.priceDate).toBe('2026-05-15');
  });

  it('parses GiaXangHomNay province HTML', () => {
    const html = `
      <body>
        <h1>Giá xăng dầu Hà Nội hôm nay</h1>
        <p>Thuộc Vùng 1</p>
        <input type="date" value="2026-05-15" />
        <table>
          <tbody>
            <tr><td>Xăng RON 95-III</td><td>20.540</td></tr>
            <tr><td>Xăng E5 RON 92-II</td><td>19.600</td></tr>
          </tbody>
        </table>
      </body>
    `;
    const parsed = parseGxhnProvinceHtml(html, 'ha-noi');
    expect(parsed.provinceName).toBe('Hà Nội');
    expect(parsed.region).toBe('1');
    expect(parsed.prices).toHaveLength(2);
    expect(parsed.prices[0]?.region1).toBe(20540);
    expect(parsed.priceDate).toBe('2026-05-15');
  });

  it('parses WebGia HTML table', () => {
    const html = `
      <body>
        <p>Cập nhật lúc 15:00 15/05/2026</p>
        <table>
          <tr><th>Sản phẩm</th><th>Vùng 1</th><th>Vùng 2</th></tr>
          <tr><th>Xăng RON 95-III</th><td>20.540</td><td>20.950</td></tr>
          <tr><th>DO 0,05S-II</th><td>18.500</td><td>18.870</td></tr>
        </table>
      </body>
    `;
    const parsed = parseWebGiaHtml(html);
    expect(parsed.prices).toHaveLength(2);
    expect(parsed.prices[1]?.region2).toBe(18870);
    expect(parsed.priceDate).toBe('2026-05-15');
  });

  it('parses PVOil table HTML cleanly with UTF-8 unit and detects Mức 2/3/5 & E10', () => {
    expect(mapLineToCanonical('Xăng E10 RON 95-III')).toBe('Xăng E10 RON 95-III');
    expect(mapLineToCanonical('Xăng E10 RON 95 Mức 3')).toBe('Xăng E10 RON 95-III');
    expect(mapLineToCanonical('Xăng E10 RON 95 Mức 5')).toBe('Xăng E10 RON 95-V');
    expect(mapLineToCanonical('Xăng E5 RON 92 Mức 2')).toBe('Xăng E5 RON 92-II');
    expect(mapLineToCanonical('Dầu DO 0,05S Mức 2')).toBe('DO 0,05S-II');
    expect(mapLineToCanonical('Dầu DO 0,001S Mức 5')).toBe('DO 0,001S-V');
    expect(mapLineToCanonical('Xăng RON 95-III')).toBe('Xăng RON 95-III');
    expect(isAntiBotPage('Just a moment...', 'Cloudflare')).toBe(true);

    const gxhnHtml = `
      <body>
        <table>
          <thead><tr><th>Xăng/dầu</th><th>Tăng giảm</th><th>Giá</th></tr></thead>
          <tbody>
            <tr><td>Xăng E10 RON 95 Mức 3</td><td>0</td><td>18,580</td></tr>
            <tr><td>Xăng E5 RON 92 Mức 2</td><td>0</td><td>17,840</td></tr>
            <tr><td>Dầu DO 0,05S Mức 2</td><td>0</td><td>24,780</td></tr>
            <tr><td>Dầu DO 0,001S Mức 5</td><td>0</td><td>26,880</td></tr>
          </tbody>
        </table>
      </body>
    `;
    const gxhnParsed = parseGxhnPvoilTableHtml(gxhnHtml);
    expect(gxhnParsed.prices).toHaveLength(4);
    expect(gxhnParsed.prices[0]?.price).toBe(18580);
    expect(gxhnParsed.prices[3]?.name).toBe('DO 0,001S-V');

    const html = `
      <html><body>
        <table><tbody>
          <tr><td>1</td><td>Xăng RON 95-III</td><td>20.540</td><td>+100</td></tr>
          <tr><td>2</td><td>Xăng E10 RON 95-III</td><td>20.100</td><td>+50</td></tr>
          <tr><td>3</td><td>Xăng E5 RON 92-II</td><td>19.600</td><td>+50</td></tr>
        </tbody></table>
      </body></html>
    `;
    const parsed = parsePvoilTableHtml(html);
    expect(parsed.prices).toHaveLength(3);
    expect(parsed.prices[0]?.unit).toBe('VND/lít');
    expect(parsed.prices[1]?.name).toBe('Xăng E10 RON 95-III');

    const textPrices = extractPvoilPricesFromText(
      'Xăng RON 95-III 20.540\nXăng E5 RON 92-II 19.600\nDầu DO 0,05S-II 18.500'
    );
    expect(textPrices).toHaveLength(3);
  });

  it('parses Mipec price table and news date', () => {
    const priceHtml = `
      <table>
        <tr><td>Sản phẩm</td><td>Vùng 1</td><td>Vùng 2</td></tr>
        <tr><td>Xăng RON 95-III</td><td>20.540</td><td>20.950</td></tr>
      </table>
    `;
    expect(parseMipecPriceHtml(priceHtml)).toHaveLength(1);
    expect(
      parseMipecNewsDate('<body><h3>ĐIỀU CHỈNH GIÁ XĂNG DẦU NGÀY 15/05/2026</h3></body>')
    ).toBe('2026-05-15');
  });

  it('parses COMECO HTML section without duplicating nested spans', () => {
    const html = `
      <body>
        <div class="col-inner">
          <span class="section-title-main">Giá bán lẻ xăng dầu</span>
          <p>Giá điều chỉnh từ 15h00 ngày 15/05/2026</p>
          <div class="col-inner"><h5>Xăng E10 RON 95 Mức 3</h5><h2><span><span>18.580</span></span></h2></div>
          <div class="col-inner"><h5>DO 0,05S-II</h5><h2><span>24.780</span></h2></div>
        </div>
      </body>
    `;
    const parsed = parseComecoHtml(html);
    expect(parsed.prices).toHaveLength(2);
    expect(parsed.prices[0]?.price).toBe(18580);
    expect(parsed.prices[1]?.price).toBe(24780);
    expect(parsed.priceDate).toBe('2026-05-15');
  });

  it('parses Saigon Petro HTML fragment', () => {
    const fragment = `
      <thead><tr><th colspan="3">Kể từ 15 giờ 00 phút ngày 15.05.2026</th></tr></thead>
      <tbody>
        <tr><td>1</td><td>Xăng RON 95-III</td><td>20.540 đ</td></tr>
        <tr><td>2</td><td>Dầu DO 0,05S-II</td><td>18.500 đ</td></tr>
      </tbody>
    `;
    const parsed = parseSaigonPetroFragment(fragment);
    expect(parsed.prices).toHaveLength(2);
    expect(parsed.prices[0]?.price).toBe(20540);
    expect(parsed.priceDate).toBe('2026-05-15');
  });

  it('parses PetroTimes HTML items', () => {
    const html = `
      <div class="table-item font-weight-bold"><p>Sản phẩm</p><p>Vùng 1</p><p>Vùng 2</p></div>
      <div class="table-item"><p>Xăng RON95-III</p><p>20.540</p><p>20.950</p></div>
      <div class="table-item"><p>DO 0,05S-II</p><p>18.500</p><p>18.870</p></div>
    `;
    const prices = parsePetrotimesHtml(html);
    expect(prices).toHaveLength(2);
    expect(prices[0]?.name).toBe('Xăng RON 95-III');
    expect(prices[1]?.name).toBe('Dầu DO 0,05S-II');
  });

  it('parses LuatVietnam latest fuel price table and ignores previous period & legal tables', () => {
    const html = `
      <table class="table table-bordered">
        <tr><th>TT</th><th>Mặt hàng</th><th>Giá điều chỉnh ngày 03/12/2026 (Đồng/lít)</th><th>Chênh lệch giá điều chỉnh (tăng/giảm)</th></tr>
        <tr><td>1</td><td>Xăng E5 RON 92-II</td><td>17.840</td><td>- 550</td></tr>
        <tr><td>2</td><td>Dầu DO 0,05S-II</td><td>24.780</td><td>- 180</td></tr>
        <tr><td>3</td><td>Xăng E10 RON 95-III</td><td>18.580</td><td>- 470</td></tr>
      </table>
      <table class="table table-bordered">
        <tr><th>TT</th><th>Mặt hàng</th><th>Giá điều chỉnh ngày 26/11/2026 (Đồng/lít)</th><th>Chênh lệch</th></tr>
        <tr><td>1</td><td>Xăng E10 RON 95-III</td><td>19.050</td><td>- 50</td></tr>
      </table>
      <table class="table table-bordered">
        <tr><td>Số hiệu:</td><td>TCVN 12828:2019</td></tr>
      </table>
    `;
    const parsed = parseLuatVietnamHtml(html);
    expect(parsed.prices).toHaveLength(3);
    expect(parsed.prices[0]?.name).toBe('Xăng E5 RON 92-II');
    expect(parsed.prices[0]?.price).toBe(17840);
    expect(parsed.prices[1]?.price).toBe(24780);
    expect(parsed.prices[2]?.price).toBe(18580);
    expect(parsed.priceDate).toBe('2026-12-03');
  });
});
