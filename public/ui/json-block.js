'use strict';

import { copyText, escapeHtml, getLang, onLangChange } from '../js/core.js';
import { ICON_CHECK, ICON_COPY, ICON_SEARCH, ICON_TREE_CHEVRON } from './icons.js';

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

function jsonTypeOf(val) {
  if (val === null) return 'null';
  if (Array.isArray(val)) return 'array';
  return typeof val;
}

function countJsonKeys(val) {
  if (val === null || typeof val !== 'object') return 0;
  if (Array.isArray(val)) {
    return val.reduce((acc, item) => acc + 1 + countJsonKeys(item), 0);
  }
  const keys = Object.keys(val);
  return keys.reduce((acc, k) => acc + 1 + countJsonKeys(val[k]), 0);
}

function pluralCount(n, type, lang) {
  if (lang === 'en') {
    if (type === 'array') return `${n} ${n === 1 ? 'item' : 'items'}`;
    return `${n} ${n === 1 ? 'key' : 'keys'}`;
  }
  return type === 'array' ? `${n} mục` : `${n} khóa`;
}

function formatPrimitiveHtml(val) {
  if (val === null) return '<span class="jnull">null</span>';
  if (typeof val === 'string') return `<span class="js">&quot;${escapeHtml(val)}&quot;</span>`;
  if (typeof val === 'number') return `<span class="jn">${String(val)}</span>`;
  if (typeof val === 'boolean') return `<span class="jb">${String(val)}</span>`;
  return escapeHtml(String(val));
}

function matchesFilter(key, val, q) {
  if (!q) return true;
  if (key !== null && String(key).toLowerCase().includes(q)) return true;
  if (val === null) return 'null'.includes(q);
  if (typeof val !== 'object') return String(val).toLowerCase().includes(q);
  if (Array.isArray(val)) {
    return val.some((item, idx) => matchesFilter(String(idx), item, q));
  }
  return Object.entries(val).some(([k, v]) => matchesFilter(k, v, q));
}

const jsonBlocks = new Set();
let jsonLangHooked = false;

/**
 * JSON Block UI Component — Collapsible interactive JSON Tree with Key Search, Expand/Collapse & Per-Node Copy.
 */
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

  let parsed = null;
  let isValidJson = false;
  let raw = '';

  if (typeof payload === 'string') {
    raw = payload;
    try {
      parsed = JSON.parse(payload);
      isValidJson = true;
      raw = JSON.stringify(parsed, null, 2);
    } catch {
      isValidJson = false;
    }
  } else {
    parsed = payload;
    isValidJson = true;
    raw = JSON.stringify(payload, null, 2);
  }

  const byteSize = new TextEncoder().encode(raw).length;
  const lang = getLang();
  const label = options.label || 'response.json';
  const method = options.method || '';
  const status = options.status || null;
  const latencyMs = options.latencyMs ?? null;
  const cacheHeader = options.cacheHeader || null;
  const totalKeys = isValidJson ? countJsonKeys(parsed) : 0;

  const statusHtml = status
    ? `<span class="badge ${status >= 200 && status < 300 ? 'badge-ok' : 'badge-err'}">${status}</span>`
    : '';
  const methodHtml = method
    ? `<span class="method-badge ${method === 'POST' ? 'method-post' : 'method-get'}">${escapeHtml(method)}</span>`
    : '';

  const rootType = isValidJson ? jsonTypeOf(parsed) : 'text';
  const defaultFootPath = `root · ${rootType}`;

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
          ${
            isValidJson
              ? `<div class="jb-search">
                  ${ICON_SEARCH}
                  <input type="search" class="jb-search-input" data-jb-search placeholder="${lang === 'en' ? 'Search keys' : 'Tìm khóa'}" aria-label="${lang === 'en' ? 'Search JSON keys' : 'Tìm khóa JSON'}">
                </div>
                <button type="button" class="jb-pill-btn" data-jb-expand>${lang === 'en' ? 'Expand all' : 'Mở rộng'}</button>`
              : ''
          }
          <button type="button" class="jb-icon-btn" data-jb-copy title="${lang === 'en' ? 'Copy JSON' : 'Sao chép JSON'}" aria-label="${lang === 'en' ? 'Copy JSON' : 'Sao chép JSON'}">
            <span class="icon-swap">
              <span class="icon-a">${ICON_COPY}</span>
              <span class="icon-b">${ICON_CHECK}</span>
            </span>
          </button>
        </div>
      </div>
      <div class="json-block-body" tabindex="0" role="region" aria-label="${lang === 'en' ? 'JSON output' : 'Dữ liệu JSON'}">
        <div class="json-tree" data-jb-tree></div>
      </div>
      <div class="json-block-foot">
        <span class="jb-foot-path" data-jb-path>${escapeHtml(defaultFootPath)}</span>
        <span class="jb-foot-count tabular">${isValidJson ? `${pluralCount(totalKeys, 'object', lang)} · ` : ''}${formatBytes(byteSize)}</span>
      </div>
    </div>
  `;

  const treeHost = container.querySelector('[data-jb-tree]');
  const footPath = container.querySelector('[data-jb-path]');
  const searchInput = container.querySelector('[data-jb-search]');
  const expandBtn = container.querySelector('[data-jb-expand]');
  const copyAllBtn = container.querySelector('[data-jb-copy]');

  copyAllBtn?.addEventListener('click', async () => {
    await copyText(raw);
    copyAllBtn.classList.add('is-copied');
    setTimeout(() => copyAllBtn.classList.remove('is-copied'), 1600);
  });

  if (!isValidJson || parsed === null || typeof parsed !== 'object') {
    const lines = raw.split('\n');
    if (treeHost) {
      treeHost.innerHTML = `<div class="jb-lines">${lines
        .map(
          (line, idx) =>
            `<div class="jb-line"><span class="jb-ln" aria-hidden="true">${idx + 1}</span><span class="jb-code">${highlightJsonLine(line) || ' '}</span></div>`
        )
        .join('')}</div>`;
    }
    return;
  }

  let expandedAll = false;
  let filterQuery = '';
  const openPaths = new Set();

  function collectCollapsiblePaths(val, prefix) {
    if (val === null || typeof val !== 'object') return;
    if (Array.isArray(val)) {
      val.forEach((item, idx) => {
        const p = `${prefix}[${idx}]`;
        if (item && typeof item === 'object') {
          openPaths.add(p);
          collectCollapsiblePaths(item, p);
        }
      });
    } else {
      Object.entries(val).forEach(([k, v]) => {
        const p = prefix ? `${prefix}.${k}` : k;
        if (v && typeof v === 'object') {
          openPaths.add(p);
          collectCollapsiblePaths(v, p);
        }
      });
    }
  }

  function renderTree() {
    if (!treeHost) return;
    treeHost.innerHTML = '';
    const q = filterQuery.trim().toLowerCase();

    const buildEntries = (obj, parentPath, depth) => {
      const entries = Array.isArray(obj)
        ? obj.map((v, i) => [String(i), v, true])
        : Object.entries(obj).map(([k, v]) => [k, v, false]);

      const frag = document.createDocumentFragment();

      for (const [key, val, isIndex] of entries) {
        if (q && !matchesFilter(key, val, q)) continue;

        const path = isIndex ? `${parentPath}[${key}]` : parentPath ? `${parentPath}.${key}` : key;
        const type = jsonTypeOf(val);
        const isContainer = type === 'object' || type === 'array';
        const isOpen = isContainer && (Boolean(q) || openPaths.has(path));

        const row = document.createElement('div');
        row.className = `jt-row${isContainer ? ' is-branch' : ''}${isOpen ? ' is-open' : ''}`;
        row.style.setProperty('--jt-depth', String(depth));

        const keyMatch = q && key.toLowerCase().includes(q);
        const keyHtml = isIndex
          ? `<span class="jt-idx">${escapeHtml(key)}</span>`
          : `<span class="jt-key${keyMatch ? ' is-hit' : ''}">${escapeHtml(key)}</span>`;

        if (isContainer) {
          const count = type === 'array' ? val.length : Object.keys(val).length;
          const preview =
            type === 'array'
              ? `<span class="jt-brace">[…]</span> <span class="jt-count">${escapeHtml(pluralCount(count, 'array', lang))}</span>`
              : `<span class="jt-brace">{…}</span> <span class="jt-count">${escapeHtml(pluralCount(count, 'object', lang))}</span>`;

          row.innerHTML = `
            <button type="button" class="jt-toggle" aria-expanded="${String(isOpen)}">
              ${ICON_TREE_CHEVRON}
              ${keyHtml}<span class="jt-colon">:</span>
              <span class="jt-summary">${isOpen ? (type === 'array' ? '[' : '{') : preview}</span>
            </button>
            <button type="button" class="jt-copy" title="${lang === 'en' ? 'Copy node' : 'Sao chép nhánh'}" aria-label="${lang === 'en' ? 'Copy node' : 'Sao chép nhánh'}">
              <span class="icon-swap"><span class="icon-a">${ICON_COPY}</span><span class="icon-b">${ICON_CHECK}</span></span>
            </button>
          `;

          row.querySelector('.jt-toggle')?.addEventListener('click', () => {
            if (openPaths.has(path)) openPaths.delete(path);
            else openPaths.add(path);
            if (footPath) footPath.textContent = `${path} · ${type}`;
            renderTree();
          });
        } else {
          row.innerHTML = `
            <div class="jt-leaf">
              <span class="jt-spacer" aria-hidden="true"></span>
              ${keyHtml}<span class="jt-colon">:</span>
              <span class="jt-val">${formatPrimitiveHtml(val)}</span>
            </div>
            <button type="button" class="jt-copy" title="${lang === 'en' ? 'Copy value' : 'Sao chép giá trị'}" aria-label="${lang === 'en' ? 'Copy value' : 'Sao chép giá trị'}">
              <span class="icon-swap"><span class="icon-a">${ICON_COPY}</span><span class="icon-b">${ICON_CHECK}</span></span>
            </button>
          `;
        }

        row.addEventListener('pointerenter', () => {
          if (footPath) footPath.textContent = `${path} · ${type}`;
        });

        const nodeCopyBtn = row.querySelector('.jt-copy');
        nodeCopyBtn?.addEventListener('click', async (e) => {
          e.stopPropagation();
          const text = typeof val === 'string' ? val : JSON.stringify(val, null, 2);
          await copyText(text);
          nodeCopyBtn.classList.add('is-copied');
          setTimeout(() => nodeCopyBtn.classList.remove('is-copied'), 1400);
        });

        frag.appendChild(row);

        if (isContainer && isOpen) {
          frag.appendChild(buildEntries(val, path, depth + 1));
        }
      }

      return frag;
    };

    const content = buildEntries(parsed, '', 0);
    if (!content.childNodes.length) {
      treeHost.innerHTML = `<div class="jt-empty">${escapeHtml(
        lang === 'en' ? `No keys matching "${filterQuery}"` : `Không tìm thấy khóa khớp "${filterQuery}"`
      )}</div>`;
    } else {
      treeHost.appendChild(content);
    }
  }

  expandBtn?.addEventListener('click', () => {
    expandedAll = !expandedAll;
    openPaths.clear();
    if (expandedAll) collectCollapsiblePaths(parsed, '');
    expandBtn.textContent = expandedAll
      ? lang === 'en'
        ? 'Collapse all'
        : 'Thu gọn'
      : lang === 'en'
        ? 'Expand all'
        : 'Mở rộng';
    renderTree();
  });

  searchInput?.addEventListener('input', () => {
    filterQuery = searchInput.value;
    renderTree();
  });

  renderTree();
}
