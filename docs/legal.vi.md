# Miễn trừ trách nhiệm, Điều khoản & Quyền riêng tư

> English version: [legal.md](legal.md)

## Miễn trừ trách nhiệm

VietFuel API là dự án mã nguồn mở phi lợi nhuận do cộng đồng phát triển độc lập. Dự án **không liên kết, không được bảo trợ và không đại diện** cho Petrolimex, PVOil, Mipec, COMECO, Saigon Petro, Petro Times, Bộ Công Thương hay bất kỳ doanh nghiệp hoặc cơ quan nhà nước nào.

Toàn bộ dữ liệu giá xăng dầu được thu thập tự động từ các trang công khai chỉ nhằm mục đích **tham khảo thông tin và kỹ thuật**. Giao diện Web luôn đính kèm đường dẫn trực tiếp tới trang gốc của từng doanh nghiệp để người dùng và lập trình viên tự đối chiếu. Vui lòng luôn kiểm tra giá niêm yết chính thức tại cửa hàng xăng dầu trước khi ra quyết định tài chính hoặc thương mại.

## Điều khoản sử dụng

* API và mã nguồn được cung cấp **"nguyên trạng" (as-is)** theo giấy phép [MIT](../LICENSE), không có bảo đảm về độ chính xác tuyệt đối, thời gian hoạt động liên tục hay sự phù hợp cho một mục đích cụ thể.
* Người dùng cần tôn trọng tần suất gọi hợp lý và tận dụng cơ chế cache HTTP tiêu chuẩn (`Cache-Control`). Nghiêm cấm hành vi quét lỗ hổng tự động hoặc lạm dụng endpoint làm mới dữ liệu gốc.

## Chính sách quyền riêng tư

* Các endpoint công khai không yêu cầu đăng ký tài khoản, không đặt cookie theo dõi và không thu thập dữ liệu cá nhân.
* Giao diện Web chỉ lưu duy nhất tùy chọn giao diện (`vietfuel-theme`: `light` hoặc `dark`) và ngôn ngữ hiển thị (`vietfuel-lang`: `vi` hoặc `en`) cục bộ trên trình duyệt qua `localStorage`. Không tích hợp công cụ theo dõi hay cookie quảng cáo của bên thứ ba.
* Nhà cung cấp hạ tầng (như Cloudflare) có thể xử lý siêu dữ liệu mạng tiêu chuẩn (địa chỉ IP, HTTP headers) chỉ nhằm phục vụ định tuyến, chống tấn công DDoS và bảo mật vận hành.
