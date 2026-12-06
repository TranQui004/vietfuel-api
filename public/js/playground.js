'use strict';

import { createCombobox, renderJsonBlock } from './components.js';
import { announce, copyText, getLang, initShell, onLangChange, t } from './core.js';

const ORIGIN = window.location.origin;
let lastResponseText = '';
let selectedMethod = 'GET';
let methodCombobox = null;

function buildCurlCommand() {
  const method = selectedMethod || 'GET';
  const path = document.getElementById('pg-path')?.value?.trim() || '/api/v1/fuel-prices';
  const token = document.getElementById('pg-token')?.value?.trim() || '';
  const url = `${ORIGIN}${path.startsWith('/') ? path : `/${path}`}`;

  const parts = ['curl', '-s'];
  if (method !== 'GET') parts.push(`-X ${method}`);
  if (token) parts.push(`-H "Authorization: Bearer ${token}"`);
  parts.push(`"${url}"`);
  return parts.join(' ');
}

function buildPowerShellCommand() {
  const method = selectedMethod || 'GET';
  const path = document.getElementById('pg-path')?.value?.trim() || '/api/v1/fuel-prices';
  const token = document.getElementById('pg-token')?.value?.trim() || '';
  const url = `${ORIGIN}${path.startsWith('/') ? path : `/${path}`}`;

  const parts = [`Invoke-RestMethod -Uri "${url}"`];
  if (method !== 'GET') parts.push(`-Method ${method}`);
  if (token) parts.push(`-Headers @{ Authorization = "Bearer ${token}" }`);
  return parts.join(' ');
}

async function executeRequest() {
  const method = selectedMethod || 'GET';
  const rawPath = document.getElementById('pg-path')?.value?.trim() || '/api/v1/fuel-prices';
  const path = rawPath.startsWith('/') ? rawPath : `/${rawPath}`;
  const token = document.getElementById('pg-token')?.value?.trim() || '';

  const sendBtn = document.getElementById('pg-send');
  const outEl = document.getElementById('pg-output');
  const statusWrap = document.getElementById('pg-status-wrap');
  const statusEl = document.getElementById('pg-status');
  const latencyEl = document.getElementById('pg-latency');
  const cacheEl = document.getElementById('pg-cache');
  const rateLimitEl = document.getElementById('pg-ratelimit');

  if (sendBtn) sendBtn.disabled = true;

  const headers = { Accept: 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const started = performance.now();
  try {
    const res = await fetch(path, { method, headers });
    const ms = Math.round(performance.now() - started);
    const contentType = res.headers.get('Content-Type') || '';
    const cacheHdr = res.headers.get('X-Cache') || '—';
    const rlLimit = res.headers.get('X-RateLimit-Limit');
    const rlRem = res.headers.get('X-RateLimit-Remaining');
    const text = await res.text();

    let formatted = text;
    if (contentType.includes('json')) {
      try {
        formatted = JSON.stringify(JSON.parse(text), null, 2);
      } catch {
        // keep raw text
      }
    }

    lastResponseText = formatted;
    renderJsonBlock(outEl, formatted, {
      method,
      label: path,
      status: res.status,
      latencyMs: ms,
      cacheHeader: cacheHdr,
    });

    if (statusWrap) statusWrap.hidden = false;
    if (statusEl) {
      statusEl.textContent = `${res.status} ${res.statusText || ''}`.trim();
      statusEl.className = `badge ${res.ok ? 'badge-ok' : 'badge-err'}`;
    }
    if (latencyEl) latencyEl.textContent = `${ms} ms`;
    if (cacheEl) cacheEl.textContent = `X-Cache: ${cacheHdr}`;
    if (rateLimitEl) {
      if (rlLimit && rlRem !== null) {
        rateLimitEl.hidden = false;
        rateLimitEl.textContent = `RateLimit: ${rlRem}/${rlLimit}`;
      } else {
        rateLimitEl.hidden = true;
      }
    }
  } catch (err) {
    lastResponseText = '';
    renderJsonBlock(outEl, { error: err.message }, { method, label: path, status: 500 });
  } finally {
    if (sendBtn) sendBtn.disabled = false;
  }
}

document.addEventListener('DOMContentLoaded', () => {
  initShell('playground');

  methodCombobox = createCombobox(document.getElementById('pg-method-combobox'), {
    items: [
      { value: 'GET', label: 'GET', badge: 'READ' },
      { value: 'POST', label: 'POST', badge: 'ADMIN' },
    ],
    value: 'GET',
    searchPlaceholder: () => (getLang() === 'en' ? 'Method…' : 'Phương thức…'),
    onChange: (val) => {
      selectedMethod = val || 'GET';
    },
  });

  const outEl = document.getElementById('pg-output');
  const renderHint = () =>
    renderJsonBlock(outEl, { hint: t('pg.hint') }, { method: 'GET', label: '/api/v1/fuel-prices' });
  renderHint();
  onLangChange(() => {
    if (!lastResponseText) renderHint();
  });

  const params = new URLSearchParams(window.location.search);
  const queryEndpoint = params.get('endpoint');
  if (queryEndpoint) {
    const pathInput = document.getElementById('pg-path');
    if (pathInput) pathInput.value = queryEndpoint;
  }

  document.querySelectorAll('.preset-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const method = btn.getAttribute('data-method') || 'GET';
      const path = btn.getAttribute('data-path') || '/api/v1/fuel-prices';
      selectedMethod = method;
      methodCombobox?.setValue(method, true);
      document.getElementById('pg-path').value = path;
      if (method === 'GET') executeRequest();
    });
  });

  document.getElementById('pg-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    executeRequest();
  });

  document.getElementById('pg-copy-json')?.addEventListener('click', () => {
    if (!lastResponseText) {
      announce(getLang() === 'en' ? 'Send a request first.' : 'Hãy gửi request trước khi sao chép JSON.');
      return;
    }
    copyText(lastResponseText);
  });

  document.getElementById('pg-copy-curl')?.addEventListener('click', () => {
    copyText(buildCurlCommand());
  });

  document.getElementById('pg-copy-ps')?.addEventListener('click', () => {
    copyText(buildPowerShellCommand());
  });

  if (queryEndpoint) {
    executeRequest();
  }
});
