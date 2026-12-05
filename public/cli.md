# VietFuel API — Tài liệu Terminal CLI

> Công cụ dòng lệnh song ngữ (VI mặc định, `--lang en` cho tiếng Anh) tra cứu giá xăng dầu Việt Nam từ 12 đầu mối & 63 tỉnh thành cũ (34 sau sáp nhập), có menu tương tác, bảng Unicode tự co giãn và xuất `--json` cho script/AI Agent.

Bản tiếng Anh: `/cli.en.md`. Tài liệu API đầy đủ: `/docs.md`. Chỉ mục LLM: `/llms.txt`.

## Cài đặt & Bắt đầu nhanh

```bash
# Cài đặt toàn cục qua npm (0 dependency, Node >= 18)
npm install -g vietfuel

# Hoặc chạy ngay không cần cài đặt
npx vietfuel prices

# Mở menu tương tác (mặc định tiếng Việt, tự dò :8787 -> :3000 -> production)
vietfuel

# Chuyển sang tiếng Anh
vietfuel --lang en

# Chạy lệnh nhanh xuất JSON thô
vietfuel prices --json
```

> Nếu đang chạy trực tiếp trong kho mã nguồn: dùng `npm run cli -- <lệnh>`.

## Biến môi trường & Tự nhận diện máy chủ

| Biến | Mặc định | Mô tả |
| --- | --- | --- |
| `VIETFUEL_API_URL` | Tự dò `:8787` → `:3000` → production | Ghi đè Base URL của API đích |
| `VIETFUEL_LANG` | `vi` | Ngôn ngữ CLI (`vi` hoặc `en`) |
| `ADMIN_TOKEN` | *(trống)* | Bearer token cho lệnh quản trị ở production (không cần khi chạy local Wrangler) |

## Danh mục lệnh & Cờ tùy chọn

| Lệnh | Cờ hỗ trợ | Mô tả |
| --- | --- | --- |
| `npm run cli` | `--lang vi\|en`, `--url` | Menu tương tác đánh số 1–7 |
| `prices` | `--zone both\|1\|2`, `--json` | Giá bán lẻ tổng hợp từ 12 nguồn |
| `source <id>` | `--json` | Giá chi tiết của 1 đầu mối (`petrolimex`, `pvoil`, `luatvietnam`…) |
| `province <slug>` | `--json` | Giá tại 1 trong 63 tỉnh thành cũ (`ha-noi`, `ho-chi-minh`…) |
| `provinces` | `--region 1\|2`, `--q <chuỗi>` | Liệt kê & lọc 63 tỉnh thành cũ (34 sau sáp nhập) |
| `history` | `--fuel`, `--source`, `--from`, `--to`, `--limit` | Lịch sử giá 90 ngày trong D1 / SQLite |
| `health` | `--json` | Tình trạng hệ thống & TTL cache 12 nguồn |
| `scrape [source]` | `--token` | Cào mới ngay toàn bộ hoặc 1 nguồn |
| `clear-cache` | `--token` | Xóa toàn bộ cache KV |

## Kết quả chạy thực tế

### Menu tương tác (`npm run cli`)

```text
╭──────────────────────────────────────────────────────╮
│  VIETFUEL API v2 — BẢNG ĐIỀU KHIỂN                   │
├──────────────────────────────────────────────────────┤
│  Máy chủ API: http://127.0.0.1:8787                  │
│  Tài liệu: http://127.0.0.1:8787/docs                │
╰──────────────────────────────────────────────────────╯

  Giá
  1. Giá hiện hành — mọi đầu mối (V1/V2)
  2. Một đầu mối — chọn từ danh sách
  3. Một tỉnh — tìm hoặc chọn trong 63 tỉnh

  Dữ liệu
  4. Lịch sử giá — lọc theo mặt hàng, nguồn, số dòng
  5. Tình trạng hệ thống & trang gốc

  Quản trị
  6. Xóa bộ nhớ đệm
  7. Cập nhật giá ngay (tất cả hoặc một nguồn)

  0. Thoát

Chọn chức năng (0-7): 
```

### Trợ giúp (`npm run cli -- --help`)

```text
╭──────────────────────────────────────────────────────────────────╮
│  VIETFUEL API v2 — CÔNG CỤ DÒNG LỆNH                             │
├──────────────────────────────────────────────────────────────────┤
│  Cách dùng: npm run cli [-- <command> [args] [options]]          │
│  Mặc định: Tự dò :8787 (Wrangler), :3000 (Node), rồi production  │
╰──────────────────────────────────────────────────────────────────╯

╭─────────────────────────────────────┬──────────────────────────────────────────────╮
│ Lệnh                                │ Mô tả                                        │
├─────────────────────────────────────┼──────────────────────────────────────────────┤
│ prices [--zone 1|2|both]            │ Giá tổng hợp mọi đầu mối (V1/V2)             │
│ source <sourceId>                   │ Giá một đầu mối (petrolimex, pvoil, comeco…) │
│ province <slug>                     │ Giá tại một tỉnh (ha-noi, ho-chi-minh…)      │
│ provinces [--region 1|2] [--q text] │ Tìm và lọc 63 tỉnh thành                     │
│ history [--fuel X] [--source Y]     │ Tra cứu lịch sử giá đã lưu                   │
│ health                              │ Xem tình trạng hệ thống, lưu trữ và TTL      │
│ clear-cache [--token T]             │ Quản trị: xóa bộ nhớ đệm                     │
│ scrape [--source id] [--token T]    │ Quản trị: cập nhật giá ngay                  │
╰─────────────────────────────────────┴──────────────────────────────────────────────╯

Tùy chọn chung: --url <baseUrl>  --token <ADMIN_TOKEN>  --json  --lang vi|en  --help
```

### 1. Giá tổng hợp 12 nguồn (`npm run cli -- prices`)

```text
╭──────────────────────────────────────────────────────────╮
│  GIÁ XĂNG DẦU BÁN LẺ VIỆT NAM (VNĐ/lít)                  │
├──────────────────────────────────────────────────────────┤
│  Ngày áp dụng: 03/12/2026                                │
│  Nguồn hoạt động: 12/12  (TTL: 2025s)                    │
│  Hiển thị vùng: V1 / V2 (phân vùng + đồng giá)           │
│  Endpoint API: http://127.0.0.1:8787/api/v1/fuel-prices  │
╰──────────────────────────────────────────────────────────╯

Nhóm 1/2: Petrolimex · COMECO · WebGia (Mirror) · GiaXangHomNay · PVOil
╭─────────────────────┬───────────────┬────────┬───────────────┬───────────────┬────────╮
│ Mặt hàng            │           PLX │    COM │           WEG │           GXH │    PVO │
├─────────────────────┼───────────────┼────────┼───────────────┼───────────────┼────────┤
│ Xăng E10 RON 95-V   │ 20,880/21,290 │ 20,880 │ 20,880/21,290 │ 20,880/21,290 │      — │
│ Xăng E10 RON 95-III │ 18,580/18,950 │ 18,580 │ 18,580/18,950 │ 18,580/18,950 │ 18,580 │
│ Xăng E5 RON 92-II   │ 17,840/18,190 │ 17,840 │ 17,840/18,190 │ 17,840/18,190 │ 17,840 │
│ DO 0,001S-V         │ 26,880/27,410 │ 26,880 │ 26,880/27,410 │ 26,880/27,410 │ 26,880 │
│ DO 0,05S-II         │ 24,780/25,270 │ 24,780 │ 24,780/25,270 │ 24,780/25,270 │ 24,780 │
│ Dầu hỏa 2-K         │ 24,300/24,780 │      — │ 24,300/24,780 │ 24,300/24,780 │      — │
╰─────────────────────┴───────────────┴────────┴───────────────┴───────────────┴────────╯

Nhóm 2/2: Mipec · Saigon Petro · Petro Times · LuatVietnam
╭─────────────────────┬───────────────┬────────┬───────────────┬────────╮
│ Mặt hàng            │           MIP │    SGP │           PTT │    LVN │
├─────────────────────┼───────────────┼────────┼───────────────┼────────┤
│ Xăng E10 RON 95-V   │             — │      — │             — │      — │
│ Xăng E10 RON 95-III │ 18,580/18,950 │ 18,580 │ 19,050/19,430 │ 18,580 │
│ Xăng E5 RON 92-II   │ 17,840/18,190 │ 17,840 │ 18,390/18,750 │ 17,840 │
│ DO 0,001S-V         │ 26,880/27,410 │ 26,880 │ 27,060/27,600 │      — │
│ DO 0,05S-II         │ 24,780/25,270 │ 24,780 │ 24,960/25,450 │ 24,780 │
│ Dầu hỏa 2-K         │             — │      — │             — │      — │
╰─────────────────────┴───────────────┴────────┴───────────────┴────────╯

Chú thích: Xanh lá = Vùng 1 · Vàng = Vùng 2 · Trắng = Đồng giá (1 giá toàn quốc)
Trang gốc để đối chiếu:
  PLX    Petrolimex       https://www.petrolimex.com.vn
  COM    COMECO           https://comeco.vn
  WEG    WebGia (Mirror)  https://webgia.com/gia-xang-dau/petrolimex/
  GXH    GiaXangHomNay    https://giaxanghomnay.com
  PVO    PVOil            https://www.pvoil.com.vn/tin-gia-xang-dau
  MIP    Mipec            https://www.mipec.com.vn/pages/gia-xang-dau-ban-le
  SGP    Saigon Petro     https://saigonpetro.com.vn/ban-le-xang-dau
  PTT    Petro Times      https://petrotimesgroup.com
  LVN    LuatVietnam      https://luatvietnam.vn/bang-gia-xang-dau-hom-nay.html
```

### 2. Giá theo 1 đầu mối (`npm run cli -- source petrolimex`)

```text
╭──────────────────────────────────────────────────────╮
│  PETROLIMEX — GIÁ BÁN LẺ                             │
├──────────────────────────────────────────────────────┤
│  Ngày áp dụng: 03/12/2026                            │
│  Trang đối chiếu: https://www.petrolimex.com.vn      │
│  Bộ nhớ đệm: HIT                                     │
╰──────────────────────────────────────────────────────╯

╭─────────────────────┬────────┬────────┬──────────╮
│ Mặt hàng            │ Vùng 1 │ Vùng 2 │ Đồng giá │
├─────────────────────┼────────┼────────┼──────────┤
│ Xăng E10 RON 95-V   │ 20,880 │ 21,290 │        — │
│ Xăng E10 RON 95-III │ 18,580 │ 18,950 │        — │
│ Xăng E5 RON 92-II   │ 17,840 │ 18,190 │        — │
│ DO 0,001S-V         │ 26,880 │ 27,410 │        — │
│ DO 0,05S-II         │ 24,780 │ 25,270 │        — │
│ Dầu hỏa 2-K         │ 24,300 │ 24,780 │        — │
╰─────────────────────┴────────┴────────┴──────────╯
```

### 3. Giá theo tỉnh thành (`npm run cli -- province ha-noi`)

```text
╭─────────────────────────────────────────────────────────────╮
│  HÀ NỘI (VÙNG 1)                                            │
├─────────────────────────────────────────────────────────────┤
│  Ngày áp dụng: 05/12/2026                                   │
│  Trang đối chiếu: https://giaxanghomnay.com/tinh-tp/ha-noi  │
│  Bộ nhớ đệm: MISS                                           │
╰─────────────────────────────────────────────────────────────╯

╭─────────────────────┬────────────────╮
│ Mặt hàng            │     Giá vùng 1 │
├─────────────────────┼────────────────┤
│ Xăng E10 RON 95-V   │ 20,880 VND/lít │
│ Xăng E10 RON 95-III │ 18,580 VND/lít │
│ Xăng E5 RON 92-II   │ 17,840 VND/lít │
│ DO 0,001S-V         │ 26,880 VND/lít │
│ DO 0,05S-II         │ 24,780 VND/lít │
│ Dầu hỏa 2-K         │ 24,300 VND/lít │
╰─────────────────────┴────────────────╯
```

### 4. Lọc 63 tỉnh thành (`npm run cli -- provinces --region 2 --q lao`)

```text
╭──────────────────────────────────────────────────────╮
│  TỈNH THÀNH VIỆT NAM (1)                             │
├──────────────────────────────────────────────────────┤
│  Bộ lọc: region=2&q=lao                              │
│  Mẹo: Chạy: npm run cli -- province <slug>           │
╰──────────────────────────────────────────────────────╯

╭────────────────┬──────────────────┬────────╮
│ Mã tỉnh (slug) │ Tỉnh / Thành phố │   Vùng │
├────────────────┼──────────────────┼────────┤
│ lao-cai        │ Lào Cai          │ Vùng 2 │
╰────────────────┴──────────────────┴────────╯
```

### 5. Lịch sử giá (`npm run cli -- history --fuel "RON 95" --limit 5`)

```text
╭──────────────────────────────────────────────────────╮
│  LỊCH SỬ GIÁ (5 bản ghi)                             │
├──────────────────────────────────────────────────────┤
│  Lọc mặt hàng: RON 95                                │
│  Lọc nguồn: Tất cả                                   │
╰──────────────────────────────────────────────────────╯

╭────────────┬─────────────────┬─────────────────────┬────────┬────────╮
│ Ngày       │ Đầu mối         │ Mặt hàng            │ Vùng 1 │ Vùng 2 │
├────────────┼─────────────────┼─────────────────────┼────────┼────────┤
│ 2026-12-05 │ Mipec           │ Xăng E10 RON 95-III │ 18,580 │ 18,950 │
│ 2026-12-05 │ Petro Times     │ Xăng E10 RON 95-III │ 19,050 │ 19,430 │
│ 2026-12-05 │ WebGia (Mirror) │ Xăng E10 RON 95-III │ 18,580 │ 18,950 │
│ 2026-12-05 │ WebGia (Mirror) │ Xăng E10 RON 95-V   │ 20,880 │ 21,290 │
│ 2026-12-05 │ PVOil           │ Xăng E10 RON 95-III │ 18,580 │      — │
╰────────────┴─────────────────┴─────────────────────┴────────┴────────╯
```

### 6. Trạng thái hệ thống (`npm run cli -- health`)

```text
╭────────────────────────────────────────────────────────────╮
│  TÌNH TRẠNG HỆ THỐNG — v2.0.0                              │
├────────────────────────────────────────────────────────────┤
│  Trạng thái: ● ỔN ĐỊNH                                     │
│  Máy chủ: http://127.0.0.1:8787                            │
│  Bộ nhớ đệm: Cloudflare KV Namespace (FUEL_CACHE)          │
│  Cơ sở dữ liệu: Cloudflare D1 Database (vietfuel-history)  │
╰────────────────────────────────────────────────────────────╯

╭────────────────────┬─────────────────────┬────────────┬───────╮
│ Mã nguồn           │ Đầu mối             │ Bộ nhớ đệm │   TTL │
├────────────────────┼─────────────────────┼────────────┼───────┤
│ petrolimex         │ Petrolimex          │ ● Sẵn sàng │ 2021s │
│ kv2_petrolimex     │ Petrolimex KV2      │ ● Sẵn sàng │ 2021s │
│ saigon_petrolimex  │ Petrolimex Sài Gòn  │ ● Sẵn sàng │ 2021s │
│ vungtau_petrolimex │ Petrolimex Vũng Tàu │ ● Sẵn sàng │ 2021s │
│ pvoil              │ PVOil               │ ● Sẵn sàng │ 2021s │
│ mipec              │ Mipec               │ ● Sẵn sàng │ 2022s │
│ comeco             │ COMECO              │ ● Sẵn sàng │ 2022s │
│ saigonpetro        │ Saigon Petro        │ ● Sẵn sàng │ 2021s │
│ petrotimes         │ Petro Times         │ ● Sẵn sàng │ 2021s │
│ webgia             │ WebGia (Mirror)     │ ● Sẵn sàng │ 2021s │
│ giaxanghomnay      │ GiaXangHomNay       │ ● Sẵn sàng │ 2021s │
│ luatvietnam        │ LuatVietnam         │ ● Sẵn sàng │ 2021s │
╰────────────────────┴─────────────────────┴────────────┴───────╯
```

### 7. Quản trị Admin (`npm run cli -- scrape luatvietnam`)

```text
╭──────────────────────────────────────────────────────╮
│  CẬP NHẬT GIÁ HOÀN TẤT                               │
├──────────────────────────────────────────────────────┤
│  Thời gian: 1.99s                                    │
│  Thành công: 12                                      │
│  Thất bại: 0                                         │
╰──────────────────────────────────────────────────────╯

╭────────────────────┬─────────────────────┬──────────────┬──────────╮
│ Mã nguồn           │ Đầu mối             │ Kết quả      │ Chi tiết │
├────────────────────┼─────────────────────┼──────────────┼──────────┤
│ petrolimex         │ Petrolimex          │ ✓ Thành công │ —        │
│ kv2_petrolimex     │ Petrolimex KV2      │ ✓ Thành công │ —        │
│ saigon_petrolimex  │ Petrolimex Sài Gòn  │ ✓ Thành công │ —        │
│ vungtau_petrolimex │ Petrolimex Vũng Tàu │ ✓ Thành công │ —        │
│ pvoil              │ PVOil               │ ✓ Thành công │ —        │
│ mipec              │ Mipec               │ ✓ Thành công │ —        │
│ comeco             │ COMECO              │ ✓ Thành công │ —        │
│ saigonpetro        │ Saigon Petro        │ ✓ Thành công │ —        │
│ petrotimes         │ Petro Times         │ ✓ Thành công │ —        │
│ webgia             │ WebGia (Mirror)     │ ✓ Thành công │ —        │
│ giaxanghomnay      │ GiaXangHomNay       │ ✓ Thành công │ —        │
│ luatvietnam        │ LuatVietnam         │ ✓ Thành công │ —        │
╰────────────────────┴─────────────────────┴──────────────┴──────────╯
```

### Xuất JSON (`npm run cli -- prices --json`)

```json
{
  "success": true,
  "status": "ok",
  "meta": {
    "primarySourceId": "petrolimex",
    "primarySource": "Petrolimex",
    "primarySourceUrl": null,
    "dataSources": [
      "petrolimex",
      "kv2_petrolimex",
      "saigon_petrolimex",
      "vungtau_petrolimex",
      "pvoil",
      "mipec",
      "comeco",
      "saigonpetro",
      "petrotimes",
      "webgia",
      "giaxanghomnay",
      "luatvietnam"
    ],
    "sourceCount": 12,
    "scrapedAt": "2026-12-05T07:39:40.623Z",
    "priceDate": "2026-12-03",
    "priceDateDisplay": "03/12/2026",
    "cacheHit": true,
    "cacheTtlRemainingSeconds": 2020,
    "isStale": false,
    "totalItems": 6
  },
  "data": [
    {
      "name": "Xăng E10 RON 95-V",
      "unit": "VND/lít",
      "region1": 20880,
      "region2": 21290,
      "sources": [
        {
          "source": "petrolimex",
          "region1": 20880,
          "region2": 21290,
          "price": null
        },
        {
          "source": "kv2_petrolimex",
          "region1": 20880,
          "region2": 21290,
          "price": null
        },
        {
          "source": "saigon_petrolimex",
          "region1": 20880,
          "region2": 21290,
          "price": null
        },
        {
          "source": "vungtau_petrolimex",
          "region1": 20880,
          "region2": 21290,
          "price": null
        },
        {
          "source": "comeco",
          "region1": null,
          "region2": null,
          "price": 20880
        },
        {
          "source": "webgia",
          "region1": 20880,
          "region2": 21290,
          "price": null
        },
        {
          "source": "giaxanghomnay",
          "region1": 20880,
          "region2": 21290,
          "price": null
        }
      ]
    },
    {
      "name": "Xăng E10 RON 95-III",
      "unit": "VND/lít",
      "region1": 18580,
      "region2": 18950,
      "sources": [
        {
          "source": "petrolimex",
          "region1": 18580,
          "region2": 18950,
          "price": null
        },
        {
          "source": "kv2_petrolimex",
          "region1": 18580,
          "region2": 18950,
          "price": null
        },
        {
          "source": "saigon_petrolimex",
          "region1": 18580,
          "region2": 18950,
          "price": null
        },
        {
          "source": "vungtau_petrolimex",
          "region1": 18580,
          "region2": 18950,
          "price": null
        },
        {
          "source": "pvoil",
          "region1": null,
          "region2": null,
          "price": 18580
        },
        {
          "source": "mipec",
          "region1": 18580,
          "region2": 18950,
          "price": null
        },
        {
          "source": "comeco",
          "region1": null,
          "region2": null,
          "price": 18580
        },
        {
          "source": "saigonpetro",
          "region1": null,
          "region2": null,
          "price": 18580
        },
        {
          "source": "petrotimes",
          "region1": 19050,
          "region2": 19430,
          "price": null
        },
        {
          "source": "webgia",
          "region1": 18580,
          "region2": 18950,
          "price": null
        },
        {
          "source": "giaxanghomnay",
          "region1": 18580,
          "region2": 18950,
          "price": null
        },
        {
          "source": "luatvietnam",
          "region1": null,
          "region2": null,
          "price": 18580
        }
      ]
    },
    {
      "name": "Xăng E5 RON 92-II",
      "unit": "VND/lít",
      "region1": 17840,
      "region2": 18190,
      "sources": [
        {
          "source": "petrolimex",
          "region1": 17840,
          "region2": 18190,
          "price": null
        },
        {
          "source": "kv2_petrolimex",
          "region1": 17840,
          "region2": 18190,
          "price": null
        },
        {
          "source": "saigon_petrolimex",
          "region1": 17840,
          "region2": 18190,
          "price": null
        },
        {
          "source": "vungtau_petrolimex",
          "region1": 17840,
          "region2": 18190,
          "price": null
        },
        {
          "source": "pvoil",
          "region1": null,
          "region2": null,
          "price": 17840
        },
        {
          "source": "mipec",
          "region1": 17840,
          "region2": 18190,
          "price": null
        },
        {
          "source": "comeco",
          "region1": null,
          "region2": null,
          "price": 17840
        },
        {
          "source": "saigonpetro",
          "region1": null,
          "region2": null,
          "price": 17840
        },
        {
          "source": "petrotimes",
          "region1": 18390,
          "region2": 18750,
          "price": null
        },
        {
          "source": "webgia",
          "region1": 17840,
          "region2": 18190,
          "price": null
        },
        {
          "source": "giaxanghomnay",
          "region1": 17840,
          "region2": 18190,
          "price": null
        },
        {
          "source": "luatvietnam",
          "region1": null,
          "region2": null,
          "price": 17840
        }
      ]
    }
  ]
}
```
