'use strict';

import { EXTERNAL_ICON_SVG, SOURCE_DIRECTORY, escapeHtml, initShell } from './core.js';

document.addEventListener('DOMContentLoaded', () => {
  initShell('legal');
  const ul = document.getElementById('legal-sources-list');
  if (ul) {
    ul.innerHTML = Object.values(SOURCE_DIRECTORY)
      .map(
        (s) => `<li>
          <strong>${escapeHtml(s.label)}</strong>
          <a class="source-link" href="${escapeHtml(s.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(s.url.replace(/^https?:\/\//, ''))}${EXTERNAL_ICON_SVG}</a>
        </li>`
      )
      .join('');
  }
});
