'use strict';

import { initMobileTocToggle, mountRailToc, renderCodeBlock, renderJsonBlock } from '../ui/index.js';
import { CLI_REAL_SAMPLES } from './cli-samples.js';
import { copyText, escapeHtml, getLang, initShell, onLangChange } from './core.js';

let teardownCliToc = null;

function getCliSections() {
  const en = getLang() === 'en';
  const langKey = en ? 'en' : 'vi';

  return [
    {
      id: 'cli-menu',
      title: en ? 'Interactive Menu' : 'Menu tương tác (0–7)',
      desc: en
        ? 'Run with no arguments to open the interactive menu. Press 1–7 to explore live prices, searchable pickers, history, health, or admin actions.'
        : 'Chạy không kèm tham số để mở menu tương tác. Nhập số 1–7 để xem giá, tìm nhanh đầu mối/tỉnh thành, xem lịch sử hoặc quản trị.',
      cmd: en ? 'npm run cli -- --lang en' : 'npm run cli',
      windowTitle: en ? 'npm run cli -- --lang en' : 'npm run cli',
      ansi: CLI_REAL_SAMPLES.menu[langKey],
    },
    {
      id: 'cli-help',
      title: en ? 'Help & Options (--help)' : 'Trợ giúp & Cờ lệnh (--help)',
      desc: en
        ? 'Displays all subcommands, flags, and environment variables directly in the terminal.'
        : 'Hiển thị đầy đủ danh sách lệnh con, cờ tùy chọn và biến môi trường ngay trên terminal.',
      cmd: en ? 'npm run cli -- --help --lang en' : 'npm run cli -- --help',
      windowTitle: 'npm run cli -- --help',
      ansi: CLI_REAL_SAMPLES.help[langKey],
    },
    {
      id: 'cli-prices',
      title: en ? '1. Aggregated Retail Prices (12 Sources)' : '1. Giá tổng hợp (12 nguồn)',
      desc: en
        ? 'Real output comparing all active distributors, automatically chunked into clean rounded Unicode tables that fit your terminal width.'
        : 'Kết quả thực tế so sánh tất cả đầu mối đang hoạt động, tự động chia nhóm bảng Unicode bo góc vừa khít độ rộng terminal.',
      cmd: en ? 'npm run cli -- prices --lang en' : 'npm run cli -- prices',
      windowTitle: 'npm run cli -- prices',
      ansi: CLI_REAL_SAMPLES.prices[langKey],
    },
    {
      id: 'cli-source',
      title: en ? '2. Single Distributor Prices' : '2. Giá theo 1 đầu mối',
      desc: en
        ? 'Inspect full Region 1 / Region 2 / Flat prices and official verification URL for a single distributor.'
        : 'Xem chi tiết giá Vùng 1 / Vùng 2 / Đồng giá cùng URL gốc đối chiếu của một đầu mối cụ thể.',
      cmd: en ? 'npm run cli -- source petrolimex --lang en' : 'npm run cli -- source petrolimex',
      windowTitle: 'npm run cli -- source petrolimex',
      ansi: CLI_REAL_SAMPLES.source[langKey],
    },
    {
      id: 'cli-province',
      title: en ? '3. Province Retail Prices' : '3. Tra cứu giá theo tỉnh thành',
      desc: en
        ? 'Real output for any of the 63 legacy Vietnamese provinces (34 post-merger administrative units, matching official tariff lists).'
        : 'Kết quả thực tế khi tra cứu bất kỳ tỉnh nào trong danh sách 63 tỉnh thành cũ (34 tỉnh/thành sau sáp nhập, đúng bảng phân vùng ngành xăng dầu).',
      cmd: en ? 'npm run cli -- province ha-noi --lang en' : 'npm run cli -- province ha-noi',
      windowTitle: 'npm run cli -- province ha-noi',
      ansi: CLI_REAL_SAMPLES.province[langKey],
    },
    {
      id: 'cli-provinces',
      title: en ? '4. List & Filter 63 Provinces' : '4. Danh sách & lọc 63 tỉnh thành',
      desc: en
        ? 'Filter provinces by pricing zone (--region 1|2) or name/slug substring (--q).'
        : 'Lọc danh sách tỉnh theo phân vùng (--region 1|2) hoặc chuỗi tên/slug (--q).',
      cmd: en
        ? 'npm run cli -- provinces --region 2 --q lao --lang en'
        : 'npm run cli -- provinces --region 2 --q lao',
      windowTitle: 'npm run cli -- provinces --region 2 --q lao',
      ansi: CLI_REAL_SAMPLES.provinces[langKey],
    },
    {
      id: 'cli-history',
      title: en ? '5. Price History (90 Days)' : '5. Lịch sử giá (90 ngày)',
      desc: en
        ? 'Query persisted Cloudflare D1 / SQLite snapshots filtered by fuel name, source, date range, and row limit.'
        : 'Truy vấn các bản ghi lịch sử lưu trong Cloudflare D1 / SQLite theo tên nhiên liệu, nguồn, khoảng ngày và số dòng.',
      cmd: en
        ? 'npm run cli -- history --fuel "RON 95" --limit 5 --lang en'
        : 'npm run cli -- history --fuel "RON 95" --limit 5',
      windowTitle: 'npm run cli -- history --fuel "RON 95" --limit 5',
      ansi: CLI_REAL_SAMPLES.history[langKey],
    },
    {
      id: 'cli-health',
      title: en ? '6. System Health & Cache TTL' : '6. Trạng thái hệ thống & Cache TTL',
      desc: en
        ? 'Real output inspecting overall status, KV/D1 storage backends, and remaining TTL across all 12 distributors.'
        : 'Kết quả thực tế kiểm tra trạng thái hệ thống, storage KV/D1 đang dùng và thời gian cache còn lại của 12 nguồn.',
      cmd: en ? 'npm run cli -- health --lang en' : 'npm run cli -- health',
      windowTitle: 'npm run cli -- health',
      ansi: CLI_REAL_SAMPLES.health[langKey],
    },
    {
      id: 'cli-scrape',
      title: en ? '7. Admin Scrape (Live Refresh)' : '7. Quản trị Admin — Cào mới ngay',
      desc: en
        ? 'Real output triggering an on-demand scrape for luatvietnam (no token needed in local Wrangler dev; pass --token in production).'
        : 'Kết quả thực tế khi kích hoạt cào mới ngay cho nguồn luatvietnam (mở sẵn trên Wrangler local; cần --token ở production).',
      cmd: en ? 'npm run cli -- scrape luatvietnam --lang en' : 'npm run cli -- scrape luatvietnam',
      windowTitle: 'npm run cli -- scrape luatvietnam',
      ansi: CLI_REAL_SAMPLES.scrape[langKey],
    },
    {
      id: 'cli-json',
      title: en ? 'JSON Pipe Output (--json)' : 'Xuất JSON cho Script (--json)',
      desc: en
        ? 'Real JSON payload printed directly to stdout for piping into jq, CI pipelines, or AI agents.'
        : 'Dữ liệu JSON thực tế xuất thẳng ra stdout để kết hợp với jq, CI/CD hoặc AI Agent.',
      cmd: 'npm run cli -- prices --json',
      windowTitle: 'npm run cli -- prices --json',
      jsonPayload: CLI_REAL_SAMPLES.json,
    },
  ];
}

function renderCliPage() {
  const en = getLang() === 'en';
  const qsMount = document.getElementById('cli-quickstart');
  if (qsMount) {
    renderCodeBlock(
      qsMount,
      `# ${en ? 'Install globally via npm (zero dependencies, Node >= 18)' : 'Cài đặt toàn cục qua npm (0 dependency, Node >= 18)'}
npm install -g vietfuel

# ${en ? 'Or run directly without installing' : 'Hoặc chạy ngay không cần cài đặt'}
npx vietfuel prices

# ${en ? 'Launch interactive menu (Vietnamese default, add --lang en for English)' : 'Mở menu tương tác (mặc định tiếng Việt, thêm --lang en cho tiếng Anh)'}
vietfuel${en ? ' --lang en' : ''}

# ${en ? 'One-shot command with raw JSON output' : 'Chạy lệnh nhanh xuất JSON thô'}
vietfuel prices --json`,
      { lang: 'cli', title: en ? 'Install & Quick Start' : 'Cài đặt & Bắt đầu nhanh' }
    );
  }

  const sections = getCliSections();
  const stackEl = document.getElementById('cli-sections-mount');
  const tocEl = document.getElementById('cli-toc-list');

  const rawMdPath = en ? '/cli.en.md' : '/cli.md';
  const rawMdLink = document.getElementById('cli-raw-md');
  const rawMdPathEl = document.getElementById('cli-raw-path');
  if (rawMdLink) rawMdLink.setAttribute('href', rawMdPath);
  if (rawMdPathEl) rawMdPathEl.textContent = rawMdPath;

  if (!stackEl) return;
  stackEl.innerHTML = sections
    .map(
      (s) => `<section class="cli-section panel" id="${escapeHtml(s.id)}">
        <div class="cli-section-head">
          <h2>${escapeHtml(s.title)}</h2>
          <p class="section-desc">${escapeHtml(s.desc)}</p>
        </div>
        <div data-cli-cmd="${escapeHtml(s.id)}"></div>
        <div data-cli-out="${escapeHtml(s.id)}"></div>
      </section>`
    )
    .join('');

  for (const s of sections) {
    const cmdMount = stackEl.querySelector(`[data-cli-cmd="${s.id}"]`);
    const outMount = stackEl.querySelector(`[data-cli-out="${s.id}"]`);
    if (cmdMount) {
      renderCodeBlock(cmdMount, s.cmd, { lang: 'cli' });
    }
    if (outMount) {
      if (s.jsonPayload) {
        renderJsonBlock(outMount, s.jsonPayload, { label: 'stdout (JSON)' });
      } else {
        outMount.innerHTML = `
          <div class="cli-window">
            <div class="cli-window-bar">
              <span class="cli-dots" aria-hidden="true">
                <span class="cli-dot is-r"></span>
                <span class="cli-dot is-y"></span>
                <span class="cli-dot is-g"></span>
              </span>
              <span class="cli-window-title">${escapeHtml(s.windowTitle)}</span>
              <span class="cli-live-tag">${en ? 'Real output' : 'Kết quả thực tế'}</span>
            </div>
            <pre class="cli-output">${s.ansi}</pre>
          </div>
        `;
      }
    }
  }

  if (tocEl) {
    if (teardownCliToc) teardownCliToc();
    const tocItems = [
      ...sections.map((s) => ({ id: s.id, text: s.title, depth: 0 })),
      { id: 'cli-ref', text: en ? 'Commands & Flags' : 'Danh mục lệnh & cờ', depth: 0 },
      { id: 'cli-env', text: en ? 'Environment Variables' : 'Biến môi trường', depth: 0 },
    ];
    teardownCliToc = mountRailToc(tocEl, tocItems, {
      sidebarEl: document.getElementById('cli-sidebar'),
      toggleBtn: document.getElementById('cli-toc-toggle'),
      currentLabelEl: document.getElementById('cli-toc-current'),
    });
  }
}

function initCliOpenMenu() {
  const wrap = document.getElementById('cli-open-menu');
  const trigger = document.getElementById('cli-open-trigger');
  const popover = document.getElementById('cli-open-list');
  if (!wrap || !trigger || !popover) return;

  const setOpen = (open) => {
    wrap.classList.toggle('is-open', open);
    trigger.setAttribute('aria-expanded', String(open));
    popover.hidden = !open;
  };
  trigger.addEventListener('click', (e) => {
    e.stopPropagation();
    setOpen(popover.hidden);
  });
  popover.addEventListener('click', () => setOpen(false));
  document.addEventListener('click', (e) => {
    if (!wrap.contains(e.target)) setOpen(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !popover.hidden) {
      setOpen(false);
      trigger.focus();
    }
  });
}

document.addEventListener('DOMContentLoaded', () => {
  initShell('cli');
  initMobileTocToggle(document.getElementById('cli-sidebar'), document.getElementById('cli-toc-toggle'));
  initCliOpenMenu();

  document.getElementById('cli-copy-md')?.addEventListener('click', async () => {
    const path = getLang() === 'en' ? '/cli.en.md' : '/cli.md';
    try {
      const res = await fetch(path, { headers: { Accept: 'text/markdown, text/plain' } });
      if (res.ok) copyText(await res.text());
    } catch {
      // ignore network error
    }
  });

  renderCliPage();
  onLangChange(renderCliPage);
});
