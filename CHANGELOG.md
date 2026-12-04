# Changelog / Lịch sử phiên bản

Mọi thay đổi đáng chú ý của **VietFuel API** được ghi nhận tại đây.  
All notable changes to **VietFuel API** are documented in this file.

## [2.0.0] — 2026-12-05

Tái thiết kế toàn diện từ kiến trúc backend đến giao diện Web, Terminal CLI và tài liệu thân thiện với AI Agent.  
Full rewrite focused on speed, strict typing, data accuracy, bilingual UX, and AI-agent readiness.

### Added / Tính năng mới
* **Kiến trúc TypeScript + Hono + Zod OpenAPI 3.1 (`src/`):** Kiểm tra kiểu chặt chẽ, xác thực dữ liệu runtime bằng Zod và tự động sinh đặc tả tại `/openapi.json`.
* **Định tuyến phiên bản `/api/v1/*`:** Hỗ trợ đầy đủ alias tương thích ngược `/api/*` và chuyển hướng 301 từ các đường dẫn Web cũ (`/endpoints` → `/docs`, `/test-api` → `/playground`, `/disclaimer|privacy|terms` → `/legal`).
* **HTTP Client thống nhất (`src/services/http-client.ts`):** Hỗ trợ timeout bằng `AbortController` và tự động thử lại khi gặp lỗi mạng tạm thời (`429`/`5xx`).
* **Scrape Orchestrator (`src/services/orchestrator.ts`):** Chống cache stampede bằng in-flight deduplication, đồng bộ song song 8 nguồn độc lập và nhân bản chuẩn xác 3 mirror của Petrolimex.
* **Tầng bảo mật Admin API:** `POST /api/v1/admin/cache/clear`, `POST /api/v1/admin/scrape` và `?refresh=1` yêu cầu `Authorization: Bearer <ADMIN_TOKEN>` với so sánh hằng thời gian (`src/middleware/auth.ts`), fail-closed ở production và mở tiện lợi ở `ENVIRONMENT=development` cục bộ.
* **Bộ kiểm thử Vitest (`tests/`):** 28 bài unit & integration tests (offline) và smoke test trực tiếp tới các trang nguồn thực tế (`npm run test:live`).
* **Web Dashboard 6 trang song ngữ VI / EN (`public/`):**
  * Giao diện không framework nặng với OKLCH Light/Dark theme, chuẩn trợ năng WCAG 2.2 AA và bộ component thiết kế mới (JSON Block tự xuống dòng có số dòng & tô màu cú pháp, Combobox tìm kiếm bàn phím, Search có phím tắt `/`, biểu đồ ngang so sánh Vùng 1 & Vùng 2).
  * Sơ đồ luồng API tương tác 3D **VietFuel Edge Hub** tích hợp logo các đầu mối phân phối, hỗ trợ kéo xoay, phím mũi tên và bấm trực tiếp sang bảng giá từng nguồn.
  * Liên kết đối chiếu trực tiếp tới trang chính thức của cả 11 đầu mối phân phối.
  * Hệ thống tài liệu đọc được bởi cả người lẫn LLM: `/docs`, `/docs.md`, `/docs.en.md`, `/llms.txt` và `/llms-full.txt`.
* **Terminal CLI song ngữ (`cli/index.ts`):** Mặc định tiếng Việt (`--lang en` / `VIETFUEL_LANG=en`), bảng Unicode tự điều chỉnh theo chiều rộng terminal, bộ chọn đánh số có tìm kiếm cho menu tương tác và xuất `--json` cho script.
* **Tài liệu song ngữ & mẫu đóng góp cộng đồng:** Bổ sung hướng dẫn thêm ngôn ngữ mới ([docs/i18n.md](docs/i18n.md)), tài liệu kiến trúc/API/pháp lý song ngữ VI–EN và đầy đủ GitHub Issue/PR templates.

### Fixed / Sửa lỗi
* **COMECO nhân đôi chữ số giá (`1.858.018.580`):** Sửa bộ chọn lồng `<span>` trong `src/scrapers/comeco.ts`, bổ sung kiểm tra biên giá hợp lệ (`<= 500.000` VNĐ/lít), nâng phiên bản khóa KV sang `fuel:v2:` và tự động lọc/dọn bản ghi lỗi trong D1/SQLite.
* **PVOil thiếu sản phẩm & lỗi font Mojibake:** Cập nhật bộ nhận diện `Mức 2/3/5` & `E10` trong `src/scrapers/pvoil-parser.ts` kết hợp fallback GiaXangHomNay để trả đủ 4/4 mặt hàng thực tế, sửa chuỗi UTF-8 (`VND/lít`) và loại bỏ cơ chế bypass TLS `node:https`.
* **Local Cron & UTC+7:** Truyền `ExecutionContext` (`waitUntil`) hợp lệ trong `src/node.ts`, chuẩn hóa mốc ngày theo múi giờ Việt Nam `Asia/Ho_Chi_Minh` (`UTC+7`) với biên độ nghỉ lễ 35 ngày.
* **Trùng lặp bản ghi lịch sử khi `price_date` rỗng:** Thay `price_date = ?` bằng `COALESCE(price_date, '') = COALESCE(?, '')` và chuẩn hóa tên nhiên liệu khi ghi/đọc.
* **Hiển thị bảng giá & giao diện:** Tách rõ cột Vùng 1 / Vùng 2 / Đồng giá, bổ sung chú thích ký hiệu, sửa lỗi tràn JSON trên `/playground`, lỗi căn trái và lỗi tooltip/click trên VietFuel Edge Hub.
* **Docker & hạ tầng:** Thay thế cấu hình Alpine/PM2 cũ bằng `Dockerfile` `node:22-slim`, `.dockerignore`, volume SQLite bền vững trong `docker-compose.yml` và `.env.example` chuẩn xác.

### Removed / Loại bỏ
* Kiến trúc Express/EJS v1 (`backend/`, `frontend/`), bundle build commit sẵn (`dist/`), thư viện thừa (`lucide`, `fs-extra`), script debug tạm, file `provinces.json` trùng lặp và tài liệu/ảnh chụp v1 lỗi thời.
