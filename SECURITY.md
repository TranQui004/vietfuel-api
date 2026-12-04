# Security Policy / Chính sách Bảo mật

## Supported Versions / Phiên bản được hỗ trợ

| Version | Supported / Hỗ trợ |
| :--- | :--- |
| `2.x` | Yes / Có |
| `< 2.0` | No / Không (vui lòng nâng cấp lên `2.0.0`) |

---

## Security Controls in v2 / Cơ chế bảo mật ở v2

* **Admin Endpoint Protection / Bảo vệ endpoint quản trị:** `POST /api/v1/admin/cache/clear`, `POST /api/v1/admin/scrape` và `?refresh=1` yêu cầu `Authorization: Bearer <ADMIN_TOKEN>` kiểm tra bằng so sánh hằng thời gian (`src/middleware/auth.ts`). Khi không cấu hình `ADMIN_TOKEN` ở môi trường production, hệ thống tự động khóa (`401 Unauthorized`).
* **Input & Query Validation / Xác thực đầu vào:** Mọi tham số đường dẫn và truy vấn đều được kiểm tra bằng Zod (`src/schemas/api.ts`), bao gồm định dạng ngày `YYYY-MM-DD` và giới hạn phân trang (`limit` `1..500`).
* **Parameterized SQL / Truy vấn SQL tham số hóa:** Toàn bộ truy vấn Cloudflare D1 và SQLite sử dụng bind parameters (`?`), không nối chuỗi trực tiếp.
* **Request Hardening / Tăng cường phòng vệ HTTP:** Giới hạn payload tối đa 4 KB (`413`), chỉ cho phép các phương thức HTTP hợp lệ (`405`), lọc User-Agent quét lỗ hổng (`403`) và gắn các header phòng vệ (`X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `X-Robots-Tag: noindex, nofollow`).
* **Strict TLS / TLS chuẩn xác:** Mọi yêu cầu cào dữ liệu đều dùng `fetch` tiêu chuẩn, bật xác thực chứng chỉ đầy đủ và có timeout rõ ràng.

---

## Reporting a Vulnerability / Báo cáo lỗ hổng bảo mật

**Vui lòng không mở GitHub Issue công khai cho lỗ hổng bảo mật.**  
**Do not open a public GitHub issue for security vulnerabilities.**

Hãy gửi báo cáo riêng qua [GitHub Security Advisories](https://github.com/TranQui004/vietfuel-api/security/advisories/new) kèm các bước tái hiện và đánh giá mức độ ảnh hưởng.
