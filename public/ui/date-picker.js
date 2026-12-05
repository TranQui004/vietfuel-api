'use strict';

import { escapeHtml, getLang, onLangChange } from '../js/core.js';
import { ICON_CALENDAR, ICON_CHEVRON_LEFT, ICON_CHEVRON_RIGHT, ICON_CLEAR } from './icons.js';

const MONTHS_VI = [
  'Tháng 1', 'Tháng 2', 'Tháng 3', 'Tháng 4', 'Tháng 5', 'Tháng 6',
  'Tháng 7', 'Tháng 8', 'Tháng 9', 'Tháng 10', 'Tháng 11', 'Tháng 12',
];
const MONTHS_EN = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const WEEKDAYS_VI = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
const WEEKDAYS_EN = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

function toIso(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseIso(iso) {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d ? dt : null;
}

function formatDisplay(iso) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-');
  return y && m && d ? `${d}/${m}/${y}` : iso;
}

const resolveText = (v, fallback) => (typeof v === 'function' ? v() : (v ?? fallback));

/**
 * Custom Calendar Date Picker UI Component (replaces native browser showPicker()).
 * Supports VI/EN localization, range highlighting (via getRangePeer), Today/Clear actions,
 * and full click-outside / Escape dismissal.
 */
export function createDatePicker(container, config = {}) {
  if (!container) return null;

  let value = config.value || '';
  let isOpen = false;
  const initDate = parseIso(value) || new Date();
  let viewYear = initDate.getFullYear();
  let viewMonth = initDate.getMonth();
  const uid = `dp-${Math.random().toString(36).slice(2, 8)}`;

  container.className = 'datepicker';
  container.innerHTML = `
    <div class="dp-control">
      <button type="button" class="dp-trigger" id="${uid}-trigger" aria-haspopup="dialog" aria-expanded="false" aria-controls="${uid}-pop">
        <span class="dp-icon">${ICON_CALENDAR}</span>
        <span class="dp-label-wrap">
          <span class="dp-prefix"></span>
          <span class="dp-value tabular"></span>
        </span>
      </button>
      <button type="button" class="dp-clear" hidden aria-label="Clear">${ICON_CLEAR}</button>
    </div>
    <div class="dp-popover" id="${uid}-pop" role="dialog" aria-modal="false" hidden>
      <div class="dp-head">
        <button type="button" class="dp-nav" data-dp-prev>${ICON_CHEVRON_LEFT}</button>
        <strong class="dp-month-label"></strong>
        <button type="button" class="dp-nav" data-dp-next>${ICON_CHEVRON_RIGHT}</button>
      </div>
      <div class="dp-weekdays"></div>
      <div class="dp-grid"></div>
      <div class="dp-foot">
        <button type="button" class="dp-foot-btn" data-dp-today></button>
        <button type="button" class="dp-foot-btn" data-dp-clear></button>
      </div>
    </div>
  `;

  const trigger = container.querySelector('.dp-trigger');
  const prefixEl = container.querySelector('.dp-prefix');
  const valueEl = container.querySelector('.dp-value');
  const clearInlineBtn = container.querySelector('.dp-clear');
  const popover = container.querySelector('.dp-popover');
  const monthLabel = container.querySelector('.dp-month-label');
  const weekdaysEl = container.querySelector('.dp-weekdays');
  const gridEl = container.querySelector('.dp-grid');
  const prevBtn = container.querySelector('[data-dp-prev]');
  const nextBtn = container.querySelector('[data-dp-next]');
  const todayBtn = container.querySelector('[data-dp-today]');
  const clearFootBtn = container.querySelector('[data-dp-clear]');

  function renderTrigger() {
    const lang = getLang();
    const prefix = resolveText(config.label, '');
    const placeholder = resolveText(config.placeholder, lang === 'en' ? 'dd/mm/yyyy' : 'dd/mm/yyyy');
    if (prefixEl) {
      prefixEl.textContent = prefix;
      prefixEl.hidden = !prefix;
    }
    if (valueEl) {
      valueEl.textContent = value ? formatDisplay(value) : placeholder;
      valueEl.classList.toggle('is-placeholder', !value);
    }
    if (clearInlineBtn) {
      clearInlineBtn.hidden = !value;
      clearInlineBtn.setAttribute('aria-label', lang === 'en' ? 'Clear date' : 'Xóa ngày');
    }
  }

  function renderCalendar() {
    const lang = getLang();
    const months = lang === 'en' ? MONTHS_EN : MONTHS_VI;
    const weekdays = lang === 'en' ? WEEKDAYS_EN : WEEKDAYS_VI;

    if (monthLabel) monthLabel.textContent = `${months[viewMonth]}, ${viewYear}`;
    if (prevBtn) prevBtn.setAttribute('aria-label', lang === 'en' ? 'Previous month' : 'Tháng trước');
    if (nextBtn) nextBtn.setAttribute('aria-label', lang === 'en' ? 'Next month' : 'Tháng sau');
    if (todayBtn) todayBtn.textContent = lang === 'en' ? 'Today' : 'Hôm nay';
    if (clearFootBtn) clearFootBtn.textContent = lang === 'en' ? 'Clear' : 'Xóa';

    if (weekdaysEl) {
      weekdaysEl.innerHTML = weekdays.map((d) => `<span>${d}</span>`).join('');
    }

    const firstDay = new Date(viewYear, viewMonth, 1);
    const startOffset = (firstDay.getDay() + 6) % 7; // Monday = 0
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const todayIso = toIso(new Date());

    const range = typeof config.getRange === 'function' ? config.getRange() : null;
    const rangeStart = range?.start || '';
    const rangeEnd = range?.end || '';

    const cells = [];
    for (let i = 0; i < startOffset; i++) {
      cells.push('<span class="dp-pad" aria-hidden="true"></span>');
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const iso = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const isSelected = iso === value;
      const isToday = iso === todayIso;
      const inRange =
        rangeStart && rangeEnd && rangeStart <= rangeEnd && iso > rangeStart && iso < rangeEnd;
      const isEdge = (rangeStart && iso === rangeStart) || (rangeEnd && iso === rangeEnd);

      const cls = [
        'dp-day',
        isSelected || isEdge ? 'is-selected' : '',
        isToday ? 'is-today' : '',
        inRange ? 'is-in-range' : '',
      ]
        .filter(Boolean)
        .join(' ');

      cells.push(
        `<button type="button" class="${cls}" data-iso="${iso}" aria-pressed="${String(isSelected)}">${day}</button>`
      );
    }

    if (gridEl) {
      gridEl.innerHTML = cells.join('');
      gridEl.querySelectorAll('.dp-day').forEach((btn) => {
        btn.addEventListener('click', () => {
          const nextIso = btn.getAttribute('data-iso') || '';
          setValue(nextIso, false);
          close();
          trigger?.focus();
        });
      });
    }
  }

  function setValue(nextIso, silent = true) {
    value = nextIso || '';
    const dt = parseIso(value);
    if (dt) {
      viewYear = dt.getFullYear();
      viewMonth = dt.getMonth();
    }
    renderTrigger();
    if (isOpen) renderCalendar();
    if (!silent && typeof config.onChange === 'function') {
      config.onChange(value);
    }
  }

  function open() {
    if (isOpen) return;
    isOpen = true;
    const dt = parseIso(value) || new Date();
    viewYear = dt.getFullYear();
    viewMonth = dt.getMonth();
    renderCalendar();
    popover.hidden = false;
    trigger?.setAttribute('aria-expanded', 'true');
    container.classList.add('is-open');
  }

  function close() {
    if (!isOpen) return;
    isOpen = false;
    popover.hidden = true;
    trigger?.setAttribute('aria-expanded', 'false');
    container.classList.remove('is-open');
  }

  trigger?.addEventListener('click', () => (isOpen ? close() : open()));

  clearInlineBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    setValue('', false);
  });

  prevBtn?.addEventListener('click', () => {
    viewMonth -= 1;
    if (viewMonth < 0) {
      viewMonth = 11;
      viewYear -= 1;
    }
    renderCalendar();
  });

  nextBtn?.addEventListener('click', () => {
    viewMonth += 1;
    if (viewMonth > 11) {
      viewMonth = 0;
      viewYear += 1;
    }
    renderCalendar();
  });

  todayBtn?.addEventListener('click', () => {
    setValue(toIso(new Date()), false);
    close();
  });

  clearFootBtn?.addEventListener('click', () => {
    setValue('', false);
    close();
  });

  document.addEventListener('pointerdown', (e) => {
    if (isOpen && !container.contains(e.target)) close();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isOpen) {
      close();
      trigger?.focus();
    }
  });

  onLangChange(() => {
    if (!container.isConnected) return;
    renderTrigger();
    if (isOpen) renderCalendar();
  });

  renderTrigger();

  return {
    getValue: () => value,
    setValue: (nextIso, silent = true) => setValue(nextIso, silent),
    open,
    close,
  };
}
