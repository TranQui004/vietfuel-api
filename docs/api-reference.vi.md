# Tham chiếu API

> English version: [api-reference.md](api-reference.md)

Base URL (production): `https://vietfuel-api.tranqui.workers.dev`  
Đặc tả OpenAPI 3.1: `GET /openapi.json`  
Chỉ mục cho LLM: `GET /llms.txt` · Tài liệu Markdown đầy đủ: `GET /docs.md` (VI) / `GET /docs.en.md` (EN)

Tất cả route công khai `/api/v1/*` đều giữ alias tương thích ngược tại `/api/*`.

---

## Header phản hồi phổ biến

| Header | Mô tả |
| :--- | :--- |
| `Cache-Control` | `public, max-age=<ttl>, stale-while-revalidate=60` với dữ liệu đọc được cache; `no-store` với health/lỗi/admin |
| `X-Cache` | `HIT`, `MISS`, `STALE` hoặc `BYPASS` |
| `X-Content-Type-Options` | `nosniff` |
| `X-Frame-Options` | `DENY` |

> **Lưu ý về mã `304 Not Modified`:** Các tệp tĩnh (`/css/*`, `/js/*`, `/brand/*`, `/docs*.md`) hỗ trợ HTTP conditional cache (`ETag` / `If-None-Match`). Việc thấy `304 Not Modified` trong log Wrangler hoặc DevTools là hoàn toàn bình thường — trình duyệt đang tái sử dụng bản cache chưa thay đổi mà không cần tải lại dữ liệu.

## Định dạng lỗi chuẩn

```json
{
  "success": false,
  "error": {
    "code": "PROVINCE_NOT_FOUND",
    "message": "Province \"unknown\" not found. Check GET /api/v1/provinces for valid slugs."
  }
}
```

---

## Endpoint công khai

### `GET /api/v1/fuel-prices`
Trả về bảng giá xăng dầu bán lẻ tổng hợp từ cả 12 đầu mối phân phối, nhóm theo tên mặt hàng chuẩn hóa và sắp xếp theo thứ tự phổ biến.

* **200 OK:** `{ success: true, status: "ok", disclaimer, meta, data: AggregatedFuelItem[] }`
* **503 Service Unavailable:** Tất cả nguồn gốc đều lỗi và chưa có dữ liệu cache.

### `GET /api/v1/fuel-prices/:source`
Trả về giá của một đầu mối phân phối cụ thể.

* **Các giá trị `:source` hợp lệ:** `petrolimex`, `kv2_petrolimex`, `saigon_petrolimex`, `vungtau_petrolimex`, `pvoil`, `mipec`, `comeco`, `saigonpetro`, `petrotimes`, `webgia`, `giaxanghomnay`, `luatvietnam`.
* **Tham số truy vấn:**
  * `refresh=1` *(tùy chọn, yêu cầu `Authorization: Bearer <ADMIN_TOKEN>`)* — xóa cache của `:source` và cào mới ngay lập tức.
* **Mã trạng thái:** `200`, `400` (`INVALID_SOURCE`), `401` (`UNAUTHORIZED`), `503` (`SOURCE_UNAVAILABLE`).

### `GET /api/v1/fuel-prices/province/:slug`
Trả về giá bán lẻ theo từng tỉnh/thành trong 63 tỉnh thành Việt Nam (ví dụ: `ha-noi`, `ho-chi-minh`, `da-nang`, `lao-cai`).

* **Mã trạng thái:** `200`, `404` (`PROVINCE_NOT_FOUND`), `502` (`UPSTREAM_SCRAPE_ERROR`).

### `GET /api/v1/sources`
Liệt kê đầy đủ 12 nguồn phân phối kèm tên hiển thị, mã viết tắt, URL chính thức để đối chiếu, cờ `isMirror` và trạng thái TTL cache hiện tại.

### `GET /api/v1/provinces`
Liệt kê đầy đủ **63 tỉnh thành cũ** (hiện tại sau sáp nhập hành chính là **34 tỉnh/thành** — giữ nguyên danh sách 63 đơn vị theo đúng bảng phân vùng Vùng 1 / Vùng 2 gốc của ngành xăng dầu) gồm `id`, `name`, `slug`, `region` (`"1"` hoặc `"2"`) và ghi chú các địa bàn áp dụng Vùng 2.

* **Tham số truy vấn:**
  * `region`: `"1"` hoặc `"2"`
  * `q`: lọc chuỗi con không phân biệt hoa thường theo tên hoặc slug

### `GET /api/v1/history` & `GET /api/v1/history/:fuel_name`
Truy vấn lịch sử giá đã lưu trong D1/SQLite. Mỗi bản ghi có tên mặt hàng chuẩn hóa (`fuel_name`), `region1_price`, `region2_price`, cờ `isFlat`, `source` và `price_date`.

* **Tham số truy vấn:**
  * `fuel` *(chỉ trên `/api/v1/history`)*: lọc theo tên mặt hàng
  * `source`: mã đầu mối phân phối
  * `from`: ngày bắt đầu (`YYYY-MM-DD`)
  * `to`: ngày kết thúc (`YYYY-MM-DD`)
  * `limit`: số nguyên `1..500` (mặc định `100`)
  * `offset`: số nguyên `>= 0` (mặc định `0`)
* **Mã trạng thái:** `200`, `400` (`VALIDATION_ERROR`), `501` (`DATABASE_NOT_CONFIGURED`).

### `GET /api/v1/health`
Trả về trạng thái tổng thể (`healthy` hoặc `degraded`), phiên bản, loại lưu trữ đang dùng và tình trạng cache của từng nguồn.

---

## Endpoint tài liệu & khám phá cho LLM

| Method | Endpoint | Content-Type | Mô tả |
| :--- | :--- | :--- | :--- |
| `GET` | `/openapi.json` | `application/json` | Đặc tả OpenAPI 3.1 chuẩn máy đọc |
| `GET` | `/llms.txt` | `text/plain` | Chỉ mục ngắn gọn cho AI Agent / LLM |
| `GET` | `/llms-full.txt` | `text/plain` | Toàn văn tài liệu tiếng Anh trong 1 tệp |
| `GET` | `/docs.md` | `text/markdown` | Toàn văn tài liệu tiếng Việt |
| `GET` | `/docs.en.md` | `text/markdown` | Toàn văn tài liệu tiếng Anh |

---

## Endpoint quản trị (Yêu cầu Bearer Auth)

Gửi header: `Authorization: Bearer <ADMIN_TOKEN>`.  
Ở môi trường phát triển cục bộ (`ENVIRONMENT=development`) khi chưa đặt `ADMIN_TOKEN`, endpoint quản trị được mở để thử nghiệm local. Ở production, thiếu `ADMIN_TOKEN` sẽ trả về `401`.

### `POST /api/v1/admin/cache/clear`
Xóa toàn bộ cache giá toàn quốc và giá theo tỉnh trong KV.

### `POST /api/v1/admin/scrape`
Cào mới ngay lập tức và lưu vào bảng lịch sử.

* **Tham số truy vấn:**
  * `source` *(tùy chọn)*: chỉ cào lại 1 đầu mối; bỏ trống để đồng bộ song song tất cả nguồn + dọn dữ liệu lịch sử quá 90 ngày và bản ghi lỗi.

---

## Endpoint Điểm bán theo nhiên liệu

### `GET /api/v1/fuels`
Trả về danh mục nhiên liệu chuẩn hóa (`do-0001s-v`, `ron-95-v`, `e10-ron-95-iii`, `e5-ron-92-ii`…) kèm số lượng điểm bán `officialStations` (công bố theo từng trạm) và `brandDefaultStations` (danh mục chung của hãng).

### `GET /api/v1/stations`
Tìm kiếm ~3.150 cửa hàng xăng dầu chính thức từ D1 (Petrolimex, COMECO, Saigon Petro; PVOil gắn link trực tiếp do Cloudflare 403).

* **Tham số truy vấn:** `fuel`, `province`, `brand`, `q`, `verifiedOnly`, `lat`, `lng`, `radiusKm` (`1..50`), `limit` (`1..100`), `offset`.
* **Quyền riêng tư & Cache:** Truy vấn có `lat`/`lng` tự động bỏ qua shared Edge Cache và không lưu tọa độ người dùng. Áp dụng rate limit `25 req/phút/IP`.

### `GET /api/v1/stations/:id`
Trả về chi tiết 1 điểm bán, danh sách nhiên liệu kèm nhãn xác minh, link Google Maps chỉ đường, `sourceUrl` trỏ về trang gốc (`#:~:text=` cho COMECO/Saigon Petro, `stations.html` kèm link bản ghi JSON cổng Petrolimex trên `/stations`), và **giá bán lẻ tham khảo theo thương hiệu/khu vực** (kèm `disclaimer`).

### `POST /api/v1/admin/stations/sync` *(Bearer `ADMIN_TOKEN`)*
Nhận batch `{ stations: StationUpsertInput[] }` đã validate qua Zod để upsert vào D1.
