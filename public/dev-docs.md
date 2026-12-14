# VietFuel API — Tài liệu Lập trình viên & AI Agent

> Đặc tả kỹ thuật đầy đủ của VietFuel REST API v2.0 — cung cấp giá xăng dầu bán lẻ Việt Nam dạng JSON từ 12 đầu mối phân phối và 63 tỉnh thành cũ (34 tỉnh/thành sau sáp nhập). Không cần API key, hỗ trợ CORS, Edge Cache, đặc tả OpenAPI 3.1 và tài nguyên cho LLM.

Tài liệu này là Markdown thuần, cùng nội dung với trang `/dev-docs`, tối ưu cho cả lập trình viên và AI Agent. Bản tiếng Anh: `/dev-docs.en.md`. Hướng dẫn dành cho người dùng phổ thông: **[Hướng dẫn sử dụng](/docs)** (`/docs.md`). Chỉ mục LLM: `/llms.txt`. Đặc tả máy đọc: `/openapi.json`.

## Thông tin nhanh

| Mục | Giá trị |
| --- | --- |
| Base URL production | `https://vietfuel-api.tranqui.workers.dev` |
| Base URL local | `http://127.0.0.1:8787` (Wrangler) hoặc `http://127.0.0.1:3000` (Node/Docker) |
| Phiên bản | `/api/v1/*` (alias tương thích ngược: `/api/*`) |
| Xác thực | Không cần cho mọi endpoint `GET`. Endpoint admin cần `Authorization: Bearer <ADMIN_TOKEN>` |
| Định dạng | JSON UTF-8. Giá là số nguyên VNĐ/lít. Ngày dạng `YYYY-MM-DD` theo giờ Việt Nam (UTC+7) |
| Cache & Edge | `Cache-Control: public, max-age=<ttl>, stale-while-revalidate=60` và `X-Cache: EDGE-HIT \| HIT \| MISS \| STALE \| BYPASS` |
| Giới hạn (Free Tier) | `60 req/phút/IP` chung • `25 req/phút/IP` cho `/history` & `/province/*` • Payload tối đa 4 KB |

## Điểm khác biệt so với các nguồn & API tương tự

| Tiêu chí | VietFuel API | Trang tra cứu thông thường | API trả phí / nguồn đơn lẻ |
| --- | --- | --- | --- |
| **Đa nguồn & Đối chiếu gốc** | **12 nguồn** (9 đầu mối độc lập + 3 bản sao Petrolimex), mọi mức giá gắn link mở thẳng trang chính thức của doanh nghiệp | Thường chỉ có 1 bảng tổng hợp chung, ít liên kết đối chiếu trực tiếp | Thường phụ thuộc 1 nguồn duy nhất, dễ đứt gãy khi trang nguồn đổi giao diện |
| **Phân vùng V1/V2 & 63 tỉnh** | Tách rõ `region1`, `region2`, `price` (Đồng giá) và giữ đủ **63 tỉnh thành cũ (34 sau sáp nhập)** | Thường gộp chung 1 cột giá hoặc thiếu tra cứu từng tỉnh | Hiếm khi hỗ trợ đầy đủ cả 63 tỉnh thành và V1/V2 |
| **Đa kênh truy cập (4 kênh)** | **Web + npm CLI** (`vietfuel` ~12 kB, 0 dependency) + **REST API** (OpenAPI 3.1, UTF-8 chuẩn PowerShell/CMD/Bash) + **AI/LLM** | Chỉ xem thủ công trên trình duyệt | Chỉ có JSON API, không kèm Web hay CLI |
| **Sẵn sàng cho AI / LLM** | Có sẵn `/llms.txt`, `/llms-full.txt`, tài liệu Markdown tách riêng Người dùng & Dev, mẫu Function Calling | Không tối ưu cho AI/Agent đọc máy | Phải tự viết wrapper, schema và prompt từ đầu |
| **Lịch sử 90 ngày & Lịch Thứ 5** | Tự lưu lịch sử 90 ngày chống trùng lặp, tăng tần suất 15 phút/lần vào chiều Thứ 5 (14:00–17:00 UTC+7) | Chỉ xem bài viết rời rạc từng kỳ | Chỉ trả giá hiện tại hoặc thu phí riêng lịch sử |
| **Không quảng cáo, không Key** | Miễn phí 100%, không quảng cáo, không cần API key, không cookie theo dõi | Nhiều banner quảng cáo & script tracking | Bắt đăng ký tài khoản, quản lý API key hoặc trả phí |
| **Siêu nhẹ & Tự triển khai** | Mã nguồn mở MIT, cào thuần HTTP (~343 KiB gzip), Edge Cache, tự deploy Cloudflare/Node/Docker trong vài phút | Đóng mã, không tự vận hành được | Đóng mã hoặc nặng tài nguyên do chạy browser ảo |

## Hạ tầng Cloudflare Free Tier & Giới hạn tốc độ (Rate Limit)

Bản public tại `https://vietfuel-api.tranqui.workers.dev` vận hành hoàn toàn trên **Cloudflare Workers Free Tier** (hạn mức chung `100.000` Worker requests/ngày, `100.000` KV reads/ngày, `1.000` KV writes/ngày). Để giữ dịch vụ ổn định và công bằng cho cộng đồng:

- **Edge Cache (`X-Cache: EDGE-HIT`)**: Phản hồi `GET` công khai được lưu tại Cloudflare Edge Cache (`caches.default`) và **tự động chuẩn hóa query key** (bỏ qua các tham số rác như `?rand=...` hay `?_=...`). Khi `EDGE-HIT`, request trả về tức thì với **0 lượt đọc KV và 0 truy vấn D1**.
- **Giới hạn theo IP (Zero-KV Rate Limit)**:
  - Các endpoint `/api/v1/*` thông thường: **60 req/phút/IP**.
  - Endpoint nặng (`/api/v1/history*`, `/api/v1/fuel-prices/province/*`): **25 req/phút/IP**.
- **Header trả về trên mọi response API**: `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset`, `X-Request-Id`.
- **Khi vượt ngưỡng**: API trả `HTTP 429` với mã `RATE_LIMIT_EXCEEDED` và header `Retry-After` (số giây cần chờ).
- **Khuyến nghị tích hợp**: Giá xăng dầu Việt Nam thường chỉ đổi **1 lần/tuần** (15:00 chiều Thứ 5). Hãy cache phía ứng dụng của bạn **15–60 phút** thay vì poll mỗi vài giây. Nếu hệ thống có lưu lượng rất lớn, hãy [tự triển khai miễn phí](#tu-trien-khai) trên tài khoản Cloudflare của riêng bạn.

## Gọi nhanh API trên từng Terminal (PowerShell, CMD, Bash)

> **Lưu ý quan trọng cho người dùng Windows PowerShell:** Trong PowerShell, lệnh `curl` mặc định là bí danh (alias) của `Invoke-WebRequest` chứ không phải `curl.exe`, nên gõ `curl -s https://...` sẽ bị hỏi `Uri:`. Ngoài ra Windows không cài sẵn `jq`. Hãy dùng đúng lệnh tương ứng bên dưới:

### Windows PowerShell (không cần cài thêm gì)

```powershell
# Đọc JSON trực tiếp và in thành bảng gọn (không cần jq)
(Invoke-RestMethod "https://vietfuel-api.tranqui.workers.dev/api/v1/fuel-prices").data | Format-Table name, region1, region2

# Tra cứu riêng Hà Nội bằng PowerShell thuần
(Invoke-RestMethod "https://vietfuel-api.tranqui.workers.dev/api/v1/fuel-prices/province/ha-noi").data | Format-Table name, region1

# Hoặc gọi rõ curl.exe nếu muốn xem chuỗi JSON thô
curl.exe -s "https://vietfuel-api.tranqui.workers.dev/api/v1/fuel-prices/province/ha-noi"
```

### Windows Command Prompt (CMD)

```cmd
curl -s "https://vietfuel-api.tranqui.workers.dev/api/v1/fuel-prices/province/ha-noi"
```

### macOS / Linux / Git Bash

```bash
# Không cần jq
curl -s "https://vietfuel-api.tranqui.workers.dev/api/v1/fuel-prices"
curl -s "https://vietfuel-api.tranqui.workers.dev/api/v1/fuel-prices/province/ha-noi"

# Tùy chọn: lọc gọn nếu máy đã cài jq
curl -s "https://vietfuel-api.tranqui.workers.dev/api/v1/fuel-prices" | jq '.data[] | {name, region1, region2}'
```

## Khái niệm dữ liệu

- **Vùng 1 (`region1`)**: giá tại khu vực gần cảng, kho đầu mối.
- **Vùng 2 (`region2`)**: giá tại địa bàn xa cảng, miền núi, hải đảo — cao hơn Vùng 1 tối đa 2%.
- **Đồng giá (`price`)**: đầu mối chỉ công bố 1 mức giá chung (`pvoil`, `comeco`, `saigonpetro`, `luatvietnam`). Khi đó `region1` và `region2` là `null`.
- **63 tỉnh thành cũ (34 sau sáp nhập)**: giữ nguyên danh sách 63 slug tỉnh/thành cũ đúng theo bảng phân vùng gốc của ngành xăng dầu để tránh nhầm vùng giá V1/V2.
- **Kỳ điều chỉnh**: theo Nghị định 80/2023/NĐ-CP, giá thay đổi lúc 15:00 thứ Năm hằng tuần (giờ Việt Nam UTC+7).
- Một trường giá có thể là `null` khi nguồn không niêm yết mặt hàng đó.

### Đối tượng `FuelPriceItem`

| Trường | Kiểu | Mô tả |
| --- | --- | --- |
| `name` | string | Tên mặt hàng đã chuẩn hóa, ví dụ `Xăng E10 RON 95-III` |
| `region1` | number \| null | Giá Vùng 1 (VNĐ/lít) |
| `region2` | number \| null | Giá Vùng 2 (VNĐ/lít) |
| `price` | number \| null | Giá đồng giá khi nguồn không phân vùng |
| `unit` | string | Luôn là `VND/lít` |

### Định dạng lỗi

Mọi lỗi trả về cùng một cấu trúc JSON chuẩn kèm HTTP status tương ứng:

```json
{
  "success": false,
  "error": {
    "code": "PROVINCE_NOT_FOUND",
    "message": "Province \"abc\" not found. Check GET /api/v1/provinces for valid slugs."
  }
}
```

## Danh sách Endpoint

### GET /api/v1/fuel-prices

Giá tổng hợp từ tất cả 12 nguồn, nhóm theo tên mặt hàng chuẩn hóa. Mỗi mặt hàng có mảng `sources` chứa giá riêng của từng đầu mối.

```bash
curl -s "https://vietfuel-api.tranqui.workers.dev/api/v1/fuel-prices"
```

```json
{
  "success": true,
  "status": "ok",
  "meta": {
    "primarySourceId": "petrolimex",
    "primarySource": "Petrolimex",
    "sourceCount": 12,
    "priceDate": "2026-12-03",
    "priceDateDisplay": "03/12/2026",
    "cacheHit": true,
    "cacheTtlRemainingSeconds": 3412,
    "isStale": false,
    "totalItems": 6
  },
  "data": [
    {
      "name": "Xăng E10 RON 95-III",
      "unit": "VND/lít",
      "region1": 18580,
      "region2": 18950,
      "sources": [
        { "source": "petrolimex", "region1": 18580, "region2": 18950, "price": null },
        { "source": "pvoil", "region1": null, "region2": null, "price": 18580 }
      ]
    }
  ]
}
```

### GET /api/v1/fuel-prices/{source}

Giá của một nguồn cụ thể. `meta.sourceUrl` là trang gốc để đối chiếu.

| Tham số | Vị trí | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| `source` | path | có | Mã nguồn, xem bảng [Nguồn dữ liệu](#nguon-du-lieu) |
| `refresh` | query | không | `1` để xóa cache và cào lại. Cần Bearer token |

Lỗi: `400 INVALID_SOURCE`, `401 UNAUTHORIZED`, `429 RATE_LIMIT_EXCEEDED`, `503 SOURCE_UNAVAILABLE`.

```bash
curl -s "https://vietfuel-api.tranqui.workers.dev/api/v1/fuel-prices/pvoil"
```

### GET /api/v1/fuel-prices/province/{slug}

Giá bán lẻ tại một tỉnh/thành. Mỗi tỉnh thuộc Vùng 1 hoặc Vùng 2 (`meta.region`). Có cơ chế gom request đồng thời (in-flight deduplication) để tránh cào trùng lặp.

| Tham số | Vị trí | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| `slug` | path | có | Slug tỉnh, ví dụ `ha-noi`, `ho-chi-minh`, `lao-cai` |

Lỗi: `404 PROVINCE_NOT_FOUND`, `429 RATE_LIMIT_EXCEEDED`, `502 UPSTREAM_SCRAPE_ERROR`.

```bash
curl -s "https://vietfuel-api.tranqui.workers.dev/api/v1/fuel-prices/province/ha-noi"
```

### GET /api/v1/provinces

Danh sách 63 tỉnh thành cũ (34 tỉnh/thành sau sáp nhập) và vùng giá V1/V2.

| Tham số | Vị trí | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| `region` | query | không | `1` hoặc `2` |
| `q` | query | không | Tìm theo tên hoặc slug, không phân biệt hoa thường |

```bash
curl -s "https://vietfuel-api.tranqui.workers.dev/api/v1/provinces?region=2"
```

### GET /api/v1/sources

Danh sách 12 nguồn, URL gốc và trạng thái cache (`populated`, `scrapedAt`, `ttlRemainingSeconds`, `isStale`).

### GET /api/v1/history

Lịch sử giá đã lưu (Cloudflare D1 hoặc SQLite), giữ 90 ngày gần nhất. Cũng có dạng `GET /api/v1/history/{fuel_name}`.

| Tham số | Vị trí | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| `fuel` | query | không | Lọc theo một phần tên mặt hàng, ví dụ `RON 95` |
| `source` | query | không | Mã nguồn |
| `from`, `to` | query | không | Khoảng ngày `YYYY-MM-DD` (không được đảo ngược hoặc ngày không tồn tại) |
| `limit` | query | không | `1`–`500`, mặc định `100` |
| `offset` | query | không | Mặc định `0` |

Lỗi: `400 VALIDATION_ERROR`, `429 RATE_LIMIT_EXCEEDED`, `501 DATABASE_NOT_CONFIGURED`.

```bash
curl -s "https://vietfuel-api.tranqui.workers.dev/api/v1/history?fuel=RON%2095&limit=20"
```

### GET /api/v1/health

Trạng thái hệ thống (`healthy` hoặc `degraded`), phiên bản, loại lưu trữ và TTL từng nguồn. Không lưu Edge Cache.

### GET /api/v1/fuels

Danh mục chuẩn hóa các mặt hàng (`do-0001s-v`, `ron-95-v`, `e10-ron-95-iii`, `e5-ron-92-ii`…) kèm số điểm bán `officialStations` và `brandDefaultStations`.

### GET /api/v1/stations

Tra cứu ~3.150 CHXD chính thức từ D1 theo `?fuel=&province=&brand=&q=&verifiedOnly=true&lat=&lng=&radiusKm=&limit=&offset=`.

- **Tọa độ GPS (`lat`, `lng`, `radiusKm`):** Tự động bỏ qua Edge Cache dùng chung và trả `Cache-Control: private, no-store` (không lưu trữ, không log tọa độ người dùng).
- **`lat`/`lng` của trạm có thể `null`** (COMECO, Saigon Petro không có tọa độ GPS gốc sẽ để `null`, không tự bịa tọa độ).

### GET /api/v1/stations/{id}

Chi tiết 1 điểm bán + danh sách mặt hàng + `referencePrices` kèm cờ `isReferenceOnly: true` và `referencePriceDisclaimer` (chỉ là giá tham khảo theo thương hiệu/khu vực).

### POST /api/v1/admin/stations/sync

Đồng bộ batch điểm bán đã chuẩn hóa vào D1 (tối đa 200 trạm/request). Cần `Authorization: Bearer <ADMIN_TOKEN>`.

### POST /api/v1/admin/cache/clear

Xóa toàn bộ cache giá KV. Cần `Authorization: Bearer <ADMIN_TOKEN>`.

### POST /api/v1/admin/scrape

Cào lại giá ngay. Không truyền `source` thì cào tất cả nguồn và dọn lịch sử cũ hơn 90 ngày. Cần Bearer token.

| Tham số | Vị trí | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| `source` | query | không | Chỉ cào một nguồn |

```bash
curl -X POST "https://vietfuel-api.tranqui.workers.dev/api/v1/admin/scrape?source=petrolimex" \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN"
```

Khi chạy local (`npm run dev` hoặc `npm run dev:node`), máy chủ ở chế độ `development` nên endpoint admin hoạt động mà không cần token. Ở production, nếu chưa đặt `ADMIN_TOKEN` thì endpoint admin tự khóa hoàn toàn (`401`).

## Nguồn dữ liệu

| Mã (`source`) | Đơn vị | Kiểu giá | Trang gốc để đối chiếu |
| --- | --- | --- | --- |
| `petrolimex` | Petrolimex | Vùng 1 + Vùng 2 | https://www.petrolimex.com.vn |
| `kv2_petrolimex` | Petrolimex KV2 (bản sao) | Vùng 1 + Vùng 2 | https://kv2.petrolimex.com.vn |
| `saigon_petrolimex` | Petrolimex Sài Gòn (bản sao) | Vùng 1 + Vùng 2 | https://saigon.petrolimex.com.vn |
| `vungtau_petrolimex` | Petrolimex Vũng Tàu (bản sao) | Vùng 1 + Vùng 2 | https://vungtau.petrolimex.com.vn |
| `pvoil` | PVOil | Đồng giá | https://www.pvoil.com.vn/tin-gia-xang-dau |
| `mipec` | Mipec | Vùng 1 + Vùng 2 | https://www.mipec.com.vn/pages/gia-xang-dau-ban-le |
| `comeco` | COMECO | Đồng giá | https://comeco.vn |
| `saigonpetro` | Saigon Petro | Đồng giá | https://saigonpetro.com.vn/ban-le-xang-dau |
| `petrotimes` | Petro Times | Vùng 1 + Vùng 2 | https://petrotimesgroup.com |
| `webgia` | WebGia | Vùng 1 + Vùng 2 | https://webgia.com/gia-xang-dau/petrolimex/ |
| `giaxanghomnay` | GiaXangHomNay | Vùng 1 + Vùng 2 | https://giaxanghomnay.com |
| `luatvietnam` | LuatVietnam | Đồng giá | https://luatvietnam.vn/bang-gia-xang-dau-hom-nay.html |

Ba nguồn Petrolimex bản sao dùng chung dữ liệu với `petrolimex`.

## Mã mẫu tích hợp

### JavaScript / TypeScript

```js
const res = await fetch('https://vietfuel-api.tranqui.workers.dev/api/v1/fuel-prices');
if (!res.ok) throw new Error((await res.json()).error.message);
const { meta, data } = await res.json();

console.log('Áp dụng từ', meta.priceDateDisplay);
for (const item of data) {
  console.log(item.name, item.region1, item.region2);
}
```

### Python

```python
import requests

r = requests.get("https://vietfuel-api.tranqui.workers.dev/api/v1/fuel-prices/province/ha-noi", timeout=10)
r.raise_for_status()
body = r.json()
for item in body["data"]:
    print(item["name"], item["region1"] or item["region2"])
```

### PHP

```php
$json = json_decode(file_get_contents('https://vietfuel-api.tranqui.workers.dev/api/v1/fuel-prices'), true);
foreach ($json['data'] as $item) {
    echo $item['name'] . ': ' . $item['region1'] . PHP_EOL;
}
```

### Thực hành tốt khi tích hợp

- **Cache phía bạn**: tôn trọng `Cache-Control`. Giá chỉ đổi khoảng một lần mỗi tuần, gọi lại mỗi 15–60 phút là đủ và giúp tiết kiệm hạn mức Cloudflare Free Tier chung.
- **Xử lý `429` và `503`**: với `429`, đọc header `Retry-After` rồi chờ đúng số giây đó; với `503`, thử lại sau 30–60 giây.
- **Giá trị `null`**: hiển thị `—` thay vì `0`. Với nguồn đồng giá, đọc `price` thay cho `region1`.
- **So khớp mặt hàng**: tên mặt hàng đã được chuẩn hóa (ví dụ `Xăng E10 RON 95-III`, `DO 0,05S-II`), có thể dùng làm khóa.
- **Sinh SDK tự động**: nhập `/openapi.json` vào Postman, Bruno, Insomnia hoặc `openapi-generator`.

## Mã trạng thái HTTP & Mã lỗi

| HTTP | `error.code` | Ý nghĩa |
| --- | --- | --- |
| 200 | — | Thành công, trả về đầy đủ nội dung JSON / tài nguyên |
| 304 | — | **Not Modified (không phải lỗi):** Trình duyệt/client gửi header kiểm tra cache (`If-None-Match` / `If-Modified-Since`) và tài nguyên tĩnh không đổi, nên máy chủ trả body rỗng để dùng lại bản cache cục bộ — tiết kiệm băng thông và tăng tốc tải trang |
| 400 | `INVALID_SOURCE`, `VALIDATION_ERROR` | Mã nguồn, định dạng ngày hoặc tham số không hợp lệ |
| 401 | `UNAUTHORIZED` | Thiếu hoặc sai Bearer token ở endpoint quản trị |
| 403 | `FORBIDDEN` | User-Agent bị chặn (công cụ quét lỗ hổng) |
| 404 | `PROVINCE_NOT_FOUND`, `NOT_FOUND` | Slug tỉnh hoặc đường dẫn không tồn tại |
| 405 | `METHOD_NOT_ALLOWED` | Sai phương thức HTTP |
| 413 | `PAYLOAD_TOO_LARGE` | Payload lớn hơn 4 KB |
| 429 | `RATE_LIMIT_EXCEEDED` | Vượt giới hạn tốc độ theo IP (`60 req/phút` chung hoặc `25 req/phút` cho lịch sử/tỉnh). Đọc header `Retry-After` trước khi gọi lại |
| 501 | `DATABASE_NOT_CONFIGURED` | Máy chủ chưa cấu hình D1/SQLite cho lịch sử |
| 502 | `UPSTREAM_SCRAPE_ERROR` | Không tải được trang nguồn của tỉnh |
| 503 | `SERVICE_UNAVAILABLE`, `SOURCE_UNAVAILABLE` | Nguồn tạm thời lỗi và không còn dữ liệu cache hợp lệ |

## Terminal CLI (`npm: vietfuel`)

Gói npm độc lập **`vietfuel`** (~12 kB, 0 dependency, yêu cầu Node >= 18) rất tiện cho script CI/CD, terminal và AI Agent:

```bash
# Cài đặt toàn cục hoặc dùng ngay qua npx
npm install -g vietfuel
npx vietfuel prices

# Các lệnh phổ biến
vietfuel                                  # menu tương tác 1-9
vietfuel prices --zone both               # bảng so sánh, --zone 1 | 2 | both
vietfuel source pvoil
vietfuel province ha-noi
vietfuel fuels                            # danh mục nhiên liệu tại trạm
vietfuel stations --fuel do-0001s-v --province ho-chi-minh
vietfuel station comeco:chi-nhanh-xang-dau-so-01
vietfuel provinces --region 2 --q lao
vietfuel history --fuel "RON 95" --limit 20
vietfuel health
vietfuel prices --json                    # JSON thô ra stdout cho script / AI
```

CLI tự dò `http://127.0.0.1:8787`, `http://127.0.0.1:3000` (timeout 350ms), rồi tự động kết nối production (`https://vietfuel-api.tranqui.workers.dev`). Đổi đích bằng `--url <baseUrl>` hoặc `VIETFUEL_API_URL`. Đổi ngôn ngữ bằng `--lang en` hoặc `VIETFUEL_LANG=en`. Xem thêm tại [Tài liệu CLI](/cli).

## Dành cho AI và Agent

### Tài nguyên máy đọc

| Tài nguyên | Dùng để |
| --- | --- |
| `/llms.txt` | Chỉ mục ngắn theo chuẩn llmstxt.org |
| `/llms-full.txt` | Toàn bộ tài liệu tiếng Anh trong một file duy nhất |
| `/docs.md`, `/docs.en.md` | Hướng dẫn dành cho người dùng (Việt / Anh) |
| `/dev-docs.md`, `/dev-docs.en.md` | Tài liệu kỹ thuật REST API & AI (Việt / Anh) |
| `/cli.md`, `/cli.en.md` | Tài liệu CLI và kết quả thực tế (Việt / Anh) |
| `/openapi.json` | Đặc tả OpenAPI 3.1 cho mọi endpoint |

### Quy tắc khi trả lời người dùng

- Lấy giá mới nhất: gọi `GET /api/v1/fuel-prices`, đọc `data[].region1` (Vùng 1) và `data[].region2` (Vùng 2). Ngày áp dụng ở `meta.priceDate`.
- Lấy giá một tỉnh: gọi `GET /api/v1/provinces?q=<tên>` để lấy `slug`, rồi `GET /api/v1/fuel-prices/province/<slug>`.
- So sánh nguồn: dùng `data[].sources[]`. Với nguồn đồng giá, đọc trường `price`.
- Không suy đoán giá khi trường là `null`. Luôn nêu ngày áp dụng và đơn vị VNĐ/lít.
- Trích dẫn `meta.sourceUrl` hoặc URL trong bảng nguồn khi trả lời.
- Kiểm tra độ mới: `meta.isStale = true` hoặc `X-Cache: STALE` nghĩa là dữ liệu cũ hơn TTL nhưng vẫn trong giới hạn 6 giờ.

### Định nghĩa công cụ (Function Calling)

Dán vào mảng `tools` của OpenAI, Anthropic, Gemini hoặc MCP server:

```json
{
  "name": "get_vietnam_fuel_prices",
  "description": "Get current Vietnam retail fuel prices (VND/litre). Optionally for one province or one distributor.",
  "parameters": {
    "type": "object",
    "properties": {
      "province_slug": { "type": "string", "description": "Province slug such as ha-noi or ho-chi-minh. Get it from /api/v1/provinces?q=" },
      "source": { "type": "string", "enum": ["petrolimex", "pvoil", "mipec", "comeco", "saigonpetro", "petrotimes", "webgia", "giaxanghomnay", "luatvietnam"] }
    }
  }
}
```

Ánh xạ sang HTTP: có `province_slug` thì gọi `/api/v1/fuel-prices/province/{province_slug}`; có `source` thì gọi `/api/v1/fuel-prices/{source}`; không có gì thì gọi `/api/v1/fuel-prices`.

### Mẫu System Prompt

```text
Bạn là trợ lý giá xăng dầu Việt Nam. Chỉ dùng dữ liệu từ VietFuel API (https://vietfuel-api.tranqui.workers.dev).
Luôn ghi ngày áp dụng (meta.priceDate) và đơn vị VNĐ/lít. Phân biệt Vùng 1, Vùng 2 và Đồng giá.
Nếu một giá là null, nói rõ là không có dữ liệu. Kèm đường dẫn trang gốc để người dùng tự kiểm chứng.
```

## Tự triển khai

Nếu bạn cần hạn mức riêng hoặc muốn chạy nội bộ:

```bash
# Cloudflare Workers (gói Free dùng riêng cho bạn)
npx wrangler kv namespace create FUEL_CACHE
npx wrangler d1 create vietfuel-history
npx wrangler d1 execute vietfuel-history --remote --file=./src/db/schema.sql
npx wrangler secret put ADMIN_TOKEN
npm run deploy

# Node.js hoặc Docker
npm run dev:node
docker compose up -d --build
```

## Pháp lý

Dữ liệu được thu thập tự động từ các trang công khai, chỉ mang tính tham khảo. Dự án độc lập, không đại diện cho doanh nghiệp hay cơ quan nhà nước nào. Mã nguồn theo giấy phép MIT.
