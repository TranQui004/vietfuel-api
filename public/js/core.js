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
    'nav.history': 'Lịch sử giá',
    'nav.docs': 'Tài liệu API',
    'nav.cli': 'CLI',
    'nav.playground': 'Thử API',
    'nav.legal': 'Pháp lý',
    'nav.skip': 'Chuyển đến nội dung chính',
    'title.home': "VietFuel API — API Giá Xăng Dầu Việt Nam",
    'title.live': "Giá trực tiếp — VietFuel API",
    'title.history': "Lịch sử giá — VietFuel API",
    'title.docs': "Tài liệu API — VietFuel API",
    'title.cli': "Terminal CLI — VietFuel API",
    'title.playground': "API Playground — VietFuel API",
    'title.legal': "Pháp lý — VietFuel API",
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
    'footer.about': 'REST API cộng đồng mã nguồn mở tổng hợp giá xăng dầu bán lẻ tại Việt Nam từ 12 đơn vị phân phối công khai và 63 tỉnh thành. Chỉ mang tính tham khảo kỹ thuật, không đại diện cho doanh nghiệp hay cơ quan nhà nước.',
    'footer.explore': 'Khám phá',
    'footer.resources': 'Tài nguyên & Pháp lý',
    'footer.openapi': 'Đặc tả OpenAPI 3.1 (JSON)',
    'footer.health': 'Trạng thái hệ thống (JSON)',
    'footer.github': 'Mã nguồn GitHub',
    'footer.legal': 'Miễn trừ, Điều khoản & Bảo mật',
    'footer.license': 'Phát hành theo giấy phép MIT • Dữ liệu đối chiếu trực tiếp từ các website nguồn công khai.',

    // Home
    'home.title': 'API giá xăng dầu Việt Nam nhanh, nhẹ và minh bạch nguồn gốc.',
    'home.lead': 'Tổng hợp thời gian thực từ 12 đầu mối phân phối và 63 tỉnh thành (Vùng 1 & Vùng 2) qua chuẩn OpenAPI 3.1. Không cần API key — xem trực quan trên Web hoặc truy vấn ngay từ Terminal.',
    'home.ctaLive': 'Xem bảng giá trực tiếp',
    'home.ctaDocs': 'Đọc tài liệu API',
    'home.ctaOpenapi': 'Mở OpenAPI 3.1',
    'home.quickTitle': 'Giá Petrolimex hiện hành',
    'home.quickSub': 'Mốc tham chiếu thị trường chính thức — bấm vào liên kết nguồn để tự kiểm chứng trực tiếp.',
    'home.quickMore': 'So sánh đủ 12 nguồn →',
    'home.metricDate': 'Kỳ điều chỉnh',
    'home.metricSources': 'Nguồn đang hoạt động',
    'home.metricProvinces': 'Tỉnh / Thành phố',
    'home.metricProvincesNote': '(34 sau sáp nhập)',
    'home.metricTtl': 'Cache TTL còn lại',
    'home.devTitle': 'Dùng theo cách bạn thích: Web, HTTP hay Terminal CLI',
    'home.devSub': 'Mọi endpoint trả JSON chuẩn hóa, hỗ trợ CORS đầy đủ, kèm tiện ích CLI cài sẵn cho dev chuộng dòng lệnh.',
    'home.sourcesTitle': '12 Nguồn dữ liệu & Liên kết đối chiếu trực tiếp',
    'home.sourcesSub': 'Bấm vào từng liên kết bên dưới để mở website chính thức của đơn vị phân phối và kiểm tra độ chính xác của mức giá hiển thị.',
    'home.archTitle': 'Kiến trúc v2.0 — Tối ưu tốc độ & độ tin cậy',
    'home.feat1Title': 'Thuần HTTP & Edge Cache',
    'home.feat1Desc': 'Loại bỏ hoàn toàn trình duyệt headless. Chạy mượt trên Cloudflare Workers (~339 KiB gzip) với Cache SWR và chống cache stampede.',
    'home.feat2Title': 'Chuẩn hóa OpenAPI 3.1 & Zod',
    'home.feat2Desc': 'Toàn bộ tham số và phản hồi được kiểm định bằng Zod, tự động xuất /openapi.json cho Postman, Bruno, Insomnia và AI Agent.',
    'home.feat3Title': 'Adaptive Cron theo Nghị định 80',
    'home.feat3Desc': 'Tự động tăng tần suất cào mỗi 15 phút vào chiều Thứ 5 (14:00–17:00 giờ Việt Nam UTC+7) và lưu lịch sử 90 ngày không trùng lặp.',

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

    // History
    'history.title': 'Lịch sử & Thống kê giá xăng dầu',
    'history.lead': 'Tra cứu dữ liệu lịch sử lưu trong Cloudflare D1 / SQLite (tự động lưu giữ 90 ngày gần nhất). Có thể lọc theo nhiên liệu, nguồn phân phối và khoảng ngày.',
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
    'docs.title': 'Tài liệu REST API & CLI',
    'docs.lead': 'Hướng dẫn tích hợp đầy đủ cho VietFuel API v2.0. Tất cả route công khai /api/v1/* đều giữ tương thích ngược tại /api/*.',
    'docs.tocTitle': 'Mục lục tài liệu',

    // CLI Docs
    'cli.title': 'Tài liệu Terminal CLI',
    'cli.lead': 'Tra cứu giá xăng dầu Việt Nam từ 12 đầu mối & 63 tỉnh thành cũ (34 sau sáp nhập) ngay trên dòng lệnh. Hỗ trợ menu tương tác tiếng Việt/Anh, bảng Unicode tự co giãn và cờ --json cho script.',
    'cli.demoTitle': 'Xem trước kết quả thực tế của từng lệnh CLI',
    'cli.demoSub': 'Chọn menu tương tác hoặc bất kỳ lệnh nào bên trái để xem đúng cấu trúc bảng Unicode và phản hồi thực tế khi chạy trong terminal.',
    'cli.refTitle': 'Danh mục lệnh & tùy chọn đầy đủ',
    'cli.refSub': 'Tất cả lệnh con, cờ toàn cục và biến môi trường được hỗ trợ trong cli/index.ts.',

    // Playground
    'pg.title': 'API Playground tương tác',
    'pg.lead': 'Gửi request trực tiếp đến hệ thống, kiểm tra status code, thời gian phản hồi, header X-Cache và sao chép lệnh cURL tương ứng.',
    'pg.presets': 'Endpoint mẫu',
    'pg.send': 'Gửi request',
    'pg.copyJson': 'Sao chép JSON',
    'pg.copyCurl': 'Sao chép cURL',
    'pg.tokenLabel': 'Admin Bearer Token (chỉ cần cho POST /admin/* hoặc ?refresh=1)',
    'pg.tokenPh': 'Để trống với các endpoint công khai…',

    // Legal
    'legal.title': 'Miễn trừ trách nhiệm, Điều khoản & Quyền riêng tư',
    'legal.lead': 'Thông tin minh bạch về nguồn gốc dữ liệu, phạm vi sử dụng và quyền riêng tư của dự án cộng đồng VietFuel API.',
  },
  en: {
    'nav.home': 'Home',
    'nav.live': 'Live Prices',
    'nav.history': 'Price History',
    'nav.docs': 'API Docs',
    'nav.cli': 'CLI',
    'nav.playground': 'Playground',
    'nav.legal': 'Legal',
    'nav.skip': 'Skip to main content',
    'title.home': "VietFuel API — Vietnam Fuel Price API",
    'title.live': "Live Prices — VietFuel API",
    'title.history': "Price History — VietFuel API",
    'title.docs': "API Documentation — VietFuel API",
    'title.cli': "Terminal CLI — VietFuel API",
    'title.playground': "API Playground — VietFuel API",
    'title.legal': "Legal — VietFuel API",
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
    'footer.about': 'Independent open-source REST API aggregating retail fuel prices in Vietnam from 12 public distributor websites and 63 provinces. Provided strictly for reference; not affiliated with any company or government agency.',
    'footer.explore': 'Explore',
    'footer.resources': 'Resources & Legal',
    'footer.openapi': 'OpenAPI 3.1 Spec (JSON)',
    'footer.health': 'System Health (JSON)',
    'footer.github': 'GitHub Repository',
    'footer.legal': 'Disclaimer, Terms & Privacy',
    'footer.license': 'Released under the MIT License • Every displayed price links directly to its public source.',

    // Home
    'home.title': 'Fast, lightweight Vietnam fuel price API with verifiable sources.',
    'home.lead': 'Real-time retail prices aggregated from 12 distributors and 63 provinces (Region 1 & Region 2) with OpenAPI 3.1. Zero auth required — inspect on the Web or query straight from your Terminal.',
    'home.ctaLive': 'Open live prices',
    'home.ctaDocs': 'Read API docs',
    'home.ctaOpenapi': 'Open OpenAPI 3.1',
    'home.quickTitle': 'Current Petrolimex benchmark',
    'home.quickSub': 'Primary market benchmark — click the source hyperlink to verify directly on Petrolimex.',
    'home.quickMore': 'Compare all 12 sources →',
    'home.metricDate': 'Effective date',
    'home.metricSources': 'Active sources',
    'home.metricProvinces': 'Provinces & Cities',
    'home.metricProvincesNote': '(34 post-merger)',
    'home.metricTtl': 'Cache TTL left',
    'home.devTitle': 'Use your preferred workflow: Web, HTTP, or Terminal CLI',
    'home.devSub': 'Clean JSON responses with CORS enabled plus a built-in CLI dashboard for terminal-first developers.',
    'home.sourcesTitle': '12 Data Sources & Direct Verification Links',
    'home.sourcesSub': 'Click any distributor link below to open its official website and cross-check displayed prices.',
    'home.archTitle': 'v2.0 Architecture — Fast, Lean & Reliable',
    'home.feat1Title': 'Pure HTTP & Edge Cache',
    'home.feat1Desc': 'Zero headless browsers. Runs natively on Cloudflare Workers (~339 KiB gzip) with SWR caching and stampede protection.',
    'home.feat2Title': 'OpenAPI 3.1 & Zod Validation',
    'home.feat2Desc': 'Every route parameter and response is validated with Zod, auto-generating /openapi.json for Postman, Bruno, and AI agents.',
    'home.feat3Title': 'Decree 80 Adaptive Cron',
    'home.feat3Desc': 'Polls every 15 minutes during Thursday price adjustments (14:00–17:00 ICT / UTC+7) and retains deduplicated 90-day history.',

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

    // History
    'history.title': 'Fuel Price History & Analytics',
    'history.lead': 'Query recorded snapshots persisted in Cloudflare D1 / SQLite (auto-pruned after 90 days). Filter by fuel, distributor, and date range.',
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
    'docs.title': 'REST API & CLI Documentation',
    'docs.lead': 'Complete integration guide for VietFuel API v2.0. All public /api/v1/* endpoints remain backward-compatible under /api/*.',
    'docs.tocTitle': 'On this page',

    // CLI Docs
    'cli.title': 'Terminal CLI Documentation',
    'cli.lead': 'Query Vietnam retail fuel prices across 12 distributors & 63 legacy provinces (34 post-merger) straight from your terminal. Ships with a bilingual interactive menu, responsive Unicode tables, and --json output.',
    'cli.demoTitle': 'Real CLI Output Preview',
    'cli.demoSub': 'Pick the interactive menu or any subcommand on the left to inspect the exact Unicode table layout and output produced in your terminal.',
    'cli.refTitle': 'Complete Commands & Flags Reference',
    'cli.refSub': 'All subcommands, global flags, and environment variables supported by cli/index.ts.',

    // Playground
    'pg.title': 'Interactive API Playground',
    'pg.lead': 'Send live requests against this deployment, inspect HTTP status, latency, X-Cache headers, and copy generated cURL commands.',
    'pg.presets': 'Quick presets',
    'pg.send': 'Send request',
    'pg.copyJson': 'Copy JSON',
    'pg.copyCurl': 'Copy cURL',
    'pg.tokenLabel': 'Admin Bearer Token (only needed for POST /admin/* or ?refresh=1)',
    'pg.tokenPh': 'Leave blank for public endpoints…',

    // Legal
    'legal.title': 'Disclaimer, Terms of Use & Privacy Policy',
    'legal.lead': 'Transparency around public data sources, usage terms, and zero-tracking privacy for the VietFuel API community project.',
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
    { id: 'history', href: '/history', key: 'nav.history' },
    { id: 'docs', href: '/docs', key: 'nav.docs' },
    { id: 'cli', href: '/cli', key: 'nav.cli' },
    { id: 'playground', href: '/playground', key: 'nav.playground' },
    { id: 'legal', href: '/legal', key: 'nav.legal' },
  ];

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
                `<a href="${item.href}" data-i18n="${item.key}"${item.id === activePage ? ' aria-current="page"' : ''}></a>`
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
                `<a href="${item.href}" data-i18n="${item.key}"${item.id === activePage ? ' aria-current="page"' : ''}></a>`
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
          </div>
          <div>
            <h4 data-i18n="footer.explore"></h4>
            <ul class="footer-list">
              <li><a href="/live" data-i18n="nav.live"></a></li>
              <li><a href="/history" data-i18n="nav.history"></a></li>
              <li><a href="/docs" data-i18n="nav.docs"></a></li>
              <li><a href="/cli" data-i18n="nav.cli"></a></li>
              <li><a href="/playground" data-i18n="nav.playground"></a></li>
            </ul>
          </div>
          <div>
            <h4 data-i18n="footer.resources"></h4>
            <ul class="footer-list">
              <li><a href="/openapi.json" target="_blank" rel="noopener noreferrer" data-i18n="footer.openapi"></a></li>
              <li><a href="/api/v1/health" target="_blank" rel="noopener noreferrer" data-i18n="footer.health"></a></li>
              <li><a href="https://github.com/TranQui004/vietfuel-api" target="_blank" rel="noopener noreferrer" data-i18n="footer.github"></a></li>
              <li><a href="/legal" data-i18n="footer.legal"></a></li>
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
