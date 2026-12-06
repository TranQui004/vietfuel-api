'use strict';

import { getLang, onLangChange } from './core.js';

/**
 * VietFuel API Flow Orbit — Interactive 3D Slanted Orbit Illustration
 * Adapted from the Model Orbit pattern:
 * - 9 independent Vietnamese fuel distributors sit evenly on a slanted elliptical rim
 * - Curved Bezier data beams arc from every distributor into the central VietFuel Edge Hub
 * - Luminous sparks stream continuously along beams (honoring prefers-reduced-motion)
 * - Drag sideways with inertia glide or use Left/Right arrow keys; hover any tile for tooltip
 */

const W = 960;
const H = 540;
const CX = 480;
const CY = 250;
const R = 395;
const FLAT = 0.48;
const LEAN = 0.62;
const HUB_R = 38;
const SPARK_POOL = 7;

/**
 * Brand marks. `logo` is a self-hosted file in /brand (aspect ratio is preserved);
 * `icon` is an inline 16x16 SVG path. Sources without an official mark fall back to a monogram.
 */
const GXH_ICON_PATH =
  'M2 12.6667V2.66667C2 2.48985 2.07024 2.32029 2.19526 2.19526C2.32029 2.07024 2.48985 2 2.66667 2H8.66667C8.84347 2 9.01307 2.07024 9.13807 2.19526C9.26307 2.32029 9.33333 2.48985 9.33333 2.66667V8H10.6667C11.0203 8 11.3594 8.14047 11.6095 8.39053C11.8595 8.6406 12 8.97973 12 9.33333V12C12 12.1768 12.0703 12.3464 12.1953 12.4714C12.3203 12.5964 12.4899 12.6667 12.6667 12.6667C12.8435 12.6667 13.0131 12.5964 13.1381 12.4714C13.2631 12.3464 13.3333 12.1768 13.3333 12V7.33333H12C11.8232 7.33333 11.6536 7.26307 11.5286 7.13807C11.4036 7.01307 11.3333 6.84347 11.3333 6.66667V4.276L10.2287 3.17133L11.1713 2.22867L14.4713 5.52867C14.5333 5.59049 14.5825 5.66396 14.616 5.74485C14.6495 5.82573 14.6667 5.91244 14.6667 6V12C14.6667 12.5304 14.4559 13.0391 14.0809 13.4142C13.7058 13.7893 13.1971 14 12.6667 14C12.1363 14 11.6275 13.7893 11.2525 13.4142C10.8774 13.0391 10.6667 12.5304 10.6667 12V9.33333H9.33333V12.6667H10V14H1.33333V12.6667H2ZM3.33333 3.33333V7.33333H8V3.33333H3.33333Z';

const DISTRIBUTORS = [
  { id: 'petrolimex', short: 'PLX', name: 'Petrolimex', nameEn: 'Petrolimex (+3 mirrors)', nameVi: 'Petrolimex (+3 bản sao)', color: '#F59E0B', logo: '/brand/petrolimex.webp', url: 'https://www.petrolimex.com.vn' },
  { id: 'pvoil', short: 'PVO', name: 'PVOil', color: '#0284C7', logo: '/brand/pvoil.png', wide: true, url: 'https://www.pvoil.com.vn/tin-gia-xang-dau' },
  { id: 'mipec', short: 'MIP', name: 'Mipec', color: '#DC2626', logo: '/brand/mipec.png', url: 'https://www.mipec.com.vn/pages/gia-xang-dau-ban-le' },
  { id: 'comeco', short: 'COM', name: 'COMECO', color: '#0D9488', logo: '/brand/comeco.png', url: 'https://comeco.vn' },
  { id: 'saigonpetro', short: 'SGP', name: 'Saigon Petro', color: '#2563EB', logo: '/brand/saigonpetro.webp', url: 'https://saigonpetro.com.vn/ban-le-xang-dau' },
  { id: 'petrotimes', short: 'PTT', name: 'Petro Times', color: '#7C3AED', logo: '/brand/petrotimes.png', url: 'https://petrotimesgroup.com' },
  { id: 'webgia', short: 'WEG', name: 'WebGia', nameEn: 'WebGia (Petrolimex mirror)', nameVi: 'WebGia (bản sao Petrolimex)', color: '#059669', url: 'https://webgia.com/gia-xang-dau/petrolimex/' },
  { id: 'giaxanghomnay', short: 'GXH', name: 'GiaXangHomNay', nameEn: 'GiaXangHomNay (63 provinces)', nameVi: 'GiaXangHomNay (63 tỉnh thành)', color: '#EA580C', icon: { path: GXH_ICON_PATH, fill: '#073871' }, url: 'https://giaxanghomnay.com' },
  { id: 'luatvietnam', short: 'LVN', name: 'LuatVietnam', nameEn: 'LuatVietnam (adjusted retail)', nameVi: 'LuatVietnam (giá điều chỉnh)', color: '#1D4ED8', logo: '/brand/luatvietnam.svg', wide: true, url: 'https://luatvietnam.vn/bang-gia-xang-dau-hom-nay.html' },
];

/** Mark drawn inside a 64x64 tile centred on (0,0); a white plate keeps every logo legible in dark mode. */
function tileMark(d) {
  const plate = '<rect x="-27" y="-27" width="54" height="54" rx="13" fill="#fff" />';
  const code = (y) =>
    `<text x="0" y="${y}" text-anchor="middle" font-size="9" font-weight="800" letter-spacing="0.06em" font-family="ui-monospace, monospace" fill="#475569">${d.short}</text>`;

  if (d.logo) {
    // Wide marks (PVOil 632x197) use the full width; square marks stay inside the plate
    const box = d.wide ? { x: -23, y: -20, w: 46, h: 30 } : { x: -21, y: -23, w: 42, h: 34 };
    return `${plate}<image href="${d.logo}" x="${box.x}" y="${box.y}" width="${box.w}" height="${box.h}" preserveAspectRatio="xMidYMid meet" />${code(21)}`;
  }
  if (d.icon) {
    return `${plate}<g transform="translate(-15 -24) scale(1.875)"><path d="${d.icon.path}" fill="${d.icon.fill}" /></g>${code(21)}`;
  }
  // Monogram fallback (no official mark supplied)
  return `${plate}<circle cx="0" cy="-6" r="13" fill="${d.color}" fill-opacity="0.16" /><text x="0" y="-1" text-anchor="middle" font-size="14" font-weight="800" font-family="ui-monospace, monospace" fill="${d.color}">${d.short.charAt(0)}</text>${code(21)}`;
}

const NS = 'http://www.w3.org/2000/svg';

function svgEl(tag, attrs = {}) {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, String(v));
  }
  return el;
}

function ovalPath(r) {
  return `M${CX - r} ${CY} a${r} ${r * FLAT} 0 1 0 ${2 * r} 0 a${r} ${r * FLAT} 0 1 0 ${-2 * r} 0 Z`;
}

function pointAt(deg, r = R) {
  const rad = (deg * Math.PI) / 180;
  return {
    x: CX + r * Math.cos(rad),
    y: CY + r * Math.sin(rad) * FLAT,
    near: (Math.sin(rad) + 1) / 2,
  };
}

function beamFor(x, y, near) {
  const cx = (x + CX) / 2;
  const cy = Math.min(y, CY) - 28 - 48 * near;
  const len = Math.hypot(CX - cx, CY - cy) || 1;
  const dx = (CX - cx) / len;
  const dy = (CY - cy) / len;
  const t = 1 / Math.sqrt((dx / HUB_R) ** 2 + (dy / (HUB_R * LEAN)) ** 2);
  return { x0: x, y0: y, cx, cy, x1: CX - dx * t, y1: CY - dy * t };
}

function alongBeam(b, t) {
  const u = 1 - t;
  return {
    x: u * u * b.x0 + 2 * u * t * b.cx + t * t * b.x1,
    y: u * u * b.y0 + 2 * u * t * b.cy + t * t * b.y1,
  };
}

export function mountApiOrbit(container) {
  if (!container) return;

  const uid = `vfo-${Math.random().toString(36).slice(2, 7)}`;
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  container.className = 'orbit-stage';
  container.setAttribute('role', 'img');
  container.setAttribute('tabindex', '0');
  const applyOrbitLabels = () => {
    const en = getLang() === 'en';
    container.setAttribute(
      'aria-label',
      en
        ? 'Interactive API flow: 9 independent Vietnamese fuel distributors (12 total sources) streaming live data into VietFuel Edge Hub. Click a tile to open its prices; drag or use arrow keys to rotate.'
        : 'Minh họa luồng API tương tác: 9 đầu mối độc lập (tổng 12 nguồn) truyền dữ liệu về lõi VietFuel Edge Hub. Bấm vào ô để xem giá; kéo ngang hoặc dùng phím mũi tên để xoay.'
    );
    const h = container.querySelector('.orbit-hint');
    if (h) h.textContent = en ? 'Click a tile to open it · drag or press ← → to rotate' : 'Bấm vào ô để mở · kéo ngang hoặc dùng phím ← → để xoay';
  };

  const svg = svgEl('svg', { class: 'orbit-svg', viewBox: `0 0 ${W} ${H}`, 'aria-hidden': 'true' });

  // Defs: shadows, track gradient, hub radial glow, beam gradients, spark gradients
  const defs = svgEl('defs');
  defs.innerHTML = `
    <filter id="${uid}-lift" x="-60%" y="-60%" width="220%" height="240%">
      <feDropShadow dx="0" dy="6" stdDeviation="8" flood-color="#000" flood-opacity="0.10" />
      <feDropShadow dx="0" dy="1" stdDeviation="1" flood-color="#000" flood-opacity="0.06" />
    </filter>
    <linearGradient id="${uid}-band" x1="0" y1="${CY - R * FLAT}" x2="0" y2="${CY + R * FLAT}" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="var(--orb-band)" stop-opacity="0.35" />
      <stop offset="1" stop-color="var(--orb-band)" stop-opacity="1" />
    </linearGradient>
    <radialGradient id="${uid}-glow" cx="50%" cy="50%" r="50%">
      <stop offset="0" stop-color="var(--orb-accent)" stop-opacity="0.18" />
      <stop offset="1" stop-color="var(--orb-accent)" stop-opacity="0" />
    </radialGradient>
  `;

  const beamGrads = DISTRIBUTORS.map((_, i) => {
    const g = svgEl('linearGradient', { id: `${uid}-beam-${i}`, gradientUnits: 'userSpaceOnUse' });
    g.innerHTML = `
      <stop offset="0" stop-color="var(--orb-accent)" stop-opacity="0.12" />
      <stop offset="1" stop-color="var(--orb-accent)" stop-opacity="0.72" />
    `;
    defs.appendChild(g);
    return g;
  });

  const sparkGrads = Array.from({ length: SPARK_POOL }, (_, k) => {
    const g = svgEl('linearGradient', { id: `${uid}-spark-${k}`, gradientUnits: 'userSpaceOnUse' });
    g.innerHTML = `
      <stop offset="0" stop-color="var(--orb-spark)" stop-opacity="0" />
      <stop offset="1" stop-color="var(--orb-spark)" stop-opacity="1" />
    `;
    defs.appendChild(g);
    return g;
  });

  svg.appendChild(defs);

  // Background glow, ripples & slanted ring track
  svg.appendChild(svgEl('ellipse', { fill: `url(#${uid}-glow)`, cx: CX, cy: CY, rx: R * 0.56, ry: R * 0.56 * FLAT }));
  svg.appendChild(svgEl('ellipse', { fill: 'none', stroke: 'var(--orb-accent)', 'stroke-opacity': '0.18', 'stroke-width': '1', cx: CX, cy: CY, rx: R * 0.22, ry: R * 0.22 * FLAT }));
  svg.appendChild(svgEl('ellipse', { fill: 'none', stroke: 'var(--orb-accent)', 'stroke-opacity': '0.14', 'stroke-width': '1', cx: CX, cy: CY, rx: R * 0.38, ry: R * 0.38 * FLAT }));
  svg.appendChild(svgEl('path', { fill: `url(#${uid}-band)`, 'fill-rule': 'evenodd', d: `${ovalPath(R + 22)} ${ovalPath(R - 22)}` }));

  // Central VietFuel Edge Hub (slanted base disc + crisp un-squashed VietFuel API logo)
  const hubGroup = svgEl('g', { transform: `translate(${CX} ${CY}) scale(1 ${LEAN})` });
  hubGroup.innerHTML = `
    <circle r="${HUB_R + 14}" fill="none" stroke="var(--orb-halo)" stroke-width="1" />
    <circle r="${HUB_R}" fill="var(--orb-chip)" stroke="var(--orb-halo)" stroke-width="1" filter="url(#${uid}-lift)" />
  `;
  svg.appendChild(hubGroup);

  const hubLogo = svgEl('image', {
    href: '/vietnam_fuel_api_logo.webp',
    x: CX - 26,
    y: CY - 28,
    width: '52',
    height: '52',
    preserveAspectRatio: 'xMidYMid meet',
    filter: `url(#${uid}-lift)`,
  });
  svg.appendChild(hubLogo);

  // Subtle caption under hub
  const hubCaption = svgEl('text', {
    x: CX,
    y: CY + 48,
    'text-anchor': 'middle',
    'font-size': '11',
    'font-weight': '700',
    'letter-spacing': '0.08em',
    fill: 'var(--orb-num)',
  });
  hubCaption.textContent = 'VIETFUEL EDGE API · KV + D1';
  svg.appendChild(hubCaption);

  // Dynamic layers
  const beamsLayer = svgEl('g');
  const sparksLayer = svgEl('g');
  const nodesLayer = svgEl('g');
  svg.appendChild(beamsLayer);
  svg.appendChild(sparksLayer);
  svg.appendChild(nodesLayer);

  const sparkPaths = Array.from({ length: SPARK_POOL }, (_, k) => {
    const p = svgEl('path', {
      fill: 'none',
      stroke: `url(#${uid}-spark-${k})`,
      'stroke-width': '2.4',
      'stroke-linecap': 'round',
      opacity: '0',
    });
    sparksLayer.appendChild(p);
    return p;
  });

  // Tooltip + Drag hint
  const tip = document.createElement('div');
  tip.className = 'orbit-tip';
  tip.hidden = true;

  const hint = document.createElement('div');
  hint.className = 'orbit-hint';

  container.innerHTML = '';
  container.appendChild(svg);
  container.appendChild(tip);
  container.appendChild(hint);
  applyOrbitLabels();

  let turn = 0;
  let hoveredIdx = null;
  let currentBeams = [];
  let dragState = null;
  let glideFrame = 0;

  function updateTip(node) {
    if (!node) {
      tip.hidden = true;
      return;
    }
    const en = getLang() === 'en';
    const shownName = en ? (node.nameEn ?? node.name) : (node.nameVi ?? node.name);
    tip.innerHTML = `<strong>${shownName}</strong><span>/api/v1/fuel-prices/${node.id}</span><em>${en ? 'Click to view live prices' : 'Bấm để xem giá trực tiếp'}</em>`;
    tip.hidden = false;

    // Pixel-space placement that stays inside the frame: flip below the tile near the top edge, clamp sideways.
    const cw = container.clientWidth;
    const ch = container.clientHeight;
    const k = cw / W;
    const scale = 0.62 + node.near * 0.48;
    const halfTile = 32 * LEAN * scale * k;
    const tw = tip.offsetWidth;
    const th = tip.offsetHeight;
    const gap = 10;

    let left = node.x * k;
    left = Math.max(tw / 2 + 8, Math.min(cw - tw / 2 - 8, left));

    let top = node.y * k - halfTile - gap - th;
    if (top < 8) top = node.y * k + halfTile + gap;
    top = Math.max(8, Math.min(ch - th - 8, top));

    tip.style.left = `${left}px`;
    tip.style.top = `${top}px`;
  }

  function render() {
    const nodes = DISTRIBUTORS.map((d, i) => {
      const deg = 90 + (i * 360) / DISTRIBUTORS.length + turn;
      return { ...d, i, deg, ...pointAt(deg) };
    }).sort((a, b) => a.y - b.y);

    beamsLayer.innerHTML = '';
    nodesLayer.innerHTML = '';
    currentBeams = [];

    let hoveredNode = null;

    for (const n of nodes) {
      const b = beamFor(n.x, n.y, n.near);
      currentBeams.push({ b, near: n.near });

      const gGrad = beamGrads[n.i];
      gGrad.setAttribute('x1', b.x0.toFixed(1));
      gGrad.setAttribute('y1', b.y0.toFixed(1));
      gGrad.setAttribute('x2', b.x1.toFixed(1));
      gGrad.setAttribute('y2', b.y1.toFixed(1));

      const pathD = `M${b.x0.toFixed(1)} ${b.y0.toFixed(1)} Q${b.cx.toFixed(1)} ${b.cy.toFixed(1)} ${b.x1.toFixed(1)} ${b.y1.toFixed(1)}`;
      const beamG = svgEl('g', { opacity: (0.28 + n.near * 0.72).toFixed(2) });
      beamG.appendChild(svgEl('path', { d: pathD, fill: 'none', stroke: `url(#${uid}-beam-${n.i})`, 'stroke-width': '6', 'stroke-linecap': 'round', opacity: '0.12' }));
      beamG.appendChild(svgEl('path', { d: pathD, fill: 'none', stroke: `url(#${uid}-beam-${n.i})`, 'stroke-width': '1.4', 'stroke-linecap': 'round' }));
      beamsLayer.appendChild(beamG);

      const scale = 0.62 + n.near * 0.48;
      const fade = 0.38 + n.near * 0.62;
      const nodeG = svgEl('g', {
        transform: `translate(${n.x.toFixed(1)} ${n.y.toFixed(1)}) scale(${scale.toFixed(3)})`,
        opacity: fade.toFixed(2),
        'data-source': n.id,
        style: 'cursor:pointer',
      });

      nodeG.innerHTML = `
        <g transform="scale(1 ${LEAN})">
          <rect x="-32" y="-32" width="64" height="64" rx="18" fill="var(--orb-chip)" stroke="var(--orb-halo)" stroke-width="1" filter="url(#${uid}-lift)" />
          ${tileMark(n)}
        </g>
        <text x="38" y="-20" font-size="11" font-weight="600" fill="var(--orb-num)" class="tabular">${String(n.i + 1).padStart(2, '0')}</text>
      `;

      nodeG.addEventListener('pointerenter', () => {
        hoveredIdx = n.i;
        updateTip(n);
      });
      nodeG.addEventListener('pointerleave', () => {
        if (hoveredIdx === n.i) {
          hoveredIdx = null;
          updateTip(null);
        }
      });
      nodeG.addEventListener('click', (e) => {
        // Keyboard/assistive activation only; real pointer clicks are resolved in pointerup below
        if (e.detail === 0) window.location.href = `/live?source=${encodeURIComponent(n.id)}`;
      });

      if (hoveredIdx === n.i) hoveredNode = n;
      nodesLayer.appendChild(nodeG);
    }

    updateTip(hoveredNode);
  }

  // Pointer drag + inertia glide + reliable hover-leave cleanup
  const perPx = () => 180 / Math.max(240, container.clientWidth || 760);
  const clearHover = () => {
    if (hoveredIdx !== null || !tip.hidden) {
      hoveredIdx = null;
      updateTip(null);
    }
  };

  container.addEventListener('pointerleave', clearHover);
  container.addEventListener('pointercancel', clearHover);
  window.addEventListener('blur', clearHover);

  container.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    cancelAnimationFrame(glideFrame);
    // Do NOT capture the pointer yet: capturing here retargets pointerup/click to the container,
    // which is what stopped tile clicks from ever reaching a tile. Capture only once a real drag starts.
    const hit = e.target instanceof Element ? e.target.closest('[data-source]') : null;
    dragState = {
      x: e.clientX,
      startX: e.clientX,
      t: performance.now(),
      v: 0,
      moved: false,
      captured: false,
      sourceId: hit?.getAttribute('data-source') ?? null,
    };
  });

  container.addEventListener('pointermove', (e) => {
    if (!dragState) {
      const hit = e.target instanceof Element ? e.target.closest('[data-source]') : null;
      if (!hit) clearHover();
      return;
    }
    if (!dragState.moved && Math.abs(e.clientX - dragState.startX) > 4) {
      dragState.moved = true;
      if (!dragState.captured) {
        container.setPointerCapture(e.pointerId);
        dragState.captured = true;
      }
      container.setAttribute('data-dragging', 'true');
      hoveredIdx = null;
      updateTip(null);
    }
    if (!dragState.moved) return;
    const now = performance.now();
    const dx = e.clientX - dragState.x;
    const step = -dx * perPx();
    dragState.v = step / Math.max(8, now - dragState.t);
    dragState.x = e.clientX;
    dragState.t = now;
    turn += step;
    render();
  });

  const endDrag = (e) => {
    const d = dragState;
    dragState = null;
    container.removeAttribute('data-dragging');
    if (!d) return;

    // A press-and-release without dragging on a tile = open that source's live prices
    if (!d.moved) {
      if (e?.type === 'pointerup' && d.sourceId) {
        window.location.href = `/live?source=${encodeURIComponent(d.sourceId)}`;
      }
      return;
    }
    if (reducedMotion) return;
    let v = d.v * 16;
    let last = performance.now();
    const glide = (now) => {
      const dt = Math.min(48, now - last) / 16;
      last = now;
      v *= Math.pow(0.91, dt);
      if (Math.abs(v) < 0.02) return;
      turn += v * dt;
      render();
      glideFrame = requestAnimationFrame(glide);
    };
    glideFrame = requestAnimationFrame(glide);
  };

  container.addEventListener('pointerup', endDrag);
  container.addEventListener('pointercancel', endDrag);

  container.addEventListener('keydown', (e) => {
    const step = 360 / DISTRIBUTORS.length / 2;
    if (e.key === 'ArrowLeft') {
      turn += step;
      render();
      e.preventDefault();
    } else if (e.key === 'ArrowRight') {
      turn -= step;
      render();
      e.preventDefault();
    }
  });

  render();
  onLangChange(() => {
    applyOrbitLabels();
    const hovered = hoveredIdx === null ? null : DISTRIBUTORS[hoveredIdx];
    if (hovered) render();
  });

  // Animated sparks along beams (opt-in under prefers-reduced-motion: no-preference)
  if (!reducedMotion) {
    const sparks = Array.from({ length: SPARK_POOL }, (_, idx) => ({
      beam: idx % DISTRIBUTORS.length,
      start: performance.now() + idx * 350,
      dur: 1100 + Math.random() * 600,
    }));

    const tick = (now) => {
      if (!document.body.contains(container)) return;
      sparks.forEach((sp, k) => {
        const path = sparkPaths[k];
        const grad = sparkGrads[k];
        if (!path || !grad || currentBeams.length === 0) return;

        if (now < sp.start) {
          path.setAttribute('opacity', '0');
          return;
        }
        const p = (now - sp.start) / sp.dur;
        if (p >= 1) {
          sp.beam = Math.floor(Math.random() * currentBeams.length);
          sp.start = now + 260 + Math.random() * 1900;
          sp.dur = 950 + Math.random() * 650;
          path.setAttribute('opacity', '0');
          return;
        }

        const entry = currentBeams[sp.beam % currentBeams.length];
        if (!entry) return;
        const head = Math.min(1, p * 1.25);
        const tail = Math.max(0, head - 0.28);
        const pts = Array.from({ length: 9 }, (_, j) =>
          alongBeam(entry.b, tail + ((head - tail) * j) / 8)
        );
        path.setAttribute('d', 'M' + pts.map((q) => `${q.x.toFixed(1)} ${q.y.toFixed(1)}`).join(' L'));
        const a = pts[0];
        const z = pts[pts.length - 1];
        grad.setAttribute('x1', a.x.toFixed(1));
        grad.setAttribute('y1', a.y.toFixed(1));
        grad.setAttribute('x2', z.x.toFixed(1));
        grad.setAttribute('y2', z.y.toFixed(1));

        const edge = Math.min(1, p / 0.12, (1 - p) / 0.18);
        path.setAttribute('opacity', String(Math.max(0, edge) * (0.38 + entry.near * 0.62)));
      });

      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
}
