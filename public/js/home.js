'use strict';

import { renderTabbedCodeBlock } from './components.js';
import { mountApiOrbit } from './orbit.js';
import {
  SOURCE_DIRECTORY,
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

/** Code samples with comments in the active language (code itself is verified across Windows/macOS/Linux). */
function getSnippets() {
  const en = getLang() === 'en';
  return {
    cli: `# ${en ? 'Install globally via npm (0 dependencies, Node >= 18)' : 'Cài đặt toàn cục qua npm (0 dependency, Node >= 18)'}
npm install -g vietfuel

# ${en ? 'Open interactive menu or query directly from terminal' : 'Mở menu tương tác hoặc tra cứu nhanh trên terminal'}
vietfuel${en ? ' --lang en' : ''}
vietfuel prices
vietfuel province ha-noi
vietfuel stations --fuel do-0001s-v --province ho-chi-minh

# ${en ? 'Or run directly without installing' : 'Hoặc chạy ngay không cần cài đặt'}
npx vietfuel prices --zone 1`,
    powershell: `# ${en ? 'Windows PowerShell — native JSON parsing (no jq needed!)' : 'Windows PowerShell — đọc JSON trực tiếp (không cần cài jq!)'}
(Invoke-RestMethod "${ORIGIN}/api/v1/fuel-prices").data | Format-Table name, region1, region2

# ${en ? 'Prices for Hanoi (or use curl.exe instead of curl in PowerShell)' : 'Tra cứu tỉnh Hà Nội (trong PowerShell nhớ dùng curl.exe thay vì curl)'}
(Invoke-RestMethod "${ORIGIN}/api/v1/fuel-prices/province/ha-noi").data | Format-Table name, region1
curl.exe -s "${ORIGIN}/api/v1/fuel-prices/province/ha-noi"`,
    curl: `# ${en ? 'macOS / Linux / Git Bash / Windows CMD (PowerShell: use curl.exe)' : 'macOS / Linux / Git Bash / Windows CMD (PowerShell: dùng curl.exe)'}
curl -s "${ORIGIN}/api/v1/fuel-prices"

# ${en ? 'Prices for Hanoi only' : 'Tra cứu riêng tỉnh Hà Nội'}
curl -s "${ORIGIN}/api/v1/fuel-prices/province/ha-noi"

# ${en ? 'Optional: pretty-print if jq is installed' : 'Tùy chọn: lọc gọn nếu máy đã cài jq'}
curl -s "${ORIGIN}/api/v1/fuel-prices" | jq '.data[] | {name, region1, region2}'`,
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

let activeTab = 'cli';
let latestSources = [];
let latestHealth = null;
let latestPlx = null;

function renderCodeTab() {
  const mount = document.getElementById('home-code-mount');
  if (!mount) return;
  const snippets = getSnippets();
  const tabs = [
    { id: 'cli', label: 'CLI (npm)', lang: 'cli', code: snippets.cli },
    { id: 'powershell', label: 'PowerShell', lang: 'powershell', code: snippets.powershell },
    { id: 'curl', label: 'cURL (Bash/CMD)', lang: 'curl', code: snippets.curl },
    { id: 'js', label: 'JavaScript', lang: 'js', code: snippets.js },
    { id: 'python', label: 'Python', lang: 'python', code: snippets.python },
  ];
  renderTabbedCodeBlock(mount, tabs, activeTab, (nextId) => {
    activeTab = nextId;
    renderCodeTab();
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

function fuelTone(name) {
  const n = String(name || '').toLowerCase();
  if (n.includes('95')) return 'ron95';
  if (n.includes('92')) return 'ron92';
  if (n.includes('do') || n.includes('diesel')) return 'diesel';
  return 'kero';
}

function renderQuickTable() {
  const host = document.getElementById('home-quick-chart');
  const linkEl = document.getElementById('quick-source-link');
  const dateEl = document.getElementById('home-quick-date');
  if (linkEl) linkEl.innerHTML = sourceLinkHtml('petrolimex', 'petrolimex.com.vn');

  if (!host || !latestPlx) return;
  const { meta, data } = latestPlx;
  const items = (data || []).filter((i) => typeof (i.region1 ?? i.price) === 'number').slice(0, 6);
  const lang = getLang();

  if (items.length === 0) {
    host.innerHTML = `<p class="empty-cell">${escapeHtml(lang === 'en' ? 'No price data yet.' : 'Chưa có dữ liệu giá.')}</p>`;
    return;
  }

  const vals = items.flatMap((i) => [i.region1, i.region2, i.price].filter((v) => typeof v === 'number' && v > 0));
  const minVal = Math.min(...vals);
  const maxVal = Math.max(...vals);
  const floor = Math.max(0, Math.floor((minVal * 0.88) / 1000) * 1000);
  const ceil = Math.ceil((maxVal * 1.02) / 1000) * 1000;
  const span = Math.max(1000, ceil - floor);
  const pct = (v) => Math.max(8, Math.min(100, ((v - floor) / span) * 100));

  host.innerHTML = `
    <div class="hfc-legend">
      <span class="hfc-leg-item"><i class="hfc-swatch is-v1"></i>V1</span>
      <span class="hfc-leg-item"><i class="hfc-swatch is-v2"></i>V2</span>
      <span class="hfc-leg-unit">${escapeHtml(t('common.unit'))}</span>
    </div>
    <div class="hfc-list">
      ${items
        .map((item) => {
          const v1 = item.region1 ?? item.price;
          const v2 = item.region2;
          const tone = fuelTone(item.name);
          const p1 = pct(v1);
          const p2 = typeof v2 === 'number' ? pct(v2) : p1;
          return `<div class="hfc-row" data-tone="${tone}">
            <span class="hfc-name"><i class="hfc-dot"></i><span>${escapeHtml(item.name)}</span></span>
            <div class="hfc-track" aria-hidden="true">
              ${typeof v2 === 'number' ? `<div class="hfc-fill is-v2" style="width:${p2.toFixed(1)}%"></div>` : ''}
              <div class="hfc-fill is-v1" style="width:${p1.toFixed(1)}%"></div>
            </div>
            <span class="hfc-prices tabular">
              <strong>${formatVnd(v1)}</strong>${typeof v2 === 'number' ? `<span class="hfc-v2">/${formatVnd(v2)}</span>` : ''}
            </span>
          </div>`;
        })
        .join('')}
    </div>
  `;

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

  onLangChange(() => {
    renderCodeTab();
    renderStatus();
    renderQuickTable();
    renderSourcesGrid();
  });

  loadHomeData();
});
