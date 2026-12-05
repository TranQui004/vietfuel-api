<div align="center">
  <img src="public/vietnam_fuel_api_logo.webp" alt="VietFuel API Logo" width="120" height="120" />
  <h1>VietFuel API</h1>
  <p><strong>REST API giá xăng dầu bán lẻ Việt Nam — Nhanh, nhẹ, song ngữ, minh bạch nguồn gốc và sẵn sàng cho AI Agent.</strong></p>
  <p>
    <a href="README.md"><strong>Tiếng Việt</strong></a> ·
    <a href="README.en.md">English</a> ·
    <a href="docs/i18n.md">Đóng góp ngôn ngữ mới</a>
  </p>
</div>

---

**VietFuel API v2.0** là dịch vụ mã nguồn mở cung cấp giá xăng dầu bán lẻ tại Việt Nam theo thời gian thực từ **12 nguồn phân phối** và **63 tỉnh thành** (Vùng 1 & Vùng 2), xây dựng bằng **TypeScript**, **Hono**, **Zod OpenAPI 3.1** và **Cloudflare Workers** (hỗ trợ chạy cục bộ bằng **Node.js / Docker**).

## Tính năng nổi bật

* **API-first & OpenAPI 3.1:** Tự động sinh đặc tả chuẩn tại `/openapi.json` để import vào Postman, Bruno, Insomnia hoặc sinh SDK.
* **Sẵn sàng cho AI Agent / LLM:** Cung cấp trực tiếp tài liệu Markdown nguyên bản tại `/docs.md` (Tiếng Việt), `/docs.en.md` (Tiếng Anh), chỉ mục `/llms.txt` và toàn văn `/llms-full.txt`.
* **Nhanh & siêu nhẹ:** Cào dữ liệu thuần HTTP (`fetch` + `cheerio`), không dùng trình duyệt headless, bundle Cloudflare Workers ~339 KiB gzip, phản hồi trực tiếp từ Edge Cache / KV (`fuel:v2:`) kèm bộ lọc loại trừ giá bất thường.
* **Web Dashboard 6 trang song ngữ (VI / EN):** Giao diện trực quan không phụ thuộc framework nặng — gồm Trang chủ với sơ đồ tương tác **VietFuel Edge Hub**, Bảng so sánh giá 12 nguồn & 63 tỉnh thành kèm liên kết đối chiếu thẳng đến trang gốc của từng doanh nghiệp, Lịch sử 90 ngày, Tài liệu Markdown, API Playground và trang Pháp lý; hỗ trợ chế độ Sáng/Tối (OKLCH) và chuẩn trợ năng WCAG 2.2 AA.
* **Terminal CLI song ngữ (`npm run cli`):** Mặc định tiếng Việt (chuyển tiếng Anh bằng `--lang en` hoặc `VIETFUEL_LANG=en`), hỗ trợ cả menu tương tác có tìm kiếm lẫn chế độ câu lệnh nhanh `--json`.
* **12 nguồn & 63 tỉnh thành:** Petrolimex (+ 3 bản sao KV2, Sài Gòn, Vũng Tàu), PVOil, Mipec, COMECO, Saigon Petro, Petro Times, WebGia, GiaXangHomNay và LuatVietnam.
* **Lịch sử giá chuẩn hóa:** Lưu trữ trên Cloudflare D1 hoặc SQLite cục bộ, chuẩn hóa tên mặt hàng, chống trùng lặp bản ghi, tự động dọn dữ liệu cũ hơn 90 ngày và dữ liệu lỗi theo lịch Cron thích ứng (15 phút/lần vào khung giờ điều chỉnh 14:00–16:59 thứ Năm theo Nghị định 80/2023/NĐ-CP).
* **Bảo mật mặc định:** Các thao tác quản trị (`POST /api/v1/admin/*`, `?refresh=1`) yêu cầu `Authorization: Bearer <ADMIN_TOKEN>` (fail-closed ở production, mở tiện lợi ở chế độ `ENVIRONMENT=development` cục bộ).

---

## Dùng ngay

### 1. Qua HTTP / `curl`

```bash
# Giá tổng hợp từ tất cả 12 nguồn phân phối
curl -s https://vietfuel-api.tranqui.workers.dev/api/v1/fuel-prices | jq '.data[] | {name, region1, region2}'

# Giá theo nguồn cụ thể
curl -s https://vietfuel-api.tranqui.workers.dev/api/v1/fuel-prices/petrolimex

# Giá theo tỉnh thành (63 tỉnh)
curl -s https://vietfuel-api.tranqui.workers.dev/api/v1/fuel-prices/province/ha-noi

# Đặc tả OpenAPI 3.1 & chỉ mục cho LLM
curl -s https://vietfuel-api.tranqui.workers.dev/openapi.json
curl -s https://vietfuel-api.tranqui.workers.dev/llms.txt
```

### 2. Qua Web Dashboard

Mở trình duyệt tại địa chỉ triển khai (hoặc `http://localhost:8787` / `http://localhost:3000` khi chạy cục bộ):

* `/` — Tổng quan, giá chuẩn Petrolimex và sơ đồ luồng dữ liệu tương tác **VietFuel Edge Hub**
* `/live` — So sánh trực tiếp 12 đầu mối (Vùng 1 / Vùng 2 / Đồng giá), biểu đồ và tra cứu 63 tỉnh thành
* `/history` — Lịch sử giá 90 ngày với bộ lọc theo nhiên liệu, nguồn và khoảng ngày
* `/docs` — Tài liệu Markdown dành cho người dùng, lập trình viên và AI Agent
* `/playground` — Thử gọi API trực tiếp, xem header `X-Cache`, độ trễ và sao chép cURL
* `/legal` — Miễn trừ trách nhiệm, điều khoản sử dụng, quyền riêng tư và danh mục 12 nguồn chính thức

### 3. Qua Terminal CLI

```bash
# Menu tương tác (mặc định tiếng Việt, tự dò :8787, :3000 hoặc production)
npm run cli

# Dùng tiếng Anh
npm run cli -- --lang en

# Chế độ lệnh nhanh
npm run cli -- prices
npm run cli -- source petrolimex
npm run cli -- province ho-chi-minh
npm run cli -- provinces --region 2
npm run cli -- history --fuel "RON 95" --limit 20
npm run cli -- health
npm run cli -- prices --json
```

---

## Danh sách Endpoint

> Tất cả route công khai `/api/v1/*` đều giữ alias tương thích ngược `/api/*` (ví dụ `/api/fuel-prices`). Xem chi tiết schema và mã lỗi tại [docs/api-reference.vi.md](docs/api-reference.vi.md).

| Method | Endpoint | Xác thực | Mô tả |
| :--- | :--- | :--- | :--- |
| `GET` | `/openapi.json` | Công khai | Đặc tả OpenAPI 3.1 JSON |
| `GET` | `/llms.txt` / `/llms-full.txt` | Công khai | Chỉ mục và toàn văn tài liệu tối ưu cho LLM |
| `GET` | `/docs.md` / `/docs.en.md` | Công khai | Tài liệu Markdown nguyên bản (VI / EN) |
| `GET` | `/api/v1/fuel-prices` | Công khai | Giá tổng hợp từ 12 nguồn phân phối |
| `GET` | `/api/v1/fuel-prices/:source` | Công khai* | Giá của 1 nguồn (`?refresh=1` cần Bearer token) |
| `GET` | `/api/v1/fuel-prices/province/:slug` | Công khai | Giá theo tỉnh/thành (Vùng 1 & Vùng 2) |
| `GET` | `/api/v1/sources` | Công khai | Danh sách 12 nguồn, URL đối chiếu và trạng thái cache |
| `GET` | `/api/v1/provinces` | Công khai | Danh sách 63 tỉnh thành (`?region=1\|2&q=...`) |
| `GET` | `/api/v1/history` | Công khai | Lịch sử giá (`?fuel=&source=&from=&to=&limit=&offset=`) |
| `GET` | `/api/v1/health` | Công khai | Trạng thái hệ thống, cache TTL và storage |
| `POST` | `/api/v1/admin/cache/clear` | Bearer | Xóa toàn bộ cache KV |
| `POST` | `/api/v1/admin/scrape` | Bearer | Cào lại toàn bộ hoặc 1 nguồn (`?source=...`) |

---

## Chạy cục bộ & Triển khai

### Yêu cầu

* Node.js `>= 18`

### Cài đặt & chạy cục bộ

```bash
git clone https://github.com/TranQui004/vietfuel-api.git
cd vietfuel-api
npm install
```

* **Chạy bằng Node.js (dùng SQLite + file cache cục bộ, không cần tài khoản Cloudflare):**
  ```bash
  cp .env.example .env
  npm run dev:node
  # Mở http://localhost:3000
  ```

* **Chạy bằng Cloudflare Wrangler:**
  ```bash
  # Sao chép wrangler.toml sang wrangler.local.toml và điền KV/D1 ID của bạn
  npx wrangler d1 execute vietfuel-history --local --file=./src/db/schema.sql
  npm run dev
  # Mở http://localhost:8787
  ```

* **Chạy bằng Docker Compose:**
  ```bash
  docker compose up -d --build
  ```

### Triển khai lên Cloudflare Workers

```bash
# 1. Tạo KV & D1
npx wrangler kv namespace create FUEL_CACHE
npx wrangler d1 create vietfuel-history

# 2. Khởi tạo schema D1
npx wrangler d1 execute vietfuel-history --remote --file=./src/db/schema.sql

# 3. Thiết lập ADMIN_TOKEN để bảo vệ admin endpoints
npx wrangler secret put ADMIN_TOKEN

# 4. Triển khai
npm run deploy
```

---

## Kiểm thử

```bash
npm run typecheck         # Kiểm tra kiểu TypeScript (strict)
npm test                  # Chạy unit & integration tests (offline, < 2s)
npm run test:live         # Smoke test cào trực tiếp tới 8 trang nguồn thực tế
npm run deploy:dry-run    # Kiểm tra đóng gói Cloudflare Workers
```

---

## Cấu trúc dự án

```text
vietfuel-api/
├── src/
│   ├── index.ts              # Entrypoint Cloudflare Workers (fetch + scheduled)
│   ├── app.ts                # Hono OpenAPI app, error handlers & legacy redirects
│   ├── node.ts               # Node.js / Docker adapter (FileKV + SQLite + static UI)
│   ├── config/               # Danh sách 12 nguồn & 63 tỉnh thành
│   ├── db/                   # D1/SQLite schema & repository chuẩn hóa
│   ├── middleware/           # Security headers, UA/payload filter, Bearer auth
│   ├── routes/               # fuel, meta, history, admin routes
│   ├── schemas/              # Zod OpenAPI 3.1 schemas
│   ├── scrapers/             # 9 scrapers thuần HTTP + pure HTML/JSON parsers
│   └── services/             # http-client, cache (v2), aggregator, orchestrator
├── cli/                      # Terminal CLI song ngữ (VI / EN) & menu tương tác
├── public/                   # Web UI 6 trang song ngữ, logo & tài liệu LLM (.md / llms.txt)
├── tests/                    # Unit, Integration & Live upstream smoke tests
├── docs/                     # Tài liệu song ngữ (kiến trúc, API, pháp lý, i18n)
├── .github/                  # Mẫu Issue (lỗi, tính năng, nguồn giá, dịch thuật) & PR
├── Dockerfile                # Production Docker image (node:22-slim)
├── docker-compose.yml
└── wrangler.toml
```

---

## Đóng góp, Ngôn ngữ mới & Báo lỗi

Chúng tôi luôn hoan nghênh mọi đóng góp từ cộng đồng:

* **Báo lỗi hoặc sai lệch giá:** Mở [Issue báo lỗi](https://github.com/TranQui004/vietfuel-api/issues/new?template=bug_report.md) hoặc [Issue nguồn giá / scraper](https://github.com/TranQui004/vietfuel-api/issues/new?template=scraper_issue.md).
* **Đề xuất tính năng mới:** Mở [Feature Request](https://github.com/TranQui004/vietfuel-api/issues/new?template=feature_request.md).
* **Đóng góp bản dịch / thêm ngôn ngữ mới:** Mở [Issue dịch thuật](https://github.com/TranQui004/vietfuel-api/issues/new?template=translation.md) và xem hướng dẫn chi tiết từng bước tại [docs/i18n.md](docs/i18n.md).
* **Đóng góp mã nguồn:** Xem quy trình phát triển và tiêu chuẩn kiểm thử tại [CONTRIBUTING.md](CONTRIBUTING.md) ([English](CONTRIBUTING.en.md)).

---

## Tài liệu chi tiết

| Chủ đề | Tiếng Việt | English |
| :--- | :--- | :--- |
| Tổng quan dự án | [README.md](README.md) | [README.en.md](README.en.md) |
| Kiến trúc hệ thống | [docs/architecture.vi.md](docs/architecture.vi.md) | [docs/architecture.md](docs/architecture.md) |
| Tham chiếu API đầy đủ | [docs/api-reference.vi.md](docs/api-reference.vi.md) | [docs/api-reference.md](docs/api-reference.md) |
| Miễn trừ trách nhiệm & Pháp lý | [docs/legal.vi.md](docs/legal.vi.md) | [docs/legal.md](docs/legal.md) |
| Hướng dẫn đóng góp | [CONTRIBUTING.md](CONTRIBUTING.md) | [CONTRIBUTING.en.md](CONTRIBUTING.en.md) |
| Thêm ngôn ngữ mới (i18n) | [docs/i18n.md](docs/i18n.md) | [docs/i18n.md](docs/i18n.md) |
| Tài liệu Markdown cho LLM | [public/docs.md](public/docs.md) | [public/docs.en.md](public/docs.en.md) |
| Hướng dẫn tạo & xử lý Issue | [docs/issues.vi.md](docs/issues.vi.md) | [docs/issues.md](docs/issues.md) |
| Lịch sử phiên bản | [CHANGELOG.md](CHANGELOG.md) | [CHANGELOG.en.md](CHANGELOG.en.md) |
| Chính sách bảo mật | [SECURITY.md](SECURITY.md) | [SECURITY.md](SECURITY.md) |

## Giấy phép

Phát hành theo giấy phép [MIT](LICENSE).
