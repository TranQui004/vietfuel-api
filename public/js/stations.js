'use strict';

import { createCombobox, enhanceSearchBox } from './components.js';
import { announce, escapeHtml, formatVnd, getLang, initShell, onLangChange } from './core.js';

const PAGE_LIMIT = 20;
const BRAND_LOGOS = {
  petrolimex: '/brand/petrolimex.webp',
  comeco: '/brand/comeco.png',
  saigonpetro: '/brand/saigonpetro.webp',
  pvoil: '/brand/pvoil.png',
  mipec: '/brand/mipec.png',
};

const state = {
  fuels: [],
  provinces: [],
  fuel: '',
  province: '',
  brand: '',
  q: '',
  verifiedOnly: false,
  lat: null,
  lng: null,
  radiusKm: 10,
  offset: 0,
  total: 0,
  items: [],
  fuelCombobox: null,
  provinceCombobox: null,
  brandCombobox: null,
  radiusCombobox: null,
};

function buildFuelItems() {
  const en = getLang() === 'en';
  return [
    { value: '', label: en ? 'All fuel products' : 'Tất cả nhiên liệu', badge: 'ALL' },
    ...state.fuels.map((f) => ({
      value: f.code,
      label: en ? f.nameEn : f.nameVi,
      badge: String(f.officialStations ?? f.totalStations ?? 0),
    })),
  ];
}

function buildProvinceItems() {
  const en = getLang() === 'en';
  return [
    { value: '', label: en ? 'All 63 provinces' : 'Tất cả 63 tỉnh thành', badge: 'ALL' },
    ...state.provinces.map((p) => ({
      value: p.slug,
      label: p.name,
      badge: `V${p.region}`,
    })),
  ];
}

function buildBrandItems() {
  const en = getLang() === 'en';
  return [
    { value: '', label: en ? 'All brands' : 'Tất cả thương hiệu', badge: 'ALL' },
    { value: 'petrolimex', label: 'Petrolimex', badge: 'PLX' },
    { value: 'comeco', label: 'COMECO', badge: 'COM' },
    { value: 'saigonpetro', label: 'Saigon Petro', badge: 'SGP' },
    { value: 'pvoil', label: 'PVOil', badge: 'PVO' },
  ];
}

function buildRadiusItems() {
  return [
    { value: '5', label: '5 km' },
    { value: '10', label: '10 km' },
    { value: '25', label: '25 km' },
    { value: '50', label: '50 km' },
  ];
}

function renderStations() {
  const listEl = document.getElementById('st-list');
  const totalEl = document.getElementById('st-total');
  const pagEl = document.getElementById('st-pagination');
  const pageInfoEl = document.getElementById('st-page-info');
  const prevBtn = document.getElementById('st-prev');
  const nextBtn = document.getElementById('st-next');
  const en = getLang() === 'en';

  if (totalEl) totalEl.textContent = String(state.total);
  if (!listEl) return;

  if (state.brand === 'pvoil' && !state.items.length) {
    listEl.innerHTML = `<div class="station-pvoil-notice">
      <div class="station-brand-row">
        <img class="station-brand-logo" src="${BRAND_LOGOS.pvoil}" alt="PVOil" width="22" height="22" />
        <strong>PVOil</strong>
      </div>
      <p style="margin:0">${escapeHtml(
        en
          ? 'Why is PVOil available on /live (prices) but not auto-scraped here? Fuel prices on /live fall back to giaxanghomnay.com when pvoil.com.vn blocks requests, whereas PVOil\'s station directory (pvoil.com.vn/he-thong-cua-hang-xang-dau) is protected by a Cloudflare HTTP 403 challenge with no public mirror. Per project policy, we never bypass anti-bot protections.'
          : 'Vì sao PVOil có giá ở trang /live nhưng chưa tự động cào được điểm bán? Giá xăng dầu PVOil ở /live được đối chiếu qua nguồn dự phòng giaxanghomnay.com, còn trang danh sách CHXD của PVOil (pvoil.com.vn/he-thong-cua-hang-xang-dau) đang bật Cloudflare chống bot (HTTP 403) và chưa có nguồn mirror công khai. Hệ thống tuyệt đối không vượt rào chống bot.'
      )}</p>
      <div style="display:flex;flex-wrap:wrap;gap:0.5rem">
        <a class="btn btn-primary btn-sm" href="https://www.pvoil.com.vn/he-thong-cua-hang-xang-dau" target="_blank" rel="noopener noreferrer">
          ${en ? 'Open PVOil official station finder' : 'Mở trang tra cứu CHXD PVOil'}
        </a>
      </div>
    </div>`;
    if (pagEl) pagEl.hidden = true;
    return;
  }

  if (!state.items.length) {
    listEl.innerHTML = `<p class="empty-cell">${escapeHtml(
      en ? 'No stations match the current filters.' : 'Không tìm thấy điểm bán nào khớp bộ lọc hiện tại.'
    )}</p>`;
    if (pagEl) pagEl.hidden = true;
    return;
  }

  listEl.innerHTML = state.items
    .map((st) => {
      const isOfficialStation = st.verificationLevel === 'official';
      const hasBrandDefaultFuels = (st.fuels || []).some((f) => f.verificationLevel === 'brand_default');
      const fuelPills = (st.fuels || [])
        .map((f) => {
          const isOfficial = f.verificationLevel === 'official';
          const label = en ? f.nameEn : f.nameVi;
          const title = isOfficial
            ? en
              ? 'Officially listed at this station'
              : 'Xác minh chính thức tại trạm'
            : en
              ? 'Brand default (not verified per station)'
              : 'Tham khảo theo thương hiệu (chưa xác minh riêng tại trạm)';
          return `<span class="fuel-pill ${isOfficial ? 'is-official' : 'is-brand-default'}" title="${escapeHtml(title)}">${escapeHtml(label)}</span>`;
        })
        .join('');

      const distBadge =
        typeof st.distanceKm === 'number'
          ? `<span class="badge badge-accent tabular">${st.distanceKm.toFixed(1)} km</span>`
          : '';

      const verBadge = hasBrandDefaultFuels && !st.fuels.some((f) => f.verificationLevel === 'official')
        ? `<span class="badge badge-warn">${en ? 'Location official · Fuels brand-default' : 'Địa điểm chính thức · Nhiên liệu theo hãng'}</span>`
        : `<span class="badge ${isOfficialStation ? 'badge-ok' : 'badge-warn'}">${
            en ? 'Official station' : 'Chính thức tại trạm'
          }</span>`;

      return `<article class="panel station-card" data-station-id="${escapeHtml(st.id)}">
        <div class="station-card-head">
          <div class="station-badges">
            <span class="badge station-brand-row">
              ${BRAND_LOGOS[st.brand] ? `<img class="station-brand-logo" src="${escapeHtml(BRAND_LOGOS[st.brand])}" alt="${escapeHtml(st.brandLabel || st.brand)}" width="18" height="18" loading="lazy" />` : ''}
              <span>${escapeHtml(st.brandLabel || st.brand)}</span>
            </span>
            ${verBadge}
            ${distBadge}
          </div>
          <h3>${escapeHtml(st.name)}</h3>
          ${st.ownedBy ? `<p class="muted" style="margin:0;font-size:0.8125rem">${escapeHtml(st.ownedBy)}</p>` : ''}
        </div>

        <div class="station-meta">
          <p><strong>${en ? 'Address' : 'Địa chỉ'}:</strong> ${escapeHtml(st.address)}</p>
          ${st.provinceName ? `<p><strong>${en ? 'Province' : 'Tỉnh/TP'}:</strong> ${escapeHtml(st.provinceName)}</p>` : ''}
          ${st.openHours ? `<p><strong>${en ? 'Hours' : 'Giờ mở cửa'}:</strong> ${escapeHtml(st.openHours)}</p>` : ''}
          ${st.phone ? `<p><strong>${en ? 'Phone' : 'Điện thoại'}:</strong> <a href="tel:${escapeHtml(st.phone.replace(/[^\d+]/g, ''))}">${escapeHtml(st.phone)}</a></p>` : ''}
          ${st.updatedAt ? `<p class="muted"><strong>${en ? 'Brand sync' : 'Cập nhật từ hãng'}:</strong> ${escapeHtml(String(st.updatedAt).slice(0, 10))}</p>` : ''}
        </div>

        <div class="station-fuels-wrap">${fuelPills || `<span class="muted">${en ? 'No fuel list' : 'Chưa có danh mục nhiên liệu'}</span>`}</div>

        <div class="station-actions">
          <a class="btn btn-primary btn-sm" href="${escapeHtml(st.googleMapsUrl)}" target="_blank" rel="noopener noreferrer">
            ${en ? 'Google Maps Directions' : 'Chỉ đường Google Maps'}
          </a>
          <button type="button" class="btn btn-subtle btn-sm st-ref-btn" data-id="${escapeHtml(st.id)}">
            ${en ? 'Reference prices' : 'Xem giá tham khảo'}
          </button>
          <a class="btn btn-ghost btn-sm" href="${escapeHtml(st.sourceUrl)}" target="_blank" rel="noopener noreferrer">
            ${en ? 'Official source' : 'Nguồn gốc'}
          </a>
          ${st.brand === 'petrolimex' && String(st.id || '').startsWith('petrolimex:')
            ? `<a class="btn btn-ghost btn-sm" href="https://portals.petrolimex.com.vn/~apis/portals/cms.item/${encodeURIComponent(String(st.id).slice('petrolimex:'.length))}" target="_blank" rel="noopener noreferrer" title="${escapeHtml(en ? 'Open Petrolimex official CMS JSON record' : 'Mở bản ghi JSON gốc từ cổng Petrolimex')}">${en ? 'Raw record (JSON)' : 'Bản ghi gốc (JSON)'}</a>`
            : ''}
          <a class="btn btn-ghost btn-sm" href="https://github.com/TranQui004/vietfuel-api/issues/new?template=station_report.yml&station_id=${encodeURIComponent(st.id)}&station_name=${encodeURIComponent(st.name)}&brand=${encodeURIComponent(st.brand)}&address=${encodeURIComponent(st.address || '')}&current_fuels=${encodeURIComponent((st.fuels || []).map((f) => f.fuelCode).join(', '))}" target="_blank" rel="noopener noreferrer">
            ${en ? 'Report outdated' : 'Báo cáo sai lệch'}
          </a>
        </div>
        <div class="station-ref-prices" hidden></div>
      </article>`;
    })
    .join('');

  listEl.querySelectorAll('.st-ref-btn').forEach((btn) => {
    btn.addEventListener('click', () => loadStationReferencePrices(btn));
  });

  if (pagEl) {
    pagEl.hidden = state.total <= PAGE_LIMIT;
    const start = state.offset + 1;
    const end = Math.min(state.total, state.offset + state.items.length);
    if (pageInfoEl) {
      pageInfoEl.textContent = en
        ? `${start}–${end} of ${state.total}`
        : `${start}–${end} / ${state.total} điểm bán`;
    }
    if (prevBtn) prevBtn.disabled = state.offset <= 0;
    if (nextBtn) nextBtn.disabled = state.offset + PAGE_LIMIT >= state.total;
  }
}

async function loadStationReferencePrices(btn) {
  const id = btn.getAttribute('data-id');
  const card = btn.closest('.station-card');
  const box = card?.querySelector('.station-ref-prices');
  if (!id || !box) return;

  if (!box.hidden) {
    box.hidden = true;
    return;
  }

  const en = getLang() === 'en';
  box.hidden = false;
  box.innerHTML = `<p class="muted" style="margin:0">${en ? 'Loading reference prices…' : 'Đang tải giá tham khảo…'}</p>`;

  try {
    const res = await fetch(`/api/v1/stations/${encodeURIComponent(id)}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    const ref = json.referencePrices;
    const disclaimer = en ? json.referencePriceDisclaimer?.en : json.referencePriceDisclaimer?.vi;

    if (!ref || !Array.isArray(ref.items) || ref.items.length === 0) {
      box.innerHTML = `<p class="muted" style="margin:0">${escapeHtml(disclaimer || '')}</p>`;
      return;
    }

    const rows = ref.items
      .map(
        (item) =>
          `<li><span>${escapeHtml(item.name)}</span><strong class="tabular">${formatVnd(item.applicableZonePrice)} đ/lít</strong></li>`
      )
      .join('');

    box.innerHTML = `
      <p class="station-ref-note">${escapeHtml(disclaimer)}</p>
      <ul class="station-ref-list">${rows}</ul>
    `;
  } catch {
    box.innerHTML = `<p class="muted" style="margin:0">${en ? 'Unable to load reference prices.' : 'Không tải được giá tham khảo.'}</p>`;
  }
}

async function fetchStations() {
  const listEl = document.getElementById('st-list');
  const en = getLang() === 'en';
  if (listEl) {
    listEl.innerHTML = `<p class="empty-cell">${en ? 'Loading stations…' : 'Đang tải danh sách điểm bán…'}</p>`;
  }

  const params = new URLSearchParams();
  if (state.fuel) params.set('fuel', state.fuel);
  if (state.province) params.set('province', state.province);
  if (state.brand) params.set('brand', state.brand);
  if (state.q) params.set('q', state.q);
  if (state.verifiedOnly) params.set('verifiedOnly', 'true');
  if (typeof state.lat === 'number' && typeof state.lng === 'number') {
    params.set('lat', String(state.lat));
    params.set('lng', String(state.lng));
    params.set('radiusKm', String(state.radiusKm));
  }
  params.set('limit', String(PAGE_LIMIT));
  params.set('offset', String(state.offset));

  try {
    const res = await fetch(`/api/v1/stations?${params.toString()}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    state.total = json.meta?.total ?? 0;
    state.items = json.data ?? [];
    renderStations();
  } catch (err) {
    if (listEl) {
      listEl.innerHTML = `<p class="empty-cell">${escapeHtml(err.message)}</p>`;
    }
  }
}

async function loadInitialCatalogs() {
  const [fuelsRes, provRes] = await Promise.all([
    fetch('/api/v1/fuels').catch(() => null),
    fetch('/api/v1/provinces').catch(() => null),
  ]);
  if (fuelsRes?.ok) {
    const fj = await fuelsRes.json();
    state.fuels = fj.data ?? [];
    state.fuelCombobox?.setItems(buildFuelItems(), state.fuel);
  }
  if (provRes?.ok) {
    const pj = await provRes.json();
    state.provinces = pj.data ?? [];
    state.provinceCombobox?.setItems(buildProvinceItems(), state.province);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  initShell('stations');

  state.fuelCombobox = createCombobox(document.getElementById('st-fuel-combobox'), {
    items: buildFuelItems(),
    value: '',
    onChange: (val) => {
      state.fuel = val;
      state.offset = 0;
      fetchStations();
    },
  });

  state.provinceCombobox = createCombobox(document.getElementById('st-province-combobox'), {
    items: buildProvinceItems(),
    value: '',
    onChange: (val) => {
      state.province = val;
      state.offset = 0;
      fetchStations();
    },
  });

  state.brandCombobox = createCombobox(document.getElementById('st-brand-combobox'), {
    items: buildBrandItems(),
    value: '',
    onChange: (val) => {
      state.brand = val;
      state.offset = 0;
      fetchStations();
    },
  });

  state.radiusCombobox = createCombobox(document.getElementById('st-radius-combobox'), {
    items: buildRadiusItems(),
    value: '10',
    onChange: (val) => {
      state.radiusKm = Number(val || 10);
      if (typeof state.lat === 'number') {
        state.offset = 0;
        fetchStations();
      }
    },
  });

  const searchInput = document.getElementById('st-search');
  const suggestionsEl = document.getElementById('st-search-suggestions');
  if (searchInput) enhanceSearchBox(searchInput);

  let searchDebounceTimer = null;
  function hideSuggestions() {
    if (!suggestionsEl) return;
    suggestionsEl.hidden = true;
    suggestionsEl.innerHTML = '';
  }

  async function fetchSuggestions(query) {
    if (!suggestionsEl) return;
    if (!query || query.length < 2) {
      hideSuggestions();
      return;
    }
    const params = new URLSearchParams({ q: query, limit: '8', offset: '0' });
    if (state.brand && state.brand !== 'pvoil') params.set('brand', state.brand);
    if (state.province) params.set('province', state.province);
    try {
      const res = await fetch(`/api/v1/stations?${params.toString()}`);
      if (!res.ok) return;
      const json = await res.json();
      const items = json.data || [];
      if (!items.length) {
        hideSuggestions();
        return;
      }
      suggestionsEl.innerHTML = items
        .map((st) => {
          const logo = BRAND_LOGOS[st.brand]
            ? `<img class="station-brand-logo" src="${escapeHtml(BRAND_LOGOS[st.brand])}" alt="" width="20" height="20" />`
            : '';
          return `<button type="button" class="station-suggestion-item" role="option" data-name="${escapeHtml(st.name)}">
            ${logo}
            <span class="station-suggestion-meta">
              <span class="station-suggestion-name">${escapeHtml(st.name)}</span>
              <span class="station-suggestion-addr">${escapeHtml(st.address || st.provinceName || '')}</span>
            </span>
          </button>`;
        })
        .join('');
      suggestionsEl.hidden = false;
    } catch {
      hideSuggestions();
    }
  }

  searchInput?.addEventListener('input', () => {
    const val = searchInput.value.trim();
    clearTimeout(searchDebounceTimer);
    searchDebounceTimer = setTimeout(() => fetchSuggestions(val), 220);
  });

  suggestionsEl?.addEventListener('click', (e) => {
    const btn = e.target.closest('.station-suggestion-item');
    if (!btn) return;
    const picked = btn.getAttribute('data-name') || '';
    if (searchInput) searchInput.value = picked;
    state.q = picked;
    state.offset = 0;
    hideSuggestions();
    fetchStations();
  });

  document.addEventListener('click', (e) => {
    if (!suggestionsEl || suggestionsEl.hidden) return;
    if (!e.target.closest('.station-search-wrap')) hideSuggestions();
  });

  document.getElementById('st-verified-only')?.addEventListener('change', (e) => {
    state.verifiedOnly = Boolean(e.target.checked);
    state.offset = 0;
    fetchStations();
  });

  document.getElementById('stations-filter-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    state.q = searchInput?.value?.trim() ?? '';
    state.offset = 0;
    fetchStations();
  });

  const gpsModal = document.getElementById('st-gps-modal');
  function closeGpsModal() {
    if (gpsModal) gpsModal.hidden = true;
    try {
      sessionStorage.setItem('vietfuel-gps-modal-seen', '1');
    } catch {}
  }

  document.getElementById('st-gps-dismiss')?.addEventListener('click', closeGpsModal);
  document.getElementById('st-gps-modal-backdrop')?.addEventListener('click', closeGpsModal);

  function setGpsStatus(msg, tone = '') {
    const el = document.getElementById('st-gps-status');
    if (!el) return;
    el.hidden = !msg;
    el.textContent = msg || '';
    el.classList.remove('is-ok', 'is-error');
    if (tone === 'ok') el.classList.add('is-ok');
    if (tone === 'error') el.classList.add('is-error');
  }

  function requestGpsLocation() {
    const en = getLang() === 'en';
    if (!navigator.geolocation) {
      const msg = en ? 'Geolocation is not supported by your browser.' : 'Trình duyệt của bạn không hỗ trợ định vị GPS.';
      setGpsStatus(msg, 'error');
      announce(msg);
      return;
    }
    setGpsStatus(en ? 'Requesting browser location permission…' : 'Đang xin quyền định vị từ trình duyệt…');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        state.lat = Math.round(pos.coords.latitude * 100000) / 100000;
        state.lng = Math.round(pos.coords.longitude * 100000) / 100000;
        state.offset = 0;
        try {
          localStorage.setItem('vietfuel-gps-granted', '1');
        } catch {}
        closeGpsModal();
        const okMsg = en
          ? `GPS enabled — showing stations within ${state.radiusKm} km.`
          : `Đã bật GPS — đang hiển thị điểm bán trong bán kính ${state.radiusKm} km.`;
        setGpsStatus(okMsg, 'ok');
        announce(okMsg);
        fetchStations();
      },
      (err) => {
        const denied = err && err.code === 1;
        const msg = denied
          ? en
            ? 'Browser blocked location access — click the lock icon in the address bar to allow GPS, then try again.'
            : 'Trình duyệt đang chặn quyền định vị — hãy bấm biểu tượng ổ khóa trên thanh địa chỉ để cho phép GPS rồi thử lại.'
          : en
            ? 'Unable to access your GPS location. Please try again.'
            : 'Không thể lấy vị trí GPS hiện tại. Vui lòng thử lại.';
        setGpsStatus(msg, 'error');
        announce(msg);
      },
      { enableHighAccuracy: false, timeout: 8000 }
    );
  }

  document.getElementById('st-gps-btn')?.addEventListener('click', requestGpsLocation);
  document.getElementById('st-gps-enable')?.addEventListener('click', requestGpsLocation);

  try {
    const alreadyGranted = localStorage.getItem('vietfuel-gps-granted') === '1';
    const seenThisSession = sessionStorage.getItem('vietfuel-gps-modal-seen') === '1';
    if (navigator.permissions?.query) {
      navigator.permissions
        .query({ name: 'geolocation' })
        .then((perm) => {
          const syncPerm = () => {
            const en = getLang() === 'en';
            if (perm.state === 'granted') {
              try {
                localStorage.setItem('vietfuel-gps-granted', '1');
              } catch {}
              if (gpsModal) gpsModal.hidden = true;
            } else {
              try {
                localStorage.removeItem('vietfuel-gps-granted');
              } catch {}
              if (perm.state === 'denied') {
                setGpsStatus(
                  en
                    ? 'Browser blocked location access — click the lock icon in the address bar to allow GPS.'
                    : 'Trình duyệt đang chặn quyền định vị — hãy bấm biểu tượng ổ khóa trên thanh địa chỉ để cho phép GPS.',
                  'error'
                );
              }
              if (!seenThisSession && gpsModal) gpsModal.hidden = false;
            }
          };
          syncPerm();
          perm.onchange = syncPerm;
        })
        .catch(() => {
          if (!alreadyGranted && !seenThisSession && gpsModal) gpsModal.hidden = false;
        });
    } else if (!alreadyGranted && !seenThisSession && gpsModal) {
      gpsModal.hidden = false;
    }
  } catch {
    // ignore on browsers without Permissions API
  }

  document.getElementById('st-reset')?.addEventListener('click', () => {
    state.fuel = '';
    state.province = '';
    state.brand = '';
    state.q = '';
    state.verifiedOnly = false;
    state.lat = null;
    state.lng = null;
    state.offset = 0;
    if (searchInput) searchInput.value = '';
    hideSuggestions();
    const cb = document.getElementById('st-verified-only');
    if (cb) cb.checked = false;
    state.fuelCombobox?.setValue('', true);
    state.provinceCombobox?.setValue('', true);
    state.brandCombobox?.setValue('', true);
    fetchStations();
  });

  document.getElementById('st-prev')?.addEventListener('click', () => {
    if (state.offset >= PAGE_LIMIT) {
      state.offset -= PAGE_LIMIT;
      fetchStations();
    }
  });

  document.getElementById('st-next')?.addEventListener('click', () => {
    if (state.offset + PAGE_LIMIT < state.total) {
      state.offset += PAGE_LIMIT;
      fetchStations();
    }
  });

  onLangChange(() => {
    state.fuelCombobox?.setItems(buildFuelItems(), state.fuel);
    state.provinceCombobox?.setItems(buildProvinceItems(), state.province);
    state.brandCombobox?.setItems(buildBrandItems(), state.brand);
    renderStations();
  });

  document.querySelectorAll('[data-brand-pick]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const brand = btn.getAttribute('data-brand-pick') || '';
      state.brand = brand;
      state.offset = 0;
      state.brandCombobox?.setValue(brand, true);
      fetchStations();
    });
  });

  loadInitialCatalogs();
  fetchStations();
});
