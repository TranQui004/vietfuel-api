'use strict';

import { escapeHtml, onLangChange, t } from '../js/core.js';
import { ICON_CHECK, ICON_CHEVRON, ICON_SEARCH } from './icons.js';

const resolveText = (v, fallback) => (typeof v === 'function' ? v() : (v ?? fallback));

/**
 * Combobox UI Component — Accessible searchable dropdown replacing native <select>.
 */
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

  onLangChange(() => {
    if (!container.isConnected) return;
    if (searchInput) {
      const label = resolveText(config.searchPlaceholder, t('common.quickFind'));
      searchInput.setAttribute('placeholder', label);
      searchInput.setAttribute('aria-label', label);
    }
    renderTrigger();
    if (isOpen) renderList();
  });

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
