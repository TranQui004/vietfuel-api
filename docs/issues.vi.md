# Hướng dẫn Tạo & Xử lý Issue

> English version: [issues.md](issues.md)

Tài liệu này hướng dẫn cách mở Issue rõ ràng tại **VietFuel API** và quy trình đội ngũ phân loại, xử lý.

## Các mẫu Issue có sẵn

Chọn đúng mẫu tương ứng khi tạo mới tại [GitHub Issues](https://github.com/TranQui004/vietfuel-api/issues/new/choose):

| Mẫu Issue | Khi nào sử dụng | Nhãn |
| :--- | :--- | :--- |
| **Bug Report / Báo lỗi** | Lỗi hoạt động ở REST API, giao diện Web, Terminal CLI hoặc tài liệu | `bug` |
| **Scraper & Price Issue / Lỗi nguồn giá** | Giá hiển thị sai lệch so với trang gốc, thiếu mặt hàng hoặc nguồn bị lỗi trong 12 đầu mối | `bug`, `scraper` |
| **Feature Request / Đề xuất tính năng** | Ý tưởng endpoint mới, thêm nguồn phân phối mới hoặc cải tiến Web/CLI | `enhancement` |
| **Translation & i18n / Ngôn ngữ mới** | Đóng góp thêm ngôn ngữ mới hoặc chỉnh sửa câu chữ bản dịch VI/EN | `documentation`, `i18n` |

> **Lỗ hổng bảo mật:** **Không** mở Issue công khai. Vui lòng báo cáo riêng qua [GitHub Security Advisories](https://github.com/TranQui004/vietfuel-api/security/advisories/new) (xem [SECURITY.md](../SECURITY.md)).

## Thông tin nên đính kèm để xử lý nhanh

* **Với lỗi API / Scraper:**
  * Đường dẫn endpoint cụ thể (ví dụ `GET /api/v1/fuel-prices/pvoil`) và mã nguồn (`source`).
  * URL trang gốc của doanh nghiệp và mức giá thực tế đang niêm yết.
  * Đoạn JSON phản hồi hiện tại và header `X-Cache` (nếu có).
* **Với lỗi giao diện Web:**
  * Đường dẫn trang (`/`, `/live`, `/history`, `/docs`, `/playground`, `/legal`), chế độ màu (`light`/`dark`), ngôn ngữ (`vi`/`en`) và trình duyệt.
  * Ảnh chụp màn hình nếu là lỗi hiển thị.
* **Với lỗi CLI:**
  * Câu lệnh đã chạy (ví dụ `npm run cli -- prices`), phiên bản Node.js, hệ điều hành/shell và đoạn log đầu ra.

## Quy trình xử lý (Triage)

1. **Kiểm chứng:** Đội ngũ tái hiện lỗi cục bộ hoặc chạy smoke test trực tiếp (`npm run test:live`).
2. **Phân mức ưu tiên:**
   * **Cao:** Sai lệch giá bán lẻ, hỏng scraper nguồn chính, lỗi bảo mật hoặc lỗi route production.
   * **Trung bình:** Lỗi phân tích HTML nguồn phụ, lỗi bố cục giao diện, lỗi hiển thị bảng CLI.
   * **Thấp:** Đề xuất tính năng mới, thêm ngôn ngữ mới, bổ sung tài liệu.
3. **Hoàn tất:** Bản sửa lỗi được merge qua Pull Request kèm bài kiểm thử và tự động đóng Issue liên quan.
