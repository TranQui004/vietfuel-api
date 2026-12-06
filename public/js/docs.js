'use strict';

import { initMobileTocToggle, mountRailToc, renderCodeBlock, renderJsonBlock } from '../ui/index.js';
import { copyText, escapeHtml, getLang, initShell, onLangChange } from './core.js';

/**
 * Docs page = rendered view of /docs.md (vi) or /docs.en.md (en).
 * Single source of truth for humans and LLMs, using the shared /ui/ library:
 * - Syntax-highlighted Code Block & JSON Tree Block
 * - Shared SVG Rail TOC with scrollable sticky sidebar & mobile drawer
 * - Compact "Open" dropdown menu grouping raw .md, llms.txt & openapi.json
 */

const ORIGIN = window.location.origin;
const PROD = 'https://vietfuel-api.tranqui.workers.dev';
const DOCS_MODE = document.getElementById('main-content')?.getAttribute('data-docs-mode') === 'dev' ? 'dev' : 'user';

let currentMarkdown = '';
let teardownRailToc = null;

function slugify(text) {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-');
}

function inline(text) {
  const codes = [];
  let out = text.replace(/`([^`]+)`/g, (_, code) => {
    codes.push(`<code>${escapeHtml(code)}</code>`);
    return `\u0000${codes.length - 1}\u0000`;
  });

  out = escapeHtml(out);
  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  out = out.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label, href) => {
    const external = /^https?:\/\//.test(href);
    return `<a href="${href}"${external ? ' target="_blank" rel="noopener noreferrer"' : ''}>${label}</a>`;
  });
  out = out.replace(/(^|[\s(])(https?:\/\/[^\s<)|]+)/g, (_, pre, url) => {
    return `${pre}<a href="${url}" target="_blank" rel="noopener noreferrer">${url}</a>`;
  });
  out = out.replace(/\\\|/g, '|');

  return out.replace(/\u0000(\d+)\u0000/g, (_, i) => codes[Number(i)] ?? '');
}

function splitRow(line) {
  const cells = [];
  let buf = '';
  const body = line.trim().replace(/^\|/, '').replace(/\|$/, '');
  for (let i = 0; i < body.length; i++) {
    const ch = body[i];
    if (ch === '\\' && body[i + 1] === '|') {
      buf += '\\|';
      i++;
    } else if (ch === '|') {
      cells.push(buf.trim());
      buf = '';
    } else {
      buf += ch;
    }
  }
  cells.push(buf.trim());
  return cells;
}

function renderMarkdown(md) {
  const lines = md.replace(/\r\n/g, '\n').split('\n');
  const html = [];
  const toc = [];
  const jsonBlocks = [];
  const codeBlocks = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i] ?? '';

    if (/^```/.test(line)) {
      const lang = line.slice(3).trim();
      const code = [];
      i++;
      while (i < lines.length && !/^```/.test(lines[i] ?? '')) {
        code.push(lines[i]);
        i++;
      }
      i++;
      const text = code.join('\n').replaceAll(PROD, ORIGIN);
      if (lang === 'json') {
        jsonBlocks.push(text);
        html.push(`<div class="md-json" data-json-index="${jsonBlocks.length - 1}"></div>`);
      } else {
        codeBlocks.push({ lang: lang || 'text', text });
        html.push(`<div class="md-code" data-code-index="${codeBlocks.length - 1}"></div>`);
      }
      continue;
    }

    const heading = line.match(/^(#{1,3})\s+(.*)$/);
    if (heading) {
      const level = heading[1].length;
      const raw = heading[2].trim();
      const id = slugify(raw);
      if (level >= 2) toc.push({ level, depth: level === 3 ? 1 : 0, text: raw, id });
      const methodMatch = raw.match(/^(GET|POST)\s+(.+)$/);
      const content = methodMatch
        ? `<span class="method-badge ${methodMatch[1] === 'POST' ? 'method-post' : 'method-get'}">${methodMatch[1]}</span><code>${escapeHtml(methodMatch[2])}</code>`
        : inline(raw);
      html.push(`<h${level} id="${id}">${content}<a class="md-anchor" href="#${id}" aria-label="Link">#</a></h${level}>`);
      i++;
      continue;
    }

    if (/^\|/.test(line) && /^\|\s*-/.test(lines[i + 1] ?? '')) {
      const header = splitRow(line);
      i += 2;
      const rows = [];
      while (i < lines.length && /^\|/.test(lines[i] ?? '')) {
        rows.push(splitRow(lines[i]));
        i++;
      }
      html.push(`<div class="table-frame"><table class="data-table"><thead><tr>${header
        .map((h) => `<th scope="col">${inline(h)}</th>`)
        .join('')}</tr></thead><tbody>${rows
        .map((r) => `<tr>${r.map((c) => `<td style="white-space:normal">${inline(c)}</td>`).join('')}</tr>`)
        .join('')}</tbody></table></div>`);
      continue;
    }

    if (/^>\s?/.test(line)) {
      const quote = [];
      while (i < lines.length && /^>\s?/.test(lines[i] ?? '')) {
        quote.push((lines[i] ?? '').replace(/^>\s?/, ''));
        i++;
      }
      html.push(`<blockquote><p>${inline(quote.join(' '))}</p></blockquote>`);
      continue;
    }

    if (/^[-*]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i] ?? '')) {
        items.push((lines[i] ?? '').replace(/^[-*]\s+/, ''));
        i++;
      }
      html.push(`<ul>${items.map((it) => `<li>${inline(it)}</li>`).join('')}</ul>`);
      continue;
    }

    if (!line.trim()) {
      i++;
      continue;
    }

    const para = [];
    while (
      i < lines.length &&
      (lines[i] ?? '').trim() &&
      !/^(#{1,3}\s|```|\||>|[-*]\s)/.test(lines[i] ?? '')
    ) {
      para.push(lines[i]);
      i++;
    }
    html.push(`<p>${inline(para.join(' '))}</p>`);
  }

  return { html: html.join('\n'), toc, jsonBlocks, codeBlocks };
}

function initOpenMenu() {
  const wrap = document.getElementById('md-open-menu');
  const trigger = document.getElementById('md-open-trigger');
  const popover = document.getElementById('md-open-list');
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

async function loadDocs() {
  const lang = getLang();
  const baseName = DOCS_MODE === 'dev' ? 'dev-docs' : 'docs';
  const path = lang === 'en' ? `/${baseName}.en.md` : `/${baseName}.md`;
  const body = document.getElementById('md-body');
  const tocEl = document.getElementById('md-toc');
  const rawLink = document.getElementById('md-raw');
  const rawPath = document.getElementById('md-raw-path');

  if (rawLink) rawLink.setAttribute('href', path);
  if (rawPath) rawPath.textContent = path;

  document.querySelectorAll('.audience-card').forEach((card) => {
    const anchor = card.getAttribute(lang === 'en' ? 'data-anchor-en' : 'data-anchor-vi');
    if (anchor) card.setAttribute('href', `#${anchor}`);
  });

  try {
    const res = await fetch(path, { headers: { Accept: 'text/markdown, text/plain' } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    currentMarkdown = (await res.text()).replaceAll(PROD, ORIGIN);

    const { html, toc, jsonBlocks, codeBlocks } = renderMarkdown(currentMarkdown);
    if (body) body.innerHTML = html;

    body?.querySelectorAll('.md-json').forEach((el) => {
      const idx = Number(el.getAttribute('data-json-index'));
      renderJsonBlock(el, jsonBlocks[idx] ?? '{}', { label: 'application/json' });
    });

    body?.querySelectorAll('.md-code').forEach((el) => {
      const idx = Number(el.getAttribute('data-code-index'));
      const block = codeBlocks[idx];
      if (block) renderCodeBlock(el, block.text, { lang: block.lang });
    });

    if (tocEl) {
      if (teardownRailToc) teardownRailToc();
      teardownRailToc = mountRailToc(tocEl, toc, {
        sidebarEl: document.getElementById('docs-sidebar'),
        toggleBtn: document.getElementById('docs-toc-toggle'),
        currentLabelEl: document.getElementById('docs-toc-current'),
      });
    }

    if (window.location.hash) {
      document.getElementById(window.location.hash.slice(1))?.scrollIntoView();
    }
  } catch (err) {
    if (body) {
      body.innerHTML = `<p class="empty-cell">${escapeHtml(
        lang === 'en' ? `Unable to load ${path}: ${err.message}` : `Không tải được ${path}: ${err.message}`
      )}</p>`;
    }
  }
}

document.addEventListener('DOMContentLoaded', () => {
  initShell(DOCS_MODE === 'dev' ? 'devDocs' : 'docs');
  initOpenMenu();
  initMobileTocToggle(document.getElementById('docs-sidebar'), document.getElementById('docs-toc-toggle'));

  document.getElementById('md-copy')?.addEventListener('click', () => {
    if (currentMarkdown) copyText(currentMarkdown);
  });

  onLangChange(() => loadDocs());
  loadDocs();
});
