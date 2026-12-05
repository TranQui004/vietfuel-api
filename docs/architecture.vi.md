# Kiến trúc hệ thống

> English version: [architecture.md](architecture.md)

VietFuel API v2 sử dụng một mã nguồn TypeScript duy nhất, chạy tự nhiên trên **Cloudflare Workers** và chạy cục bộ qua **Node.js / Docker** mà không cần nhân đôi logic.

## Luồng dữ liệu

```mermaid
flowchart LR
  Clients["Web UI / CLI / AI Agents"] --> App["Hono OpenAPI App (src/app.ts)"]
  App --> Cache["Tầng Cache KV (CF KV / FileKVStore, fuel:v2:*)"]
  App --> Repo["Kho Lịch sử giá (CF D1 / SQLite)"]
  App --> Orch["Scrape Orchestrator (src/services/orchestrator.ts)"]
  Cron["Lịch Cron tự động"] --> Orch
  Orch --> Http["HTTP Client (Timeout + Retry)"]
  Http --> Upstreams["9 Đầu mối độc lập + 3 Mirror Petrolimex"]
```

## Tầng thích ứng Runtime

| Thành phần | Cloudflare Workers (`src/index.ts`) | Node.js / Docker (`src/node.ts`) |
| :--- | :--- | :--- |
| HTTP Server | Workers `fetch` handler | `@hono/node-server` |
| Web UI & Tài liệu LLM | `[assets] directory = "public"` | `serveStatic` (HTML/Markdown cho trình duyệt & LLM; JSON discovery tại `/` cho `curl`) |
| Cache (`FUEL_CACHE`) | Cloudflare KV Namespace (`fuel:v2:*`) | `FileKVStore` (`data/cache.json`) |
| CSDL Lịch sử (`DB`) | Cloudflare D1 | `better-sqlite3` (`data/history.db`, WAL mode, `batch` theo transaction) |
| Bộ lập lịch | `[triggers] crons` trong `wrangler.toml` | `setInterval` kèm `ExecutionContext.waitUntil` chuẩn |

## Chiến lược cào dữ liệu, kiểm chứng & tổng hợp

1. **Thuần HTTP & Cheerio:** Không dùng trình duyệt headless. Mọi lời gọi ra ngoài đi qua `src/services/http-client.ts` với `AbortController` timeout và retry/backoff khi gặp lỗi tạm thời `429`/`5xx`.
2. **Chống Cache Stampede:** `src/services/orchestrator.ts` quản lý các tác vụ đang chạy qua `pendingScrapes` — nhiều request cùng lúc khi cache trống sẽ dùng chung một lần cào duy nhất.
3. **Kiểm tra biên giá & chuẩn hóa tên:** `src/scrapers/utils.ts` loại bỏ mức giá bất thường (`<= 1.000` hoặc `> 500.000` VNĐ/lít) và chuẩn hóa tên mặt hàng qua `toCanonicalFuelName`. Khóa cache được đánh phiên bản (`fuel:v2:`), đồng thời `src/db/repository.ts` upsert bản ghi đúng và dọn bản ghi lỗi cũ.
4. **Đồng bộ Mirror Petrolimex:** Petrolimex được cào trước qua VIEApps CMS JSON API (có fallback sang GiaXangHomNay và WebGia) rồi nhân bản sang 3 mirror khu vực (`kv2_petrolimex`, `saigon_petrolimex`, `vungtau_petrolimex`).
5. **Cào song song các nguồn còn lại:** 8 nguồn độc lập khác (`pvoil`, `mipec`, `comeco`, `saigonpetro`, `petrotimes`, `webgia`, `giaxanghomnay`, `luatvietnam`) chạy đồng thời bằng `Promise.allSettled`.
6. **Múi giờ Việt Nam (UTC+7):** Toàn bộ chuẩn hóa ngày áp dụng và mốc dọn dữ liệu 90 ngày tính theo `Asia/Ho_Chi_Minh` (`UTC+7`) với biên độ nghỉ lễ 35 ngày.
7. **Dự phòng Stale Cache:** Khi nguồn gốc tạm thời không phản hồi, hệ thống vẫn phục vụ dữ liệu cache tối đa 6 giờ trước kèm header `X-Cache: STALE`.

## Tầng giao diện & AI Agent

* **Web Dashboard (`public/`):** 6 trang HTML độc lập (`/`, `/live`, `/history`, `/docs`, `/playground`, `/legal`) dùng chung các ES module thuần (`core.js`, `components.js`, `orbit.js`), hỗ trợ chuyển ngôn ngữ VI/EN tức thì và giao diện Sáng/Tối theo hệ màu OKLCH.
* **Tài liệu chuẩn LLM:** `/docs.md`, `/docs.en.md`, `/llms.txt`, `/llms-full.txt` và `/openapi.json` dùng chung nguồn dữ liệu với trang `/docs`.
* **Terminal CLI song ngữ (`cli/index.ts`):** Bảng Unicode tự co giãn theo độ rộng cửa sổ, bộ chọn tìm kiếm nhanh, mặc định tiếng Việt (`--lang en` cho tiếng Anh) và cờ `--json` cho tích hợp script.

## Lịch Cron thích ứng (`wrangler.toml`)

Đồng bộ theo chu kỳ điều hành giá xăng dầu tại Nghị định 80/2023/NĐ-CP (15:00 thứ Năm hằng tuần — 08:00 UTC):

* **Thứ 2 – Thứ 4:** Mỗi 4 giờ (`0 */4 * * MON-WED`)
* **Thứ 5, 14:00–16:59 giờ VN (07:00–09:59 UTC):** Mỗi 15 phút (`*/15 7-9 * * THU`)
* **Thứ 6 – Chủ nhật:** Mỗi 6 giờ (`0 */6 * * FRI,SAT,SUN`)
