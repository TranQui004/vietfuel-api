# Lịch sử phiên bản (Changelog)

> English version: [CHANGELOG.en.md](CHANGELOG.en.md)

Mọi thay đổi đáng chú ý của **VietFuel API** được ghi nhận tại đây.

## [2.0.0] — 2026-12-05

Tái thiết kế toàn diện từ kiến trúc backend đến giao diện Web, Terminal CLI và tài liệu thân thiện với AI Agent.

### Tính năng mới
* **Kiến trúc TypeScript + Hono + Zod OpenAPI 3.1 (`src/`):** Kiểm tra kiểu chặt chẽ, xác thực dữ liệu runtime bằng Zod và tự động sinh đặc tả tại `/openapi.json`.
* **12 nguồn phân phối & 63 tỉnh thành cũ (34 tỉnh/thành sau sáp nhập):** Bổ sung nguồn thứ 12 (**LuatVietnam**, `luatvietnam`) cùng Petrolimex (+ 3 bản sao KV2, Sài Gòn, Vũng Tàu), PVOil, Mipec, COMECO, Saigon Petro, Petro Times, WebGia và GiaXangHomNay.
* **Định tuyến phiên bản `/api/v1/*`:** Hỗ trợ đầy đủ alias tương thích ngược `/api/*` và chuyển hướng 301 từ các đường dẫn Web cũ (`/endpoints` → `/docs`, `/test-api` → `/playground`, `/disclaimer|privacy|terms` → `/legal`).
* **HTTP Client & Scrape Orchestrator (`src/services/`):** Timeout qua `AbortController`, retry tự động lỗi tạm thời, chống cache stampede bằng in-flight deduplication và đồng bộ song song 9 đầu mối độc lập + 3 mirror Petrolimex.
* **Tầng bảo mật Admin API:** `POST /api/v1/admin/cache/clear`, `POST /api/v1/admin/scrape` và `?refresh=1` yêu cầu `Authorization: Bearer <ADMIN_TOKEN>` (fail-closed ở production, mở tiện lợi ở `ENVIRONMENT=development` cục bộ).
* **Web Dashboard 6 trang song ngữ VI / EN (`public/`):**
  * Giao diện không framework nặng với OKLCH Light/Dark theme, chuẩn trợ năng WCAG 2.2 AA và bộ component đồng nhất (JSON Block dạng cây thu gọn có tìm kiếm khóa, Code Block tô màu cú pháp, Combobox tìm kiếm, nút Back to top).
  * Biểu đồ trực quan giá Petrolimex tại Hero section, sơ đồ luồng API tương tác 3D **VietFuel Edge Hub** tích hợp logo thương hiệu, và thanh mục lục **Rail TOC** trên `/docs`.
  * Liên kết đối chiếu trực tiếp tới trang gốc của cả 12 nguồn phân phối.
  * Hệ thống tài liệu chuẩn cho LLM: `/docs`, `/docs.md`, `/docs.en.md`, `/llms.txt` và `/llms-full.txt`.
* **Terminal CLI song ngữ (`cli/index.ts`):** Mặc định tiếng Việt (`--lang en` / `VIETFUEL_LANG=en`), bảng Unicode tự co giãn theo độ rộng terminal, menu tương tác có tìm kiếm và xuất `--json`.
* **Tài liệu song ngữ & quy trình đóng góp:** Bổ sung `CHANGELOG.en.md`, `CONTRIBUTING.en.md`, hướng dẫn thêm ngôn ngữ mới ([docs/i18n.md](docs/i18n.md)), hướng dẫn tạo Issue ([docs/issues.vi.md](docs/issues.vi.md)) và đầy đủ GitHub Issue/PR templates.

### Sửa lỗi
* **COMECO nhân đôi chữ số giá (`1.858.018.580`):** Sửa bộ chọn lồng `<span>` trong `src/scrapers/comeco.ts`, bổ sung kiểm tra biên giá (`<= 500.000` VNĐ/lít), nâng phiên bản khóa KV lên `fuel:v2:` và tự lọc/dọn bản ghi lỗi trong D1/SQLite.
* **PVOil thiếu mặt hàng & lỗi font Mojibake:** Cập nhật bộ nhận diện `Mức 2/3/5` & `E10` trong `src/scrapers/pvoil-parser.ts` kết hợp fallback GiaXangHomNay để trả đủ 4/4 mặt hàng, sửa chuỗi UTF-8 (`VND/lít`) và loại bỏ cơ chế bypass TLS `node:https`.
* **Local Cron & múi giờ UTC+7:** Truyền `ExecutionContext` (`waitUntil`) hợp lệ trong `src/node.ts`, chuẩn hóa mốc ngày theo `Asia/Ho_Chi_Minh` (`UTC+7`) với biên độ nghỉ lễ 35 ngày và chống trùng lặp bản ghi `price_date` rỗng.
* **Giao diện & trải nghiệm:** Sửa lọc Vùng 1 / Vùng 2 trên `/live`, cố định thanh công cụ không nhảy layout, sửa lỗi kẹt tooltip trên VietFuel Edge Hub, sửa độ tương phản Code Block ở giao diện Sáng và đồng nhất toàn bộ Combobox.

### Loại bỏ
* Kiến trúc Express/EJS v1 (`backend/`, `frontend/`), bundle build commit sẵn (`dist/`), thư viện thừa (`lucide`, `fs-extra`), script debug tạm và tài liệu v1 lỗi thời.
