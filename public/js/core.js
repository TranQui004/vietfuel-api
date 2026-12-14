'use strict';

/**
 * VietFuel API v2 — Shared Core Module
 * - Vietnamese (vi) default i18n with instant VI / EN switching
 * - Complete 12-source metadata with official hyperlinks for live price verification
 * - Shared Header, Footer, Theme toggle, Clipboard helper, and SVG Bar Chart renderer
 */

export const SOURCE_DIRECTORY = {
  petrolimex: {
    id: 'petrolimex',
    label: 'Petrolimex',
    shortCode: 'PLX',
    url: 'https://www.petrolimex.com.vn',
    isMirror: false,
  },
  kv2_petrolimex: {
    id: 'kv2_petrolimex',
    label: 'Petrolimex KV2',
    shortCode: 'KV2',
    url: 'https://kv2.petrolimex.com.vn',
    isMirror: true,
  },
  saigon_petrolimex: {
    id: 'saigon_petrolimex',
    label: 'Petrolimex Sài Gòn',
    shortCode: 'PLX-SG',
    url: 'https://saigon.petrolimex.com.vn',
    isMirror: true,
  },
  vungtau_petrolimex: {
    id: 'vungtau_petrolimex',
    label: 'Petrolimex Vũng Tàu',
    shortCode: 'PLX-VT',
    url: 'https://vungtau.petrolimex.com.vn',
    isMirror: true,
  },
  pvoil: {
    id: 'pvoil',
    label: 'PVOil',
    shortCode: 'PVO',
    url: 'https://www.pvoil.com.vn/tin-gia-xang-dau',
    isMirror: false,
  },
  mipec: {
    id: 'mipec',
    label: 'Mipec',
    shortCode: 'MIP',
    url: 'https://www.mipec.com.vn/pages/gia-xang-dau-ban-le',
    isMirror: false,
  },
  comeco: {
    id: 'comeco',
    label: 'COMECO',
    shortCode: 'COM',
    url: 'https://comeco.vn',
    isMirror: false,
  },
  saigonpetro: {
    id: 'saigonpetro',
    label: 'Saigon Petro',
    shortCode: 'SGP',
    url: 'https://saigonpetro.com.vn/ban-le-xang-dau',
    isMirror: false,
  },
  petrotimes: {
    id: 'petrotimes',
    label: 'Petro Times',
    shortCode: 'PTT',
    url: 'https://petrotimesgroup.com',
    isMirror: false,
  },
  webgia: {
    id: 'webgia',
    label: 'WebGia',
    shortCode: 'WEG',
    url: 'https://webgia.com/gia-xang-dau/petrolimex/',
    isMirror: false,
  },
  giaxanghomnay: {
    id: 'giaxanghomnay',
    label: 'GiaXangHomNay',
    shortCode: 'GXH',
    url: 'https://giaxanghomnay.com',
    isMirror: false,
  },
  luatvietnam: {
    id: 'luatvietnam',
    label: 'LuatVietnam',
    shortCode: 'LVN',
    url: 'https://luatvietnam.vn/bang-gia-xang-dau-hom-nay.html',
    isMirror: false,
  },
};

export const EXTERNAL_ICON_SVG = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>`;

const DICT = {
  vi: {
    'nav.home': 'Trang chủ',
    'nav.live': 'Giá trực tiếp',
    'nav.stations': 'Điểm bán',
    'nav.history': 'Lịch sử giá',
    'nav.docs': 'Tài liệu',
    'nav.userDocs': 'Hướng dẫn người dùng',
    'nav.devDocs': 'Tài liệu Lập trình viên',
    'nav.cli': 'CLI',
    'nav.playground': 'Thử API',
    'nav.legal': 'Pháp lý',
    'nav.skip': 'Chuyển đến nội dung chính',
    'title.home': "VietFuel API — Giá Xăng Dầu Việt Nam & REST API",
    'title.live': "Giá trực tiếp — VietFuel API",
    'title.stations': "Điểm bán theo nhiên liệu — VietFuel API",
    'title.history': "Lịch sử giá — VietFuel API",
    'title.docs': "Hướng dẫn sử dụng — VietFuel API",
    'title.devDocs': "Tài liệu Lập trình viên & API — VietFuel API",
    'title.cli': "Terminal CLI (vietfuel) — VietFuel API",
    'title.playground': "API Playground — VietFuel API",
    'title.legal': "Pháp lý — VietFuel API",
    'title.support': "Ủng hộ dự án — VietFuel API",
    'aria.theme': "Đổi giao diện sáng/tối",
    'aria.docsToc': "Mục lục tài liệu",
    'aria.legalToc': "Mục lục",
    'aria.legend': "Chú thích ký hiệu giá",
    'aria.zoneMode': "Chọn vùng hiển thị",
    'aria.provList': "Danh sách 63 tỉnh thành",
    'aria.codeTabs': "Ví dụ mã",
    'aria.backToTop': "Lên đầu trang",
    'aria.menu': "Mở menu điều hướng",
    'history.quickRange': "Khoảng thời gian nhanh",
    'common.clearSearch': "Xóa tìm kiếm",
    'common.mirror': "Bản sao",
    'common.unit': "VNĐ/lít",
    'common.select': "Chọn…",
    'common.quickFind': "Tìm nhanh…",
    'common.noMatch': "Không tìm thấy mục phù hợp",
    'history.fuelPh': "RON 95, DO 0,05…",
    'pg.methodLabel': "Phương thức HTTP",
    'pg.pathLabel': "Đường dẫn request",
    'pg.hint': "Chọn endpoint mẫu bên trái hoặc nhập đường dẫn rồi bấm \"Gửi request\".",
    'common.copied': 'Đã sao chép vào bộ nhớ đệm',
    'common.copyError': 'Không thể truy cập clipboard. Hãy bôi đen và sao chép thủ công.',
    'common.copy': 'Sao chép',
    'common.verifySource': 'Đối chiếu nguồn gốc',
    'common.openSource': 'Mở trang nguồn',
    'common.loading': 'Đang tải dữ liệu…',
    'common.region1': 'Vùng 1',
    'common.region2': 'Vùng 2',
    'common.singlePrice': 'Giá bán lẻ',
    'common.fuelProduct': 'Mặt hàng nhiên liệu',
    'common.date': 'Ngày áp dụng',
    'common.source': 'Nguồn phân phối',
    'common.statusHealthy': 'Hệ thống ổn định — 12/12 nguồn sẵn sàng',
    'common.statusDegraded': 'API trực tuyến — đồng bộ nguồn theo yêu cầu',
    'common.statusError': 'Không kết nối được /api/v1/health',
    'footer.about': 'Dự án cộng đồng mã nguồn mở giúp tra cứu giá xăng dầu Việt Nam từ 12 đầu mối công khai và 63 tỉnh thành cũ (34 sau sáp nhập). Vận hành trên hạ tầng Cloudflare Workers miễn phí với giới hạn sử dụng công bằng; dữ liệu chỉ mang tính tham khảo.',
    'footer.explore': 'Khám phá',
    'footer.resources': 'Tài nguyên & Pháp lý',
    'footer.openapi': 'Đặc tả OpenAPI 3.1 (JSON)',
    'footer.health': 'Trạng thái hệ thống (JSON)',
    'footer.github': 'Mã nguồn GitHub',
    'footer.legal': 'Miễn trừ, Điều khoản & Bảo mật',
    'footer.support': 'Ủng hộ dự án',
    'footer.supportPage': 'VietQR (Vietcombank)',
    'footer.paypal': 'PayPal (TranQui004)',
    'footer.sponsors': 'GitHub Sponsors',
    'footer.license': 'Phát hành theo giấy phép MIT • Vận hành trên Cloudflare Free Tier • Dữ liệu đối chiếu trực tiếp từ nguồn công khai.',

    // Home
    'home.title': 'Tra cứu giá xăng dầu Việt Nam nhanh, chuẩn và minh bạch nguồn gốc.',
    'home.lead': 'Cập nhật giá bán lẻ từ 12 đầu mối lớn, 63 tỉnh thành cũ (34 sau sáp nhập) và ~3.150 điểm bán theo từng loại nhiên liệu. Miễn phí hoàn toàn — xem trên Web, cài CLI bằng npm hoặc tích hợp REST API không cần API key.',
    'home.ctaLive': 'Xem bảng giá trực tiếp',
    'home.ctaDocs': 'Hướng dẫn người dùng',
    'home.ctaDevDocs': 'Tài liệu Lập trình viên',
    'home.ctaOpenapi': 'Mở OpenAPI 3.1',
    'home.quickTitle': 'Giá Petrolimex hiện hành',
    'home.quickSub': 'Mốc tham chiếu phổ biến nhất thị trường — bấm vào liên kết nguồn để kiểm chứng trực tiếp.',
    'home.quickMore': 'So sánh đủ 12 nguồn →',
    'home.metricDate': 'Kỳ điều chỉnh',
    'home.metricSources': 'Nguồn đang hoạt động',
    'home.metricProvinces': 'Tỉnh / Thành phố',
    'home.metricProvincesNote': '(34 sau sáp nhập)',
    'home.metricTtl': 'Chu kỳ làm mới còn lại',
    'home.devTitle': 'Dùng theo cách bạn thích: Web, CLI (npm) hay REST API',
    'home.devSub': 'Cài nhanh công cụ dòng lệnh vietfuel trên npm chỉ với 1 dòng, hoặc gọi trực tiếp API bằng PowerShell, CMD, cURL, JavaScript hay Python.',
    'home.sourcesTitle': '12 Nguồn dữ liệu & Liên kết đối chiếu trực tiếp',
    'home.sourcesSub': 'Bấm vào từng liên kết bên dưới để mở website chính thức của đơn vị phân phối và kiểm tra độ chính xác của mức giá hiển thị.',
    'home.archTitle': 'Tối ưu cho cả người dùng phổ thông & lập trình viên',
    'home.feat1Title': 'Nhanh & Tiết kiệm trên Cloudflare Edge',
    'home.feat1Desc': 'Tối ưu Edge Cache giúp phản hồi tức thì, chạy gọn nhẹ trên Cloudflare Workers gói miễn phí kèm bảo vệ chống spam theo IP.',
    'home.feat2Title': 'CLI npm 0 dependency & OpenAPI 3.1',
    'home.feat2Desc': 'Cài ngay bằng npm install -g vietfuel (v2.1.0, 0 dependency, menu 0–9 & tra cứu trạm) hoặc tải /openapi.json và /llms.txt cho ứng dụng và AI Agent.',
    'home.feat3Title': 'Tự động cập nhật theo Nghị định 80',
    'home.feat3Desc': 'Tăng tần suất kiểm tra mỗi 15 phút vào chiều Thứ 5 (14:00–17:00 giờ Việt Nam) và tự động lưu lịch sử giá trong 90 ngày gần nhất.',

    // Live
    'live.title': 'Bảng giá xăng dầu trực tiếp',
    'live.lead': 'So sánh giá bán lẻ (VNĐ/lít) theo thời gian thực giữa các đầu mối phân phối và 63 tỉnh thành. Bấm trực tiếp vào tên nguồn trên tiêu đề bảng để mở trang gốc đối chiếu.',
    'live.viewLabel': 'Chế độ xem',
    'live.viewAll': 'So sánh tất cả nguồn',
    'live.reload': 'Tải lại giá',
    'live.chartTitle': 'Biểu đồ so sánh giá Vùng 1 & Vùng 2',
    'live.chartSub': 'Vùng 2 áp dụng cho địa bàn xa cảng/kho đầu mối với mức chênh tối đa 2% theo quy định.',
    'live.provTitle': 'Tra cứu giá theo 63 Tỉnh / Thành phố cũ (34 sau sáp nhập)',
    'live.provSub': 'Giữ nguyên danh sách 63 tỉnh thành cũ đúng theo bảng phân vùng gốc của ngành xăng dầu (hiện nay sau sáp nhập hành chính là 34 tỉnh/thành). Tìm nhanh theo tên hoặc lọc theo phân vùng.',
    'live.searchLabel': 'Tìm tỉnh',
    'live.searchPh': 'ha-noi, Hồ Chí Minh…',
    'live.zoneLabel': 'Phân vùng',
    'live.zoneAll': 'Tất cả vùng',
    'live.provPromptTitle': 'Chọn một tỉnh / thành phố',
    'live.provPromptDesc': 'Bấm vào bất kỳ tỉnh nào trong danh sách để xem giá bán lẻ hiện tại và liên kết đối chiếu nguồn.',
    'live.verifyTitle': 'Bảng kiểm chứng trạng thái 12 nguồn phân phối',
    'live.verifySub': 'Kiểm tra thời điểm thu thập, TTL cache và mở thẳng trang web gốc của từng doanh nghiệp.',

    // Stations
    'stations.title': 'Tra cứu điểm bán theo từng loại nhiên liệu',
    'stations.lead': 'Tìm cửa hàng xăng dầu (CHXD) chính hãng theo từng mặt hàng (DO 0,001S-V, RON 95-V, E10, E5 RON 92…), tỉnh thành hoặc vị trí gần bạn kèm chỉ đường Google Maps.',
    'stations.metricTotal': 'Điểm bán khớp bộ lọc',
    'stations.metricBrands': 'Thương hiệu chính thức',
    'stations.metricOfficial': 'Xác minh tại trạm',
    'stations.metricDefault': 'Theo hệ thống',
    'stations.filterFuel': 'Loại nhiên liệu',
    'stations.filterProvince': 'Tỉnh / Thành phố',
    'stations.filterBrand': 'Thương hiệu',
    'stations.filterQuery': 'Tìm tên trạm / đường',
    'stations.searchPh': 'Nguyễn Trãi, Quốc lộ 1A…',
    'stations.verifiedOnly': 'Chỉ hiện điểm bán có nhiên liệu xác minh chính thức tại trạm (loại trừ dữ liệu suy theo thương hiệu)',
    'stations.findNearMe': 'Tìm gần tôi (GPS)',
    'stations.apply': 'Tìm điểm bán',
    'stations.reset': 'Xóa bộ lọc',
    'stations.prev': '← Trang trước',
    'stations.next': 'Trang sau →',

    // History
    'history.title': 'Lịch sử & Thống kê giá xăng dầu',
    'history.lead': 'Tra cứu diễn biến giá xăng dầu được hệ thống tự động lưu giữ trong 90 ngày gần nhất. Lọc nhanh theo loại nhiên liệu, đầu mối phân phối và khoảng ngày.',
    'history.chartTitle': 'Biểu đồ giá gần nhất theo bộ lọc',
    'history.filterFuel': 'Nhiên liệu',
    'history.filterSource': 'Nguồn',
    'history.filterSourceAll': 'Tất cả nguồn',
    'history.filterFrom': 'Từ ngày',
    'history.filterTo': 'Đến ngày',
    'history.filterLimit': 'Số dòng',
    'history.apply': 'Lọc dữ liệu',
    'history.reset': 'Xóa bộ lọc',

    // Docs
    'docs.title': 'Hướng dẫn dành cho Người dùng',
    'docs.lead': 'Cách tra cứu giá xăng dầu trên Web, cài đặt công cụ dòng lệnh vietfuel, hiểu bảng giá V1/V2 và giải đáp câu hỏi thường gặp.',
    'devDocs.title': 'Tài liệu Lập trình viên & AI Agent',
    'devDocs.lead': 'Tài liệu tích hợp REST API v2.0 đầy đủ: danh sách endpoint, ví dụ PowerShell / CMD / cURL / JS / Python, giới hạn Cloudflare Free Tier, mã lỗi và công cụ cho LLM.',
    'docs.tocTitle': 'Mục lục tài liệu',

    // CLI Docs
    'cli.title': 'Tài liệu Terminal CLI (vietfuel)',
    'cli.lead': 'Tra cứu giá xăng dầu từ 12 đầu mối, 63 tỉnh thành cũ (34 sau sáp nhập) và ~3.150 điểm bán theo loại nhiên liệu ngay trên dòng lệnh. Cài nhanh bằng npm install -g vietfuel (0 dependency), hỗ trợ menu tiếng Việt/Anh (0–9) và --json.',
    'cli.demoTitle': 'Xem trước kết quả thực tế của từng lệnh CLI',
    'cli.demoSub': 'Chọn menu tương tác hoặc bất kỳ lệnh nào bên trái để xem đúng cấu trúc bảng Unicode và phản hồi thực tế khi chạy trong terminal.',
    'cli.refTitle': 'Danh mục lệnh & tùy chọn đầy đủ',
    'cli.refSub': 'Tất cả lệnh con, cờ toàn cục và biến môi trường được hỗ trợ bởi gói npm vietfuel.',

    // Playground
    'pg.title': 'API Playground tương tác',
    'pg.lead': 'Gửi request trực tiếp đến hệ thống, kiểm tra status code, độ trễ, header X-Cache / X-RateLimit và sao chép lệnh cho cURL (Bash/CMD) hoặc PowerShell.',
    'pg.presets': 'Endpoint mẫu',
    'pg.send': 'Gửi request',
    'pg.copyJson': 'Sao chép JSON',
    'pg.copyCurl': 'Sao chép cURL',
    'pg.copyPs': 'Sao chép PowerShell',
    'pg.tokenLabel': 'Admin Bearer Token (chỉ cần cho POST /admin/* hoặc ?refresh=1)',
    'pg.tokenPh': 'Để trống với các endpoint công khai…',

    // Legal
    'legal.title': 'Miễn trừ trách nhiệm, Điều khoản & Quyền riêng tư',
    'legal.lead': 'Thông tin minh bạch về nguồn gốc dữ liệu, phạm vi sử dụng và quyền riêng tư của dự án cộng đồng VietFuel API.',

    // Support
    'support.title': 'Ủng hộ duy trì & nâng cấp VietFuel API',
    'support.lead': 'VietFuel API hoàn toàn miễn phí và không quảng cáo. Nếu dự án giúp ích cho bạn, bạn có thể mời tác giả một ly cà phê để duy trì tên miền, nâng cấp hạ tầng Cloudflare và cập nhật liên tục 12 nguồn dữ liệu.',
  },
  en: {
    'nav.home': 'Home',
    'nav.live': 'Live Prices',
    'nav.stations': 'Stations',
    'nav.history': 'Price History',
    'nav.docs': 'Docs',
    'nav.userDocs': 'User Guide',
    'nav.devDocs': 'Developer Docs',
    'nav.cli': 'CLI',
    'nav.playground': 'Playground',
    'nav.legal': 'Legal',
    'nav.skip': 'Skip to main content',
    'title.home': "VietFuel API — Vietnam Retail Fuel Prices & REST API",
    'title.live': "Live Prices — VietFuel API",
    'title.stations': "Fuel Stations by Product — VietFuel API",
    'title.history': "Price History — VietFuel API",
    'title.docs': "User Guide — VietFuel API",
    'title.devDocs': "Developer & API Docs — VietFuel API",
    'title.cli': "Terminal CLI (vietfuel) — VietFuel API",
    'title.playground': "API Playground — VietFuel API",
    'title.legal': "Legal — VietFuel API",
    'title.support': "Support the Project — VietFuel API",
    'aria.theme': "Switch light/dark theme",
    'aria.docsToc': "Documentation contents",
    'aria.legalToc': "Contents",
    'aria.legend': "Price label legend",
    'aria.zoneMode': "Choose displayed zone",
    'aria.provList': "List of 63 provinces",
    'aria.codeTabs': "Code examples",
    'aria.backToTop': "Back to top",
    'aria.menu': "Toggle navigation menu",
    'history.quickRange': "Quick date range",
    'common.clearSearch': "Clear search",
    'common.mirror': "Mirror",
    'common.unit': "VND/lít",
    'common.select': "Select…",
    'common.quickFind': "Quick find…",
    'common.noMatch': "No matching options",
    'history.fuelPh': "RON 95, DO 0,05…",
    'pg.methodLabel': "HTTP method",
    'pg.pathLabel': "Request path",
    'pg.hint': "Select a preset on the left or enter a path, then click \"Send request\".",
    'common.copied': 'Copied to clipboard',
    'common.copyError': 'Clipboard access blocked. Select and copy manually.',
    'common.copy': 'Copy',
    'common.verifySource': 'Verify at official source',
    'common.openSource': 'Open source site',
    'common.loading': 'Loading data…',
    'common.region1': 'Region 1',
    'common.region2': 'Region 2',
    'common.singlePrice': 'Retail price',
    'common.fuelProduct': 'Fuel product',
    'common.date': 'Effective date',
    'common.source': 'Distributor',
    'common.statusHealthy': 'All systems operational — 12/12 sources ready',
    'common.statusDegraded': 'API online — syncing sources on demand',
    'common.statusError': 'Unable to reach /api/v1/health',
    'footer.about': 'Independent open-source project aggregating Vietnam retail fuel prices from 12 public distributors and 63 legacy provinces (34 post-merger). Hosted on Cloudflare Workers Free Tier with fair-use limits; reference only.',
    'footer.explore': 'Explore',
    'footer.resources': 'Resources & Legal',
    'footer.openapi': 'OpenAPI 3.1 Spec (JSON)',
    'footer.health': 'System Health (JSON)',
    'footer.github': 'GitHub Repository',
    'footer.legal': 'Disclaimer, Terms & Privacy',
    'footer.support': 'Support',
    'footer.supportPage': 'VietQR (Vietcombank)',
    'footer.paypal': 'PayPal (TranQui004)',
    'footer.sponsors': 'GitHub Sponsors',
    'footer.license': 'MIT License • Hosted on Cloudflare Free Tier • Every price links directly to its public source.',

    // Home
    'home.title': 'Check Vietnam retail fuel prices fast, clearly, and with verifiable sources.',
    'home.lead': 'Live prices from 12 distributors, 63 legacy provinces (34 post-merger), and ~3,150 fuel stations by product. Completely free — browse on the Web, install the npm CLI, or integrate the REST API with zero API key.',
    'home.ctaLive': 'View live prices',
    'home.ctaDocs': 'User Guide',
    'home.ctaDevDocs': 'Developer Docs',
    'home.ctaOpenapi': 'Open OpenAPI 3.1',
    'home.quickTitle': 'Current Petrolimex benchmark',
    'home.quickSub': 'Primary market reference — click the source link to verify directly on Petrolimex.',
    'home.quickMore': 'Compare all 12 sources →',
    'home.metricDate': 'Effective date',
    'home.metricSources': 'Active sources',
    'home.metricProvinces': 'Provinces & Cities',
    'home.metricProvincesNote': '(34 post-merger)',
    'home.metricTtl': 'Refresh window left',
    'home.devTitle': 'Use it your way: Web, npm CLI, or REST API',
    'home.devSub': 'Install the zero-dependency vietfuel CLI in one command, or call the API directly from PowerShell, CMD, cURL, JavaScript, or Python.',
    'home.sourcesTitle': '12 Data Sources & Direct Verification Links',
    'home.sourcesSub': 'Click any distributor link below to open its official website and cross-check displayed prices.',
    'home.archTitle': 'Built for both everyday users & developers',
    'home.feat1Title': 'Fast & Lean on Cloudflare Edge',
    'home.feat1Desc': 'Edge-cached responses for instant reads, running cleanly on Cloudflare Workers Free Tier with per-IP fair-use protection.',
    'home.feat2Title': 'Zero-Dep npm CLI & OpenAPI 3.1',
    'home.feat2Desc': 'Install globally via npm install -g vietfuel (v2.1.0, 0 deps, menu 0–9 & station lookup) or consume /openapi.json and /llms.txt in apps and AI agents.',
    'home.feat3Title': 'Decree 80 Adaptive Schedule',
    'home.feat3Desc': 'Automatically polls every 15 minutes during Thursday adjustments (14:00–17:00 ICT / UTC+7) and retains 90-day history.',

    // Live
    'live.title': 'Live Retail Fuel Prices',
    'live.lead': 'Real-time retail comparison (VND/lít) across distributors and 63 provinces. Click any distributor header to open its official page and verify prices.',
    'live.viewLabel': 'View',
    'live.viewAll': 'Compare all sources',
    'live.reload': 'Reload prices',
    'live.chartTitle': 'Region 1 vs. Region 2 Price Comparison',
    'live.chartSub': 'Region 2 covers remote areas far from ports/depots with a maximum 2% transport surcharge.',
    'live.provTitle': '63 Legacy Provinces & Cities Lookup (34 post-merger)',
    'live.provSub': 'Preserves the 63 legacy provincial units used by official fuel-industry Region 1 / 2 tariff lists (following Vietnam’s merger to 34 provinces). Search by name or filter by pricing zone.',
    'live.searchLabel': 'Search',
    'live.searchPh': 'ha-noi, Ho Chi Minh…',
    'live.zoneLabel': 'Zone',
    'live.zoneAll': 'All zones',
    'live.provPromptTitle': 'Select a province or city',
    'live.provPromptDesc': 'Choose any province from the list to inspect its local retail prices and official reference link.',
    'live.verifyTitle': '12-Source Health & Verification Matrix',
    'live.verifySub': 'Inspect scrape timestamps, remaining cache TTL, and open each distributor website directly.',

    // Stations
    'stations.title': 'Find Fuel Stations by Fuel Product',
    'stations.lead': 'Search official gas stations by specific fuel grade (DO 0,001S-V, RON 95-V, E10, E5 RON 92…), province, or nearby GPS with Google Maps directions.',
    'stations.metricTotal': 'Matching stations',
    'stations.metricBrands': 'Official brands',
    'stations.metricOfficial': 'Station-verified',
    'stations.metricDefault': 'Brand-default',
    'stations.filterFuel': 'Fuel product',
    'stations.filterProvince': 'Province / City',
    'stations.filterBrand': 'Brand',
    'stations.filterQuery': 'Search station / street',
    'stations.searchPh': 'Nguyen Trai, Highway 1A…',
    'stations.verifiedOnly': 'Only show stations with officially verified fuel listings (exclude brand-default)',
    'stations.findNearMe': 'Near me (GPS)',
    'stations.apply': 'Search stations',
    'stations.reset': 'Reset',
    'stations.prev': '← Previous',
    'stations.next': 'Next →',

    // History
    'history.title': 'Fuel Price History & Analytics',
    'history.lead': 'Explore automatically recorded fuel price snapshots from the past 90 days. Filter by fuel product, distributor, and date range.',
    'history.chartTitle': 'Latest Filtered Price Chart',
    'history.filterFuel': 'Fuel',
    'history.filterSource': 'Source',
    'history.filterSourceAll': 'All sources',
    'history.filterFrom': 'From date',
    'history.filterTo': 'To date',
    'history.filterLimit': 'Rows',
    'history.apply': 'Apply filters',
    'history.reset': 'Reset',

    // Docs
    'docs.title': 'User Guide',
    'docs.lead': 'How to check prices on the Web, install the vietfuel CLI, read V1/V2/Flat labels, and find answers to common questions.',
    'devDocs.title': 'Developer & AI Agent Documentation',
    'devDocs.lead': 'Complete REST API v2.0 integration guide: endpoints, PowerShell / CMD / cURL / JS / Python snippets, Cloudflare Free Tier limits, error codes, and LLM tools.',
    'docs.tocTitle': 'On this page',

    // CLI Docs
    'cli.title': 'Terminal CLI Documentation (vietfuel)',
    'cli.lead': 'Query Vietnam retail fuel prices across 12 distributors & 63 legacy provinces (34 post-merger) straight from your terminal. Install globally via npm install -g vietfuel (zero dependencies), bilingual VI/EN, with --json output.',
    'cli.demoTitle': 'Real CLI Output Preview',
    'cli.demoSub': 'Pick the interactive menu or any subcommand on the left to inspect the exact Unicode table layout and output produced in your terminal.',
    'cli.refTitle': 'Complete Commands & Flags Reference',
    'cli.refSub': 'All subcommands, global flags, and environment variables supported by the vietfuel npm package.',

    // Playground
    'pg.title': 'Interactive API Playground',
    'pg.lead': 'Send live requests, inspect HTTP status, latency, X-Cache / X-RateLimit headers, and copy ready-to-run commands for cURL (Bash/CMD) or PowerShell.',
    'pg.presets': 'Quick presets',
    'pg.send': 'Send request',
    'pg.copyJson': 'Copy JSON',
    'pg.copyCurl': 'Copy cURL',
    'pg.copyPs': 'Copy PowerShell',
    'pg.tokenLabel': 'Admin Bearer Token (only needed for POST /admin/* or ?refresh=1)',
    'pg.tokenPh': 'Leave blank for public endpoints…',

    // Legal
    'legal.title': 'Disclaimer, Terms of Use & Privacy Policy',
    'legal.lead': 'Transparency around public data sources, usage terms, and zero-tracking privacy for the VietFuel API community project.',

    // Support
    'support.title': 'Support VietFuel API',
    'support.lead': 'VietFuel API is free and ad-free. If this project helps you, consider supporting its domain, Cloudflare infrastructure upgrades, and maintenance of all 12 data sources.',
  },
};

const listeners = new Set();
let currentPage = null;

export function getLang() {
  const saved = localStorage.getItem('vietfuel-lang');
  return saved === 'en' ? 'en' : 'vi';
}

export function t(key) {
  const lang = getLang();
  return DICT[lang]?.[key] ?? DICT.vi[key] ?? key;
}

export function onLangChange(fn) {
  listeners.add(fn);
}

export function setLang(lang) {
  const next = lang === 'en' ? 'en' : 'vi';
  localStorage.setItem('vietfuel-lang', next);
  document.documentElement.lang = next;
  // Floating Back-to-top button across all pages
  if (!document.getElementById('back-to-top')) {
    const btn = document.createElement('button');
    btn.id = 'back-to-top';
    btn.type = 'button';
    btn.className = 'back-to-top';
    btn.setAttribute('data-i18n-aria-label', 'aria.backToTop');
    btn.setAttribute('data-i18n-title', 'aria.backToTop');
    btn.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="18 15 12 9 6 15"/></svg>`;
    btn.addEventListener('click', () => {
      const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    });
    document.body.appendChild(btn);

    const toggleVisibility = () => {
      btn.classList.toggle('is-visible', window.scrollY > 360);
    };
    window.addEventListener('scroll', toggleVisibility, { passive: true });
    toggleVisibility();
  }

  applyTranslations();
  listeners.forEach((fn) => fn(next));
}

export function applyTranslations() {
  const lang = getLang();
  document.documentElement.lang = lang;

  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    if (key) el.textContent = t(key);
  });

  document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
    const key = el.getAttribute('data-i18n-placeholder');
    if (key) el.setAttribute('placeholder', t(key));
  });

  document.querySelectorAll('[data-i18n-aria-label]').forEach((el) => {
    const key = el.getAttribute('data-i18n-aria-label');
    if (key) el.setAttribute('aria-label', t(key));
  });

  document.querySelectorAll('[data-i18n-title]').forEach((el) => {
    const key = el.getAttribute('data-i18n-title');
    if (key) el.setAttribute('title', t(key));
  });

  if (currentPage && DICT[lang]?.[`title.${currentPage}`]) {
    document.title = t(`title.${currentPage}`);
  }

  document.querySelectorAll('[data-lang-only]').forEach((el) => {
    el.hidden = el.getAttribute('data-lang-only') !== lang;
  });

  document.querySelectorAll('.lang-btn').forEach((btn) => {
    btn.setAttribute('aria-pressed', String(btn.getAttribute('data-lang') === lang));
  });
}

export function escapeHtml(text) {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function formatVnd(value) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return '—';
  return new Intl.NumberFormat('vi-VN').format(value);
}

export function formatTime(iso) {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat(getLang() === 'en' ? 'en-GB' : 'vi-VN', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(date);
}

export function sourceLinkHtml(sourceId, customLabel) {
  const meta = SOURCE_DIRECTORY[sourceId];
  const label = customLabel ?? meta?.label ?? sourceId;
  if (!meta?.url) return escapeHtml(label);
  return `<a class="source-link" href="${escapeHtml(meta.url)}" target="_blank" rel="noopener noreferrer" title="${escapeHtml(t('common.verifySource'))}: ${escapeHtml(meta.url)}">${escapeHtml(label)}${EXTERNAL_ICON_SVG}</a>`;
}

let toastTimer = null;
export function announce(message) {
  let el = document.getElementById('live-status');
  if (!el) {
    el = document.createElement('div');
    el.id = 'live-status';
    el.className = 'toast';
    el.setAttribute('role', 'status');
    el.setAttribute('aria-live', 'polite');
    el.setAttribute('aria-atomic', 'true');
    document.body.appendChild(el);
  }
  el.textContent = message;
  el.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('is-visible'), 2500);
}

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    announce(t('common.copied'));
  } catch {
    announce(t('common.copyError'));
  }
}

export function initShell(activePage) {
  currentPage = activePage;
  // Theme init
  const savedTheme = localStorage.getItem('vietfuel-theme');
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const initialTheme = savedTheme === 'dark' || savedTheme === 'light' ? savedTheme : prefersDark ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', initialTheme);

  const navItems = [
    { id: 'home', href: '/', key: 'nav.home' },
    { id: 'live', href: '/live', key: 'nav.live' },
    { id: 'stations', href: '/stations', key: 'nav.stations' },
    { id: 'history', href: '/history', key: 'nav.history' },
    { id: 'docs', href: '/docs', key: 'nav.docs' },
    { id: 'cli', href: '/cli', key: 'nav.cli' },
    { id: 'playground', href: '/playground', key: 'nav.playground' },
    { id: 'legal', href: '/legal', key: 'nav.legal' },
  ];

  const isNavActive = (id) => id === activePage || (id === 'docs' && activePage === 'devDocs');

  const headerHost = document.getElementById('site-header');
  if (headerHost) {
    headerHost.className = 'site-header';
    headerHost.innerHTML = `
      <a class="skip-link" href="#main-content" data-i18n="nav.skip"></a>
      <div class="container header-inner">
        <a class="brand" href="/">
          <img class="brand-logo" src="/vietnam_fuel_api_logo.webp" alt="" width="36" height="36" decoding="async">
          <span>VietFuel API</span>
          <span class="badge badge-accent">v2.0</span>
        </a>
        <nav class="main-nav" data-i18n-aria-label="aria.mainNav" aria-label="Điều hướng chính">
          ${navItems
            .map(
              (item) =>
                `<a href="${item.href}" data-i18n="${item.key}"${isNavActive(item.id) ? ' aria-current="page"' : ''}></a>`
            )
            .join('')}
        </nav>
        <div class="header-actions">
          <div class="lang-switch" role="group" aria-label="Ngôn ngữ / Language">
            <button type="button" class="lang-btn" data-lang="vi" aria-pressed="true">VI</button>
            <button type="button" class="lang-btn" data-lang="en" aria-pressed="false">EN</button>
          </div>
          <button id="theme-toggle" type="button" class="btn btn-ghost btn-icon" data-i18n-aria-label="aria.theme" aria-label="Đổi giao diện sáng/tối">
            <svg class="icon-sun" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>
            <svg class="icon-moon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
          </button>
          <button id="nav-toggle" type="button" class="btn btn-ghost btn-icon nav-toggle" aria-expanded="false" aria-controls="mobile-nav" data-i18n-aria-label="aria.menu" aria-label="Mở menu điều hướng">
            <svg class="icon-menu" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true"><line x1="4" y1="7" x2="20" y2="7"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="17" x2="20" y2="17"/></svg>
            <svg class="icon-close" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>
      </div>
      <nav id="mobile-nav" class="mobile-nav" data-i18n-aria-label="aria.mainNav" aria-label="Điều hướng chính" hidden>
        <div class="container mobile-nav-inner">
          ${navItems
            .map(
              (item) =>
                `<a href="${item.href}" data-i18n="${item.key}"${isNavActive(item.id) ? ' aria-current="page"' : ''}></a>`
            )
            .join('')}
        </div>
      </nav>
    `;

    const navToggle = headerHost.querySelector('#nav-toggle');
    const mobileNav = headerHost.querySelector('#mobile-nav');
    const setMenuOpen = (open) => {
      if (!navToggle || !mobileNav) return;
      navToggle.setAttribute('aria-expanded', String(open));
      navToggle.classList.toggle('is-open', open);
      mobileNav.hidden = !open;
    };
    navToggle?.addEventListener('click', (e) => {
      e.stopPropagation();
      setMenuOpen(mobileNav?.hidden ?? true);
    });
    mobileNav?.addEventListener('click', (e) => {
      if (e.target instanceof Element && e.target.closest('a')) setMenuOpen(false);
    });
    document.addEventListener('click', (e) => {
      if (mobileNav && !mobileNav.hidden && !headerHost.contains(e.target)) setMenuOpen(false);
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && mobileNav && !mobileNav.hidden) {
        setMenuOpen(false);
        navToggle?.focus();
      }
    });
    window.addEventListener('resize', () => {
      if (window.innerWidth > 896 && mobileNav && !mobileNav.hidden) setMenuOpen(false);
    });

    headerHost.querySelectorAll('.lang-btn').forEach((btn) => {
      btn.addEventListener('click', () => setLang(btn.getAttribute('data-lang') || 'vi'));
    });

    headerHost.querySelector('#theme-toggle')?.addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme');
      const next = current === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      localStorage.setItem('vietfuel-theme', next);
    });
  }

  const footerHost = document.getElementById('site-footer');
  if (footerHost) {
    footerHost.className = 'site-footer';
    footerHost.innerHTML = `
      <div class="container">
        <div class="footer-grid">
          <div>
            <div class="footer-brand">
              <img class="brand-logo brand-logo-sm" src="/vietnam_fuel_api_logo.webp" alt="" width="28" height="28" loading="lazy" decoding="async">
              <strong>VietFuel API v2.0</strong>
            </div>
            <p class="section-desc" style="margin-block-start:0.5rem" data-i18n="footer.about"></p>
            <a class="unikorn-badge unikorn-badge-sm" href="https://unikorn.vn/p/vietfuel-api?ref=embed-vietfuel-api" target="_blank" rel="noopener noreferrer">
              <img class="unikorn-badge-light" src="https://unikorn.vn/api/widgets/badge/vietfuel-api?theme=light" alt="VietFuel API trên Unikorn.vn" width="192" height="48" loading="lazy" decoding="async">
              <img class="unikorn-badge-dark" src="https://unikorn.vn/api/widgets/badge/vietfuel-api?theme=dark" alt="VietFuel API trên Unikorn.vn" width="192" height="48" loading="lazy" decoding="async">
            </a>
          </div>
          <div>
            <h4 data-i18n="footer.explore"></h4>
            <ul class="footer-list">
              <li><a href="/live" data-i18n="nav.live"></a></li>
              <li><a href="/stations" data-i18n="nav.stations"></a></li>
              <li><a href="/history" data-i18n="nav.history"></a></li>
              <li><a href="/docs" data-i18n="nav.userDocs"></a></li>
              <li><a href="/dev-docs" data-i18n="nav.devDocs"></a></li>
              <li><a href="/cli" data-i18n="nav.cli"></a></li>
              <li><a href="/playground" data-i18n="nav.playground"></a></li>
            </ul>
          </div>
          <div>
            <h4 data-i18n="footer.resources"></h4>
            <ul class="footer-list">
              <li><a href="/openapi.json" target="_blank" rel="noopener noreferrer" data-i18n="footer.openapi"></a></li>
              <li><a href="/llms.txt" target="_blank" rel="noopener noreferrer">llms.txt (AI / LLM)</a></li>
              <li><a href="/api/v1/health" target="_blank" rel="noopener noreferrer" data-i18n="footer.health"></a></li>
              <li><a href="https://www.npmjs.com/package/vietfuel" target="_blank" rel="noopener noreferrer">npm: vietfuel</a></li>
              <li><a href="https://github.com/TranQui004/vietfuel-api" target="_blank" rel="noopener noreferrer" data-i18n="footer.github"></a></li>
              <li><a href="/legal" data-i18n="footer.legal"></a></li>
            </ul>
          </div>
          <div>
            <h4 data-i18n="footer.support"></h4>
            <ul class="footer-list">
              <li><a href="/support" data-i18n="footer.supportPage"></a></li>
              <li><a href="https://paypal.me/TranQui004" target="_blank" rel="noopener noreferrer" data-i18n="footer.paypal"></a></li>
              <li><a href="https://github.com/sponsors/TranQui004" target="_blank" rel="noopener noreferrer" data-i18n="footer.sponsors"></a></li>
            </ul>
          </div>
        </div>
        <div class="footer-bottom">
          <span data-i18n="footer.license"></span>
          <span>© 2026 TranQui • VietFuel API</span>
        </div>
      </div>
    `;
  }

  // Ensure stable polite status toast exists before announcements
  if (!document.getElementById('live-status')) {
    const toast = document.createElement('div');
    toast.id = 'live-status';
    toast.className = 'toast';
    toast.setAttribute('role', 'status');
    toast.setAttribute('aria-live', 'polite');
    toast.setAttribute('aria-atomic', 'true');
    document.body.appendChild(toast);
  }

  // Floating Back-to-top button across all pages
  if (!document.getElementById('back-to-top')) {
    const btn = document.createElement('button');
    btn.id = 'back-to-top';
    btn.type = 'button';
    btn.className = 'back-to-top';
    btn.setAttribute('data-i18n-aria-label', 'aria.backToTop');
    btn.setAttribute('data-i18n-title', 'aria.backToTop');
    btn.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="18 15 12 9 6 15"/></svg>`;
    btn.addEventListener('click', () => {
      const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    });
    document.body.appendChild(btn);

    const toggleVisibility = () => {
      btn.classList.toggle('is-visible', window.scrollY > 360);
    };
    window.addEventListener('scroll', toggleVisibility, { passive: true });
    toggleVisibility();
  }

  applyTranslations();
}

/**
 * Region 1 vs Region 2 comparison chart.
 * One row per fuel: label + delta on the left, two horizontal bars on a shared
 * price axis, exact values at the bar ends. Pure HTML/CSS, so it reflows on any width.
 * The axis starts near the lowest price (labelled) so the ~2% zone gap stays visible.
 */
export function renderGroupedBarChart(container, items) {
  if (!container) return;
  const lang = getLang();
  const valid = (items || []).filter((i) => typeof i.region1 === 'number' && i.region1 > 0);

  if (valid.length === 0) {
    container.innerHTML = `<p class="empty-cell">${escapeHtml(
      lang === 'en' ? 'No price data to chart yet.' : 'Chưa có dữ liệu giá để vẽ biểu đồ.'
    )}</p>`;
    return;
  }

  const allValues = valid.flatMap((i) => [i.region1, i.region2].filter((v) => typeof v === 'number' && v > 0));
  const rawMin = Math.min(...allValues);
  const rawMax = Math.max(...allValues);
  const step = 1000;
  const axisMin = Math.max(0, Math.floor((rawMin * 0.9) / step) * step);
  const axisMax = Math.ceil((rawMax * 1.02) / step) * step;
  const span = Math.max(step, axisMax - axisMin);
  const pct = (v) => Math.max(2, Math.min(100, ((v - axisMin) / span) * 100));

  const tickCount = 4;
  const ticks = Array.from({ length: tickCount + 1 }, (_, i) => Math.round(axisMin + (span * i) / tickCount));

  const cheapest = valid.reduce((a, b) => (a.region1 <= b.region1 ? a : b));
  const priciest = valid.reduce((a, b) => (a.region1 >= b.region1 ? a : b));
  const gaps = valid
    .filter((i) => typeof i.region2 === 'number' && i.region2 > 0)
    .map((i) => ((i.region2 - i.region1) / i.region1) * 100);
  const avgGap = gaps.length ? gaps.reduce((a, b) => a + b, 0) / gaps.length : null;

  const t1 = escapeHtml(t('common.region1'));
  const t2 = escapeHtml(t('common.region2'));
  const flat = lang === 'en' ? 'Flat price' : 'Đồng giá';

  const rows = valid
    .map((item) => {
      const hasR2 = typeof item.region2 === 'number' && item.region2 > 0;
      const diff = hasR2 ? item.region2 - item.region1 : 0;
      const diffPct = hasR2 ? (diff / item.region1) * 100 : 0;
      const deltaHtml = hasR2
        ? `<span class="rc-delta" title="${escapeHtml(lang === 'en' ? 'Region 2 minus Region 1' : 'Chênh lệch Vùng 2 so với Vùng 1')}">+${formatVnd(diff)} · ${diffPct.toFixed(1)}%</span>`
        : `<span class="rc-delta rc-delta-flat">${escapeHtml(flat)}</span>`;

      return `
        <li class="rc-row">
          <div class="rc-label">
            <span class="rc-name">${escapeHtml(item.name)}</span>
            ${deltaHtml}
          </div>
          <div class="rc-bars">
            <div class="rc-bar-line">
              <span class="rc-bar rc-bar-1" style="--w:${pct(item.region1).toFixed(2)}%" role="img" aria-label="${escapeHtml(item.name)} ${t1}: ${formatVnd(item.region1)} ${escapeHtml(t('common.unit'))}"></span>
              <span class="rc-val tabular"><span class="rc-key rc-key-1">V1</span>${formatVnd(item.region1)}</span>
            </div>
            ${
              hasR2
                ? `<div class="rc-bar-line">
                     <span class="rc-bar rc-bar-2" style="--w:${pct(item.region2).toFixed(2)}%" role="img" aria-label="${escapeHtml(item.name)} ${t2}: ${formatVnd(item.region2)} ${escapeHtml(t('common.unit'))}"></span>
                     <span class="rc-val tabular"><span class="rc-key rc-key-2">V2</span>${formatVnd(item.region2)}</span>
                   </div>`
                : ''
            }
          </div>
        </li>`;
    })
    .join('');

  container.innerHTML = `
    <div class="rc">
      <div class="rc-summary">
        <div class="rc-stat">
          <span class="rc-stat-label">${escapeHtml(lang === 'en' ? 'Lowest (Region 1)' : 'Thấp nhất (Vùng 1)')}</span>
          <span class="rc-stat-value tabular">${formatVnd(cheapest.region1)}</span>
          <span class="rc-stat-sub">${escapeHtml(cheapest.name)}</span>
        </div>
        <div class="rc-stat">
          <span class="rc-stat-label">${escapeHtml(lang === 'en' ? 'Highest (Region 1)' : 'Cao nhất (Vùng 1)')}</span>
          <span class="rc-stat-value tabular">${formatVnd(priciest.region1)}</span>
          <span class="rc-stat-sub">${escapeHtml(priciest.name)}</span>
        </div>
        <div class="rc-stat">
          <span class="rc-stat-label">${escapeHtml(lang === 'en' ? 'Avg. Region 2 surcharge' : 'Chênh lệch Vùng 2 trung bình')}</span>
          <span class="rc-stat-value tabular">${avgGap === null ? '—' : `+${avgGap.toFixed(2)}%`}</span>
          <span class="rc-stat-sub">${escapeHtml(lang === 'en' ? 'Legal cap: +2%' : 'Mức trần theo quy định: +2%')}</span>
        </div>
      </div>

      <div class="rc-legend">
        <span class="legend-item"><span class="legend-swatch legend-r1"></span>${t1}</span>
        <span class="legend-item"><span class="legend-swatch legend-r2"></span>${t2}</span>
        <span class="rc-unit">${escapeHtml(t('common.unit'))}</span>
      </div>

      <div class="rc-axis" aria-hidden="true">
        <span class="rc-axis-spacer"></span>
        <div class="rc-axis-track">
          ${ticks.map((v, i) => `<span class="rc-tick tabular" style="--x:${((i / tickCount) * 100).toFixed(2)}%">${formatVnd(v)}</span>`).join('')}
        </div>
      </div>

      <ul class="rc-list">${rows}</ul>

      <p class="rc-note">${escapeHtml(
        lang === 'en'
          ? `Axis starts at ${formatVnd(axisMin)} VND to make the Region 1 / Region 2 gap readable.`
          : `Trục giá bắt đầu từ ${formatVnd(axisMin)} VNĐ để thấy rõ chênh lệch giữa Vùng 1 và Vùng 2.`
      )}</p>
    </div>
  `;
}
