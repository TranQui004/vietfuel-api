<div align="center">
  <img src="public/vietnam_fuel_api_logo.webp" alt="VietFuel API Logo" width="120" height="120" />
  <h1>VietFuel API</h1>
  <p><strong>Vietnam Retail Fuel Price REST API — Fast, lightweight, bilingual, source-verifiable, and AI-agent ready.</strong></p>
  <p>
    <a href="README.md">Tiếng Việt</a> ·
    <a href="README.en.md"><strong>English</strong></a> ·
    <a href="docs/i18n.md">Add a language</a>
  </p>
  <p>
    <a href="https://unikorn.vn/p/vietfuel-api?ref=embed-vietfuel-api" target="_blank" rel="noopener noreferrer">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="https://unikorn.vn/api/widgets/badge/vietfuel-api?theme=dark" />
        <img src="https://unikorn.vn/api/widgets/badge/vietfuel-api?theme=light" alt="VietFuel API on Unikorn.vn" width="256" height="64" />
      </picture>
    </a>
  </p>
</div>

---

**VietFuel API v2.0** is an open-source REST API serving real-time retail fuel prices across Vietnam from **12 distributors** and **63 provinces** (Region 1 & Region 2), built with **TypeScript**, **Hono**, **Zod OpenAPI 3.1**, and **Cloudflare Workers** (with full local **Node.js / Docker** support).

## Highlights

* **API-first with OpenAPI 3.1:** Auto-generated specification at `/openapi.json` ready for Postman, Bruno, Insomnia, and SDK generators.
* **AI Agent & LLM-ready:** Serves split Markdown docs for Users (`/docs.en.md`, `/docs.md`) and Developers (`/dev-docs.en.md`, `/dev-docs.md`, `/cli.en.md`), `/llms.txt` index, and `/llms-full.txt` for single-fetch ingestion.
* **Fast & lightweight:** Pure HTTP scraping (`fetch` + `cheerio`), zero headless browsers, ~343 KiB gzipped Cloudflare Worker bundle, served from Edge Cache (`EDGE-HIT`) / KV (`fuel:v2:`) with free-tier rate limits (`60 req/min/IP` general, `25 req/min/IP` for history & province lookups).
* **10-page Bilingual Web UI (VI / EN):** Zero-framework web application featuring the interactive **VietFuel Edge Hub**, live 12-source comparison with direct verification links, 63-province lookup, **Fuel Stations (`/stations`)**, 90-day history, User Guide (`/docs`), Developer Docs (`/dev-docs`), CLI Docs (`/cli`), API Playground (`/playground`), Legal (`/legal`), and Support (`/support` with VietQR & PayPal).
* **Standalone npm CLI (`vietfuel`):** Install globally via `npm install -g vietfuel` (~12 kB, zero dependencies, VI default, `--lang en` for English), offering both an interactive console menu and scriptable `--json` subcommands.
* **12 sources & 63 provinces:** Petrolimex (+ 3 regional mirrors: KV2, Saigon, Vung Tau), PVOil, Mipec, COMECO, Saigon Petro, Petro Times, WebGia, GiaXangHomNay, and LuatVietnam.
* **Normalized price history:** Stored on Cloudflare D1 or local SQLite with canonical product normalization, NULL-safe deduplication, and automated 90-day retention & corrupt-row pruning via an adaptive Cron schedule (every 15 minutes during Thursday 14:00–16:59 ICT price adjustments under Decree 80/2023/NĐ-CP).
* **Secure by default:** Privileged endpoints (`POST /api/v1/admin/*`, `?refresh=1`) require `Authorization: Bearer <ADMIN_TOKEN>` (fail-closed in production; open for local convenience when `ENVIRONMENT=development`).

---

## How VietFuel Compares

| Criteria | VietFuel API | Typical price websites | Paid / single-source APIs |
| :--- | :--- | :--- | :--- |
| **Multi-Source & Direct Links** | **12 sources** (9 independent distributors + 3 Petrolimex mirrors), every price links directly to the official distributor page | Usually a single summary table with few direct verification links | Often relies on a single upstream source; fragile if that site changes layout |
| **Zones (V1/V2) & 63 Provinces** | Cleanly separates `region1`, `region2`, and `price` (Flat), covering all **63 legacy provinces (34 post-merger)** | Often merges zones into one column or lacks per-province lookup | Rarely supports all 63 provinces with clean V1/V2 separation |
| **4 Access Channels** | **Web + npm CLI** (`vietfuel` ~12 kB, 0 deps) + **REST API** (OpenAPI 3.1, UTF-8 for PowerShell/CMD/Bash) + **AI/LLM** | Manual browser viewing only | JSON API only — no Web dashboard or Terminal CLI included |
| **AI Agent & LLM-Ready** | Ships `/llms.txt`, `/llms-full.txt`, split User & Dev Markdown docs, and Function Calling schemas | Not structured for machine or AI ingestion | Requires building wrappers, schemas, and prompts from scratch |
| **90-Day History & Thu Schedule** | Deduplicated 90-day history, 15-minute polling on Thursday adjustments (14:00–17:00 ICT), filterable via Web & API | Scattered news posts per adjustment cycle | Current prices only, or historical data gated behind paid tiers |
| **Zero Ads, Zero Auth, Zero Tracking** | 100% free, zero ad banners, no API key required, and zero tracking cookies | Heavy ad banners and third-party tracking scripts | Requires account sign-up, API key management, or paid plans |
| **Lightweight & Self-Hostable** | MIT open-source, pure HTTP scraping (~343 KiB gzip), Edge Cached, deployable on Cloudflare / Node / Docker in minutes | Closed source; cannot be self-hosted | Closed source or resource-heavy headless browser stacks |

---

## Quick Start

### 1. HTTP (`PowerShell` / `CMD` / `Bash`)

```powershell
# Windows PowerShell (no jq required)
(Invoke-RestMethod "https://vietfuel-api.tranqui.workers.dev/api/v1/fuel-prices").data | Format-Table name, region1, region2
curl.exe -s "https://vietfuel-api.tranqui.workers.dev/api/v1/fuel-prices/province/ha-noi"
```

```bash
# macOS / Linux / Git Bash / Windows CMD
curl -s "https://vietfuel-api.tranqui.workers.dev/api/v1/fuel-prices"
curl -s "https://vietfuel-api.tranqui.workers.dev/api/v1/fuel-prices/province/ha-noi"
curl -s "https://vietfuel-api.tranqui.workers.dev/openapi.json"
```

### 2. Web Dashboard

Open `https://vietfuel-api.tranqui.workers.dev` (or `http://127.0.0.1:8787` / `http://127.0.0.1:3000` locally):

* `/` — Overview, Petrolimex benchmark, comparison table, and interactive **VietFuel Edge Hub**
* `/live` — Live 12-source comparison (Region 1 / Region 2 / Flat), visual chart, and 63-legacy-province lookup (34 post-merger)
* `/history` — 90-day historical snapshots filterable by fuel, distributor, and date range
* `/docs` — User Guide in Markdown (`/docs.md`, `/docs.en.md`)
* `/dev-docs` — Developer & AI Agent Documentation (`/dev-docs.md`, `/dev-docs.en.md`)
* `/cli` — Terminal CLI `vietfuel` docs with real captured outputs (`/cli.md`, `/cli.en.md`)
* `/playground` — Interactive request tester with `X-Cache`, `X-RateLimit`, and cURL / PowerShell copy
* `/legal` — Disclaimer, Terms of Use, Privacy Policy, and 12 official source attributions
* `/support` — Support the project via VietQR (Vietcombank), PayPal, and GitHub Sponsors

### 3. Terminal CLI (`npm: vietfuel`)

```bash
# Install globally (0 dependencies, Node >= 18) or run directly with npx
npm install -g vietfuel
npx vietfuel prices --lang en

# Interactive menu (auto-detects :8787, :3000, or production)
vietfuel --lang en

# Direct subcommands (inside the repo you can also use: npm run cli -- <cmd>)
vietfuel prices --lang en
vietfuel source petrolimex --lang en
vietfuel province ho-chi-minh --lang en
vietfuel provinces --region 2 --lang en
vietfuel fuels --lang en
vietfuel stations --fuel do-0001s-v --province ho-chi-minh --lang en
vietfuel station comeco:chi-nhanh-xang-dau-so-01 --lang en
vietfuel history --fuel "RON 95" --limit 20 --lang en
vietfuel health --lang en
vietfuel prices --json
```

---

## Endpoints

> All public `/api/v1/*` routes also keep backward-compatible `/api/*` aliases. Full contract in [docs/api-reference.md](docs/api-reference.md).

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/openapi.json` | Public | OpenAPI 3.1 JSON schema |
| `GET` | `/llms.txt` / `/llms-full.txt` | Public | LLM discovery index and single-file docs |
| `GET` | `/docs.md` / `/docs.en.md` | Public | Plain Markdown documentation (VI / EN) |
| `GET` | `/api/v1/fuel-prices` | Public | Aggregated prices across all 12 sources |
| `GET` | `/api/v1/fuel-prices/:source` | Public* | Single source (`?refresh=1` requires Bearer token) |
| `GET` | `/api/v1/fuel-prices/province/:slug` | Public | Province retail prices (Region 1 & 2) |
| `GET` | `/api/v1/sources` | Public | Distributor metadata, official URLs, and cache status |
| `GET` | `/api/v1/provinces` | Public | All 63 provinces (`?region=1\|2&q=...`) |
| `GET` | `/api/v1/fuels` | Public | Normalized fuel catalog & station counts |
| `GET` | `/api/v1/stations` | Public | Search ~3,150 stations (`?fuel=&province=&brand=&q=&lat=&lng=`) |
| `GET` | `/api/v1/stations/:id` | Public | Single station detail & reference prices |
| `GET` | `/api/v1/history` | Public | Historical snapshots (`?fuel=&source=&from=&to=&limit=&offset=`) |
| `GET` | `/api/v1/health` | Public | System health, cache TTLs, and storage backends |
| `POST` | `/api/v1/admin/cache/clear` | Bearer | Clear all KV cache entries |
| `POST` | `/api/v1/admin/scrape` | Bearer | Force refresh all sources or `?source=<id>` |

---

## Local Development & Deployment

### Requirements

* Node.js `>= 18`

### Node.js (Zero Cloudflare setup required)

```bash
git clone https://github.com/TranQui004/vietfuel-api.git
cd vietfuel-api
npm install
cp .env.example .env
npm run dev:node
# Open http://localhost:3000
```

### Cloudflare Workers

```bash
# Local Wrangler preview (includes local D1 + development mode)
npx wrangler d1 execute vietfuel-history --local --file=./src/db/schema.sql
npm run dev
# Open http://localhost:8787

# Production deployment
npx wrangler kv namespace create FUEL_CACHE
npx wrangler d1 create vietfuel-history
npx wrangler d1 execute vietfuel-history --remote --file=./src/db/schema.sql
npx wrangler secret put ADMIN_TOKEN
npm run deploy
```

### Docker Compose

```bash
docker compose up -d --build
```

---

## Testing

```bash
npm run typecheck         # Strict TypeScript check (0 errors)
npm test                  # Unit & integration tests (offline, < 2s)
npm run test:live         # Live upstream smoke tests against all 8 distributors
npm run deploy:dry-run    # Cloudflare Workers bundle verification
```

---

## Contributing, Translations & Issues

Community contributions are welcome:

* **Report a bug or price mismatch:** Open a [Bug Report](https://github.com/TranQui004/vietfuel-api/issues/new?template=bug_report.md) or [Scraper / Price Issue](https://github.com/TranQui004/vietfuel-api/issues/new?template=scraper_issue.md).
* **Suggest an improvement:** Open a [Feature Request](https://github.com/TranQui004/vietfuel-api/issues/new?template=feature_request.md).
* **Contribute a new language or fix translations:** Open a [Translation Issue](https://github.com/TranQui004/vietfuel-api/issues/new?template=translation.md) and follow our step-by-step [Internationalization Guide](docs/i18n.md).
* **Submit code:** Read [CONTRIBUTING.en.md](CONTRIBUTING.en.md) ([Tiếng Việt](CONTRIBUTING.md)).

---

## Documentation

| Topic | English | Tiếng Việt |
| :--- | :--- | :--- |
| Overview | [README.en.md](README.en.md) | [README.md](README.md) |
| System Architecture | [docs/architecture.md](docs/architecture.md) | [docs/architecture.vi.md](docs/architecture.vi.md) |
| API Reference | [docs/api-reference.md](docs/api-reference.md) | [docs/api-reference.vi.md](docs/api-reference.vi.md) |
| Legal & Disclaimer | [docs/legal.md](docs/legal.md) | [docs/legal.vi.md](docs/legal.vi.md) |
| Contributing Guide | [CONTRIBUTING.en.md](CONTRIBUTING.en.md) | [CONTRIBUTING.md](CONTRIBUTING.md) |
| Add a Language (i18n) | [docs/i18n.md](docs/i18n.md) | [docs/i18n.md](docs/i18n.md) |
| LLM Markdown Docs | [public/docs.en.md](public/docs.en.md) | [public/docs.md](public/docs.md) |
| Issues & Triage Guide | [docs/issues.md](docs/issues.md) | [docs/issues.vi.md](docs/issues.vi.md) |
| Changelog | [CHANGELOG.en.md](CHANGELOG.en.md) | [CHANGELOG.md](CHANGELOG.md) |
| Security Policy | [SECURITY.md](SECURITY.md) | [SECURITY.md](SECURITY.md) |

## License

Released under the [MIT License](LICENSE).
