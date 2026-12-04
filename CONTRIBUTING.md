# Đóng góp cho VietFuel API

> English version: [CONTRIBUTING.en.md](CONTRIBUTING.en.md)

Cảm ơn bạn đã quan tâm và đóng góp cho **VietFuel API**! Mọi báo lỗi, sửa lỗi cào dữ liệu (scraper), đề xuất tính năng, cải tiến giao diện hay đóng góp bản dịch ngôn ngữ mới đều rất được trân trọng.

---

## 1. Cách tạo Issue hiệu quả

Trước khi mở Issue mới, vui lòng kiểm tra nhanh danh sách Issue hiện có để tránh trùng lặp. Bạn có thể chọn đúng mẫu Issue tại mục **New Issue** trên GitHub:

* **Báo lỗi chung (`Bug Report`):** Lỗi API, giao diện Web, Terminal CLI hoặc tài liệu.
* **Lỗi nguồn giá / Scraper (`Scraper / Price Issue`):** Giá hiển thị sai lệch so với trang gốc của đầu mối, thiếu mặt hàng hoặc nguồn bị lỗi. Vui lòng kèm URL trang nguồn gốc và ảnh chụp/mẫu JSON phản hồi.
* **Đề xuất tính năng (`Feature Request`):** Ý tưởng endpoint mới, nguồn phân phối mới hoặc cải tiến CLI/Web.
* **Đóng góp bản dịch (`Translation / New Language`):** Đề xuất thêm ngôn ngữ mới hoặc sửa câu chữ dịch chưa tự nhiên.

> Với lỗ hổng bảo mật, **không mở Issue công khai** — vui lòng báo cáo riêng theo hướng dẫn tại [SECURITY.md](SECURITY.md).

---

## 2. Quy trình phát triển (Pull Request)

1. Fork và clone dự án:
   ```bash
   git clone https://github.com/<tai-khoan-cua-ban>/vietfuel-api.git
   cd vietfuel-api
   npm install
   ```
2. Tạo nhánh mới từ `main`:
   ```bash
   git checkout -b fix/pvoil-parser
   # hoặc: feat/i18n-japanese, docs/update-api-guide
   ```
3. Chạy môi trường phát triển cục bộ:
   ```bash
   npm run dev:node   # Node.js tại http://localhost:3000
   # hoặc
   npm run dev        # Cloudflare Wrangler tại http://localhost:8787
   ```
4. Commit thay đổi với mô tả rõ ràng, ngắn gọn (khuyến khích dùng chuẩn Conventional Commits, tiếng Việt hoặc tiếng Anh đều được).
5. Chạy đủ các bước kiểm thử bên dưới trước khi tạo Pull Request.

---

## 3. Kiểm thử bắt buộc trước khi gửi PR

Mọi Pull Request phải vượt qua tất cả các bước kiểm tra sau:

```bash
npm run typecheck         # Kiểm tra TypeScript strict (0 lỗi)
npm test                  # Unit & integration tests
npm run deploy:dry-run    # Kiểm tra đóng gói Cloudflare Workers
```

Nếu bạn chỉnh sửa scraper hoặc parser, hãy chạy thêm smoke test trực tiếp tới các nguồn gốc:

```bash
npm run test:live
```

Nếu bạn chỉnh sửa giao diện `public/js/*.js`, hãy kiểm tra cú pháp JS:

```bash
node --check public/js/core.js
```

---

## 4. Quy tắc mã nguồn

* **Scraper thuần HTTP:** Chỉ dùng `fetchText` / `fetchJson` trong `src/services/http-client.ts` với timeout rõ ràng. Không thêm trình duyệt headless (Puppeteer, Playwright...).
* **Pure Parser + Unit Test:** Mọi scraper phải export hàm parser thuần (nhận chuỗi HTML/JSON) và có test fixture tương ứng trong `tests/unit/parsers.test.ts`.
* **Schema OpenAPI 3.1 đồng bộ:** Mọi tham số đầu vào và dữ liệu trả về phải khai báo qua Zod tại `src/schemas/api.ts` để `/openapi.json` luôn chính xác.
* **Bảo vệ giá trị hợp lệ:** Giá phải đi qua `parsePrice` / `isPlausiblePrice` và chuẩn hóa tên mặt hàng bằng `toCanonicalFuelName`.
* **Không commit file riêng tư/tạm:** Tuyệt đối không commit `.env`, `wrangler.local.toml`, `data/`, `dist/`, `.agents/`, `skills-lock.json` hoặc log/cache cục bộ.

---

## 5. Đóng góp ngôn ngữ mới (i18n)

VietFuel API hiện hỗ trợ sẵn **Tiếng Việt (`vi`, mặc định)** và **Tiếng Anh (`en`)**, được thiết kế tách biệt từ điển để dễ mở rộng thêm các ngôn ngữ khác (`ja`, `ko`, `zh`, `fr`...).

Xem hướng dẫn chi tiết từng file cần dịch và cách kiểm tra đồng bộ khóa từ điển tại **[docs/i18n.md](docs/i18n.md)**.
