'use strict';

import { createCombobox, enhanceSearchBox } from './components.js';
import {
  EXTERNAL_ICON_SVG,
  SOURCE_DIRECTORY,
  escapeHtml,
  formatTime,
  formatVnd,
  getLang,
  initShell,
  onLangChange,
  renderGroupedBarChart,
  sourceLinkHtml,
  t,
} from './core.js';

const state = {
  sources: [],
  provinces: [],
  selectedSource: 'aggregated',
  zoneMode: 'both', // 'both' | '1' | '2'
  selectedProvince: null,
  lastPayload: null,
  lastCacheHeader: '—',
  sourceCombobox: null,
  provRegionFilter: '',
  provRegionCombobox: null,
};

function buildProvRegionItems() {
  return [
    { value: '', label: t('live.zoneAll') },
    { value: '1', label: t('common.region1'), badge: 'V1' },
    { value: '2', label: t('common.region2'), badge: 'V2' },
  ];
}

function buildSourceComboboxItems() {
  return [
    { value: 'aggregated', label: t('live.viewAll'), badge: String(state.sources.length || 12) },
    ...state.sources.map((src) => ({
      value: src.id,
      label: src.label,
      badge: src.shortCode,
    })),
  ];
}

function renderZoneCell(match) {
  if (!match) return '<td class="num"><span class="muted">—</span></td>';

  const hasDual = typeof match.region1 === 'number' && typeof match.region2 === 'number';
  const single = match.price ?? match.region1 ?? match.region2;

  if (state.zoneMode === '1') {
    const val = match.region1 ?? match.price;
    return `<td class="num">${formatVnd(val)}</td>`;
  }

  if (state.zoneMode === '2') {
    if (typeof match.region2 === 'number') {
      return `<td class="num">${formatVnd(match.region2)}</td>`;
    }
    if (typeof match.price === 'number') {
      const flatLabel = getLang() === 'en' ? 'Flat' : 'Đồng giá';
      const flatTitle =
        getLang() === 'en'
          ? 'Single retail price — distributor does not split Region 1 / Region 2'
          : '1 mức giá chung — đầu mối không tách bảng giá Vùng 1 / Vùng 2';
      return `<td class="num"><span class="zone-row" title="${escapeHtml(flatTitle)}"><span class="zone-tag zone-tag-single">${flatLabel}</span><span>${formatVnd(match.price)}</span></span></td>`;
    }
    return '<td class="num"><span class="muted">—</span></td>';
  }

  // 'both': clearly show BOTH V1 & V2 for dual-zone distributors, clean uniform badge for single-price distributors
  if (hasDual) {
    return `<td class="num">
      <div class="zone-stack">
        <span class="zone-row"><span class="zone-tag zone-tag-1">V1</span><strong>${formatVnd(match.region1)}</strong></span>
        <span class="zone-row"><span class="zone-tag zone-tag-2">V2</span><span>${formatVnd(match.region2)}</span></span>
      </div>
    </td>`;
  }

  if (typeof single === 'number') {
    const flatLabel = getLang() === 'en' ? 'Flat' : 'Đồng giá';
    const flatTitle =
      getLang() === 'en'
        ? 'Single retail price — distributor does not split Region 1 / Region 2'
        : '1 mức giá chung — đầu mối không tách bảng giá Vùng 1 / Vùng 2';
    return `<td class="num">
      <div class="zone-stack">
        <span class="zone-row" title="${escapeHtml(flatTitle)}"><span class="zone-tag zone-tag-single">${flatLabel}</span><strong>${formatVnd(single)}</strong></span>
      </div>
    </td>`;
  }

  return '<td class="num"><span class="muted">—</span></td>';
}

function renderPricesView() {
  const thead = document.getElementById('live-thead');
  const tbody = document.getElementById('live-tbody');
  const sub = document.getElementById('live-table-sub');
  const footnote = document.getElementById('live-footnote');
  const chartEl = document.getElementById('live-chart');
  const zoneBar = document.getElementById('live-zone-mode');

  if (!state.lastPayload || !thead || !tbody) return;
  const { meta, data } = state.lastPayload;
  const lang = getLang();

  document.getElementById('live-date').textContent = meta.priceDateDisplay || meta.priceDate || 'N/A';
  document.getElementById('live-ttl').textContent =
    typeof meta.cacheTtlRemainingSeconds === 'number' ? `${meta.cacheTtlRemainingSeconds}s` : '—';
  document.getElementById('live-cache-badge').textContent = state.lastCacheHeader;
  if (typeof meta.sourceCount === 'number') {
    document.getElementById('live-sources-count').textContent = `${meta.sourceCount}/${state.sources.length || 12}`;
  }

  if (zoneBar) {
    // Keep the zone filter bar permanently visible so switching sources never shifts layout
    zoneBar.hidden = false;
    zoneBar.querySelectorAll('.segmented-btn').forEach((btn) => {
      btn.setAttribute('aria-selected', String(btn.getAttribute('data-zone') === state.zoneMode));
    });
  }

  if (state.selectedSource === 'aggregated') {
    const nonMirrorIds = state.sources.filter((s) => !s.isMirror).map((s) => s.id);
    const activeIds = Array.from(
      new Set((data || []).flatMap((item) => (item.sources || []).map((s) => s.source)))
    ).filter((id) => nonMirrorIds.length === 0 || nonMirrorIds.includes(id));

    if (sub) {
      sub.textContent =
        lang === 'en'
          ? 'Shows both Region 1 (V1) and Region 2 (V2) for dual-zone distributors, and Flat for single-price distributors. Click any distributor name to verify.'
          : 'Hiển thị đầy đủ cả Vùng 1 (V1) và Vùng 2 (V2) cho các đầu mối phân vùng, và nhãn Đồng giá cho đầu mối 1 giá. Bấm vào tên đầu mối để mở trang gốc đối chiếu.';
    }

    // No redundant leading generic Region 1 / Region 2 columns — every distributor shows its real V1/V2!
    thead.innerHTML = `<tr>
      <th scope="col">${escapeHtml(t('common.fuelProduct'))}</th>
      ${activeIds
        .map((id) => {
          const metaSrc = SOURCE_DIRECTORY[id];
          const label = metaSrc ? metaSrc.label : id;
          return `<th scope="col" class="num">${sourceLinkHtml(id, label)}</th>`;
        })
        .join('')}
    </tr>`;

    tbody.innerHTML = (data || [])
      .map((item) => {
        const cols = activeIds
          .map((srcId) => {
            const match = (item.sources || []).find((s) => s.source === srcId);
            return renderZoneCell(match);
          })
          .join('');
        return `<tr>
          <td><strong>${escapeHtml(item.name)}</strong></td>
          ${cols}
        </tr>`;
      })
      .join('');

    if (footnote) {
      footnote.innerHTML = `${lang === 'en' ? 'Primary benchmark' : 'Nguồn tham chiếu chính'}: ${sourceLinkHtml(meta.primarySourceId, meta.primarySource)} • ${lang === 'en' ? 'Updated' : 'Cập nhật lúc'}: ${formatTime(meta.scrapedAt)}`;
    }
    renderGroupedBarChart(chartEl, data);
  } else {
    const items = data || [];
    const hasDualZone = items.some((item) => typeof item.region1 === 'number' || typeof item.region2 === 'number');
    const flatLabel = lang === 'en' ? 'Flat' : 'Đồng giá';

    if (sub) {
      const flatNote = !hasDualZone
        ? lang === 'en'
          ? ' · Uniform nationwide price (no Region 1 / 2 split)'
          : ' · Áp dụng 1 mức giá chung (không phân tách Vùng 1 / Vùng 2)'
        : '';
      sub.innerHTML = `${lang === 'en' ? 'Official source' : 'Trang nguồn chính thức'}: ${sourceLinkHtml(meta.sourceId, meta.sourceUrl || meta.source)}${flatNote}`;
    }

    if (!hasDualZone) {
      thead.innerHTML = `<tr>
        <th scope="col">${escapeHtml(t('common.fuelProduct'))}</th>
        <th scope="col" class="num">${escapeHtml(t('common.singlePrice'))}</th>
      </tr>`;

      tbody.innerHTML = items
        .map(
          (item) => `<tr>
            <td><strong>${escapeHtml(item.name)}</strong></td>
            <td class="num"><span class="zone-row"><span class="zone-tag zone-tag-single">${flatLabel}</span><strong>${formatVnd(item.price)}</strong></span></td>
          </tr>`
        )
        .join('');
    } else if (state.zoneMode === '1') {
      thead.innerHTML = `<tr>
        <th scope="col">${escapeHtml(t('common.fuelProduct'))}</th>
        <th scope="col" class="num">${escapeHtml(t('common.region1'))}</th>
      </tr>`;

      tbody.innerHTML = items
        .map(
          (item) => `<tr>
            <td><strong>${escapeHtml(item.name)}</strong></td>
            <td class="num"><span class="zone-row"><span class="zone-tag zone-tag-1">V1</span><strong>${formatVnd(item.region1 ?? item.price)}</strong></span></td>
          </tr>`
        )
        .join('');
    } else if (state.zoneMode === '2') {
      thead.innerHTML = `<tr>
        <th scope="col">${escapeHtml(t('common.fuelProduct'))}</th>
        <th scope="col" class="num">${escapeHtml(t('common.region2'))}</th>
      </tr>`;

      tbody.innerHTML = items
        .map(
          (item) => `<tr>
            <td><strong>${escapeHtml(item.name)}</strong></td>
            <td class="num"><span class="zone-row"><span class="zone-tag zone-tag-2">V2</span><strong>${formatVnd(item.region2 ?? item.price)}</strong></span></td>
          </tr>`
        )
        .join('');
    } else {
      thead.innerHTML = `<tr>
        <th scope="col">${escapeHtml(t('common.fuelProduct'))}</th>
        <th scope="col" class="num">${escapeHtml(t('common.region1'))}</th>
        <th scope="col" class="num">${escapeHtml(t('common.region2'))}</th>
      </tr>`;

      tbody.innerHTML = items
        .map(
          (item) => `<tr>
            <td><strong>${escapeHtml(item.name)}</strong></td>
            <td class="num"><span class="zone-row"><span class="zone-tag zone-tag-1">V1</span><strong>${formatVnd(item.region1 ?? item.price)}</strong></span></td>
            <td class="num"><span class="zone-row"><span class="zone-tag zone-tag-2">V2</span><span>${formatVnd(item.region2)}</span></span></td>
          </tr>`
        )
        .join('');
    }

    if (footnote) {
      footnote.innerHTML = `${t('common.verifySource')}: ${sourceLinkHtml(meta.sourceId, meta.source)} • ${formatTime(meta.scrapedAt)}`;
    }

    const chartItems = items.map((item) => ({
      name: item.name,
      region1: item.region1 ?? item.price,
      region2: item.region2,
    }));
    renderGroupedBarChart(chartEl, chartItems);
  }
}

async function fetchPrices(source = state.selectedSource) {
  state.selectedSource = source;
  const tbody = document.getElementById('live-tbody');
  if (tbody) {
    tbody.innerHTML = `<tr><td colspan="10" class="empty-cell">${escapeHtml(t('common.loading'))}</td></tr>`;
  }

  try {
    const endpoint =
      source === 'aggregated'
        ? '/api/v1/fuel-prices'
        : `/api/v1/fuel-prices/${encodeURIComponent(source)}`;
    const res = await fetch(endpoint);
    const payload = await res.json();
    if (!res.ok || !payload.success) {
      throw new Error(payload?.error?.message || `HTTP ${res.status}`);
    }
    state.lastPayload = payload;
    state.lastCacheHeader = res.headers.get('X-Cache') || 'OK';
    renderPricesView();
  } catch (err) {
    if (tbody) {
      tbody.innerHTML = `<tr><td colspan="10" class="empty-cell">${escapeHtml(err.message)}</td></tr>`;
    }
  }
}

function renderVerifyMatrix() {
  const tbody = document.getElementById('verify-tbody');
  if (!tbody) return;
  const lang = getLang();

  tbody.innerHTML = state.sources
    .map((src) => {
      const statusBadge = src.populated
        ? `<span class="badge badge-ok">${lang === 'en' ? 'Populated' : 'Đã đồng bộ'}</span>`
        : `<span class="badge badge-warn">${lang === 'en' ? 'On-demand' : 'Chờ gọi'}</span>`;
      const ttl = typeof src.ttlRemainingSeconds === 'number' ? `${src.ttlRemainingSeconds}s` : '—';
      return `<tr>
        <td><strong>${escapeHtml(src.label)}</strong>${src.isMirror ? ` <span class="badge">${escapeHtml(t('common.mirror'))}</span>` : ''}</td>
        <td><code>${escapeHtml(src.id)}</code></td>
        <td><a class="source-link" href="${escapeHtml(src.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(src.url)}${EXTERNAL_ICON_SVG}</a></td>
        <td>${statusBadge}</td>
        <td class="num">${ttl}</td>
        <td><a href="/api/v1/fuel-prices/${encodeURIComponent(src.id)}" target="_blank" rel="noopener noreferrer">JSON</a></td>
      </tr>`;
    })
    .join('');
}

function renderProvinceList() {
  const listEl = document.getElementById('prov-list');
  if (!listEl) return;
  const q = (document.getElementById('prov-search')?.value || '').trim().toLowerCase();
  const region = state.provRegionFilter || '';

  const filtered = state.provinces.filter((p) => {
    if (region && p.region !== region) return false;
    if (q && !p.name.toLowerCase().includes(q) && !p.slug.includes(q)) return false;
    return true;
  });

  if (filtered.length === 0) {
    listEl.innerHTML = `<p class="empty-cell">${getLang() === 'en' ? `No provinces match "${escapeHtml(q)}".` : `Không tìm thấy tỉnh nào khớp "${escapeHtml(q)}".`}</p>`;
    return;
  }

  listEl.innerHTML = filtered
    .map(
      (p) => `<button type="button" class="province-btn" data-slug="${escapeHtml(p.slug)}" aria-current="${String(state.selectedProvince === p.slug)}">
        <span>${escapeHtml(p.name)}</span>
        <span class="badge">V${escapeHtml(p.region)}</span>
      </button>`
    )
    .join('');

  listEl.querySelectorAll('.province-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const slug = btn.getAttribute('data-slug');
      if (slug) loadProvinceDetail(slug);
    });
  });
}

async function loadProvinceDetail(slug) {
  state.selectedProvince = slug;
  renderProvinceList();
  const detail = document.getElementById('prov-detail');
  if (!detail) return;
  detail.innerHTML = `<h3>${escapeHtml(slug)}</h3><p class="section-desc">${escapeHtml(t('common.loading'))}</p>`;

  try {
    const res = await fetch(`/api/v1/fuel-prices/province/${encodeURIComponent(slug)}`);
    const payload = await res.json();
    if (!res.ok || !payload.success) throw new Error(payload?.error?.message || `HTTP ${res.status}`);
    const { meta, data } = payload;
    const lang = getLang();

    const rows = (data || [])
      .map((item) => {
        const val = item.region1 ?? item.region2 ?? item.price;
        return `<li><span>${escapeHtml(item.name)}</span><strong class="tabular">${formatVnd(val)} ${escapeHtml(t('common.unit'))}</strong></li>`;
      })
      .join('');

    detail.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem;flex-wrap:wrap">
        <h3 style="margin:0">${escapeHtml(meta.province)} <span class="badge badge-accent">${lang === 'en' ? 'Region' : 'Vùng'} ${escapeHtml(meta.region)}</span></h3>
        <a class="source-link" href="${escapeHtml(meta.sourceUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(t('common.verifySource'))}${EXTERNAL_ICON_SVG}</a>
      </div>
      <p class="muted" style="margin:0.375rem 0 0">${escapeHtml(t('common.date'))}: ${escapeHtml(meta.priceDateDisplay || 'N/A')} • Cache: ${meta.cacheHit ? 'HIT' : 'MISS'}</p>
      <ul class="province-prices">${rows}</ul>
    `;
  } catch (err) {
    detail.innerHTML = `<h3>${escapeHtml(slug)}</h3><p class="section-desc">${escapeHtml(err.message)}</p>`;
  }
}

async function bootstrap() {
  const params = new URLSearchParams(window.location.search);
  const querySource = params.get('source');
  if (querySource && SOURCE_DIRECTORY[querySource]) {
    state.selectedSource = querySource;
  }

  state.sourceCombobox = createCombobox(document.getElementById('live-source-combobox'), {
    items: buildSourceComboboxItems(),
    value: state.selectedSource,
    searchPlaceholder: () => (getLang() === 'en' ? 'Filter distributor…' : 'Tìm đầu mối…'),
    onChange: (val) => fetchPrices(val),
  });

  const [sourcesRes, provincesRes] = await Promise.all([
    fetch('/api/v1/sources'),
    fetch('/api/v1/provinces'),
  ]);

  if (sourcesRes.ok) {
    const json = await sourcesRes.json();
    state.sources = json.data || [];
    state.sourceCombobox?.setItems(buildSourceComboboxItems(), true);
    state.sourceCombobox?.setValue(state.selectedSource, true);
    renderVerifyMatrix();
  }

  if (provincesRes.ok) {
    const json = await provincesRes.json();
    state.provinces = json.data || [];
    renderProvinceList();
  }

  await fetchPrices(state.selectedSource);
}

document.addEventListener('DOMContentLoaded', () => {
  initShell('live');
  enhanceSearchBox(document.getElementById('prov-search'), { shortcutKey: '/' });

  document.querySelectorAll('#live-zone-mode .segmented-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.zoneMode = btn.getAttribute('data-zone') || 'both';
      renderPricesView();
    });
  });

  document.getElementById('live-reload')?.addEventListener('click', () => {
    fetchPrices(state.selectedSource);
  });
  document.getElementById('prov-search')?.addEventListener('input', renderProvinceList);

  state.provRegionCombobox = createCombobox(document.getElementById('prov-region-combobox'), {
    items: buildProvRegionItems(),
    value: '',
    searchPlaceholder: () => (getLang() === 'en' ? 'Filter zone…' : 'Chọn phân vùng…'),
    onChange: (val) => {
      state.provRegionFilter = val || '';
      renderProvinceList();
    },
  });

  onLangChange(() => {
    state.sourceCombobox?.setItems(buildSourceComboboxItems(), true);
    state.provRegionCombobox?.setItems(buildProvRegionItems(), true);
    renderPricesView();
    renderVerifyMatrix();
    renderProvinceList();
    if (state.selectedProvince) loadProvinceDetail(state.selectedProvince);
  });

  bootstrap();
});
