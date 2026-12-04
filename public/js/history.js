'use strict';

import { createCombobox, enhanceSearchBox } from './components.js';
import {
  SOURCE_DIRECTORY,
  escapeHtml,
  formatVnd,
  getLang,
  initShell,
  onLangChange,
  renderGroupedBarChart,
  sourceLinkHtml,
  t,
} from './core.js';

const state = {
  rows: [],
  sortKey: 'priceDate',
  sortDir: 'desc',
  sourceFilter: '',
  sourceCombobox: null,
};

function buildSourceItems() {
  return [
    { value: '', label: t('history.filterSourceAll'), badge: 'ALL' },
    ...Object.values(SOURCE_DIRECTORY).map((src) => ({
      value: src.id,
      label: src.label,
      badge: src.shortCode,
    })),
  ];
}

function renderTableAndChart() {
  const tbody = document.getElementById('history-tbody');
  const chartEl = document.getElementById('history-chart');
  const summaryEl = document.getElementById('h-meta-summary');
  if (!tbody) return;
  const lang = getLang();

  const sorted = [...state.rows].sort((a, b) => {
    const va = a[state.sortKey] ?? '';
    const vb = b[state.sortKey] ?? '';
    const cmp =
      typeof va === 'number' && typeof vb === 'number'
        ? va - vb
        : String(va).localeCompare(String(vb), 'vi');
    return state.sortDir === 'asc' ? cmp : -cmp;
  });

  if (summaryEl) {
    summaryEl.textContent =
      lang === 'en'
        ? `Showing ${sorted.length} recorded snapshots. Click any distributor name to verify at its official site.`
        : `Đang hiển thị ${sorted.length} bản ghi lịch sử. Bấm vào tên nguồn để đối chiếu trên trang chính thức.`;
  }

  if (sorted.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5" class="empty-cell">${
      lang === 'en'
        ? 'No history records match the current filters. Try resetting filters or triggering a sync.'
        : 'Chưa có bản ghi lịch sử nào khớp bộ lọc. Hãy xóa bộ lọc hoặc truy cập /live để hệ thống tự đồng bộ dữ liệu đầu tiên.'
    }</td></tr>`;
    if (chartEl) {
      chartEl.innerHTML = `<p class="empty-cell">${lang === 'en' ? 'No chart data available.' : 'Chưa có dữ liệu biểu đồ.'}</p>`;
    }
    return;
  }

  tbody.innerHTML = sorted
    .map((r) => {
      const flatLabel = lang === 'en' ? 'Flat' : 'Đồng giá';
      const flatTitle =
        lang === 'en'
          ? 'Single nationwide price — this distributor does not publish Region 1 / Region 2'
          : '1 mức giá chung — đầu mối không công bố riêng Vùng 1 / Vùng 2';
      const r1Cell = r.isFlat
        ? `<span class="zone-row" title="${escapeHtml(flatTitle)}"><span class="zone-tag zone-tag-single">${flatLabel}</span><strong>${formatVnd(r.region1)}</strong></span>`
        : `<strong>${formatVnd(r.region1)}</strong>`;
      const r2Cell = r.isFlat ? '<span class="muted">—</span>' : formatVnd(r.region2);
      return `<tr>
        <td class="tabular">${escapeHtml(formatDay(r.priceDate))}</td>
        <td>${sourceLinkHtml(r.source)}</td>
        <td><strong>${escapeHtml(r.fuelName)}</strong></td>
        <td class="num">${r1Cell}</td>
        <td class="num">${r2Cell}</td>
      </tr>`;
    })
    .join('');

  // Chart: one bar pair per fuel from the newest zoned (V1 + V2) record, preferring Petrolimex.
  const zoned = state.rows.filter((r) => !r.isFlat && typeof r.region1 === 'number');
  const preferred = [...zoned].sort((a, b) => {
    const pa = a.source === 'petrolimex' ? 0 : 1;
    const pb = b.source === 'petrolimex' ? 0 : 1;
    if (pa !== pb) return pa - pb;
    return String(b.priceDate ?? '').localeCompare(String(a.priceDate ?? ''));
  });
  const latestByFuel = new Map();
  for (const row of preferred) {
    if (!latestByFuel.has(row.fuelName)) {
      latestByFuel.set(row.fuelName, { name: row.fuelName, region1: row.region1, region2: row.region2 });
    }
  }
  const chartItems = Array.from(latestByFuel.values());
  if (chartItems.length === 0 && chartEl) {
    chartEl.innerHTML = `<p class="empty-cell">${
      lang === 'en'
        ? 'The current filter only contains flat-price distributors, so there is no Region 1 / Region 2 split to chart.'
        : 'Bộ lọc hiện chỉ gồm đầu mối đồng giá nên không có chênh lệch Vùng 1 / Vùng 2 để vẽ biểu đồ.'
    }</p>`;
  } else {
    renderGroupedBarChart(chartEl, chartItems);
  }
}

function formatDay(iso) {
  if (!iso) return 'N/A';
  const [y, m, d] = String(iso).split('-');
  return y && m && d ? `${d}/${m}/${y}` : iso;
}

async function fetchHistory() {
  const tbody = document.getElementById('history-tbody');
  if (tbody) {
    tbody.innerHTML = `<tr><td colspan="5" class="empty-cell">${escapeHtml(t('common.loading'))}</td></tr>`;
  }

  const qs = new URLSearchParams();
  const fuel = document.getElementById('h-fuel')?.value?.trim();
  const source = state.sourceFilter;
  const from = document.getElementById('h-from')?.value?.trim();
  const to = document.getElementById('h-to')?.value?.trim();
  const limit = document.getElementById('h-limit')?.value || '100';

  if (fuel) qs.set('fuel', fuel);
  if (source) qs.set('source', source);
  if (from) qs.set('from', from);
  if (to) qs.set('to', to);
  qs.set('limit', limit);

  try {
    const res = await fetch(`/api/v1/history?${qs.toString()}`);
    const payload = await res.json();
    if (!res.ok || !payload.success) {
      throw new Error(payload?.error?.message || `HTTP ${res.status}`);
    }
    state.rows = payload.data || [];
    renderTableAndChart();
  } catch (err) {
    if (tbody) {
      tbody.innerHTML = `<tr><td colspan="5" class="empty-cell">${escapeHtml(err.message)}</td></tr>`;
    }
  }
}

document.addEventListener('DOMContentLoaded', () => {
  initShell('history');
  enhanceSearchBox(document.getElementById('h-fuel'), { shortcutKey: '/' });

  state.sourceCombobox = createCombobox(document.getElementById('h-source-combobox'), {
    items: buildSourceItems(),
    value: '',
    searchPlaceholder: () => (getLang() === 'en' ? 'Filter distributor…' : 'Tìm đầu mối…'),
    onChange: (val) => {
      state.sourceFilter = val;
      fetchHistory();
    },
  });

  document.getElementById('history-filter-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    fetchHistory();
  });

  document.getElementById('h-reset')?.addEventListener('click', () => {
    document.getElementById('h-fuel').value = '';
    state.sourceFilter = '';
    state.sourceCombobox?.setValue('', true);
    document.getElementById('h-from').value = '';
    document.getElementById('h-to').value = '';
    document.getElementById('h-limit').value = '100';
    fetchHistory();
  });

  document.querySelectorAll('.sort-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.getAttribute('data-sort');
      if (!key) return;
      if (state.sortKey === key) {
        state.sortDir = state.sortDir === 'asc' ? 'desc' : 'asc';
      } else {
        state.sortKey = key;
        state.sortDir = 'desc';
      }
      renderTableAndChart();
    });
  });

  onLangChange(() => {
    state.sourceCombobox?.setItems(buildSourceItems(), true);
    renderTableAndChart();
  });

  fetchHistory();
});
