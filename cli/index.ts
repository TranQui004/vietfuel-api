#!/usr/bin/env node
/**
 * VietFuel API v2 — Developer Terminal CLI & Interactive Dashboard
 *
 * Crisp Unicode box-drawing tables, ANSI color hierarchy, Region 1 / Region 2 / Both
 * comparison display, official source verification URLs, and pipeable --json output.
 *
 * Examples:
 *   npm run cli                                      # Interactive dashboard
 *   npm run cli -- prices                            # Comparison table (V1/V2)
 *   npm run cli -- prices --zone 1                   # Region 1 prices only
 *   npm run cli -- prices --zone 2                   # Region 2 prices only
 *   npm run cli -- prices --json                     # Raw JSON for jq/scripts
 *   npm run cli -- source petrolimex                 # Single distributor detail
 *   npm run cli -- province ha-noi                   # Province retail prices
 *   npm run cli -- provinces --region 2              # List Region 2 provinces
 *   npm run cli -- fuels                             # Station fuel catalog
 *   npm run cli -- stations --fuel do-0001s-v        # Search fuel stations
 *   npm run cli -- station petrolimex:plx-001        # Station detail & reference prices
 *   npm run cli -- history --fuel "RON 95"           # Price history table
 *   npm run cli -- health                            # API health & storage backends
 */

import readline from 'node:readline';
import { stdin as input, stdout as output } from 'node:process';
import { SOURCES } from '../src/config/sources.js';
import type { SourceId } from '../src/types/index.js';

/** CLI language: --lang vi|en, else VIETFUEL_LANG, else Vietnamese (project default). */
const LANG: 'vi' | 'en' = (() => {
  const idx = process.argv.indexOf('--lang');
  const fromFlag = idx >= 0 ? process.argv[idx + 1] : undefined;
  const value = (fromFlag ?? process.env.VIETFUEL_LANG ?? 'vi').toLowerCase();
  return value.startsWith('en') ? 'en' : 'vi';
})();
const L = (vi: string, en: string): string => (LANG === 'en' ? en : vi);

const C = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  dim: '\x1b[2m',
  cyan: '\x1b[36m',
  brightCyan: '\x1b[96m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
  magenta: '\x1b[35m',
  gray: '\x1b[90m',
  white: '\x1b[97m',
};

const CLI_VERSION = '2.1.0';
const PROD_URL = 'https://vietfuel-api.tranqui.workers.dev';
const LOCAL_CANDIDATES = ['http://127.0.0.1:8787', 'http://127.0.0.1:3000'];

// eslint-disable-next-line no-control-regex
const ANSI_REGEX = /\x1b\[[0-9;]*m/g;

function visibleLength(str: string): number {
  return str.replace(ANSI_REGEX, '').length;
}

function padCell(str: string, width: number, align: 'left' | 'right' = 'left'): string {
  const len = visibleLength(str);
  const diff = Math.max(0, width - len);
  return align === 'right' ? `${' '.repeat(diff)}${str}` : `${str}${' '.repeat(diff)}`;
}

interface TableColumn {
  header: string;
  align?: 'left' | 'right';
}

function renderBoxTable(columns: TableColumn[], rows: string[][]): string {
  const widths = columns.map((col, i) => {
    const headerLen = visibleLength(col.header);
    const maxRowLen = rows.reduce((max, row) => Math.max(max, visibleLength(row[i] ?? '')), 0);
    return Math.max(headerLen, maxRowLen);
  });

  const border = (left: string, mid: string, right: string) =>
    `${C.gray}${left}${widths.map((w) => '─'.repeat(w + 2)).join(mid)}${right}${C.reset}`;

  const renderRow = (cells: string[], isHeader = false) =>
    `${C.gray}│${C.reset}` +
    cells
      .map((cell, i) => {
        const align = columns[i]?.align ?? 'left';
        const formatted = isHeader ? `${C.bold}${C.brightCyan}${cell}${C.reset}` : cell;
        return ` ${padCell(formatted, widths[i] ?? 0, align)} `;
      })
      .join(`${C.gray}│${C.reset}`) +
    `${C.gray}│${C.reset}`;

  const out: string[] = [
    border('╭', '┬', '╮'),
    renderRow(columns.map((c) => c.header), true),
    border('├', '┼', '┤'),
    ...rows.map((r) => renderRow(r)),
    border('╰', '┴', '╯'),
  ];

  return out.join('\n');
}

function getTerminalWidth(): number {
  const cols = process.stdout.columns;
  return typeof cols === 'number' && cols >= 60 ? cols - 2 : 100;
}

function truncateVisible(str: string, maxWidth: number): string {
  if (visibleLength(str) <= maxWidth) return str;
  const plain = str.replace(ANSI_REGEX, '');
  return maxWidth <= 1 ? plain.slice(0, maxWidth) : `${plain.slice(0, maxWidth - 1)}…`;
}

function renderHeaderCard(title: string, metaPairs: Array<[string, string]>): void {
  const maxCard = Math.max(54, getTerminalWidth() - 2);
  const lines = metaPairs.map(([k, v]) => truncateVisible(`  ${C.dim}${k}:${C.reset} ${v}`, maxCard - 2));
  const innerWidth = Math.min(
    maxCard,
    Math.max(visibleLength(title) + 4, ...lines.map((l) => visibleLength(l) + 2), 54)
  );

  console.log();
  console.log(`${C.cyan}╭${'─'.repeat(innerWidth)}╮${C.reset}`);
  console.log(
    `${C.cyan}│${C.reset}  ${C.bold}${C.white}${padCell(truncateVisible(title, innerWidth - 4), innerWidth - 4)}${C.reset}  ${C.cyan}│${C.reset}`
  );
  console.log(`${C.cyan}├${'─'.repeat(innerWidth)}┤${C.reset}`);
  for (const line of lines) {
    console.log(`${C.cyan}│${C.reset}${padCell(line, innerWidth)}${C.cyan}│${C.reset}`);
  }
  console.log(`${C.cyan}╰${'─'.repeat(innerWidth)}╯${C.reset}`);
}

interface ParsedArgs {
  command: string | null;
  positional: string[];
  flags: Record<string, string | boolean>;
}

const SHORT_FLAGS: Record<string, string> = {
  j: 'json',
  z: 'zone',
  f: 'fuel',
  p: 'province',
  b: 'brand',
  q: 'q',
  l: 'limit',
  o: 'offset',
  r: 'radius',
  u: 'url',
  V: 'verified-only',
};

const BOOL_FLAGS = new Set(['json', 'help', 'version', 'verified-only', 'verifiedOnly']);

function parseArgs(argv: string[]): ParsedArgs {
  const positional: string[] = [];
  const flags: Record<string, string | boolean> = {};

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i] ?? '';
    if (arg.startsWith('--')) {
      const eqIdx = arg.indexOf('=');
      if (eqIdx > 2) {
        flags[arg.slice(2, eqIdx)] = arg.slice(eqIdx + 1);
      } else {
        const key = arg.slice(2);
        const next = argv[i + 1];
        if (!BOOL_FLAGS.has(key) && next && !next.startsWith('-')) {
          flags[key] = next;
          i++;
        } else {
          flags[key] = true;
        }
      }
    } else if (arg === '-h') {
      flags.help = true;
    } else if (arg === '-v') {
      flags.version = true;
    } else if (arg.startsWith('-') && arg.length === 2 && SHORT_FLAGS[arg[1]!]) {
      const key = SHORT_FLAGS[arg[1]!]!;
      const next = argv[i + 1];
      if (!BOOL_FLAGS.has(key) && next && !next.startsWith('-')) {
        flags[key] = next;
        i++;
      } else {
        flags[key] = true;
      }
    } else {
      positional.push(arg);
    }
  }

  return {
    command: positional[0] ?? null,
    positional: positional.slice(1),
    flags,
  };
}

function formatVnd(value: number | null | undefined): string {
  if (typeof value !== 'number' || Number.isNaN(value)) return `${C.dim}—${C.reset}`;
  return value.toLocaleString('en-US');
}

async function probeEndpoint(baseUrl: string): Promise<boolean> {
  try {
    const res = await fetch(`${baseUrl}/api/v1/health`, {
      signal: AbortSignal.timeout(350),
    });
    return res.ok;
  } catch {
    return false;
  }
}

async function resolveApiBase(explicitUrl?: string): Promise<string> {
  if (explicitUrl) return explicitUrl.replace(/\/+$/, '');
  if (process.env.VIETFUEL_API_URL) return process.env.VIETFUEL_API_URL.replace(/\/+$/, '');

  for (const candidate of LOCAL_CANDIDATES) {
    if (await probeEndpoint(candidate)) return candidate;
  }

  return PROD_URL;
}

class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number
  ) {
    super(message);
  }
}

async function apiRequest<T>(
  baseUrl: string,
  path: string,
  options: { method?: 'GET' | 'POST'; token?: string } = {}
): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  const token = options.token ?? process.env.ADMIN_TOKEN;
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${baseUrl}${path}`, {
    method: options.method ?? 'GET',
    headers,
    signal: AbortSignal.timeout(60_000),
  });

  const body = (await res.json()) as T & { error?: { message?: string } };
  if (!res.ok) {
    const msg = body?.error?.message ?? `HTTP ${res.status}`;
    const hint =
      res.status === 404 && baseUrl === PROD_URL && (path.startsWith('/api/v1/fuels') || path.startsWith('/api/v1/stations'))
        ? L(
            ' (Gợi ý: chạy `npm run dev` để kết nối local :8787 nếu bản production chưa deploy endpoint mới)',
            ' (Hint: run `npm run dev` to use local :8787 if production has not deployed this endpoint yet)'
          )
        : '';
    throw new ApiError(`${msg} (${options.method ?? 'GET'} ${baseUrl}${path})${hint}`, res.status);
  }
  return body;
}

function printHelp(): void {
  renderHeaderCard(L("VIETFUEL API v2 — CÔNG CỤ DÒNG LỆNH", "VIETFUEL API v2 — TERMINAL CLI"), [
    [L("Cách dùng", "Usage"), 'vietfuel [<command> [args] [options]]'],
    [L("Mặc định", "Default"), L("Tự dò :8787 (Wrangler), :3000 (Node), rồi production", "Auto-detects :8787 (Wrangler), :3000 (Node), or production")],
  ]);

  const rows = [
    [`${C.green}prices${C.reset} [--zone 1|2|both]`, L("Giá tổng hợp mọi đầu mối (V1/V2)", "Aggregated prices across all distributors (V1/V2)")],
    [`${C.green}source${C.reset} <sourceId>`, L("Giá một đầu mối (petrolimex, pvoil, comeco…)", "Single distributor prices (petrolimex, pvoil, comeco…)")],
    [`${C.green}province${C.reset} <slug>`, L("Giá tại một tỉnh (ha-noi, ho-chi-minh…)", "Local province retail prices (ha-noi, ho-chi-minh…)")],
    [`${C.green}provinces${C.reset} [--region 1|2] [--q text]`, L("Tìm và lọc 63 tỉnh thành", "Search & filter all 63 provinces")],
    [`${C.green}history${C.reset} [--fuel X] [--source Y]`, L("Tra cứu lịch sử giá đã lưu", "Query D1/SQLite historical snapshots")],
    [`${C.green}health${C.reset}`, L("Xem tình trạng hệ thống, lưu trữ và TTL", "Inspect API health, storage backends & cache TTLs")],
    [`${C.green}fuels${C.reset}`, L("Danh mục nhiên liệu & số điểm bán", "Normalized fuel catalog & station counts")],
    [`${C.green}stations${C.reset} [--fuel X] [--province Y]`, L("Tìm điểm bán theo nhiên liệu / tỉnh / hãng / GPS", "Search stations by fuel / province / brand / GPS")],
    [`${C.green}station${C.reset} <id>`, L("Chi tiết 1 điểm bán, mặt hàng & giá tham khảo", "Station details, fuels & reference retail prices")],
    [`${C.yellow}clear-cache${C.reset} [--token T]`, L("Quản trị: xóa bộ nhớ đệm", "Admin: clear KV cache (POST /admin/cache/clear)")],
    [`${C.yellow}scrape${C.reset} [--source id] [--token T]`, L("Quản trị: cập nhật giá ngay", "Admin: trigger manual scrape (POST /admin/scrape)")],
  ];

  console.log();
  console.log(
    renderBoxTable(
      [
        { header: L("Lệnh", "Command"), align: 'left' },
        { header: L("Mô tả", "Description"), align: 'left' },
      ],
      rows
    )
  );
  console.log(
    `\n${C.dim}${L("Lệnh tắt", "Aliases")}: p=prices · s=source · pr=province · f=fuels · st=stations · std=station · h=history · ok=health${C.reset}`
  );
  console.log(
    `${C.dim}${L("Cờ nhanh", "Short flags")}: -z --zone · -f --fuel · -p --province · -b --brand · -q · -l --limit · -V --verified-only · -j --json · -u --url${C.reset}\n`
  );
}

async function cmdPrices(baseUrl: string, zone: string, asJson: boolean): Promise<void> {
  const payload = await apiRequest<{
    meta: {
      priceDateDisplay: string | null;
      priceDate: string | null;
      scrapedAt: string;
      primarySource: string;
      sourceCount: number;
      cacheTtlRemainingSeconds: number;
    };
    data: Array<{
      name: string;
      region1: number | null;
      region2: number | null;
      sources: Array<{
        source: string;
        region1: number | null;
        region2: number | null;
        price: number | null;
      }>;
    }>;
  }>(baseUrl, '/api/v1/fuel-prices');

  if (asJson) {
    console.log(JSON.stringify(payload, null, 2));
    return;
  }

  const { meta, data } = payload;
  const zoneLabel =
    zone === '1'
      ? `${C.cyan}${L("Chỉ Vùng 1", "Region 1 (Vùng 1)")}${C.reset}`
      : zone === '2'
        ? `${C.yellow}${L("Chỉ Vùng 2", "Region 2 (Vùng 2)")}${C.reset}`
        : `${C.cyan}V1${C.reset} / ${C.yellow}V2${C.reset} ${L("(phân vùng + đồng giá)", "(Dual-zone + Single)")}`;

  renderHeaderCard(L("GIÁ XĂNG DẦU BÁN LẺ VIỆT NAM (VNĐ/lít)", "VIETNAM RETAIL FUEL PRICES (VND/lít)"), [
    [L("Ngày áp dụng", "Effective Date"), `${C.green}${meta.priceDateDisplay ?? meta.priceDate ?? 'N/A'}${C.reset}`],
    [L("Nguồn hoạt động", "Sources Active"), `${C.bold}${meta.sourceCount}/${Object.keys(SOURCES).length}${C.reset}  (TTL: ${meta.cacheTtlRemainingSeconds}s)`],
    [L("Hiển thị vùng", "Zone Display"), zoneLabel],
    [L("Endpoint API", "API Endpoint"), `${C.dim}${baseUrl}/api/v1/fuel-prices${C.reset}`],
  ]);

  const activeSources = Array.from(
    new Set(data.flatMap((item) => item.sources.map((s) => s.source)))
  ).filter((s) => !SOURCES[s as SourceId]?.isMirror);

  const formatSourceCell = (
    m: { region1: number | null; region2: number | null; price: number | null } | undefined
  ): string => {
    if (!m) return `${C.dim}—${C.reset}`;
    const hasDual = typeof m.region1 === 'number' && typeof m.region2 === 'number';
    if (zone === '1') return `${C.green}${formatVnd(m.region1 ?? m.price)}${C.reset}`;
    if (zone === '2') {
      return typeof m.region2 === 'number'
        ? `${C.yellow}${formatVnd(m.region2)}${C.reset}`
        : `${C.dim}${formatVnd(m.price)}${C.reset}`;
    }
    if (hasDual) {
      return `${C.green}${formatVnd(m.region1)}${C.reset}${C.gray}/${C.reset}${C.yellow}${formatVnd(m.region2)}${C.reset}`;
    }
    return `${C.white}${formatVnd(m.price ?? m.region1)}${C.reset}`;
  };

  // Dynamically chunk distributor columns so every table fits strictly inside terminal width (zero line-wrapping!)
  const termWidth = getTerminalWidth();
  const productColWidth = Math.max(
    L("Mặt hàng", "Fuel Product").length,
    ...data.map((d) => visibleLength(d.name))
  );

  const sourceColWidths = new Map<string, number>();
  for (const srcId of activeSources) {
    const header = SOURCES[srcId as SourceId]?.shortCode ?? srcId.slice(0, 6).toUpperCase();
    let maxW = header.length;
    for (const item of data) {
      const m = item.sources.find((s) => s.source === srcId);
      maxW = Math.max(maxW, visibleLength(formatSourceCell(m)));
    }
    sourceColWidths.set(srcId, maxW);
  }

  const chunks: string[][] = [];
  let currentChunk: string[] = [];
  const baseWidth = productColWidth + 4; // │ + space + name + space + │
  let usedWidth = baseWidth;

  for (const srcId of activeSources) {
    const colTotal = (sourceColWidths.get(srcId) ?? 8) + 3; // space + cell + space + │
    if (currentChunk.length > 0 && usedWidth + colTotal > termWidth) {
      chunks.push(currentChunk);
      currentChunk = [srcId];
      usedWidth = baseWidth + colTotal;
    } else {
      currentChunk.push(srcId);
      usedWidth += colTotal;
    }
  }
  if (currentChunk.length > 0) chunks.push(currentChunk);

  chunks.forEach((chunkSources, idx) => {
    const columns: TableColumn[] = [
      { header: L("Mặt hàng", "Fuel Product"), align: 'left' },
      ...chunkSources.map((id) => ({
        header: SOURCES[id as SourceId]?.shortCode ?? id.slice(0, 6).toUpperCase(),
        align: 'right' as const,
      })),
    ];

    const rows = data.map((item) => [
      `${C.bold}${item.name}${C.reset}`,
      ...chunkSources.map((srcId) => formatSourceCell(item.sources.find((s) => s.source === srcId))),
    ]);

    if (chunks.length > 1) {
      const labels = chunkSources
        .map((id) => SOURCES[id as SourceId]?.label ?? id)
        .join(' · ');
      console.log(`\n${C.dim}${L("Nhóm", "Group")} ${idx + 1}/${chunks.length}: ${labels}${C.reset}`);
    } else {
      console.log();
    }
    console.log(renderBoxTable(columns, rows));
  });

  console.log(
    `\n${C.dim}${L("Chú thích", "Legend")}: ${C.green}${L("Xanh lá", "Green")}${C.reset}${C.dim} = ${L("Vùng 1", "Region 1")} · ${C.yellow}${L("Vàng", "Yellow")}${C.reset}${C.dim} = ${L("Vùng 2", "Region 2")} · ${C.white}${L("Trắng", "White")}${C.reset}${C.dim} = ${L("Đồng giá (1 giá toàn quốc)", "Flat price (one nationwide price)")}${C.reset}`
  );
  console.log(`${C.bold}${L("Trang gốc để đối chiếu:", "Source verification URLs:")}${C.reset}`);
  for (const id of activeSources) {
    const s = SOURCES[id as SourceId];
    if (s) {
      console.log(`  ${C.cyan}${s.shortCode.padEnd(6)}${C.reset} ${s.label.padEnd(16)} ${C.dim}${s.url}${C.reset}`);
    }
  }
  console.log();
}

async function cmdSource(baseUrl: string, sourceId: string, asJson: boolean): Promise<void> {
  const payload = await apiRequest<{
    meta: {
      source: string;
      sourceUrl: string | null;
      priceDateDisplay: string | null;
      scrapedAt: string;
      cacheHit: boolean;
    };
    data: Array<{ name: string; region1: number | null; region2: number | null; price: number | null }>;
  }>(baseUrl, `/api/v1/fuel-prices/${encodeURIComponent(sourceId)}`);

  if (asJson) {
    console.log(JSON.stringify(payload, null, 2));
    return;
  }

  renderHeaderCard(`${payload.meta.source.toUpperCase()} ${L("— GIÁ BÁN LẺ", "— RETAIL PRICES")}`, [
    [L("Ngày áp dụng", "Effective Date"), `${C.green}${payload.meta.priceDateDisplay ?? 'N/A'}${C.reset}`],
    [L("Trang đối chiếu", "Verify Source"), `${C.cyan}${payload.meta.sourceUrl ?? 'N/A'}${C.reset}`],
    [L("Bộ nhớ đệm", "Cache Status"), payload.meta.cacheHit ? `${C.green}HIT${C.reset}` : `${C.yellow}MISS${C.reset}`],
  ]);

  const rows = payload.data.map((item) => [
    `${C.bold}${item.name}${C.reset}`,
    `${C.green}${formatVnd(item.region1)}${C.reset}`,
    `${C.yellow}${formatVnd(item.region2)}${C.reset}`,
    `${C.white}${formatVnd(item.price)}${C.reset}`,
  ]);

  console.log();
  console.log(
    renderBoxTable(
      [
        { header: L("Mặt hàng", "Fuel Product"), align: 'left' },
        { header: L("Vùng 1", "Region 1"), align: 'right' },
        { header: L("Vùng 2", "Region 2"), align: 'right' },
        { header: L("Đồng giá", "Single Price"), align: 'right' },
      ],
      rows
    )
  );
  console.log();
}

async function cmdProvince(baseUrl: string, slug: string, asJson: boolean): Promise<void> {
  const payload = await apiRequest<{
    meta: {
      province: string;
      region: string;
      sourceUrl: string;
      priceDateDisplay: string | null;
      cacheHit: boolean;
    };
    data: Array<{ name: string; region1: number | null; region2: number | null; price: number | null }>;
  }>(baseUrl, `/api/v1/fuel-prices/province/${encodeURIComponent(slug)}`);

  if (asJson) {
    console.log(JSON.stringify(payload, null, 2));
    return;
  }

  renderHeaderCard(`${payload.meta.province.toUpperCase()} (${L("VÙNG", "REGION")} ${payload.meta.region})`, [
    [L("Ngày áp dụng", "Effective Date"), `${C.green}${payload.meta.priceDateDisplay ?? 'N/A'}${C.reset}`],
    [L("Trang đối chiếu", "Verify Source"), `${C.cyan}${payload.meta.sourceUrl}${C.reset}`],
    [L("Bộ nhớ đệm", "Cache Status"), payload.meta.cacheHit ? `${C.green}HIT${C.reset}` : `${C.yellow}MISS${C.reset}`],
  ]);

  const rows = payload.data.map((item) => {
    const val = item.region1 ?? item.region2 ?? item.price;
    return [`${C.bold}${item.name}${C.reset}`, `${C.green}${formatVnd(val)} VND/lít${C.reset}`];
  });

  console.log();
  console.log(
    renderBoxTable(
      [
        { header: L("Mặt hàng", "Fuel Product"), align: 'left' },
        { header: `${L("Giá vùng", "Zone")} ${payload.meta.region}`, align: 'right' },
      ],
      rows
    )
  );
  console.log();
}

async function cmdProvinces(
  baseUrl: string,
  region?: string,
  q?: string,
  asJson = false
): Promise<void> {
  const qs = new URLSearchParams();
  if (region) qs.set('region', region);
  if (q) qs.set('q', q);
  const suffix = qs.toString() ? `?${qs.toString()}` : '';

  const payload = await apiRequest<{
    meta: { total: number; filterApplied: string | null };
    data: Array<{ name: string; slug: string; region: string }>;
  }>(baseUrl, `/api/v1/provinces${suffix}`);

  if (asJson) {
    console.log(JSON.stringify(payload, null, 2));
    return;
  }

  renderHeaderCard(`${L("TỈNH THÀNH VIỆT NAM", "VIETNAM PROVINCES")} (${payload.meta.total})`, [
    [L("Bộ lọc", "Filter"), payload.meta.filterApplied ?? L("Tất cả 63 tỉnh", "All 63 provinces")],
    [L("Mẹo", "Tip"), L("Chạy: vietfuel province <slug>", "Run: vietfuel province <slug>")],
  ]);

  const rows = payload.data.map((p) => [
    `${C.cyan}${p.slug}${C.reset}`,
    p.name,
    p.region === '1' ? `${C.green}${L("Vùng 1", "Zone 1")}${C.reset}` : `${C.yellow}${L("Vùng 2", "Zone 2")}${C.reset}`,
  ]);

  console.log();
  console.log(
    renderBoxTable(
      [
        { header: L("Mã tỉnh (slug)", "Slug"), align: 'left' },
        { header: L("Tỉnh / Thành phố", "Province / City"), align: 'left' },
        { header: L("Vùng", "Zone"), align: 'right' },
      ],
      rows
    )
  );
  console.log();
}

async function cmdHistory(
  baseUrl: string,
  opts: { fuel?: string; source?: string; from?: string; to?: string; limit?: string },
  asJson: boolean
): Promise<void> {
  const qs = new URLSearchParams();
  if (opts.fuel) qs.set('fuel', opts.fuel);
  if (opts.source) qs.set('source', opts.source);
  if (opts.from) qs.set('from', opts.from);
  if (opts.to) qs.set('to', opts.to);
  if (opts.limit) qs.set('limit', opts.limit);
  const suffix = qs.toString() ? `?${qs.toString()}` : '';

  const payload = await apiRequest<{
    meta: { count: number };
    data: Array<{
      priceDate: string | null;
      source: string;
      fuelName: string;
      region1: number | null;
      region2: number | null;
    }>;
  }>(baseUrl, `/api/v1/history${suffix}`);

  if (asJson) {
    console.log(JSON.stringify(payload, null, 2));
    return;
  }

  renderHeaderCard(`${L("LỊCH SỬ GIÁ", "PRICE HISTORY")} (${payload.meta.count} ${L("bản ghi", "records")})`, [
    [L("Lọc mặt hàng", "Fuel Filter"), opts.fuel ?? L("Tất cả", "All")],
    [L("Lọc nguồn", "Source Filter"), opts.source ?? L("Tất cả", "All")],
  ]);

  const maxRows = Math.max(1, Math.min(500, Number.parseInt(opts.limit ?? '30', 10) || 30));
  const rows = payload.data.slice(0, maxRows).map((row) => [
    row.priceDate ?? 'N/A',
    `${C.cyan}${SOURCES[row.source as SourceId]?.label ?? row.source}${C.reset}`,
    row.fuelName,
    `${C.green}${formatVnd(row.region1)}${C.reset}`,
    `${C.yellow}${formatVnd(row.region2)}${C.reset}`,
  ]);

  console.log();
  console.log(
    renderBoxTable(
      [
        { header: L("Ngày", "Date"), align: 'left' },
        { header: L("Đầu mối", "Distributor"), align: 'left' },
        { header: L("Mặt hàng", "Fuel Product"), align: 'left' },
        { header: L("Vùng 1", "Zone 1"), align: 'right' },
        { header: L("Vùng 2", "Zone 2"), align: 'right' },
      ],
      rows
    )
  );
  console.log();
}

async function cmdHealth(baseUrl: string, asJson: boolean): Promise<void> {
  const payload = await apiRequest<{
    status: string;
    version: string;
    storage: { cacheType: string; dbType: string };
    sources: Record<string, { label: string; populated: boolean; ttlRemainingSeconds: number | null }>;
  }>(baseUrl, '/api/v1/health');

  if (asJson) {
    console.log(JSON.stringify(payload, null, 2));
    return;
  }

  const badge =
    payload.status === 'healthy'
      ? `${C.green}● ${L("ỔN ĐỊNH", "HEALTHY")}${C.reset}`
      : `${C.yellow}● ${L("CHƯA ĐỦ DỮ LIỆU (tải khi gọi)", "DEGRADED (on-demand)")}${C.reset}`;

  renderHeaderCard(`${L("TÌNH TRẠNG HỆ THỐNG", "VIETFUEL API HEALTH")} — v${payload.version}`, [
    [L("Trạng thái", "Status"), badge],
    [L("Máy chủ", "Endpoint"), baseUrl],
    [L("Bộ nhớ đệm", "Cache"), payload.storage.cacheType],
    [L("Cơ sở dữ liệu", "Database"), payload.storage.dbType],
  ]);

  const showUrlCol = getTerminalWidth() >= 112;
  const rows = Object.entries(payload.sources).map(([id, info]) => {
    const dot = info.populated ? `${C.green}● ${L("Sẵn sàng", "Ready")}${C.reset}` : `${C.yellow}○ ${L("Chưa tải", "Idle")}${C.reset}`;
    const ttl = info.ttlRemainingSeconds !== null ? `${info.ttlRemainingSeconds}s` : '—';
    const url = SOURCES[id as SourceId]?.url ?? '—';
    const base = [`${C.cyan}${id}${C.reset}`, info.label, dot, ttl];
    return showUrlCol ? [...base, `${C.dim}${url}${C.reset}`] : base;
  });

  const cols: TableColumn[] = [
    { header: L("Mã nguồn", "Source ID"), align: 'left' },
    { header: L("Đầu mối", "Distributor"), align: 'left' },
    { header: L("Bộ nhớ đệm", "Cache"), align: 'left' },
    { header: 'TTL', align: 'right' },
    ...(showUrlCol ? [{ header: L("Trang gốc", "Official URL"), align: 'left' as const }] : []),
  ];

  console.log();
  console.log(renderBoxTable(cols, rows));
  console.log();
}

async function cmdAdminAction(
  baseUrl: string,
  action: 'clear-cache' | 'scrape',
  opts: { source?: string; token?: string; asJson: boolean }
): Promise<void> {
  const path =
    action === 'clear-cache'
      ? '/api/v1/admin/cache/clear'
      : opts.source
        ? `/api/v1/admin/scrape?source=${encodeURIComponent(opts.source)}`
        : '/api/v1/admin/scrape';

  const payload = await apiRequest<{
    clearedCount?: number;
    succeeded?: string[];
    failed?: Array<{ source: string; error: string }>;
    durationMs?: number;
  }>(baseUrl, path, {
    method: 'POST',
    token: opts.token,
  });

  if (opts.asJson) {
    console.log(JSON.stringify(payload, null, 2));
    return;
  }

  if (action === 'clear-cache') {
    renderHeaderCard(L("ĐÃ XÓA BỘ NHỚ ĐỆM", "CACHE CLEARED"), [
      [L("Trạng thái", "Status"), `${C.green}✓ ${L("Hoàn tất", "Done")}${C.reset}`],
      [L("Số khóa đã xóa", "Keys removed"), `${C.bold}${payload.clearedCount ?? 0}${C.reset}`],
      [L("Bước tiếp", "Next step"), L("Chọn 1 hoặc 9 để tải lại giá mới", "Run option 1 or 9 to repopulate fresh prices")],
    ]);
    return;
  }

  renderHeaderCard(L("CẬP NHẬT GIÁ HOÀN TẤT", "SCRAPE COMPLETED"), [
    [L("Thời gian", "Duration"), `${C.bold}${((payload.durationMs ?? 0) / 1000).toFixed(2)}s${C.reset}`],
    [L("Thành công", "Succeeded"), `${C.green}${payload.succeeded?.length ?? 0}${C.reset}`],
    [L("Thất bại", "Failed"), `${(payload.failed?.length ?? 0) > 0 ? C.red : C.dim}${payload.failed?.length ?? 0}${C.reset}`],
  ]);

  const rows: string[][] = [
    ...(payload.succeeded ?? []).map((id) => [
      `${C.cyan}${id}${C.reset}`,
      SOURCES[id as SourceId]?.label ?? id,
      `${C.green}✓ ${L("Thành công", "OK")}${C.reset}`,
      `${C.dim}—${C.reset}`,
    ]),
    ...(payload.failed ?? []).map((f) => [
      `${C.cyan}${f.source}${C.reset}`,
      SOURCES[f.source as SourceId]?.label ?? f.source,
      `${C.red}✗ ${L("Thất bại", "Failed")}${C.reset}`,
      truncateVisible(f.error, Math.max(20, getTerminalWidth() - 60)),
    ]),
  ];

  if (rows.length > 0) {
    console.log();
    console.log(
      renderBoxTable(
        [
          { header: L("Mã nguồn", "Source ID") },
          { header: L("Đầu mối", "Distributor") },
          { header: L("Kết quả", "Result") },
          { header: L("Chi tiết", "Detail") },
        ],
        rows
      )
    );
  }
  console.log();
}

/* ───────────────────────── Interactive helpers ───────────────────────── */

interface PickItem {
  value: string;
  label: string;
  hint?: string;
}

type Rl = {
  question(prompt: string): Promise<string>;
  close(): void;
};

/**
 * Line-buffered prompter: lines that arrive before a question is asked (pasted or piped
 * input) are queued instead of dropped, so multi-step menus work reliably.
 */
function createPrompter(): Rl {
  const rl = readline.createInterface({ input, output, terminal: Boolean(input.isTTY) });
  const queue: string[] = [];
  const waiters: Array<{ resolve: (v: string) => void; reject: (e: Error) => void }> = [];
  let closed = false;

  rl.on('line', (line) => {
    const waiter = waiters.shift();
    if (waiter) waiter.resolve(line);
    else queue.push(line);
  });

  rl.on('close', () => {
    closed = true;
    while (waiters.length) waiters.shift()?.reject(new Error('Input closed'));
  });

  return {
    question(prompt: string) {
      output.write(prompt);
      const next = queue.shift();
      if (next !== undefined) {
        if (!input.isTTY) output.write(`${next}\n`);
        return Promise.resolve(next);
      }
      if (closed) return Promise.reject(new Error('Input closed'));
      return new Promise<string>((resolve, reject) => waiters.push({ resolve, reject }));
    },
    close() {
      rl.close();
    },
  };
}

/**
 * Prints a numbered multi-column list that fits the terminal and lets the user
 * pick by number, exact value, or partial text. Returns null when cancelled.
 */
async function pickFromList(
  rl: Rl,
  title: string,
  items: PickItem[],
  options: { allowAll?: string; allowSearch?: boolean; defaultAll?: boolean } = {}
): Promise<string | null> {
  let pool = items;

  while (true) {
    console.log(`\n${C.bold}${C.brightCyan}${title}${C.reset}`);

    const entries = pool.map((item, i) => {
      const num = `${C.green}${String(i + 1).padStart(2)}.${C.reset}`;
      const hint = item.hint ? ` ${C.dim}${item.hint}${C.reset}` : '';
      return `${num} ${item.label}${hint}`;
    });

    const cellWidth = Math.max(...entries.map((e) => visibleLength(e)), 10) + 3;
    const perRow = Math.max(1, Math.floor(getTerminalWidth() / cellWidth));
    for (let i = 0; i < entries.length; i += perRow) {
      console.log(
        '  ' + entries.slice(i, i + perRow).map((e) => padCell(e, cellWidth)).join('')
      );
    }

    const extras: string[] = [];
    if (options.allowAll) extras.push(`${C.green} 0.${C.reset} ${options.allowAll}`);
    extras.push(
      options.defaultAll && options.allowAll
        ? `${C.dim}${L("Enter = Tất cả · q = hủy", "Enter = All · q = cancel")}${C.reset}`
        : `${C.dim}${L("Enter = hủy", "Enter = cancel")}${C.reset}`
    );
    if (options.allowSearch) extras.push(`${C.dim}${L("hoặc gõ chữ để lọc", "or type text to filter")}${C.reset}`);
    console.log(`  ${extras.join('   ')}`);

    const answer = (await rl.question(`${C.bold}› ${C.reset}`)).trim();
    if (!answer) return options.defaultAll && options.allowAll ? '' : null;
    if (answer.toLowerCase() === 'q') return null;
    if (answer === '0' && options.allowAll) return '';

    const num = Number.parseInt(answer, 10);
    if (String(num) === answer) {
      const picked = pool[num - 1];
      if (picked) return picked.value;
      console.log(`${C.red}${L("Ngoài phạm vi. Chọn 1–", "Out of range. Choose 1–")}${pool.length}.${C.reset}`);
      continue;
    }

    const needle = answer.toLowerCase();
    const exact = items.find((i) => i.value.toLowerCase() === needle);
    if (exact) return exact.value;

    const matches = items.filter(
      (i) =>
        i.value.toLowerCase().includes(needle) ||
        i.label.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').includes(
          needle.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        ) ||
        i.label.toLowerCase().includes(needle)
    );

    if (matches.length === 1 && matches[0]) {
      console.log(`${C.dim}→ ${matches[0].label}${C.reset}`);
      return matches[0].value;
    }
    if (matches.length === 0) {
      console.log(`${C.yellow}${L("Không tìm thấy", "No match for")} "${answer}". ${L("Hiện lại toàn bộ danh sách.", "Showing the full list again.")}${C.reset}`);
      pool = items;
      continue;
    }
    pool = matches;
    title = `${matches.length} ${L("kết quả cho", "matches for")} "${answer}" — ${L("chọn một số", "pick a number")}`;
  }
}

async function askYesNo(rl: Rl, question: string, defaultYes = false): Promise<boolean> {
  const suffix = defaultYes ? '[Y/n]' : '[y/N]';
  const answer = (await rl.question(`${C.bold}${question} ${suffix} ${C.reset}`)).trim().toLowerCase();
  if (!answer) return defaultYes;
  return answer === 'y' || answer === 'yes' || answer === 'c' || answer === 'co';
}

async function loadSourceItems(baseUrl: string): Promise<PickItem[]> {
  try {
    const res = await apiRequest<{
      data: Array<{ id: string; label: string; shortCode: string; populated: boolean; isMirror: boolean }>;
    }>(baseUrl, '/api/v1/sources');
    return res.data.map((s) => ({
      value: s.id,
      label: s.label,
      hint: `${s.shortCode}${s.isMirror ? ' · ' + L("bản sao", "mirror") : ''}${s.populated ? '' : ' · ' + L("chưa tải", "idle")}`,
    }));
  } catch {
    return (Object.keys(SOURCES) as SourceId[]).map((id) => ({
      value: id,
      label: SOURCES[id].label,
      hint: SOURCES[id].shortCode,
    }));
  }
}

async function loadProvinceItems(baseUrl: string, region?: string): Promise<PickItem[]> {
  const suffix = region ? `?region=${region}` : '';
  const res = await apiRequest<{ data: Array<{ name: string; slug: string; region: string }> }>(
    baseUrl,
    `/api/v1/provinces${suffix}`
  );
  return res.data
    .map((p) => ({ value: p.slug, label: p.name, hint: `V${p.region}` }))
    .sort((a, b) => a.label.localeCompare(b.label, 'vi'));
}

async function loadFuelItems(baseUrl: string): Promise<PickItem[]> {
  try {
    const res = await apiRequest<{ data: Array<{ name: string }> }>(baseUrl, '/api/v1/fuel-prices');
    return res.data.map((f) => ({ value: f.name, label: f.name }));
  } catch {
    return [];
  }
}

/**
 * Runs an admin action and, when the server rejects it with 401, explains why and
 * offers to retry with a token typed in the session.
 */
async function runAdminWithGuidance(
  rl: Rl,
  baseUrl: string,
  action: 'clear-cache' | 'scrape',
  state: { token?: string },
  source?: string
): Promise<void> {
  try {
    await cmdAdminAction(baseUrl, action, { token: state.token, source, asJson: false });
  } catch (err) {
    if (!(err instanceof ApiError) || err.status !== 401) throw err;

    const isLocal = /localhost|127\.0\.0\.1/.test(baseUrl);
    renderHeaderCard(L("CẦN QUYỀN QUẢN TRỊ", "ADMIN ACCESS REQUIRED"), [
      [L("Máy chủ báo", "Server says"), `${C.yellow}${err.message.split(' (')[0]}${C.reset}`],
      ...(isLocal
        ? ([
            ['Wrangler dev', L("Khởi động lại: npm run dev (đặt ENVIRONMENT=development)", "Restart with: npm run dev  (sets ENVIRONMENT=development)")],
            ['Node server', L("npm run dev:node (mặc định chế độ development)", "npm run dev:node (development mode by default)")],
          ] as Array<[string, string]>)
        : []),
      [L("Hoặc dùng token", "Or use token"), L("Đặt ADMIN_TOKEN trên máy chủ rồi nhập bên dưới", "Set ADMIN_TOKEN on the server and enter it below")],
    ]);

    const typed = (await rl.question(`${C.bold}ADMIN_TOKEN (${L("Enter để hủy", "Enter to cancel")}): ${C.reset}`)).trim();
    if (!typed) return;
    state.token = typed;
    await cmdAdminAction(baseUrl, action, { token: state.token, source, asJson: false });
  }
}

const SOURCE_ALIASES: Record<string, string> = {
  plx: 'petrolimex',
  kv2: 'kv2_petrolimex',
  sg: 'saigon_petrolimex',
  vt: 'vungtau_petrolimex',
  pvo: 'pvoil',
  mip: 'mipec',
  com: 'comeco',
  sgp: 'saigonpetro',
  ptt: 'petrotimes',
  weg: 'webgia',
  gxh: 'giaxanghomnay',
  lvn: 'luatvietnam',
};

function resolveSourceInput(raw: string): string {
  const key = raw.trim().toLowerCase();
  if (SOURCE_ALIASES[key]) return SOURCE_ALIASES[key]!;
  if ((SOURCES as Record<string, unknown>)[key]) return key;
  return key;
}

function resolveBrandInput(raw: string): string {
  const key = raw.trim().toLowerCase();
  const map: Record<string, string> = {
    plx: 'petrolimex',
    com: 'comeco',
    sgp: 'saigonpetro',
    pvo: 'pvoil',
    mip: 'mipec',
  };
  return map[key] ?? key;
}

function resolveFuelInput(raw: string): string {
  const key = raw.trim().toLowerCase().replace(/\s+/g, '');
  const map: Record<string, string> = {
    do5: 'do-0001s-v',
    'do-5': 'do-0001s-v',
    'do0.001': 'do-0001s-v',
    '0001': 'do-0001s-v',
    do2: 'do-005s-ii',
    'do-2': 'do-005s-ii',
    'do0.05': 'do-005s-ii',
    '005': 'do-005s-ii',
    '95v': 'ron-95-v',
    ron95v: 'ron-95-v',
    'ron95-v': 'ron-95-v',
    e10v: 'e10-ron-95-v',
    e10: 'e10-ron-95-iii',
    e10iii: 'e10-ron-95-iii',
    '95': 'ron-95-iii',
    ron95: 'ron-95-iii',
    '95iii': 'ron-95-iii',
    '92': 'e5-ron-92-ii',
    e5: 'e5-ron-92-ii',
    ron92: 'e5-ron-92-ii',
    dauhoa: 'dau-hoa-2k',
    '2k': 'dau-hoa-2k',
  };
  return map[key] ?? raw.trim().toLowerCase();
}

const PROVINCE_ALIASES: Record<string, string> = {
  hcm: 'ho-chi-minh',
  sg: 'ho-chi-minh',
  tphcm: 'ho-chi-minh',
  saigon: 'ho-chi-minh',
  'sai gon': 'ho-chi-minh',
  'ho chi minh': 'ho-chi-minh',
  hn: 'ha-noi',
  hanoi: 'ha-noi',
  'ha noi': 'ha-noi',
  dn: 'da-nang',
  danang: 'da-nang',
  'da nang': 'da-nang',
  hp: 'hai-phong',
  'hai phong': 'hai-phong',
  ct: 'can-tho',
  'can tho': 'can-tho',
  hue: 'thua-thien-hue',
  'vung tau': 'ba-ria-vung-tau',
  brvt: 'ba-ria-vung-tau',
};

async function resolveProvinceInput(baseUrl: string, raw: string): Promise<string> {
  const norm = raw
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd');
  if (PROVINCE_ALIASES[norm]) return PROVINCE_ALIASES[norm]!;
  if (/^[a-z0-9-]+$/.test(norm) && norm.includes('-')) return norm;
  try {
    const res = await apiRequest<{ data?: Array<{ slug: string }> }>(
      baseUrl,
      `/api/v1/provinces?q=${encodeURIComponent(raw.trim())}`
    );
    if (res.data?.[0]?.slug) return res.data[0].slug;
  } catch {
    // fallback to hyphenated ascii
  }
  return norm.replace(/\s+/g, '-');
}

async function cmdFuels(baseUrl: string, asJson: boolean): Promise<void> {
  const payload = await apiRequest<Record<string, unknown>>(baseUrl, '/api/v1/fuels');
  if (asJson) {
    console.log(JSON.stringify(payload, null, 2));
    return;
  }
  const items = (payload.data as Array<Record<string, unknown>> | undefined) ?? [];
  renderHeaderCard(L('DANH MỤC NHIÊN LIỆU TẠI TRẠM', 'STATION FUEL CATALOG'), [
    [L('Tổng mặt hàng', 'Total products'), `${C.bold}${items.length}${C.reset}`],
    [L('Endpoint API', 'API Endpoint'), `${C.dim}${baseUrl}/api/v1/fuels${C.reset}`],
  ]);
  const rows = items.map((f) => [
    `${C.cyan}${String(f.code ?? '')}${C.reset}`,
    String(LANG === 'en' ? (f.nameEn ?? f.nameVi ?? '') : (f.nameVi ?? '')),
    `${C.green}${String(f.officialStations ?? 0)}${C.reset}`,
    `${C.yellow}${String(f.brandDefaultStations ?? 0)}${C.reset}`,
    String(f.totalStations ?? 0),
  ]);
  console.log();
  console.log(
    renderBoxTable(
      [
        { header: 'Code', align: 'left' },
        { header: L('Nhiên liệu', 'Fuel'), align: 'left' },
        { header: L('Tại trạm', 'Official'), align: 'right' },
        { header: L('Theo hãng', 'Brand'), align: 'right' },
        { header: L('Tổng', 'Total'), align: 'right' },
      ],
      rows
    )
  );
  console.log(`\n${C.dim}${L('Mẹo: Chạy vietfuel stations --fuel <code> để tìm điểm bán.', 'Tip: Run vietfuel stations --fuel <code> to search stations.')}${C.reset}\n`);
}

async function cmdStations(
  baseUrl: string,
  opts: {
    fuel?: string;
    province?: string;
    brand?: string;
    q?: string;
    verifiedOnly?: boolean;
    lat?: string;
    lng?: string;
    radius?: string;
    limit?: string;
    offset?: string;
  },
  asJson: boolean
): Promise<Array<Record<string, unknown>>> {
  const params = new URLSearchParams();
  if (opts.fuel) params.set('fuel', opts.fuel);
  if (opts.province) params.set('province', opts.province);
  if (opts.brand) params.set('brand', opts.brand);
  if (opts.q) params.set('q', opts.q);
  if (opts.verifiedOnly) params.set('verifiedOnly', 'true');
  if (opts.lat) params.set('lat', opts.lat);
  if (opts.lng) params.set('lng', opts.lng);
  if (opts.radius) params.set('radiusKm', opts.radius);
  if (opts.limit) params.set('limit', opts.limit);
  if (opts.offset) params.set('offset', opts.offset);
  const qs = params.toString();
  const payload = await apiRequest<Record<string, unknown>>(baseUrl, `/api/v1/stations${qs ? `?${qs}` : ''}`);
  if (asJson) {
    console.log(JSON.stringify(payload, null, 2));
    return (payload.data as Array<Record<string, unknown>> | undefined) ?? [];
  }
  const meta = (payload.meta as Record<string, unknown> | undefined) ?? {};
  const items = (payload.data as Array<Record<string, unknown>> | undefined) ?? [];
  const total = Number(meta.total ?? items.length);
  const activeFilters =
    [
      opts.fuel ? `fuel=${opts.fuel}` : '',
      opts.province ? `province=${opts.province}` : '',
      opts.brand ? `brand=${opts.brand}` : '',
      opts.q ? `q=${opts.q}` : '',
      opts.verifiedOnly ? 'verifiedOnly=true' : '',
    ]
      .filter(Boolean)
      .join(' · ') || L('Tất cả điểm bán', 'All stations');

  renderHeaderCard(L('TÌM ĐIỂM BÁN XĂNG DẦU', 'FUEL STATION FINDER'), [
    [L('Bộ lọc', 'Filters'), activeFilters],
    [L('Kết quả', 'Matches'), `${C.bold}${items.length}${C.reset} / ${total}`],
    [L('Endpoint API', 'API Endpoint'), `${C.dim}${baseUrl}/api/v1/stations${qs ? `?${qs}` : ''}${C.reset}`],
  ]);

  if (opts.brand === 'pvoil' && items.length === 0) {
    console.log(
      `\n${C.yellow}${L(
        'Lưu ý: PVOil chặn truy cập tự động danh sách trạm bằng Cloudflare (HTTP 403). Tra cứu trực tiếp tại: https://www.pvoil.com.vn/he-thong-cua-hang-xang-dau',
        'Note: PVOil blocks automated station-list scraping with Cloudflare (HTTP 403). Browse directly at: https://www.pvoil.com.vn/he-thong-cua-hang-xang-dau'
      )}${C.reset}\n`
    );
    return items;
  }

  if (items.length === 0) {
    console.log(`\n${C.yellow}${L('Không tìm thấy điểm bán nào khớp bộ lọc.', 'No stations match the current filters.')}${C.reset}\n`);
    return items;
  }

  const termWidth = getTerminalWidth();
  const hasDist = items.some((s) => typeof s.distanceKm === 'number');
  const showIdCol = termWidth >= 130;
  const addrMax = Math.max(18, termWidth - (showIdCol ? 105 : 74));

  const rows = items.map((s, idx) => {
    const fuelsArr = (s.fuels as Array<{ verificationLevel?: string }> | undefined) ?? [];
    const hasOfficialFuel = fuelsArr.some((f) => f.verificationLevel === 'official');
    const scope = hasOfficialFuel
      ? `${C.green}${L('Tại trạm', 'Official')}${C.reset}`
      : `${C.yellow}${L('Theo hãng', 'Brand')}${C.reset}`;
    const lastCol = hasDist
      ? typeof s.distanceKm === 'number'
        ? `${Number(s.distanceKm).toFixed(1)} km`
        : '—'
      : truncateVisible(String(s.address ?? ''), addrMax);
    const brandCode =
      s.brand === 'petrolimex'
        ? 'PLX'
        : s.brand === 'comeco'
          ? 'COM'
          : s.brand === 'saigonpetro'
            ? 'SGP'
            : String(s.brandLabel ?? s.brand ?? '').slice(0, 6);
    const base = [
      `${C.dim}${idx + 1}${C.reset}`,
      brandCode,
      truncateVisible(String(s.name ?? ''), 26),
      truncateVisible(String(s.provinceName ?? ''), 15),
      scope,
      lastCol,
    ];
    return showIdCol ? [base[0]!, `${C.cyan}${String(s.id ?? '')}${C.reset}`, ...base.slice(1)] : base;
  });

  const cols: TableColumn[] = [
    { header: '#', align: 'right' },
    ...(showIdCol ? [{ header: 'ID', align: 'left' as const }] : []),
    { header: L('Hãng', 'Brand'), align: 'left' },
    { header: L('Tên trạm', 'Station'), align: 'left' },
    { header: L('Tỉnh/TP', 'Province'), align: 'left' },
    { header: L('Xác minh', 'Scope'), align: 'left' },
    { header: hasDist ? L('Khoảng cách', 'Distance') : L('Địa chỉ', 'Address'), align: hasDist ? 'right' : 'left' },
  ];

  console.log();
  console.log(renderBoxTable(cols, rows));
  if (!showIdCol && items[0]?.id) {
    console.log(`${C.dim}${L('Mẹo: Chạy `vietfuel station <id>` để xem chi tiết, vd:', 'Tip: Run `vietfuel station <id>` for details, e.g.:')} vietfuel station ${String(items[0].id)}${C.reset}\n`);
  } else {
    console.log(`${C.dim}${L('Mẹo: Chạy `vietfuel station <id>` để xem chi tiết, giá tham khảo & link Google Maps.', 'Tip: Run `vietfuel station <id>` for details, reference prices & Google Maps.')}${C.reset}\n`);
  }
  return items;
}

async function cmdStation(baseUrl: string, id: string, asJson: boolean): Promise<void> {
  const payload = await apiRequest<Record<string, unknown>>(baseUrl, `/api/v1/stations/${encodeURIComponent(id)}`);
  if (asJson) {
    console.log(JSON.stringify(payload, null, 2));
    return;
  }
  const st = (payload.data as Record<string, unknown> | undefined) ?? {};
  const ref = (payload.referencePrices as Record<string, unknown> | undefined) ?? {};
  renderHeaderCard(`${String(st.name ?? id)}`, [
    [L('Hãng', 'Brand'), String(st.brandLabel ?? st.brand ?? '')],
    [L('Địa chỉ', 'Address'), String(st.address ?? '')],
    [L('Tỉnh/TP', 'Province'), String(st.provinceName ?? '—')],
    [L('Giờ mở cửa', 'Hours'), String(st.openHours ?? '—')],
    [L('Điện thoại', 'Phone'), String(st.phone ?? '—')],
    ['Google Maps', `${C.cyan}${String(st.googleMapsUrl ?? '')}${C.reset}`],
    [L('Nguồn gốc', 'Source'), `${C.dim}${String(st.sourceUrl ?? '')}${C.reset}`],
  ]);

  const fuels = (st.fuels as Array<Record<string, unknown>> | undefined) ?? [];
  if (fuels.length > 0) {
    console.log();
    console.log(
      renderBoxTable(
        [
          { header: L('Mã', 'Code'), align: 'left' },
          { header: L('Nhiên liệu', 'Fuel'), align: 'left' },
          { header: L('Mức xác minh', 'Verification'), align: 'left' },
        ],
        fuels.map((f) => [
          `${C.cyan}${String(f.fuelCode ?? '')}${C.reset}`,
          String(LANG === 'en' ? (f.nameEn ?? f.nameVi ?? '') : (f.nameVi ?? '')),
          f.verificationLevel === 'official'
            ? `${C.green}${L('Công bố tại trạm', 'Station-verified')}${C.reset}`
            : `${C.yellow}${L('Danh mục chung của hãng', 'Brand catalog')}${C.reset}`,
        ])
      )
    );
  }

  const refItems = (ref.items as Array<Record<string, unknown>> | undefined) ?? [];
  if (refItems.length > 0) {
    console.log();
    console.log(
      renderBoxTable(
        [
          { header: L('Giá tham khảo theo hãng/vùng', 'Brand/Zone Reference Price'), align: 'left' },
          { header: L('Giá (VNĐ/lít)', 'Price (VND/l)'), align: 'right' },
        ],
        refItems.map((r) => [
          String(r.name ?? ''),
          formatVnd(typeof r.applicableZonePrice === 'number' ? r.applicableZonePrice : null),
        ])
      )
    );
    if (ref.disclaimer) {
      console.log(`${C.dim}${String(ref.disclaimer)}${C.reset}`);
    }
  }
  console.log();
}

async function runInteractive(baseUrl: string, token?: string): Promise<void> {
  const rl = createPrompter();
  const session: { token?: string } = { token };

  try {
    while (true) {
      renderHeaderCard(L("VIETFUEL API v2 — BẢNG ĐIỀU KHIỂN", "VIETFUEL API v2 — INTERACTIVE CONSOLE"), [
        [L("Máy chủ API", "Target API"), `${C.cyan}${baseUrl}${C.reset}`],
        [L("Tài liệu", "Docs"), `${baseUrl}/cli`],
      ]);

      console.log(`
  ${C.bold}${L("Giá", "Prices")}${C.reset}
  ${C.green}1.${C.reset} ${L("Giá hiện hành — mọi đầu mối (V1/V2)", "Live prices — all distributors (V1/V2)")}
  ${C.green}2.${C.reset} ${L("Một đầu mối — chọn từ danh sách", "One distributor — pick from list")}
  ${C.green}3.${C.reset} ${L("Một tỉnh — tìm hoặc chọn trong 63 tỉnh", "One province — search or pick from 63")}

  ${C.bold}${L("Điểm bán", "Stations")}${C.reset}
  ${C.green}4.${C.reset} ${L("Danh mục nhiên liệu tại trạm", "Station fuel catalog")}
  ${C.green}5.${C.reset} ${L("Tìm điểm bán theo nhiên liệu / tỉnh / hãng", "Search stations by fuel / province / brand")}

  ${C.bold}${L("Dữ liệu", "Data")}${C.reset}
  ${C.green}6.${C.reset} ${L("Lịch sử giá — lọc theo mặt hàng, nguồn, số dòng", "Price history — filter by fuel, source, rows")}
  ${C.green}7.${C.reset} ${L("Tình trạng hệ thống & trang gốc", "System health & source URLs")}

  ${C.bold}${L("Quản trị", "Admin")}${C.reset}
  ${C.yellow}8.${C.reset} ${L("Xóa bộ nhớ đệm", "Clear cache")}
  ${C.yellow}9.${C.reset} ${L("Cập nhật giá ngay (tất cả hoặc một nguồn)", "Refresh prices now (all or one source)")}

  ${C.dim}0.${C.reset} ${L("Thoát", "Exit")}
`);

      console.log(`${C.dim}${L('Mẹo: Gõ nhanh vd. "1", "2 plx", "3 hn", "5 hang xanh" hoặc số 0-9', 'Tip: Quick input e.g. "1", "2 plx", "3 hn", "5 hang xanh" or 0-9')}${C.reset}`);
      const rawChoice = (await rl.question(`${C.bold}${L("Chọn chức năng (0-9): ", "Select option (0-9): ")}${C.reset}`)).trim();
      const [choiceHead = '', ...choiceRest] = rawChoice.split(/\s+/);
      const choice = choiceHead.toLowerCase();
      const inlineArg = choiceRest.join(' ').trim();
      try {
        if (choice === '0' || choice === 'q') break;

        if (choice === '1') {
          const z = inlineArg === '1' || inlineArg === '2' ? inlineArg : 'both';
          await cmdPrices(baseUrl, z, false);
        } else if (choice === '2') {
          if (inlineArg) {
            await cmdSource(baseUrl, resolveSourceInput(inlineArg), false);
          } else {
            const items = await loadSourceItems(baseUrl);
            const src = await pickFromList(rl, L("Chọn đầu mối", "Choose a distributor"), items, { allowSearch: true });
            if (src) await cmdSource(baseUrl, src, false);
          }
        } else if (choice === '3') {
          if (inlineArg) {
            const slug = await resolveProvinceInput(baseUrl, inlineArg);
            await cmdProvince(baseUrl, slug, false);
          } else {
            const items = await loadProvinceItems(baseUrl);
            const slug = await pickFromList(
              rl,
              `${L("Chọn tỉnh", "Choose a province")} (${items.length}) — ${L("gõ số hoặc tên, vd. \"ha noi\"", "type number or name, e.g. \"ha noi\"")}`,
              items,
              { allowSearch: true }
            );
            if (slug) await cmdProvince(baseUrl, slug, false);
          }
        } else if (choice === '4') {
          await cmdFuels(baseUrl, false);
        } else if (choice === '5') {
          let stationItems: Array<Record<string, unknown>> = [];
          if (inlineArg) {
            stationItems = await cmdStations(baseUrl, { q: inlineArg, limit: '15' }, false);
          } else {
            const fuelsPayload = await apiRequest<{ data?: Array<{ code: string; nameVi: string; nameEn: string }> }>(
              baseUrl,
              '/api/v1/fuels'
            );
            const fuelItems = (fuelsPayload.data ?? []).map((f) => ({
              value: f.code,
              label: LANG === 'en' ? f.nameEn : f.nameVi,
            }));
            const fuel = await pickFromList(rl, L("Bước 1/2 — Loại nhiên liệu", "Step 1/2 — Fuel product"), fuelItems, {
              allowAll: L("Tất cả nhiên liệu", "All fuels"),
              allowSearch: true,
              defaultAll: true,
            });
            if (fuel === null) continue;

            const provItems = await loadProvinceItems(baseUrl);
            const province = await pickFromList(rl, L("Bước 2/2 — Tỉnh / Thành phố", "Step 2/2 — Province"), provItems, {
              allowAll: L("Tất cả 63 tỉnh", "All 63 provinces"),
              allowSearch: true,
              defaultAll: true,
            });
            if (province === null) continue;

            stationItems = await cmdStations(
              baseUrl,
              { fuel: fuel || undefined, province: province || undefined, limit: '15' },
              false
            );
          }
          if (stationItems.length > 0) {
            const pick = (
              await rl.question(
                `${C.dim}${L(`Nhập số 1-${stationItems.length} để xem chi tiết trạm (hoặc Enter về menu): `, `Enter 1-${stationItems.length} for station details (or Enter for menu): `)}${C.reset}`
              )
            ).trim();
            const idx = Number.parseInt(pick, 10);
            if (String(idx) === pick && idx >= 1 && idx <= stationItems.length) {
              const targetId = String(stationItems[idx - 1]?.id ?? '');
              if (targetId) await cmdStation(baseUrl, targetId, false);
            }
          }
        } else if (choice === '6') {
          if (inlineArg) {
            await cmdHistory(baseUrl, { fuel: inlineArg, limit: '20' }, false);
          } else {
            const fuels = await loadFuelItems(baseUrl);
            const fuel = await pickFromList(rl, L("Lọc theo mặt hàng", "Filter by fuel product"), fuels, {
              allowAll: L("Tất cả mặt hàng", "All fuels"),
              allowSearch: true,
              defaultAll: true,
            });
            if (fuel === null) continue;
            await cmdHistory(baseUrl, { fuel: fuel || undefined, limit: '30' }, false);
          }
        } else if (choice === '7') {
          await cmdHealth(baseUrl, false);
        } else if (choice === '8') {
          if (await askYesNo(rl, L("Xóa toàn bộ giá trong bộ nhớ đệm?", "Clear all cached prices?"))) {
            await runAdminWithGuidance(rl, baseUrl, 'clear-cache', session);
          }
        } else if (choice === '9') {
          const items = await loadSourceItems(baseUrl);
          const src = await pickFromList(
            rl,
            L("Cập nhật nguồn nào? (Petrolimex cập nhật luôn 3 bản sao)", "Refresh which source? (Petrolimex also refreshes its 3 mirrors)"),
            items.filter((i) => !SOURCES[i.value as SourceId]?.isMirror),
            { allowAll: L("Tất cả nguồn (chậm hơn, ~5–15 giây)", "All sources (slower, ~5–15s)"), allowSearch: true }
          );
          if (src === null) continue;
          console.log(`${C.dim}${L("Đang cập nhật", "Scraping")} ${src || L("tất cả nguồn", "all sources")}…${C.reset}`);
          await runAdminWithGuidance(rl, baseUrl, 'scrape', session, src || undefined);
        } else {
          console.log(`${C.red}${L("Lựa chọn không hợp lệ. Hãy chọn 0–9.", "Invalid selection. Choose 0–9.")}${C.reset}`);
        }
      } catch (err) {
        console.error(`${C.red}${L("Lỗi", "Error")}:${C.reset} ${err instanceof Error ? err.message : String(err)}`);
      }

      await rl.question(`${C.dim}${L("Nhấn Enter để quay lại menu…", "Press Enter to return to the menu…")}${C.reset}`);
    }
  } finally {
    rl.close();
  }
}

async function main(): Promise<void> {
  const { command, positional, flags } = parseArgs(process.argv.slice(2));
  if (flags.version) {
    console.log(`vietfuel v${CLI_VERSION}`);
    return;
  }
  if (flags.help) {
    printHelp();
    return;
  }

  const baseUrl = await resolveApiBase(typeof flags.url === 'string' ? flags.url : undefined);
  const asJson = Boolean(flags.json);
  const token = typeof flags.token === 'string' ? flags.token : undefined;

  if (!command) {
    await runInteractive(baseUrl, token);
    return;
  }

  const CMD_ALIASES: Record<string, string> = {
    p: 'prices',
    s: 'source',
    pr: 'province',
    tinh: 'province',
    prs: 'provinces',
    f: 'fuels',
    st: 'stations',
    tram: 'stations',
    std: 'station',
    h: 'history',
    ok: 'health',
  };
  const resolvedCmd = CMD_ALIASES[command] ?? command;

  switch (resolvedCmd) {
    case 'prices':
      await cmdPrices(baseUrl, typeof flags.zone === 'string' ? flags.zone : 'both', asJson);
      break;
    case 'source':
      if (!positional[0]) throw new Error(L("Cách dùng: source <mã nguồn>", "Usage: source <sourceId>"));
      await cmdSource(baseUrl, resolveSourceInput(positional[0]), asJson);
      break;
    case 'province':
      if (!positional[0]) throw new Error(L("Cách dùng: province <slug>", "Usage: province <slug>"));
      await cmdProvince(baseUrl, await resolveProvinceInput(baseUrl, positional.join(' ')), asJson);
      break;
    case 'provinces':
      await cmdProvinces(
        baseUrl,
        typeof flags.region === 'string' ? flags.region : undefined,
        typeof flags.q === 'string' ? flags.q : positional[0],
        asJson
      );
      break;
    case 'history':
      await cmdHistory(
        baseUrl,
        {
          fuel: typeof flags.fuel === 'string' ? flags.fuel : undefined,
          source: typeof flags.source === 'string' ? resolveSourceInput(flags.source) : undefined,
          from: typeof flags.from === 'string' ? flags.from : undefined,
          to: typeof flags.to === 'string' ? flags.to : undefined,
          limit: typeof flags.limit === 'string' ? flags.limit : '30',
        },
        asJson
      );
      break;
    case 'health':
      await cmdHealth(baseUrl, asJson);
      break;
    case 'fuels':
      await cmdFuels(baseUrl, asJson);
      break;
    case 'stations': {
      const rawFuel = typeof flags.fuel === 'string' ? resolveFuelInput(flags.fuel) : undefined;
      const rawProv = typeof flags.province === 'string' ? await resolveProvinceInput(baseUrl, flags.province) : undefined;
      const rawBrand = typeof flags.brand === 'string' ? resolveBrandInput(flags.brand) : undefined;
      const rawQ = typeof flags.q === 'string' ? flags.q : positional.length ? positional.join(' ') : undefined;
      await cmdStations(
        baseUrl,
        {
          fuel: rawFuel,
          province: rawProv,
          brand: rawBrand,
          q: rawQ,
          verifiedOnly: Boolean(flags['verified-only'] || flags.verifiedOnly),
          lat: typeof flags.lat === 'string' ? flags.lat : undefined,
          lng: typeof flags.lng === 'string' ? flags.lng : undefined,
          radius: typeof flags.radius === 'string' ? flags.radius : typeof flags.radiusKm === 'string' ? flags.radiusKm : undefined,
          limit: typeof flags.limit === 'string' ? flags.limit : '20',
          offset: typeof flags.offset === 'string' ? flags.offset : undefined,
        },
        asJson
      );
      break;
    }
    case 'station':
      if (!positional[0]) throw new Error(L("Cách dùng: station <id>", "Usage: station <id>"));
      await cmdStation(baseUrl, positional[0], asJson);
      break;
    case 'clear-cache':
      await cmdAdminAction(baseUrl, 'clear-cache', { token, asJson });
      break;
    case 'scrape':
      await cmdAdminAction(baseUrl, 'scrape', {
        source: typeof flags.source === 'string' ? flags.source : undefined,
        token,
        asJson,
      });
      break;
    default:
      console.error(`${C.red}${L("Lệnh không tồn tại", "Unknown command")}: ${command}${C.reset}`);
      printHelp();
      process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error(`${C.red}${L("Lỗi", "Error")}:${C.reset} ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
});
