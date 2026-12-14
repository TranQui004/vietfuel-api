# VietFuel — Hướng dẫn dành cho Người dùng

> Tra cứu giá xăng dầu bán lẻ tại Việt Nam miễn phí từ 12 đầu mối phân phối và 63 tỉnh thành cũ (34 tỉnh/thành sau sáp nhập), phân tách rõ Vùng 1 & Vùng 2. Xem trực tiếp trên Web hoặc chạy nhanh trên Terminal qua gói npm `vietfuel`.

Tài liệu này là Markdown thuần, cùng nội dung với trang `/docs`, thân thiện cho cả người đọc lẫn trợ lý AI. Bản tiếng Anh: `/docs.en.md`. Nếu bạn là lập trình viên muốn tích hợp REST API, hãy xem **[Tài liệu Lập trình viên & AI](/dev-docs)** (`/dev-docs.md`).

## Tóm tắt nhanh

| Mục | Thông tin |
| --- | --- |
| Trang web | `https://vietfuel-api.tranqui.workers.dev` |
| Chi phí & Đăng ký | **Miễn phí 100%**, không cần tạo tài khoản, không quảng cáo |
| Phạm vi dữ liệu | 12 đầu mối phân phối & 63 tỉnh thành cũ (34 tỉnh/thành sau sáp nhập) |
| Đơn vị hiển thị | VNĐ/lít (đã bao gồm VAT và thuế bảo vệ môi trường theo công bố đầu mối) |
| Lịch cập nhật | Tự động tăng tần suất mỗi 15 phút vào chiều Thứ 5 (14:00–17:00 giờ Việt Nam) |
| Công cụ dòng lệnh | Cài qua npm: `npm install -g vietfuel` hoặc chạy ngay `npx vietfuel` |

## Điểm khác biệt của VietFuel

So với các trang web tra cứu giá xăng dầu thông thường, VietFuel nổi bật ở:

- **12 nguồn & Đối chiếu tận gốc:** Tổng hợp từ 9 đầu mối độc lập (+3 bản sao Petrolimex); mỗi mức giá đều gắn liên kết mở thẳng trang chính thức của doanh nghiệp để bạn tự kiểm chứng.
- **Tách rõ V1 / V2 / Đồng giá & đủ 63 tỉnh cũ (34 sau sáp nhập):** Không gộp chung một cột giá; giữ đúng danh sách 63 tỉnh thành theo bảng phân vùng gốc của ngành xăng dầu.
- **Sạch sẽ, không quảng cáo, không theo dõi:** Không banner quảng cáo, không pop-up, không cookie theo dõi, không cần đăng ký tài khoản.
- **Đủ 4 kênh từ một nguồn dữ liệu:** Xem trực quan trên Web (`/live`), tra cứu lịch sử 90 ngày (`/history`), dùng trên Terminal qua gói npm `vietfuel`, hoặc kết nối cho AI / ứng dụng.
- **Tự động cập nhật đúng nhịp Thứ 5:** Hệ thống tăng tần suất kiểm tra mỗi 15 phút trong khung giờ điều chỉnh giá 14:00–17:00 chiều Thứ 5 (UTC+7).

## Xem giá ở đâu?

### 1. Bảng giá trực tiếp trên Web (`/live`)

- Mở trang **[Giá trực tiếp](/live)** để so sánh giá bán lẻ giữa các đầu mối lớn (Petrolimex, PVOil, Mipec, COMECO, Saigon Petro, Petro Times, LuatVietnam…).
- Dùng nút chuyển nhanh **Cả 2 vùng / Vùng 1 / Vùng 2** để xem đúng vùng giá bạn quan tâm.
- Dùng mục **Tra cứu 63 Tỉnh / Thành phố cũ (34 sau sáp nhập)** để tìm nhanh địa phương của bạn bằng tên tiếng Việt hoặc không dấu (ví dụ `ha-noi`, `Đà Nẵng`, `Lào Cai`).
- Bấm trực tiếp vào **tên bất kỳ đầu mối nào** để mở trang web chính thức của doanh nghiệp và tự đối chiếu giá gốc.

### 2. Tra cứu điểm bán theo từng loại nhiên liệu (`/stations`)

- Mở trang **[Điểm bán](/stations)** để tìm cửa hàng xăng dầu (CHXD) chính hãng theo từng mặt hàng (`DO 0,001S-V`, `RON 95-V`, `E10 RON 95-III`, `E5 RON 92-II`…), tỉnh thành, thương hiệu (`Petrolimex`, `COMECO`, `Saigon Petro`) hoặc vị trí gần bạn kèm nút **Chỉ đường Google Maps**.
- **Nhãn minh bạch:** **Công bố theo từng trạm** (Petrolimex, COMECO công bố rõ từng mặt hàng tại trạm) khác với **Danh mục chung của hãng** (Saigon Petro dùng danh mục nhiên liệu chung của hãng). Riêng **PVOil** chặn cào tự động bằng Cloudflare HTTP 403 nên có nút mở trực tiếp trang tra cứu chính thức của PVOil. Giá hiển thị khi bấm *Xem giá tham khảo* là **giá tham khảo theo thương hiệu và khu vực**, không phải giá thực tế tại cột bơm của trạm.

### 3. Biểu đồ & Lịch sử giá 90 ngày (`/history`)

- Mở trang **[Lịch sử giá](/history)** để xem biến động giá trong **90 ngày gần nhất**.
- Lọc nhanh theo tên mặt hàng (`RON 95`, `E5 RON 92`, `DO 0,05S`…), chọn 1 đầu mối cụ thể hoặc chọn nhanh mốc **7 ngày / 30 ngày / 90 ngày**.

### 4. Công cụ dòng lệnh Terminal CLI (`vietfuel`)

Nếu bạn thích mở nhanh bảng giá trên Terminal (Windows, macOS, Linux) mà không cần mở trình duyệt, chỉ cần máy có **Node.js >= 18**:

```bash
# Cài đặt 1 lần duy nhất (nhẹ ~12 kB, 0 dependency)
npm install -g vietfuel

# Mở menu tương tác tiếng Việt — chỉ cần gõ số 1–9, không cần nhớ lệnh
vietfuel

# Hoặc chạy ngay lệnh tra cứu trực tiếp
vietfuel prices
vietfuel province ha-noi
vietfuel fuels
vietfuel stations --fuel do-0001s-v --province ho-chi-minh
vietfuel station comeco:chi-nhanh-xang-dau-so-01
vietfuel source petrolimex
```

Nếu không muốn cài đặt vào máy, bạn có thể chạy thử ngay bằng `npx`:

```bash
npx vietfuel prices
```

Xem toàn bộ kết quả chạy thực tế và danh sách cờ tùy chọn tại trang **[Tài liệu CLI](/cli)** (`/cli.md`).

## Cách đọc bảng giá & Phân vùng

| Ký hiệu | Ý nghĩa |
| --- | --- |
| `V1` | **Vùng 1** — Địa bàn gần cảng biển, kho xăng dầu đầu mối (Hà Nội, TP.HCM, Đà Nẵng, Hải Phòng, Cần Thơ…). |
| `V2` | **Vùng 2** — Địa bàn xa cảng/kho đầu mối, miền núi, vùng sâu, hải đảo. Giá cao hơn Vùng 1 **tối đa 2%** để bù chi phí vận chuyển. |
| `Đồng giá` | Đầu mối chỉ công bố **1 mức giá bán lẻ chung** trên toàn hệ thống, không chia bảng Vùng 1 / Vùng 2 (ví dụ PVOil, COMECO, Saigon Petro, LuatVietnam). |
| `—` | Đầu mối không kinh doanh hoặc không công bố mặt hàng đó tại kỳ điều chỉnh hiện tại. |

> **Lưu ý về 63 tỉnh thành cũ (34 sau sáp nhập):** Hệ thống giữ nguyên danh sách 63 tỉnh/thành cũ đúng theo bảng phân vùng Vùng 1 / Vùng 2 gốc của ngành xăng dầu Việt Nam (hiện nay sau sáp nhập hành chính là 34 tỉnh/thành) để đảm bảo tra cứu chính xác vùng giá của từng khu vực cũ không bị nhầm lẫn.

## 12 nguồn dữ liệu & Liên kết đối chiếu

Bạn luôn có thể bấm vào đường dẫn gốc để kiểm chứng mức giá hiển thị:

| Đầu mối | Kiểu niêm yết | Trang chính thức để đối chiếu |
| --- | --- | --- |
| Petrolimex | Vùng 1 + Vùng 2 | https://www.petrolimex.com.vn |
| Petrolimex KV2 (bản sao) | Vùng 1 + Vùng 2 | https://kv2.petrolimex.com.vn |
| Petrolimex Sài Gòn (bản sao) | Vùng 1 + Vùng 2 | https://saigon.petrolimex.com.vn |
| Petrolimex Vũng Tàu (bản sao) | Vùng 1 + Vùng 2 | https://vungtau.petrolimex.com.vn |
| PVOil | Đồng giá | https://www.pvoil.com.vn/tin-gia-xang-dau |
| Mipec | Vùng 1 + Vùng 2 | https://www.mipec.com.vn/pages/gia-xang-dau-ban-le |
| COMECO | Đồng giá | https://comeco.vn |
| Saigon Petro | Đồng giá | https://saigonpetro.com.vn/ban-le-xang-dau |
| Petro Times | Vùng 1 + Vùng 2 | https://petrotimesgroup.com |
| WebGia | Vùng 1 + Vùng 2 | https://webgia.com/gia-xang-dau/petrolimex/ |
| GiaXangHomNay | Vùng 1 + Vùng 2 | https://giaxanghomnay.com |
| LuatVietnam | Đồng giá | https://luatvietnam.vn/bang-gia-xang-dau-hom-nay.html |

## Hạ tầng miễn phí & Giới hạn sử dụng (Cloudflare Free Tier)

VietFuel là dự án cộng đồng phi lợi nhuận, hiện vận hành hoàn toàn trên **gói miễn phí của Cloudflare Workers (Free Tier)**. Để dịch vụ luôn chạy ổn định cho tất cả mọi người, có một số giới hạn nhất định bạn nên biết:

- **Hạn mức chung của máy chủ miễn phí:** Tối đa `100.000` lượt gọi API mỗi ngày trên toàn hệ thống. (Các trang giao diện Web và tài liệu tĩnh không tiêu tốn hạn mức này).
- **Giới hạn chống spam theo IP:** Tối đa **60 lượt/phút** cho các yêu cầu thông thường và **25 lượt/phút** cho tra cứu lịch sử hoặc giá từng tỉnh. Nếu bấm tải lại quá nhanh liên tiếp, bạn có thể tạm nhận thông báo chờ vài giây rồi thử lại.
- **Độ trễ cập nhật cache:** Dữ liệu được lưu đệm (cache) để phản hồi nhanh. Ngay sau 15:00 chiều Thứ 5, bảng giá có thể trễ **5–15 phút** so với thời điểm đầu mối vừa đăng lên website gốc.

Nếu bạn muốn tích hợp vào ứng dụng có lưu lượng truy cập cao, hãy xem mục Tự triển khai trong **[Tài liệu Lập trình viên](/dev-docs#tu-trien-khai)** để chạy miễn phí trên tài khoản Cloudflare của riêng bạn.

## Câu hỏi thường gặp (FAQ)

- **Giá xăng dầu thường thay đổi vào lúc nào?**
  Theo Nghị định 80/2023/NĐ-CP, kỳ điều hành giá bán lẻ diễn ra vào **15:00 chiều Thứ 5 hằng tuần** (trừ dịp lễ Tết có thể lùi sang ngày liền kề). Hệ thống tự động kiểm tra mỗi 15 phút trong khung giờ 14:00–17:00 chiều Thứ 5.
- **Vì sao nhiều đầu mối hiển thị giá giống hệt nhau?**
  Liên Bộ Công Thương – Tài chính điều hành mức giá trần bán lẻ tối đa, nên phần lớn doanh nghiệp đầu mối niêm yết sát hoặc bằng mức trần này.
- **Làm sao biết tỉnh/thành của tôi thuộc Vùng 1 hay Vùng 2?**
  Vào mục **Tra cứu 63 Tỉnh / Thành phố** ở trang [Giá trực tiếp](/live), gõ tên tỉnh của bạn — nhãn `V1` hoặc `V2` sẽ hiển thị ngay bên cạnh.
- **Giá trên web hơi khác giá ở cây xăng gần nhà?**
  Giá niêm yết tại cột bơm của cửa hàng luôn là giá chính thức. Có thể địa phương bạn thuộc Vùng 2 (chênh tối đa +2%), hoặc trang nguồn vừa cập nhật trong vài phút gần nhất. Hãy bấm vào tên đầu mối để đối chiếu trang gốc hoặc báo lỗi qua [GitHub Issues](https://github.com/TranQui004/vietfuel-api/issues).
- **Dùng VietFuel có cần đăng ký hay bị theo dõi không?**
  Không. Trang web không yêu cầu tài khoản, không gắn quảng cáo và không đặt cookie theo dõi. Trình duyệt chỉ lưu duy nhất 2 lựa chọn cá nhân của bạn là giao diện Sáng/Tối và ngôn ngữ VI/EN.
- **Tôi là lập trình viên muốn lấy dữ liệu JSON vào app/bot/AI?**
  Mời bạn chuyển sang **[Tài liệu Lập trình viên & AI](/dev-docs)** (`/dev-docs.md`) hoặc dùng thử trực tiếp trên **[API Playground](/playground)**.

## Pháp lý & Miễn trừ trách nhiệm

Dữ liệu trên VietFuel được thu thập tự động từ các trang web công khai và **chỉ mang tính chất tham khảo**. Dự án hoạt động độc lập, không đại diện cho bất kỳ doanh nghiệp xăng dầu hay cơ quan nhà nước nào. Xem chi tiết tại trang **[Pháp lý & Quyền riêng tư](/legal)**.
