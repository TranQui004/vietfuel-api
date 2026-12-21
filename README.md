<div align="center">
  <img src="public/vietnam_fuel_api_logo.webp" alt="VietFuel API Logo" width="120" height="120" />
  <h1>VietFuel API</h1>
  <p><strong>REST API giá xăng dầu bán lẻ Việt Nam — Nhanh, nhẹ, song ngữ, minh bạch nguồn gốc và sẵn sàng cho AI Agent.</strong></p>
  <p>
    <a href="README.md"><strong>Tiếng Việt</strong></a> ·
    <a href="README.en.md">English</a> ·
    <a href="docs/i18n.md">Đóng góp ngôn ngữ mới</a>
  </p>
  <p>
    <a href="https://unikorn.vn/p/vietfuel-api?ref=embed-vietfuel-api" target="_blank" rel="noopener noreferrer">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="https://unikorn.vn/api/widgets/badge/vietfuel-api?theme=dark" />
        <img src="https://unikorn.vn/api/widgets/badge/vietfuel-api?theme=light" alt="VietFuel API trên Unikorn.vn" width="256" height="64" />
      </picture>
    </a>
  </p>
</div>

---

**VietFuel API v2.0** là dịch vụ mã nguồn mở cung cấp giá xăng dầu bán lẻ tại Việt Nam theo thời gian thực từ **12 nguồn phân phối** và **63 tỉnh thành** (Vùng 1 & Vùng 2), xây dựng bằng **TypeScript**, **Hono**, **Zod OpenAPI 3.1** và **Cloudflare Workers** (hỗ trợ chạy cục bộ bằng **Node.js / Docker**).

## Tính năng nổi bật

* **API-first & OpenAPI 3.1:** Tự động sinh đặc tả chuẩn tại `/openapi.json` để import vào Postman, Bruno, Insomnia hoặc sinh SDK.
* **Sẵn sàng cho AI Agent / LLM:** Cung cấp trực tiếp tài liệu Markdown tách riêng Người dùng (`/docs.md`) & Lập trình viên (`/dev-docs.md`, `/dev-docs.en.md`, `/cli.md`), chỉ mục `/llms.txt` và toàn văn `/llms-full.txt`.
* **Nhanh & siêu nhẹ:** Cào dữ liệu thuần HTTP (`fetch` + `cheerio`), không dùng trình duyệt headless, bundle Cloudflare Workers ~343 KiB gzip, phản hồi trực tiếp từ Edge Cache (`EDGE-HIT`) / KV (`fuel:v2:`) kèm rate limit bảo vệ gói Free (`60 req/phút/IP`, `25 req/phút/IP` cho lịch sử & tỉnh).
* **Web Dashboard 10 trang song ngữ (VI / EN):** Giao diện trực quan không phụ thuộc framework nặng — Trang chủ với sơ đồ tương tác **VietFuel Edge Hub**, Bảng giá trực tiếp 12 nguồn & 63 tỉnh thành, **Điểm bán theo nhiên liệu (`/stations`)**, Lịch sử 90 ngày, Hướng dẫn người dùng (`/docs`), Tài liệu Lập trình viên (`/dev-docs`), Tài liệu CLI (`/cli`), API Playground (`/playground`), Pháp lý (`/legal`) và Ủng hộ (`/support` với VietQR & PayPal).
* **Terminal CLI độc lập trên npm (`vietfuel`):** Cài 1 dòng bằng `npm install -g vietfuel` (~12 kB, 0 dependency, mặc định tiếng Việt, `--lang en` cho tiếng Anh), hỗ trợ menu tương tác và xuất `--json`.
* **12 nguồn & 63 tỉnh thành:** Petrolimex (+ 3 bản sao KV2, Sài Gòn, Vũng Tàu), PVOil, Mipec, COMECO, Saigon Petro, Petro Times, WebGia, GiaXangHomNay và LuatVietnam.
* **Lịch sử giá chuẩn hóa:** Lưu trữ trên Cloudflare D1 hoặc SQLite cục bộ, chuẩn hóa tên mặt hàng, chống trùng lặp bản ghi, tự động dọn dữ liệu cũ hơn 90 ngày và dữ liệu lỗi theo lịch Cron thích ứng (15 phút/lần vào khung giờ điều chỉnh 14:00–16:59 thứ Năm theo Nghị định 80/2023/NĐ-CP).
* **Bảo mật mặc định:** Các thao tác quản trị (`POST /api/v1/admin/*`, `?refresh=1`) yêu cầu `Authorization: Bearer <ADMIN_TOKEN>` (fail-closed ở production, mở tiện lợi ở chế độ `ENVIRONMENT=development` cục bộ).

---

## Điểm khác biệt so với các nguồn & API tương tự

| Tiêu chí | VietFuel API | Trang tra cứu thông thường | API trả phí / nguồn đơn lẻ |
| :--- | :--- | :--- | :--- |
| **Đa nguồn & Đối chiếu gốc** | **12 nguồn** (9 đầu mối độc lập + 3 bản sao Petrolimex), mọi mức giá gắn link mở thẳng trang chính thức của doanh nghiệp | Thường chỉ có 1 bảng tổng hợp chung, ít liên kết đối chiếu trực tiếp | Thường phụ thuộc 1 nguồn duy nhất, dễ đứt gãy khi trang nguồn đổi giao diện |
| **Phân vùng V1/V2 & 63 tỉnh** | Tách rõ `region1`, `region2`, `price` (Đồng giá) và giữ đủ **63 tỉnh thành cũ (34 sau sáp nhập)** | Thường gộp chung 1 cột giá hoặc thiếu tra cứu từng tỉnh | Hiếm khi hỗ trợ đầy đủ cả 63 tỉnh thành và V1/V2 |
| **Đa kênh truy cập (4 kênh)** | **Web + npm CLI** (`vietfuel` ~12 kB, 0 dependency) + **REST API** (OpenAPI 3.1, UTF-8 chuẩn PowerShell/CMD/Bash) + **AI/LLM** | Chỉ xem thủ công trên trình duyệt | Chỉ có JSON API, không kèm Web hay CLI |
| **Sẵn sàng cho AI / LLM** | Có sẵn `/llms.txt`, `/llms-full.txt`, tài liệu Markdown tách riêng Người dùng & Dev, mẫu Function Calling | Không tối ưu cho AI/Agent đọc máy | Phải tự viết wrapper, schema và prompt từ đầu |
| **Lịch sử 90 ngày & Lịch Thứ 5** | Tự lưu lịch sử 90 ngày chống trùng lặp, tăng tần suất 15 phút/lần vào chiều Thứ 5 (14:00–17:00 UTC+7) | Chỉ xem bài viết rời rạc từng kỳ | Chỉ trả giá hiện tại hoặc thu phí riêng lịch sử |
| **Không quảng cáo, không Key** | Miễn phí 100%, không quảng cáo, không cần API key, không cookie theo dõi | Nhiều banner quảng cáo & script tracking | Bắt đăng ký tài khoản, quản lý API key hoặc trả phí |
| **Siêu nhẹ & Tự triển khai** | Mã nguồn mở MIT, cào thuần HTTP (~343 KiB gzip), Edge Cache, tự deploy Cloudflare/Node/Docker trong vài phút | Đóng mã, không tự vận hành được | Đóng mã hoặc nặng tài nguyên do chạy browser ảo |

---

## Dùng ngay

### 1. Qua HTTP (`PowerShell` / `CMD` / `Bash`)

```powershell
# Windows PowerShell (không cần cài jq)
(Invoke-RestMethod "https://vietfuel-api.tranqui.workers.dev/api/v1/fuel-prices").data | Format-Table name, region1, region2
curl.exe -s "https://vietfuel-api.tranqui.workers.dev/api/v1/fuel-prices/province/ha-noi"
```

```bash
# macOS / Linux / Git Bash / Windows CMD
curl -s "https://vietfuel-api.tranqui.workers.dev/api/v1/fuel-prices"
curl -s "https://vietfuel-api.tranqui.workers.dev/api/v1/fuel-prices/province/ha-noi"
curl -s "https://vietfuel-api.tranqui.workers.dev/openapi.json"
```

### 2. Qua Web Dashboard

Mở trình duyệt tại `https://vietfuel-api.tranqui.workers.dev` (hoặc `http://127.0.0.1:8787` / `http://127.0.0.1:3000` khi chạy cục bộ):

* `/` — Tổng quan, giá chuẩn Petrolimex, bảng so sánh khác biệt và sơ đồ **VietFuel Edge Hub**
* `/live` — So sánh trực tiếp 12 đầu mối (Vùng 1 / Vùng 2 / Đồng giá), biểu đồ và tra cứu 63 tỉnh thành cũ (34 sau sáp nhập)
* `/history` — Lịch sử giá 90 ngày với bộ lọc theo nhiên liệu, nguồn và khoảng ngày
* `/docs` — Hướng dẫn dành cho Người dùng (Markdown: `/docs.md`, `/docs.en.md`)
* `/dev-docs` — Tài liệu Lập trình viên & AI Agent (Markdown: `/dev-docs.md`, `/dev-docs.en.md`)
* `/cli` — Tài liệu Terminal CLI `vietfuel` kèm kết quả chạy thực tế (`/cli.md`, `/cli.en.md`)
* `/playground` — Thử gọi API trực tiếp, xem `X-Cache`, `X-RateLimit` và sao chép cURL / PowerShell
* `/legal` — Miễn trừ trách nhiệm, điều khoản sử dụng, quyền riêng tư và danh mục 12 nguồn chính thức
* `/support` — Ủng hộ duy trì & nâng cấp dự án qua VietQR (Vietcombank), PayPal và GitHub Sponsors

### 3. Qua Terminal CLI (`npm: vietfuel`)

```bash
# Cài đặt toàn cục (0 dependency, Node >= 18) hoặc chạy ngay qua npx
npm install -g vietfuel
npx vietfuel prices

# Menu tương tác (mặc định tiếng Việt, thêm --lang en cho tiếng Anh)
vietfuel

# Chế độ lệnh nhanh (trong repo có thể dùng: npm run cli -- <lệnh>)
vietfuel prices
vietfuel source petrolimex
vietfuel province ho-chi-minh
vietfuel provinces --region 2
vietfuel fuels
vietfuel stations --fuel do-0001s-v --province ho-chi-minh
vietfuel station comeco:chi-nhanh-xang-dau-so-01
vietfuel history --fuel "RON 95" --limit 20
vietfuel health
vietfuel prices --json
```

---

## Danh sách Endpoint

> Tất cả route công khai `/api/v1/*` đều giữ alias tương thích ngược `/api/*` (ví dụ `/api/fuel-prices`). Xem chi tiết schema và mã lỗi tại [docs/api-reference.vi.md](docs/api-reference.vi.md).

| Method | Endpoint | Xác thực | Mô tả |
| :--- | :--- | :--- | :--- |
| `GET` | `/openapi.json` | Công khai | Đặc tả OpenAPI 3.1 JSON |
| `GET` | `/llms.txt` / `/llms-full.txt` | Công khai | Chỉ mục và toàn văn tài liệu tối ưu cho LLM |
| `GET` | `/docs.md` / `/docs.en.md` | Công khai | Hướng dẫn người dùng Markdown (VI / EN) |
| `GET` | `/dev-docs.md` / `/dev-docs.en.md` | Công khai | Tài liệu Lập trình viên & AI Markdown (VI / EN) |
| `GET` | `/cli.md` / `/cli.en.md` | Công khai | Tài liệu Terminal CLI Markdown (VI / EN) |
| `GET` | `/api/v1/fuel-prices` | Công khai | Giá tổng hợp từ 12 nguồn phân phối |
| `GET` | `/api/v1/fuel-prices/:source` | Công khai* | Giá của 1 nguồn (`?refresh=1` cần Bearer token) |
| `GET` | `/api/v1/fuel-prices/province/:slug` | Công khai | Giá theo tỉnh/thành (Vùng 1 & Vùng 2) |
| `GET` | `/api/v1/sources` | Công khai | Danh sách 12 nguồn, URL đối chiếu và trạng thái cache |
| `GET` | `/api/v1/provinces` | Công khai | Danh sách 63 tỉnh thành (`?region=1\|2&q=...`) |
| `GET` | `/api/v1/fuels` | Công khai | Danh mục nhiên liệu & số điểm bán |
| `GET` | `/api/v1/stations` | Công khai | Tìm ~3.150 điểm bán (`?fuel=&province=&brand=&q=&lat=&lng=`) |
| `GET` | `/api/v1/stations/:id` | Công khai | Chi tiết 1 điểm bán & giá tham khảo |
| `GET` | `/api/v1/history` | Công khai | Lịch sử giá (`?fuel=&source=&from=&to=&limit=&offset=`) |
| `GET` | `/api/v1/health` | Công khai | Trạng thái hệ thống, cache TTL và storage |
| `POST` | `/api/v1/admin/cache/clear` | Bearer | Xóa toàn bộ cache KV |
| `POST` | `/api/v1/admin/scrape` | Bearer | Cào lại toàn bộ hoặc 1 nguồn (`?source=...`) |

---

## Chạy cục bộ & Triển khai

### Yêu cầu

* Node.js `>= 22.12` (API/dev; riêng gói CLI `vietfuel` độc lập vẫn hỗ trợ Node `>= 18`)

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
