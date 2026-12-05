'use strict';

const SVG_NS = 'http://www.w3.org/2000/svg';
const RAIL_X = 6;
const INDENT = 14;
const LABEL_GAP = 14;
const OFFSET = 96;
const TURN_SLACK = 2;
const PLANE_HOLE = 4.5;
const PLANE_PATH = 'M12 2 20.5 21 12 17.5 3.5 21z';

function svgEl(tag, attrs = {}) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, String(v));
  }
  return el;
}

function buildRailPath(nodes) {
  if (!nodes.length) return '';
  const pts = [{ x: nodes[0].x, y: 0 }, nodes[0]];
  for (let i = 1; i < nodes.length; i++) {
    const from = nodes[i - 1];
    const to = nodes[i];
    if (from.x !== to.x) {
      const bend = (to.y - from.y) * 0.3;
      pts.push({ x: from.x, y: from.y + bend }, { x: to.x, y: to.y - bend });
    }
    pts.push(to);
  }
  return pts.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
}

function lengthAtY(path, total, y) {
  let lo = 0;
  let hi = total;
  for (let i = 0; i < 22; i++) {
    const mid = (lo + hi) / 2;
    if (path.getPointAtLength(mid).y < y) lo = mid;
    else hi = mid;
  }
  return hi;
}

/**
 * Reusable SVG Rail TOC UI Component (inspired by example-ui/rail-toc).
 * Works on both desktop (scrollable sticky sidebar with spring-guided plane)
 * and mobile (collapsible sticky bar with live active section label).
 */
export function mountRailToc(listEl, items, options = {}) {
  if (!listEl || !items.length) return () => {};

  const sidebar = options.sidebarEl || listEl.closest('.docs-sidebar');
  const toggleBtn = options.toggleBtn || sidebar?.querySelector('.docs-toc-toggle');
  const currentLabelEl = options.currentLabelEl || sidebar?.querySelector('.docs-toc-current');
  const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const maskId = `rail-toc-${Math.random().toString(36).slice(2, 7)}`;

  listEl.innerHTML = '';

  const rowEls = [];
  const btnEls = [];

  items.forEach((item, idx) => {
    const li = document.createElement('li');
    li.className = 'rail-toc-item';

    const btn = document.createElement('button');
    btn.type = 'button';
    const depth = item.depth ?? 0;
    btn.className = `rail-toc-btn${depth ? ' is-sub' : ''}`;
    btn.style.paddingLeft = `${RAIL_X + depth * INDENT + LABEL_GAP}px`;
    btn.textContent = item.text;
    btn.addEventListener('click', () => select(idx));

    li.appendChild(btn);
    listEl.appendChild(li);
    rowEls.push(li);
    btnEls.push(btn);
  });

  const svg = svgEl('svg', { class: 'rail-toc-svg', 'aria-hidden': 'true' });
  const plane = document.createElement('div');
  plane.className = 'rail-toc-plane';
  plane.setAttribute('aria-hidden', 'true');
  plane.innerHTML = `<svg viewBox="0 0 24 24" width="14" height="14" style="overflow:visible"><path d="${PLANE_PATH}" fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>`;

  listEl.prepend(plane);
  listEl.prepend(svg);

  let basePath = null;
  let fillPath = null;
  let dotEls = [];
  let holeEls = [];
  let nodeLengths = [];
  let totalLen = 0;

  let pinned = null;
  let userScrolled = false;
  let placed = false;
  let facing = 1;
  let turnFrom = 0;
  let lastActiveIdx = -1;

  let targetDist = 0;
  let curDist = 0;
  let velDist = 0;
  let targetAngle = 180;
  let curAngle = 180;
  let velAngle = 0;
  let rafId = 0;
  let lastTick = 0;

  function pose(l) {
    if (!basePath || !totalLen) return;
    const clamped = Math.max(0, Math.min(totalLen, l));
    const at = basePath.getPointAtLength(clamped);
    const behind = basePath.getPointAtLength(Math.max(0, clamped - 1));
    const ahead = basePath.getPointAtLength(Math.min(totalLen, clamped + 1));

    for (const hole of holeEls) {
      hole.setAttribute('cx', at.x.toFixed(1));
      hole.setAttribute('cy', at.y.toFixed(1));
    }

    const rawAngle =
      (Math.atan2(ahead.y - behind.y, ahead.x - behind.x) * 180) / Math.PI +
      90 +
      (facing < 0 ? 180 : 0);
    targetAngle = rawAngle + 360 * Math.round((curAngle - rawAngle) / 360);
    if (reduceMotion || !placed) curAngle = targetAngle;

    plane.style.transform = `translate3d(${at.x.toFixed(1)}px, ${at.y.toFixed(1)}px, 0) rotate(${curAngle.toFixed(1)}deg)`;

    if (fillPath) {
      fillPath.style.strokeDashoffset = `${(totalLen - clamped).toFixed(1)}`;
    }

    let reached = 0;
    for (let i = 0; i < nodeLengths.length; i++) {
      const covered = nodeLengths[i] <= clamped + 0.5;
      if (covered) reached = i + 1;
      dotEls[i]?.classList.toggle('is-reached', covered);
    }

    const activeIdx = Math.max(0, reached - 1);
    if (activeIdx !== lastActiveIdx) {
      lastActiveIdx = activeIdx;
      if (currentLabelEl && items[activeIdx]) {
        currentLabelEl.textContent = `· ${items[activeIdx].text}`;
      }
      btnEls.forEach((btn, i) => {
        const isActive = i === activeIdx;
        btn.classList.toggle('is-active', isActive);
        if (isActive) {
          btn.setAttribute('aria-current', 'location');
          // Keep the active TOC item visible inside scrollable sticky sidebar
          if (sidebar && sidebar.scrollHeight > sidebar.clientHeight) {
            const btnTop = btn.offsetTop;
            const btnBottom = btnTop + btn.offsetHeight;
            const viewTop = sidebar.scrollTop;
            const viewBottom = viewTop + sidebar.clientHeight - 40;
            if (btnTop < viewTop + 24 || btnBottom > viewBottom) {
              sidebar.scrollTo({ top: Math.max(0, btnTop - sidebar.clientHeight * 0.35), behavior: 'smooth' });
            }
          }
        } else {
          btn.removeAttribute('aria-current');
        }
      });
    }
  }

  function stepSpring(now) {
    rafId = 0;
    const dt = Math.min(0.032, Math.max(0.004, (now - lastTick) / 1000));
    lastTick = now;

    const accD = (targetDist - curDist) * 140 - velDist * 24;
    velDist += accD * dt;
    curDist += velDist * dt;

    const accA = (targetAngle - curAngle) * 260 - velAngle * 30;
    velAngle += accA * dt;
    curAngle += velAngle * dt;

    pose(curDist);

    const settled =
      Math.abs(targetDist - curDist) < 0.15 &&
      Math.abs(velDist) < 0.15 &&
      Math.abs(targetAngle - curAngle) < 0.25 &&
      Math.abs(velAngle) < 0.25;

    if (settled) {
      curDist = targetDist;
      curAngle = targetAngle;
      velDist = 0;
      velAngle = 0;
      pose(curDist);
    } else {
      rafId = requestAnimationFrame(stepSpring);
    }
  }

  function aim(next) {
    if ((next - turnFrom) * facing > 0) {
      turnFrom = next;
    } else if (Math.abs(next - turnFrom) > TURN_SLACK) {
      facing = facing > 0 ? -1 : 1;
      turnFrom = next;
    }
    targetDist = next;

    if (reduceMotion || !placed) {
      curDist = next;
      velDist = 0;
      pose(curDist);
      placed = true;
      return;
    }
    if (!rafId) {
      lastTick = performance.now();
      rafId = requestAnimationFrame(stepSpring);
    }
  }

  function sync() {
    if (!nodeLengths.length) return;
    if (pinned !== null) {
      aim(nodeLengths[pinned] ?? nodeLengths[0]);
      return;
    }

    const scrollTop = window.scrollY;
    const viewHeight = window.innerHeight;
    const scrollHeight = document.documentElement.scrollHeight;
    const remaining = Math.max(0, scrollHeight - viewHeight - scrollTop);
    const line = Math.min(OFFSET, scrollTop);
    const anchor = line + Math.max(0, viewHeight - line - remaining);

    const tops = items.map((item) => {
      const el = document.getElementById(item.id);
      return el ? el.getBoundingClientRect().top : Infinity;
    });

    let index = -1;
    for (let i = tops.length - 1; i >= 0; i--) {
      if (tops[i] <= anchor) {
        index = i;
        break;
      }
    }

    let next;
    if (index === -1) next = nodeLengths[0];
    else if (index === nodeLengths.length - 1) next = nodeLengths[index];
    else {
      const span = tops[index + 1] - tops[index];
      const progress = span > 0 ? (anchor - tops[index]) / span : 0;
      next =
        nodeLengths[index] +
        Math.min(1, Math.max(0, progress)) * (nodeLengths[index + 1] - nodeLengths[index]);
    }

    aim(next);
  }

  function select(index) {
    const el = document.getElementById(items[index].id);
    if (!el) return;
    pinned = index;
    userScrolled = false;
    sync();
    if (sidebar?.classList.contains('is-mobile-open')) {
      sidebar.classList.remove('is-mobile-open');
      toggleBtn?.setAttribute('aria-expanded', 'false');
    }
    const top = el.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: Math.max(0, top - OFFSET), behavior: reduceMotion ? 'auto' : 'smooth' });
  }

  function measure() {
    const nodes = items.map((item, i) => {
      const row = rowEls[i];
      return {
        x: RAIL_X + (item.depth ?? 0) * INDENT,
        y: row ? row.offsetTop + row.offsetHeight / 2 : 0,
      };
    });
    const d = buildRailPath(nodes);
    const width = Math.max(...nodes.map((n) => n.x)) + RAIL_X + 6;
    const height = listEl.offsetHeight;

    svg.setAttribute('width', String(width));
    svg.setAttribute('height', String(height));
    svg.innerHTML = `
      <defs>
        <linearGradient id="${maskId}-fade" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="${Math.max(4, nodes[0].y - 4)}">
          <stop offset="0" stop-color="black" />
          <stop offset="1" stop-color="white" />
        </linearGradient>
        <mask id="${maskId}" maskUnits="userSpaceOnUse" x="-8" y="-8" width="${width + 16}" height="${height + 16}">
          <rect x="-8" y="-8" width="${width + 16}" height="${height + 16}" fill="url(#${maskId}-fade)" />
          ${nodes.map((n) => `<circle cx="${n.x}" cy="${n.y}" r="4" fill="black" />`).join('')}
          <circle data-hole="0" r="${PLANE_HOLE}" fill="black" />
        </mask>
        <mask id="${maskId}-nodes" maskUnits="userSpaceOnUse" x="-8" y="-8" width="${width + 16}" height="${height + 16}">
          <rect x="-8" y="-8" width="${width + 16}" height="${height + 16}" fill="white" />
          <circle data-hole="1" r="${PLANE_HOLE}" fill="black" />
        </mask>
      </defs>
      <g mask="url(#${maskId})">
        <path data-rail-base d="${d}" fill="none" stroke-width="1.35" stroke-dasharray="2 5" stroke-linecap="round" stroke-linejoin="round" class="rail-toc-track" />
        <path data-rail-fill d="${d}" fill="none" stroke-width="1.5" stroke-linejoin="round" class="rail-toc-fill" />
      </g>
      <g mask="url(#${maskId}-nodes)">
        ${nodes.map((n) => `<circle data-rail-dot cx="${n.x}" cy="${n.y}" r="3.1" stroke-width="1.35" class="rail-toc-dot" />`).join('')}
      </g>
    `;

    basePath = svg.querySelector('[data-rail-base]');
    fillPath = svg.querySelector('[data-rail-fill]');
    dotEls = [...svg.querySelectorAll('[data-rail-dot]')];
    holeEls = [...svg.querySelectorAll('[data-hole]')];

    if (basePath) {
      totalLen = basePath.getTotalLength();
      if (fillPath) {
        fillPath.style.strokeDasharray = `${totalLen.toFixed(1)}`;
        fillPath.style.strokeDashoffset = `${totalLen.toFixed(1)}`;
      }
      nodeLengths = nodes.map((n) => lengthAtY(basePath, totalLen, n.y));
      sync();
      pose(curDist);
    }
  }

  const onIntent = () => {
    userScrolled = true;
  };
  const onScroll = () => {
    if (pinned !== null && userScrolled) pinned = null;
    sync();
  };

  const ro = new ResizeObserver(measure);
  ro.observe(listEl);
  document.fonts?.ready.then(measure).catch(() => {});
  measure();

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('wheel', onIntent, { passive: true });
  window.addEventListener('touchstart', onIntent, { passive: true });
  window.addEventListener('pointerdown', onIntent);
  window.addEventListener('keydown', onIntent);
  window.addEventListener('resize', sync);

  return () => {
    cancelAnimationFrame(rafId);
    ro.disconnect();
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('wheel', onIntent);
    window.removeEventListener('touchstart', onIntent);
    window.removeEventListener('pointerdown', onIntent);
    window.removeEventListener('keydown', onIntent);
    window.removeEventListener('resize', sync);
  };
}

/**
 * Wires the mobile collapsible TOC toggle button + outside click / Escape dismissal.
 */
export function initMobileTocToggle(sidebarEl, toggleBtn) {
  if (!sidebarEl || !toggleBtn) return;

  const setOpen = (open) => {
    sidebarEl.classList.toggle('is-mobile-open', open);
    toggleBtn.setAttribute('aria-expanded', String(open));
  };

  toggleBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    setOpen(!sidebarEl.classList.contains('is-mobile-open'));
  });

  document.addEventListener('click', (e) => {
    if (sidebarEl.classList.contains('is-mobile-open') && !sidebarEl.contains(e.target)) {
      setOpen(false);
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && sidebarEl.classList.contains('is-mobile-open')) {
      setOpen(false);
      toggleBtn.focus();
    }
  });
}
