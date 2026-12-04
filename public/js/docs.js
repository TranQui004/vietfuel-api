'use strict';

import { renderJsonBlock } from './components.js';
import { copyText, escapeHtml, getLang, initShell, onLangChange } from './core.js';

/**
 * Docs page = rendered view of /docs.md (vi) or /docs.en.md (en).
 * The Markdown file is the single source of truth, so humans and LLMs read identical content.
 * The renderer below covers exactly the subset the docs use: headings, paragraphs, lists,
 * blockquotes, tables, fenced code, inline code, bold, links and bare URLs.
 */

const ORIGIN = window.location.origin;
const PROD = 'https://vietfuel-api.tranqui.workers.dev';
let currentMarkdown = '';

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
  // Protect inline code first so its contents are not parsed further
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
        html.push(`<pre data-lang="${escapeHtml(lang)}"><code>${escapeHtml(text)}</code></pre>`);
      }
      continue;
    }

    const heading = line.match(/^(#{1,3})\s+(.*)$/);
    if (heading) {
      const level = heading[1].length;
      const raw = heading[2].trim();
      const id = slugify(raw);
      if (level >= 2) toc.push({ level, text: raw, id });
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

  return { html: html.join('\n'), toc, jsonBlocks };
}

async function loadDocs() {
  const lang = getLang();
  const path = lang === 'en' ? '/docs.en.md' : '/docs.md';
  const body = document.getElementById('md-body');
  const tocEl = document.getElementById('md-toc');
  const rawLink = document.getElementById('md-raw');
  const label = document.getElementById('md-source-label');

  if (rawLink) rawLink.setAttribute('href', path);
  if (label) label.textContent = `${ORIGIN}${path}`;
  document.querySelectorAll('.audience-card').forEach((card) => {
    const anchor = card.getAttribute(lang === 'en' ? 'data-anchor-en' : 'data-anchor-vi');
    if (anchor) card.setAttribute('href', `#${anchor}`);
  });

  try {
    const res = await fetch(path, { headers: { Accept: 'text/markdown, text/plain' } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    currentMarkdown = (await res.text()).replaceAll(PROD, ORIGIN);

    const { html, toc, jsonBlocks } = renderMarkdown(currentMarkdown);
    if (body) body.innerHTML = html;

    body?.querySelectorAll('.md-json').forEach((el) => {
      const idx = Number(el.getAttribute('data-json-index'));
      renderJsonBlock(el, jsonBlocks[idx] ?? '{}', { label: 'application/json' });
    });

    if (tocEl) {
      tocEl.innerHTML = toc
        .map(
          (h) =>
            `<li><a href="#${h.id}" class="${h.level === 3 ? 'is-sub' : ''}">${escapeHtml(h.text)}</a></li>`
        )
        .join('');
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
  initShell('docs');

  document.getElementById('md-copy')?.addEventListener('click', () => {
    if (currentMarkdown) copyText(currentMarkdown);
  });

  onLangChange(() => loadDocs());
  loadDocs();
});
