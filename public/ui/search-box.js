'use strict';

import { t } from '../js/core.js';
import { ICON_CLEAR, ICON_SEARCH } from './icons.js';

/**
 * Search Box UI Component — Leading icon, clear button, and optional keyboard shortcut (`/`).
 */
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
