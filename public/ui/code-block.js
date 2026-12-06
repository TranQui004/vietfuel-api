'use strict';

import { copyText, escapeHtml, getLang, onLangChange, t } from '../js/core.js';
import { ICON_CHECK, ICON_CODE, ICON_COPY, ICON_TERMINAL } from './icons.js';

const CODE_LANG_META = {
  curl: { label: 'cURL', family: 'shell' },
  bash: { label: 'Bash', family: 'shell' },
  sh: { label: 'Shell', family: 'shell' },
  shell: { label: 'Shell', family: 'shell' },
  cli: { label: 'Terminal CLI', family: 'shell' },
  terminal: { label: 'Terminal', family: 'shell' },
  powershell: { label: 'PowerShell', family: 'shell' },
  cmd: { label: 'CMD', family: 'shell' },
  js: { label: 'JavaScript', family: 'js' },
  javascript: { label: 'JavaScript', family: 'js' },
  ts: { label: 'TypeScript', family: 'js' },
  typescript: { label: 'TypeScript', family: 'js' },
  py: { label: 'Python', family: 'py' },
  python: { label: 'Python', family: 'py' },
  php: { label: 'PHP', family: 'php' },
  text: { label: 'Text', family: 'text' },
  txt: { label: 'Text', family: 'text' },
};

function highlightCodeLine(line, family) {
  const escaped = escapeHtml(line);
  if (!escaped.trim()) return ' ';

  if (family === 'shell') {
    if (/^\s*#/.test(line)) return `<span class="ck-comment">${escaped}</span>`;
    return escaped.replace(
      /(#[^\n]*$)|(&quot;[^&]*?&quot;|&#39;[^&]*?&#39;|'[^']*?')|(https?:\/\/[^\s"'<>]+)|(\s--?[a-zA-Z0-9-]+)|(\b(?:vietfuel|curl\.exe|curl|Invoke-RestMethod|Format-Table|npm|npx|node|jq|git|docker|wrangler|cd|cp)\b)/g,
      (m, comment, str, url, flag, cmd) => {
        if (comment) return `<span class="ck-comment">${comment}</span>`;
        if (str) return `<span class="ck-str">${str}</span>`;
        if (url) return `<span class="ck-url">${url}</span>`;
        if (flag) return `<span class="ck-flag">${flag}</span>`;
        if (cmd) return `<span class="ck-kw">${cmd}</span>`;
        return m;
      }
    );
  }

  if (family === 'py') {
    if (/^\s*#/.test(line)) return `<span class="ck-comment">${escaped}</span>`;
    return escaped.replace(
      /(#[^\n]*$)|(&quot;[^&]*?&quot;|'[^']*?')|\b(import|from|for|in|if|else|elif|def|return|as|with|try|except|True|False|None|print)\b|(\b\d+(?:\.\d+)?\b)/g,
      (m, comment, str, kw, num) => {
        if (comment) return `<span class="ck-comment">${comment}</span>`;
        if (str) return `<span class="ck-str">${str}</span>`;
        if (kw) return `<span class="ck-kw">${kw}</span>`;
        if (num) return `<span class="ck-num">${num}</span>`;
        return m;
      }
    );
  }

  if (family === 'js' || family === 'php') {
    if (/^\s*\/\//.test(line)) return `<span class="ck-comment">${escaped}</span>`;
    return escaped.replace(
      /(\/\/[^\n]*$)|(&quot;[^&]*?&quot;|'[^']*?'|`[^`]*?`)|\b(const|let|var|await|async|function|return|import|from|export|if|else|for|of|in|new|try|catch|true|false|null|echo|foreach|as)\b|(\b\d+(?:\.\d+)?\b)/g,
      (m, comment, str, kw, num) => {
        if (comment) return `<span class="ck-comment">${comment}</span>`;
        if (str) return `<span class="ck-str">${str}</span>`;
        if (kw) return `<span class="ck-kw">${kw}</span>`;
        if (num) return `<span class="ck-num">${num}</span>`;
        return m;
      }
    );
  }

  return escaped;
}

const codeBlocks = new Set();
let codeLangHooked = false;

function ensureCodeLangHook() {
  if (codeLangHooked) return;
  codeLangHooked = true;
  onLangChange(() => {
    for (const el of codeBlocks) {
      if (!el.isConnected) {
        codeBlocks.delete(el);
        continue;
      }
      if (el.__cb) renderCodeBlock(el, el.__cb.code, el.__cb.options);
    }
  });
}

/**
 * Code Block UI Component — Syntax-highlighted cURL / Terminal / JS / Python / PHP with line numbers & copy.
 */
export function renderCodeBlock(container, code, options = {}) {
  if (!container) return;
  container.__cb = { code, options };
  codeBlocks.add(container);
  ensureCodeLangHook();

  const raw = String(code ?? '').replace(/\n+$/, '');
  const lines = raw.split('\n');
  const langKey = String(options.lang || 'text').toLowerCase();
  const meta = CODE_LANG_META[langKey] || { label: langKey.toUpperCase() || 'CODE', family: 'text' };
  const uiLang = getLang();
  const icon = meta.family === 'shell' ? ICON_TERMINAL : ICON_CODE;
  const title = options.title || '';

  const rowsHtml = lines
    .map(
      (line, idx) =>
        `<div class="jb-line"><span class="jb-ln" aria-hidden="true">${idx + 1}</span><span class="jb-code">${highlightCodeLine(line, meta.family)}</span></div>`
    )
    .join('');

  container.innerHTML = `
    <div class="code-panel" data-lang-family="${meta.family}">
      <div class="code-panel-head">
        <div class="code-panel-title">
          <span class="code-lang-pill">${icon}<span>${escapeHtml(meta.label)}</span></span>
          ${title ? `<span class="code-panel-caption">${escapeHtml(title)}</span>` : ''}
        </div>
        <div class="code-panel-actions">
          <span class="jb-meta tabular">${lines.length} ${uiLang === 'en' ? 'lines' : 'dòng'}</span>
          <button type="button" class="btn btn-code-copy btn-sm" data-cb-copy>
            <span class="icon-swap">
              <span class="icon-a">${ICON_COPY}</span>
              <span class="icon-b">${ICON_CHECK}</span>
            </span>
            <span class="copy-label">${uiLang === 'en' ? 'Copy' : 'Sao chép'}</span>
          </button>
        </div>
      </div>
      <div class="code-panel-body" tabindex="0" role="region" aria-label="${escapeHtml(meta.label)}">
        <div class="jb-lines">${rowsHtml}</div>
      </div>
    </div>
  `;

  const copyBtn = container.querySelector('[data-cb-copy]');
  copyBtn?.addEventListener('click', async () => {
    await copyText(raw);
    copyBtn.classList.add('is-copied');
    const lbl = copyBtn.querySelector('.copy-label');
    if (lbl) lbl.textContent = uiLang === 'en' ? 'Copied' : 'Đã chép';
    setTimeout(() => {
      copyBtn.classList.remove('is-copied');
      if (lbl) lbl.textContent = uiLang === 'en' ? 'Copy' : 'Sao chép';
    }, 1800);
  });
}

export function renderTabbedCodeBlock(container, tabs, activeId, onSelect) {
  if (!container || !Array.isArray(tabs) || tabs.length === 0) return;
  const current = tabs.find((x) => x.id === activeId) || tabs[0];
  const raw = String(current.code ?? '').replace(/\n+$/, '');
  const lines = raw.split('\n');
  const meta = CODE_LANG_META[String(current.lang || current.id).toLowerCase()] || { label: current.label, family: 'text' };
  const uiLang = getLang();

  const rowsHtml = lines
    .map(
      (line, idx) =>
        `<div class="jb-line"><span class="jb-ln" aria-hidden="true">${idx + 1}</span><span class="jb-code">${highlightCodeLine(line, meta.family)}</span></div>`
    )
    .join('');

  container.innerHTML = `
    <div class="code-panel" data-lang-family="${meta.family}">
      <div class="code-panel-head">
        <div class="code-tabs" role="tablist" aria-label="${escapeHtml(t('aria.codeTabs'))}">
          ${tabs
            .map((tab) => {
              const tMeta = CODE_LANG_META[String(tab.lang || tab.id).toLowerCase()] || { family: 'text' };
              const tIcon = tMeta.family === 'shell' ? ICON_TERMINAL : ICON_CODE;
              return `<button type="button" class="code-tab" role="tab" data-tab="${escapeHtml(tab.id)}" aria-selected="${String(tab.id === current.id)}">${tIcon}<span>${escapeHtml(tab.label)}</span></button>`;
            })
            .join('')}
        </div>
        <div class="code-panel-actions">
          <span class="jb-meta tabular">${lines.length} ${uiLang === 'en' ? 'lines' : 'dòng'}</span>
          <button type="button" class="btn btn-code-copy btn-sm" data-cb-copy>
            <span class="icon-swap">
              <span class="icon-a">${ICON_COPY}</span>
              <span class="icon-b">${ICON_CHECK}</span>
            </span>
            <span class="copy-label">${uiLang === 'en' ? 'Copy' : 'Sao chép'}</span>
          </button>
        </div>
      </div>
      <div class="code-panel-body" tabindex="0" role="region" aria-label="${escapeHtml(current.label)}">
        <div class="jb-lines">${rowsHtml}</div>
      </div>
    </div>
  `;

  container.querySelectorAll('.code-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-tab');
      if (id && onSelect) onSelect(id);
    });
  });

  const copyBtn = container.querySelector('[data-cb-copy]');
  copyBtn?.addEventListener('click', async () => {
    await copyText(raw);
    copyBtn.classList.add('is-copied');
    const lbl = copyBtn.querySelector('.copy-label');
    if (lbl) lbl.textContent = uiLang === 'en' ? 'Copied' : 'Đã chép';
    setTimeout(() => {
      copyBtn.classList.remove('is-copied');
      if (lbl) lbl.textContent = uiLang === 'en' ? 'Copy' : 'Sao chép';
    }, 1800);
  });
}
