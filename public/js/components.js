'use strict';

import { copyText, escapeHtml, getLang, onLangChange, t } from './core.js';

const ICON_COPY = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`;
const ICON_CHECK = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>`;
const ICON_CHEVRON = `<svg class="cb-chevron" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>`;
const ICON_SEARCH = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>`;
const ICON_CLEAR = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`;

/* ==========================================================================
 * 1. JSON BLOCK COMPONENT — Syntax-highlighted JSON with line numbers & copy
 * ========================================================================== */

export function highlightJsonLine(line) {
  const escaped = escapeHtml(line);
  return escaped.replace(
    /(&quot;(?:\\.|[^&]|&(?!quot;))*&quot;)(\s*:)?|\b(true|false)\b|\b(null)\b|(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/g,
    (match, str, colon, boolVal, nullVal, numVal) => {
      if (str !== undefined) {
        if (colon) {
          return `<span class="jk">${str}</span><span class="jp">${colon}</span>`;
        }
        return `<span class="js">${str}</span>`;
      }
      if (boolVal !== undefined) return `<span class="jb">${boolVal}</span>`;
      if (nullVal !== undefined) return `<span class="jnull">${nullVal}</span>`;
      if (numVal !== undefined) return `<span class="jn">${numVal}</span>`;
      return match;
    }
  );
}

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}

const jsonBlocks = new Set();
let jsonLangHooked = false;

export function renderJsonBlock(container, payload, options = {}) {
  if (!container) return;
  container.__jb = { payload, options };
  jsonBlocks.add(container);
  if (!jsonLangHooked) {
    jsonLangHooked = true;
    onLangChange(() => {
      for (const el of jsonBlocks) {
        if (!el.isConnected) {
          jsonBlocks.delete(el);
          continue;
        }
        if (el.__jb) renderJsonBlock(el, el.__jb.payload, el.__jb.options);
      }
    });
  }
  const raw =
    typeof payload === 'string'
      ? payload
      : JSON.stringify(payload, null, 2);

  const lines = raw.split('\n');
  const byteSize = new TextEncoder().encode(raw).length;
  const lang = getLang();
  const label = options.label || 'application/json';
  const method = options.method || '';
  const status = options.status || null;
  const latencyMs = options.latencyMs ?? null;
  const cacheHeader = options.cacheHeader || null;

  const highlightedRows = lines
    .map(
      (line, idx) =>
        `<div class="jb-line"><span class="jb-ln" aria-hidden="true">${idx + 1}</span><span class="jb-code">${highlightJsonLine(line) || ' '}</span></div>`
    )
    .join('');

  const statusHtml = status
    ? `<span class="badge ${status >= 200 && status < 300 ? 'badge-ok' : 'badge-err'}">${status}</span>`
    : '';
  const methodHtml = method
    ? `<span class="method-badge ${method === 'POST' ? 'method-post' : 'method-get'}">${escapeHtml(method)}</span>`
    : '';

  container.innerHTML = `
    <div class="json-block">
      <div class="json-block-head">
        <div class="json-block-title">
          ${methodHtml}
          <span class="json-block-label">${escapeHtml(label)}</span>
          ${statusHtml}
          ${latencyMs !== null ? `<span class="jb-meta tabular">${latencyMs} ms</span>` : ''}
          ${cacheHeader ? `<span class="jb-meta">X-Cache: ${escapeHtml(cacheHeader)}</span>` : ''}
        </div>
        <div class="json-block-actions">
          <span class="jb-meta tabular">${lines.length} ${lang === 'en' ? 'lines' : 'dòng'} · ${formatBytes(byteSize)}</span>
          <button type="button" class="btn btn-code-copy btn-sm" data-jb-copy>
            <span class="icon-swap">
              <span class="icon-a">${ICON_COPY}</span>
              <span class="icon-b">${ICON_CHECK}</span>
            </span>
            <span class="copy-label">${lang === 'en' ? 'Copy JSON' : 'Sao chép'}</span>
          </button>
        </div>
      </div>
      <div class="json-block-body" tabindex="0" role="region" aria-label="JSON output">
        <div class="jb-lines">${highlightedRows}</div>
      </div>
    </div>
  `;

  const copyBtn = container.querySelector('[data-jb-copy]');
  copyBtn?.addEventListener('click', async () => {
    await copyText(raw);
    copyBtn.classList.add('is-copied');
    const lbl = copyBtn.querySelector('.copy-label');
    if (lbl) lbl.textContent = lang === 'en' ? 'Copied' : 'Đã chép';
    setTimeout(() => {
      copyBtn.classList.remove('is-copied');
      if (lbl) lbl.textContent = lang === 'en' ? 'Copy JSON' : 'Sao chép';
    }, 1800);
  });
}

/* ==========================================================================
 * 2. SEARCH COMPONENT — Unified input with leading icon, clear button & / key
 * ========================================================================== */

export function enhanceSearchBox(inputEl, options = {}) {
  if (!inputEl || inputEl.dataset.enhanced === '1') return;
  inputEl.dataset.enhanced = '1';

  const wrapper = document.createElement('div');
  wrapper.className = 'search-field';
  if (options.compact) wrapper.classList.add('search-field-compact');

  const icon = document.createElement('span');
  icon.className = 'search-icon';
  icon.setAttribute('aria-hidden', 'true');
  icon.innerHTML = ICON_SEARCH;

  const clearBtn = document.createElement('button');
  clearBtn.type = 'button';
  clearBtn.className = 'search-clear';
  clearBtn.setAttribute('data-i18n-aria-label', 'common.clearSearch');
  clearBtn.setAttribute('aria-label', t('common.clearSearch'));
  clearBtn.innerHTML = ICON_CLEAR;
  clearBtn.hidden = !inputEl.value;

  const parent = inputEl.parentNode;
  if (!parent) return;
  parent.insertBefore(wrapper, inputEl);
  wrapper.appendChild(icon);
  wrapper.appendChild(inputEl);
  wrapper.appendChild(clearBtn);

  const sync = () => {
    clearBtn.hidden = inputEl.value.length === 0;
  };

  inputEl.addEventListener('input', sync);
  clearBtn.addEventListener('click', () => {
    inputEl.value = '';
    sync();
    inputEl.dispatchEvent(new Event('input', { bubbles: true }));
    inputEl.focus();
  });

  if (options.shortcutKey) {
    const kbd = document.createElement('kbd');
    kbd.className = 'search-kbd';
    kbd.textContent = options.shortcutKey;
    wrapper.appendChild(kbd);
    const syncKbd = () => {
      kbd.hidden = inputEl.value.length > 0 || document.activeElement === inputEl;
    };
    inputEl.addEventListener('focus', syncKbd);
    inputEl.addEventListener('blur', syncKbd);
    inputEl.addEventListener('input', syncKbd);
    document.addEventListener('keydown', (e) => {
      if (
        e.key === options.shortcutKey &&
        !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName || '')
      ) {
        e.preventDefault();
        inputEl.focus();
      }
    });
  }
}

/* ==========================================================================
 * 3. COMBOBOX COMPONENT — Accessible searchable dropdown replacing native select
 * ========================================================================== */

const resolveText = (v, fallback) => (typeof v === 'function' ? v() : (v ?? fallback));

export function createCombobox(container, config) {
  if (!container) return null;

  let items = config.items || [];
  let value = config.value ?? (items[0]?.value ?? '');
  let isOpen = false;
  let activeIndex = -1;
  let query = '';
  const uid = `cb-${Math.random().toString(36).slice(2, 8)}`;

  container.className = 'combobox';
  container.innerHTML = `
    <button type="button" class="cb-trigger" id="${uid}-trigger" role="combobox" aria-haspopup="listbox" aria-expanded="false" aria-controls="${uid}-list">
      <span class="cb-trigger-text"></span>
      ${ICON_CHEVRON}
    </button>
    <div class="cb-popover" id="${uid}-popover" hidden>
      ${
        config.searchable !== false
          ? `<div class="cb-search-wrap">
               <span class="cb-search-icon" aria-hidden="true">${ICON_SEARCH}</span>
               <input type="text" class="cb-search" id="${uid}-search" autocomplete="off" spellcheck="false" aria-label="${escapeHtml(resolveText(config.searchPlaceholder, t('common.quickFind')))}" placeholder="${escapeHtml(resolveText(config.searchPlaceholder, t('common.quickFind')))}">
             </div>`
          : ''
      }
      <ul class="cb-list" id="${uid}-list" role="listbox"></ul>
    </div>
  `;

  const trigger = container.querySelector('.cb-trigger');
  const triggerText = container.querySelector('.cb-trigger-text');
  const popover = container.querySelector('.cb-popover');
  const searchInput = container.querySelector('.cb-search');
  const listEl = container.querySelector('.cb-list');

  function filteredItems() {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        String(item.value).toLowerCase().includes(q) ||
        (item.badge && item.badge.toLowerCase().includes(q))
    );
  }

  function renderTrigger() {
    const selected = items.find((i) => i.value === value) || items[0];
    if (!selected) {
      triggerText.innerHTML = `<span class="muted">${escapeHtml(resolveText(config.placeholder, t('common.select')))}</span>`;
      return;
    }
    const badgeHtml = selected.badge
      ? `<span class="cb-item-badge">${escapeHtml(selected.badge)}</span>`
      : '';
    triggerText.innerHTML = `<span class="cb-label">${escapeHtml(selected.label)}</span>${badgeHtml}`;
  }

  function renderList() {
    const filtered = filteredItems();
    if (filtered.length === 0) {
      listEl.innerHTML = `<li class="cb-empty">${escapeHtml(t('common.noMatch'))}</li>`;
      activeIndex = -1;
      return;
    }
    if (activeIndex >= filtered.length) activeIndex = filtered.length - 1;
    listEl.innerHTML = filtered
      .map((item, idx) => {
        const selected = item.value === value;
        const active = idx === activeIndex;
        return `<li class="cb-option${selected ? ' is-selected' : ''}${active ? ' is-active' : ''}" role="option" id="${uid}-opt-${idx}" aria-selected="${String(selected)}" data-value="${escapeHtml(item.value)}">
          <span class="cb-option-main">
            <span class="cb-option-label">${escapeHtml(item.label)}</span>
            ${item.badge ? `<span class="cb-item-badge">${escapeHtml(item.badge)}</span>` : ''}
          </span>
          <span class="cb-check" aria-hidden="true">${selected ? ICON_CHECK : ''}</span>
        </li>`;
      })
      .join('');

    listEl.querySelectorAll('.cb-option').forEach((opt) => {
      opt.addEventListener('click', () => {
        const nextVal = opt.getAttribute('data-value') ?? '';
        selectValue(nextVal);
        close();
        trigger.focus();
      });
    });
  }

  function selectValue(nextVal, silent = false) {
    value = nextVal;
    renderTrigger();
    renderList();
    if (!silent && typeof config.onChange === 'function') {
      config.onChange(value);
    }
  }

  function open() {
    if (isOpen) return;
    isOpen = true;
    query = '';
    if (searchInput) searchInput.value = '';
    const idx = items.findIndex((i) => i.value === value);
    activeIndex = idx >= 0 ? idx : 0;
    popover.hidden = false;
    trigger.setAttribute('aria-expanded', 'true');
    container.classList.add('is-open');
    renderList();
    if (searchInput) {
      requestAnimationFrame(() => searchInput.focus());
    }
  }

  function close() {
    if (!isOpen) return;
    isOpen = false;
    popover.hidden = true;
    trigger.setAttribute('aria-expanded', 'false');
    container.classList.remove('is-open');
  }

  trigger.addEventListener('click', () => (isOpen ? close() : open()));

  const handleKeyDown = (e) => {
    const filtered = filteredItems();
    if (e.key === 'Escape') {
      if (isOpen) {
        e.preventDefault();
        close();
        trigger.focus();
      }
      return;
    }
    if (!isOpen && (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      open();
      return;
    }
    if (!isOpen || filtered.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      activeIndex = (activeIndex + 1) % filtered.length;
      renderList();
      listEl.querySelector(`#${uid}-opt-${activeIndex}`)?.scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      activeIndex = (activeIndex - 1 + filtered.length) % filtered.length;
      renderList();
      listEl.querySelector(`#${uid}-opt-${activeIndex}`)?.scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter' && activeIndex >= 0 && filtered[activeIndex]) {
      e.preventDefault();
      selectValue(filtered[activeIndex].value);
      close();
      trigger.focus();
    }
  };

  trigger.addEventListener('keydown', handleKeyDown);
  searchInput?.addEventListener('keydown', handleKeyDown);
  searchInput?.addEventListener('input', () => {
    query = searchInput.value;
    activeIndex = 0;
    renderList();
  });

  document.addEventListener('pointerdown', (e) => {
    if (isOpen && !container.contains(e.target)) {
      close();
    }
  });

  renderTrigger();

  const refreshChrome = () => {
    if (!container.isConnected) return;
    if (searchInput) {
      const label = resolveText(config.searchPlaceholder, t('common.quickFind'));
      searchInput.setAttribute('placeholder', label);
      searchInput.setAttribute('aria-label', label);
    }
    renderTrigger();
    if (isOpen) renderList();
  };
  onLangChange(refreshChrome);

  return {
    getValue: () => value,
    setValue: (nextVal, silent = true) => selectValue(nextVal, silent),
    setItems: (nextItems, keepValue = true) => {
      items = nextItems;
      if (!keepValue || !items.some((i) => i.value === value)) {
        value = items[0]?.value ?? '';
      }
      renderTrigger();
      if (isOpen) renderList();
    },
  };
}
