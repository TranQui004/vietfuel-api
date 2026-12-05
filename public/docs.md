# VietFuel API — Tài liệu

> REST API JSON cung cấp giá xăng dầu bán lẻ tại Việt Nam từ 12 nguồn phân phối và 63 tỉnh thành (Vùng 1 & Vùng 2). Không cần API key, hỗ trợ CORS, có đặc tả OpenAPI 3.1. Đơn vị giá luôn là VNĐ/lít (số nguyên).

Tài liệu này là Markdown thuần, cùng nội dung với trang `/docs`, để người và LLM đều đọc được. Bản tiếng Anh: `/docs.en.md`. Chỉ mục cho LLM: `/llms.txt`. Đặc tả máy đọc: `/openapi.json`.

## Thông tin nhanh

| Mục | Giá trị |
| --- | --- |
| Base URL production | `https://vietfuel-api.tranqui.workers.dev` |
| Base URL local | `http://localhost:8787` (Wrangler) hoặc `http://localhost:3000` (Node/Docker) |
| Phiên bản | `/api/v1/*` (alias tương thích ngược: `/api/*`) |
| Xác thực | Không cần cho mọi endpoint `GET`. Endpoint admin cần `Authorization: Bearer <ADMIN_TOKEN>` |
| Định dạng | JSON UTF-8. Giá là số nguyên VNĐ/lít. Ngày dạng `YYYY-MM-DD` theo giờ Việt Nam (UTC+7) |
| Cache | `Cache-Control: public, max-age=<ttl>, stale-while-revalidate=60` và header `X-Cache: HIT \| MISS \| STALE \| BYPASS` |
| Giới hạn | Payload tối đa 4 KB. Chỉ `GET`, `HEAD`, `OPTIONS` (admin thêm `POST`) |

## Dành cho người dùng

Phần này dành cho người chỉ muốn xem giá, không cần lập trình.

### Xem giá ở đâu

- **Trang [Giá trực tiếp](/live)**: bảng so sánh giá của tất cả đầu mối, tra cứu 63 tỉnh thành cũ (hiện tại sau sáp nhập là 34 tỉnh/thành — giữ đúng danh sách gốc ngành xăng dầu) và biểu đồ Vùng 1 / Vùng 2.
- **Trang [Lịch sử giá](/history)**: giá đã ghi nhận trong 90 ngày gần nhất, lọc theo mặt hàng, đầu mối và ngày.
- **Terminal**: chạy `npm run cli` rồi chọn số trong menu, không cần nhớ lệnh.

### Cách đọc bảng giá

| Ký hiệu | Ý nghĩa |
| --- | --- |
| `V1` | Giá Vùng 1 — tỉnh gần cảng, kho xăng dầu (Hà Nội, TP.HCM, Đà Nẵng…) |
| `V2` | Giá Vùng 2 — tỉnh xa cảng, miền núi, hải đảo. Cao hơn Vùng 1 tối đa 2% |
| `Đồng giá` | Đầu mối chỉ công bố một giá chung, không tách Vùng 1 / Vùng 2 |
| `—` | Đầu mối không bán hoặc không niêm yết mặt hàng đó |

### Câu hỏi thường gặp

- **Giá thay đổi khi nào?** Thường lúc 15:00 thứ Năm hằng tuần theo Nghị định 80/2023/NĐ-CP. Hệ thống kiểm tra mỗi 15 phút trong khung giờ này.
- **Vì sao các đầu mối có giá giống nhau?** Giá bán lẻ tối đa do Nhà nước điều hành, nên phần lớn đầu mối niêm yết bằng hoặc thấp hơn mức này.
- **Tỉnh của tôi thuộc vùng nào?** Tìm tỉnh trong mục tra cứu ở trang Giá trực tiếp; nhãn `V1` hoặc `V2` cho biết vùng.
- **Giá hiển thị khác giá ở cây xăng?** Giá tại cửa hàng là giá chính thức. Hãy bấm tên đầu mối để mở trang gốc và báo lỗi qua GitHub nếu thấy sai lệch.
- **Có mất phí không?** Không. Dịch vụ miễn phí, không cần đăng ký.

## Khái niệm dữ liệu

- **Vùng 1 (`region1`)**: giá tại khu vực gần cảng, kho đầu mối.
- **Vùng 2 (`region2`)**: giá tại địa bàn xa cảng, miền núi, hải đảo — cao hơn Vùng 1 tối đa 2%.
- **Đồng giá (`price`)**: đầu mối chỉ công bố 1 mức giá chung (PVOil, COMECO, Saigon Petro). Khi đó `region1` và `region2` là `null`.
- **Kỳ điều chỉnh**: theo Nghị định 80/2023/NĐ-CP, giá thay đổi lúc 15:00 thứ Năm hằng tuần (giờ Việt Nam).
- Một trường giá có thể là `null` khi nguồn không niêm yết mặt hàng đó.

### Đối tượng `FuelPriceItem`

| Trường | Kiểu | Mô tả |
| --- | --- | --- |
| `name` | string | Tên mặt hàng, ví dụ `Xăng E10 RON 95-III` |
| `region1` | number \| null | Giá Vùng 1 (VNĐ/lít) |
| `region2` | number \| null | Giá Vùng 2 (VNĐ/lít) |
| `price` | number \| null | Giá đồng giá khi nguồn không phân vùng |
| `unit` | string | Luôn là `VND/lít` |

### Định dạng lỗi

Mọi lỗi trả về cùng một cấu trúc, kèm HTTP status tương ứng (400, 401, 404, 405, 413, 501, 502, 503).

```json
{
  "success": false,
  "error": {
    "code": "PROVINCE_NOT_FOUND",
    "message": "Province \"abc\" not found. Check GET /api/v1/provinces for valid slugs."
  }
}
```

## Endpoint

### GET /api/v1/fuel-prices

Giá tổng hợp từ tất cả nguồn, nhóm theo tên mặt hàng chuẩn hóa. Mỗi mặt hàng có mảng `sources` chứa giá riêng của từng nguồn.

```bash
curl -s https://vietfuel-api.tranqui.workers.dev/api/v1/fuel-prices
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

Giá của một nguồn. `meta.sourceUrl` là trang gốc để đối chiếu.

| Tham số | Vị trí | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| `source` | path | có | Mã nguồn, xem bảng [Nguồn dữ liệu](#nguon-du-lieu) |
| `refresh` | query | không | `1` để xóa cache và cào lại. Cần Bearer token |

Lỗi: `400 INVALID_SOURCE`, `401 UNAUTHORIZED`, `503 SOURCE_UNAVAILABLE`.

```bash
curl -s https://vietfuel-api.tranqui.workers.dev/api/v1/fuel-prices/pvoil
```

### GET /api/v1/fuel-prices/province/{slug}

Giá bán lẻ tại một tỉnh/thành. Mỗi tỉnh thuộc Vùng 1 hoặc Vùng 2 (`meta.region`).

| Tham số | Vị trí | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| `slug` | path | có | Slug tỉnh, ví dụ `ha-noi`, `ho-chi-minh`, `lao-cai` |

Lỗi: `404 PROVINCE_NOT_FOUND`, `502 UPSTREAM_SCRAPE_ERROR`.

```bash
curl -s https://vietfuel-api.tranqui.workers.dev/api/v1/fuel-prices/province/ha-noi
```

### GET /api/v1/provinces

Danh sách 63 tỉnh thành và vùng giá.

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
| `from`, `to` | query | không | Khoảng ngày `YYYY-MM-DD` |
| `limit` | query | không | `1`–`500`, mặc định `100` |
| `offset` | query | không | Mặc định `0` |

Lỗi: `400 VALIDATION_ERROR`, `501 DATABASE_NOT_CONFIGURED`.

```bash
curl -s "https://vietfuel-api.tranqui.workers.dev/api/v1/history?fuel=RON%2095&limit=20"
```

### GET /api/v1/health

Trạng thái hệ thống (`healthy` hoặc `degraded`), phiên bản, loại lưu trữ và TTL từng nguồn. Không cache.

### POST /api/v1/admin/cache/clear

Xóa toàn bộ cache giá. Cần `Authorization: Bearer <ADMIN_TOKEN>`.

### POST /api/v1/admin/scrape

Cào lại giá ngay. Không truyền `source` thì cào tất cả nguồn và dọn lịch sử cũ hơn 90 ngày. Cần Bearer token.

| Tham số | Vị trí | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| `source` | query | không | Chỉ cào một nguồn |

```bash
curl -X POST "https://vietfuel-api.tranqui.workers.dev/api/v1/admin/scrape?source=petrolimex" \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN"
```

Khi chạy local (`npm run dev` hoặc `npm run dev:node`), máy chủ ở chế độ `development` nên endpoint admin hoạt động mà không cần token. Ở production, nếu chưa đặt `ADMIN_TOKEN` thì endpoint admin luôn trả `401`.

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

## Dành cho lập trình viên

### Bắt đầu nhanh

JavaScript / TypeScript:

```js
const res = await fetch('https://vietfuel-api.tranqui.workers.dev/api/v1/fuel-prices');
if (!res.ok) throw new Error((await res.json()).error.message);
const { meta, data } = await res.json();

console.log('Áp dụng từ', meta.priceDateDisplay);
for (const item of data) {
  console.log(item.name, item.region1, item.region2);
}
```

Python:

```python
import requests

r = requests.get("https://vietfuel-api.tranqui.workers.dev/api/v1/fuel-prices/province/ha-noi", timeout=10)
r.raise_for_status()
body = r.json()
for item in body["data"]:
    print(item["name"], item["region1"] or item["region2"])
```

PHP:

```php
$json = json_decode(file_get_contents('https://vietfuel-api.tranqui.workers.dev/api/v1/fuel-prices'), true);
foreach ($json['data'] as $item) {
    echo $item['name'] . ': ' . $item['region1'] . PHP_EOL;
}
```

### Thực hành tốt

- **Cache phía bạn**: tôn trọng `Cache-Control`. Giá chỉ đổi khoảng một lần mỗi tuần, gọi lại mỗi 15–60 phút là đủ.
- **Xử lý lỗi**: luôn kiểm tra `success`. Với `503`, thử lại sau 30–60 giây. Với `4xx`, đọc `error.code` để sửa yêu cầu.
- **Giá trị `null`**: hiển thị `—` thay vì `0`. Với nguồn đồng giá, đọc `price` thay cho `region1`.
- **So khớp mặt hàng**: tên mặt hàng đã được chuẩn hóa (ví dụ `Xăng E10 RON 95-III`, `DO 0,05S-II`), có thể dùng làm khóa.
- **Phiên bản**: dùng `/api/v1/*`. Thay đổi phá vỡ tương thích sẽ đi kèm `/api/v2/*`; trường mới có thể được thêm vào v1 bất cứ lúc nào.
- **Sinh SDK**: nhập `/openapi.json` vào Postman, Bruno, Insomnia hoặc `openapi-generator` để có client có kiểu.

### Mã trạng thái HTTP & Mã lỗi

| HTTP | `error.code` | Ý nghĩa |
| --- | --- | --- |
| 200 | — | Thành công, trả về đầy đủ nội dung JSON / tài nguyên |
| 304 | — | **Not Modified (không phải lỗi):** Trình duyệt/client gửi header kiểm tra cache (`If-None-Match` / `If-Modified-Since`) và tài nguyên tĩnh (CSS, JS, logo, `/docs.md`…) không đổi, nên máy chủ trả body rỗng để dùng lại bản cache cục bộ — giúp tải trang nhanh hơn và tiết kiệm băng thông |
| 400 | `INVALID_SOURCE`, `VALIDATION_ERROR` | Mã nguồn hoặc tham số không hợp lệ |
| 401 | `UNAUTHORIZED` | Thiếu hoặc sai Bearer token ở endpoint quản trị |
| 403 | `FORBIDDEN` | User-Agent bị chặn (công cụ quét) |
| 404 | `PROVINCE_NOT_FOUND`, `NOT_FOUND` | Slug tỉnh hoặc đường dẫn không tồn tại |
| 405 | `METHOD_NOT_ALLOWED` | Sai phương thức HTTP |
| 413 | `PAYLOAD_TOO_LARGE` | Payload lớn hơn 4 KB |
| 501 | `DATABASE_NOT_CONFIGURED` | Máy chủ chưa cấu hình D1/SQLite cho lịch sử |
| 502 | `UPSTREAM_SCRAPE_ERROR` | Không tải được trang nguồn của tỉnh |
| 503 | `SERVICE_UNAVAILABLE`, `SOURCE_UNAVAILABLE` | Nguồn tạm thời lỗi và không còn dữ liệu cache hợp lệ |

## Terminal CLI

```bash
npm run cli                                  # menu tương tác, chọn bằng số
npm run cli -- prices --zone both            # bảng so sánh, --zone 1 | 2 | both
npm run cli -- source pvoil
npm run cli -- province ha-noi
npm run cli -- provinces --region 2 --q lao
npm run cli -- history --fuel "RON 95" --limit 20
npm run cli -- health
npm run cli -- prices --json                 # JSON thô để pipe sang jq
```

CLI tự dò `http://localhost:8787`, `http://localhost:3000`, rồi mới dùng production. Đổi đích bằng `--url <baseUrl>` hoặc biến môi trường `VIETFUEL_API_URL`. Giao diện mặc định tiếng Việt; dùng `--lang en` hoặc `VIETFUEL_LANG=en` để chuyển sang tiếng Anh.

## Dành cho AI và agent

### Tài nguyên máy đọc

| Tài nguyên | Dùng để |
| --- | --- |
| `/llms.txt` | Chỉ mục ngắn theo chuẩn llmstxt.org |
| `/llms-full.txt` | Toàn bộ tài liệu tiếng Anh trong một file |
| `/docs.md`, `/docs.en.md` | Tài liệu Markdown (Việt / Anh) |
| `/openapi.json` | Đặc tả OpenAPI 3.1 cho mọi endpoint |

### Quy tắc khi trả lời người dùng

- Lấy giá mới nhất: gọi `GET /api/v1/fuel-prices`, đọc `data[].region1` (Vùng 1) và `data[].region2` (Vùng 2). Ngày áp dụng ở `meta.priceDate`.
- Lấy giá một tỉnh: gọi `GET /api/v1/provinces?q=<tên>` để lấy `slug`, rồi `GET /api/v1/fuel-prices/province/<slug>`.
- So sánh nguồn: dùng `data[].sources[]`. Với nguồn đồng giá, đọc trường `price`.
- Không suy đoán giá khi trường là `null`. Luôn nêu ngày áp dụng và đơn vị VNĐ/lít.
- Trích dẫn `meta.sourceUrl` hoặc URL trong bảng nguồn khi trả lời.
- Kiểm tra độ mới: `meta.isStale = true` hoặc `X-Cache: STALE` nghĩa là dữ liệu cũ hơn TTL nhưng vẫn trong giới hạn 6 giờ.

### Định nghĩa công cụ (function calling)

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

### Mẫu system prompt

```text
Bạn là trợ lý giá xăng dầu Việt Nam. Chỉ dùng dữ liệu từ VietFuel API (https://vietfuel-api.tranqui.workers.dev).
Luôn ghi ngày áp dụng (meta.priceDate) và đơn vị VNĐ/lít. Phân biệt Vùng 1, Vùng 2 và Đồng giá.
Nếu một giá là null, nói rõ là không có dữ liệu. Kèm đường dẫn trang gốc để người dùng tự kiểm chứng.
```

## Tự triển khai

```bash
# Cloudflare Workers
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
