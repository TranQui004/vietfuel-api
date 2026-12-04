'use strict';

import { mountApiOrbit } from './orbit.js';
import {
  SOURCE_DIRECTORY,
  copyText,
  escapeHtml,
  formatTime,
  formatVnd,
  getLang,
  initShell,
  onLangChange,
  sourceLinkHtml,
  t,
} from './core.js';

const ORIGIN = window.location.origin;

/** Code samples with comments in the active language (code itself is identical). */
function getSnippets() {
  const en = getLang() === 'en';
  return {
    curl: `# ${en ? 'Aggregated prices from 11 sources (VND/litre)' : 'Giá tổng hợp từ 11 nguồn (VNĐ/lít)'}
curl -s ${ORIGIN}/api/v1/fuel-prices | jq '.data[] | {name, region1, region2}'

# ${en ? 'Prices for Hanoi only' : 'Tra cứu riêng tỉnh Hà Nội'}
curl -s ${ORIGIN}/api/v1/fuel-prices/province/ha-noi`,
    cli: `# ${en ? 'Interactive terminal dashboard (auto-detects :8787 / :3000 / production)' : 'Chạy Terminal Dashboard tương tác (tự nhận diện :8787 / :3000 / production)'}
npm run cli

# ${en ? 'Or run one-shot commands without a browser' : 'Hoặc chạy lệnh nhanh không cần mở trình duyệt'}
npm run cli -- prices
npm run cli -- province ha-noi
npm run cli -- source petrolimex --json${en ? '\nnpm run cli -- prices --lang en   # English output' : ''}`,
    js: `const res = await fetch('${ORIGIN}/api/v1/fuel-prices');
const { meta, data } = await res.json();

console.log('${en ? 'Effective date' : 'Kỳ điều chỉnh'}:', meta.priceDateDisplay);
console.table(data.map(({ name, region1, region2 }) => ({ name, region1, region2 })));`,
    python: `import requests

r = requests.get("${ORIGIN}/api/v1/fuel-prices", timeout=10)
payload = r.json()
for item in payload["data"]:
    print(f"{item['name']}: ${en ? 'Region 1' : 'Vùng 1'} = {item['region1']}, ${en ? 'Region 2' : 'Vùng 2'} = {item['region2']}")`,
  };
}

let activeTab = 'curl';
let latestSources = [];
let latestHealth = null;
let latestPlx = null;

function renderCodeTab() {
  const codeEl = document.getElementById('home-code-output');
  if (codeEl) codeEl.textContent = (getSnippets()[activeTab] || getSnippets().curl);
  document.querySelectorAll('.code-tab').forEach((btn) => {
    btn.setAttribute('aria-selected', String(btn.getAttribute('data-tab') === activeTab));
  });
}

function renderStatus() {
  const pill = document.getElementById('home-status-pill');
  const text = document.getElementById('home-status-text');
  if (!pill || !text || !latestHealth) return;
  const healthy = latestHealth.status === 'healthy';
  pill.classList.toggle('is-healthy', healthy);
  pill.classList.toggle('is-degraded', !healthy);
  text.textContent = healthy ? t('common.statusHealthy') : t('common.statusDegraded');
}

function renderQuickTable() {
  const tbody = document.getElementById('home-quick-tbody');
  const linkEl = document.getElementById('quick-source-link');
  const dateEl = document.getElementById('home-quick-date');
  if (linkEl) linkEl.innerHTML = sourceLinkHtml('petrolimex', 'petrolimex.com.vn');

  if (!tbody || !latestPlx) return;
  const { meta, data } = latestPlx;
  tbody.innerHTML = (data || [])
    .slice(0, 6)
    .map(
      (item) => `<tr>
        <td><strong>${escapeHtml(item.name)}</strong></td>
        <td class="num">${formatVnd(item.region1)}</td>
        <td class="num">${formatVnd(item.region2)}</td>
      </tr>`
    )
    .join('');

  const dateLabel = meta.priceDateDisplay || meta.priceDate || 'N/A';
  if (dateEl) {
    dateEl.textContent = `${t('common.date')}: ${dateLabel}`;
  }
  const mDate = document.getElementById('m-date');
  const mTtl = document.getElementById('m-ttl');
  if (mDate) mDate.textContent = dateLabel;
  if (mTtl) {
    mTtl.textContent =
      typeof meta.cacheTtlRemainingSeconds === 'number' ? `${meta.cacheTtlRemainingSeconds}s` : '—';
  }
}

function renderSourcesGrid() {
  const grid = document.getElementById('home-sources-grid');
  if (!grid) return;

  const list =
    latestSources.length > 0
      ? latestSources
      : Object.values(SOURCE_DIRECTORY).map((s) => ({ ...s, populated: false, scrapedAt: null }));

  const populatedCount = list.filter((s) => s.populated).length;
  const mSources = document.getElementById('m-sources');
  if (mSources) mSources.textContent = `${populatedCount}/${list.length}`;

  const lang = getLang();
  grid.innerHTML = list
    .map((src) => {
      const badgeClass = src.populated ? 'badge-ok' : 'badge-warn';
      const badgeLabel = src.populated
        ? lang === 'en'
          ? 'Cached'
          : 'Sẵn sàng'
        : lang === 'en'
          ? 'On-demand'
          : 'Tải khi gọi';

      return `<article class="card-sm source-card">
        <div class="source-card-top">
          <strong>${sourceLinkHtml(src.id, src.label)}</strong>
          <span class="badge ${badgeClass}">${badgeLabel}</span>
        </div>
        <div class="source-card-meta">
          <span><code>${escapeHtml(src.id)}</code></span>
          <span class="tabular">${src.scrapedAt ? formatTime(src.scrapedAt) : '—'}</span>
        </div>
        <div class="source-card-meta">
          <a href="/live?source=${encodeURIComponent(src.id)}">${lang === 'en' ? 'Inspect prices' : 'Xem bảng giá'}</a>
          <a href="/api/v1/fuel-prices/${encodeURIComponent(src.id)}" target="_blank" rel="noopener noreferrer">JSON</a>
        </div>
      </article>`;
    })
    .join('');
}

async function loadHomeData() {
  try {
    const [healthRes, sourcesRes, plxRes] = await Promise.all([
      fetch('/api/v1/health'),
      fetch('/api/v1/sources'),
      fetch('/api/v1/fuel-prices/petrolimex'),
    ]);

    if (healthRes.ok) {
      latestHealth = await healthRes.json();
      renderStatus();
    }
    if (sourcesRes.ok) {
      const srcJson = await sourcesRes.json();
      latestSources = srcJson.data || [];
      renderSourcesGrid();
    }
    if (plxRes.ok) {
      latestPlx = await plxRes.json();
      renderQuickTable();
    }
  } catch {
    const text = document.getElementById('home-status-text');
    if (text) text.textContent = t('common.statusError');
  }
}

document.addEventListener('DOMContentLoaded', () => {
  initShell('home');
  mountApiOrbit(document.getElementById('api-orbit-mount'));
  renderCodeTab();

  document.querySelectorAll('.code-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeTab = btn.getAttribute('data-tab') || 'curl';
      renderCodeTab();
    });
  });

  document.getElementById('home-copy-code')?.addEventListener('click', () => {
    copyText((getSnippets()[activeTab] || getSnippets().curl));
  });

  onLangChange(() => {
    renderCodeTab();
    renderStatus();
    renderQuickTable();
    renderSourcesGrid();
  });

  loadHomeData();
});
