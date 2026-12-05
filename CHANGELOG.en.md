# Changelog

> Bản tiếng Việt: [CHANGELOG.md](CHANGELOG.md)

All notable changes to **VietFuel API** are documented in this file.

## [2.0.0] — 2026-12-05

Full rewrite covering backend architecture, bilingual Web UI, Terminal CLI, testing, and AI-agent documentation.

### Added
* **TypeScript + Hono + Zod OpenAPI 3.1 architecture (`src/`):** Strict typing, Zod runtime validation, and auto-generated `/openapi.json`.
* **12 distributors & 63 legacy provinces (34 post-merger):** Added **LuatVietnam** (`luatvietnam`) as the 12th source alongside Petrolimex (+ 3 regional mirrors: KV2, Saigon, Vung Tau), PVOil, Mipec, COMECO, Saigon Petro, Petro Times, WebGia, and GiaXangHomNay.
* **Versioned REST routes (`/api/v1/*`):** Full backward-compatible `/api/*` aliases and 301 redirects for legacy Web routes (`/endpoints` → `/docs`, `/test-api` → `/playground`, `/disclaimer|privacy|terms` → `/legal`).
* **Unified HTTP Client & Scrape Orchestrator (`src/services/`):** `AbortController` timeouts, transient retries, cache-stampede protection via in-flight deduplication, and parallel scraping across 9 independent sites + 3 Petrolimex mirrors.
* **Protected Admin API:** `POST /api/v1/admin/cache/clear`, `POST /api/v1/admin/scrape`, and `?refresh=1` require constant-time `Authorization: Bearer <ADMIN_TOKEN>` verification (fail-closed in production; open locally when `ENVIRONMENT=development`).
* **6-page Bilingual Web UI (`public/`):**
  * Zero-framework UI with OKLCH Light/Dark themes, WCAG 2.2 AA accessibility, and unified components (collapsible JSON Tree Block with key search & node copy, syntax-highlighted Code Block, searchable Combobox, floating Back-to-top button).
  * Visual Petrolimex price bar-chart in the Home hero, interactive 3D **VietFuel Edge Hub** flow diagram with distributor logos, and animated SVG **Rail TOC** on `/docs`.
  * Direct official verification hyperlinks for all 12 distributors.
  * LLM-ready documentation endpoints: `/docs`, `/docs.md`, `/docs.en.md`, `/llms.txt`, and `/llms-full.txt`.
* **Bilingual Terminal CLI (`cli/index.ts`):** Vietnamese default (`--lang en` / `VIETFUEL_LANG=en`), responsive Unicode tables, searchable interactive pickers, and `--json` output.
* **Bilingual docs & community templates:** Added `CHANGELOG.en.md`, `CONTRIBUTING.en.md`, internationalization guide ([docs/i18n.md](docs/i18n.md)), Issues & triage guide ([docs/issues.md](docs/issues.md)), and GitHub Issue/PR templates.

### Fixed
* **COMECO digit duplication (`1,858,018,580`):** Fixed nested `<span>` parsing in `src/scrapers/comeco.ts`, added plausible price bounds (`<= 500,000` VND/litre), bumped KV cache keys to `fuel:v2:`, and filtered/pruned corrupt legacy DB rows.
* **PVOil missing fuels & UTF-8 Mojibake:** Updated `Mức 2/3/5` & `E10` detection in `src/scrapers/pvoil-parser.ts` with GiaXangHomNay fallback to return all 4 real products, fixed UTF-8 unit strings (`VND/lít`), and removed insecure `node:https` TLS bypass.
* **Local Cron & Vietnam UTC+7 dates:** Passed valid `ExecutionContext.waitUntil` in `src/node.ts`, normalized effective dates against `Asia/Ho_Chi_Minh` (`UTC+7`) with 35-day holiday tolerance, and fixed NULL `price_date` deduplication.
* **UI polish:** Fixed single-source Region 1 / Region 2 filtering on `/live`, stabilized the filter toolbar against vertical jumps, fixed sticky Orbit tooltips, fixed Light-theme Code Block contrast, and unified all dropdowns into custom Comboboxes.

### Removed
* Legacy Express/EJS v1 (`backend/`, `frontend/`), committed build artifacts (`dist/`), unused packages (`lucide`, `fs-extra`), temporary debug scripts, and obsolete v1 docs.
