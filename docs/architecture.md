# System Architecture

> Bản tiếng Việt: [architecture.vi.md](architecture.vi.md)

VietFuel API v2 is a single TypeScript codebase that runs natively on **Cloudflare Workers** and locally via **Node.js / Docker** without code duplication.

## Data Flow

```mermaid
flowchart LR
  Clients["Web UI / CLI / AI Agents"] --> App["Hono OpenAPI App (src/app.ts)"]
  App --> Cache["KV Cache Layer (CF KV / FileKVStore, fuel:v2:*)"]
  App --> Repo["History Repository (CF D1 / SQLite)"]
  App --> Orch["Scrape Orchestrator (src/services/orchestrator.ts)"]
  Cron["Scheduled Cron Trigger"] --> Orch
  Orch --> Http["HTTP Client (Timeout + Retry)"]
  Http --> Upstreams["9 Distributor Sites + 3 PLX Mirrors"]
```

## Runtime Adapters

| Layer | Cloudflare Workers (`src/index.ts`) | Node.js / Docker (`src/node.ts`) |
| :--- | :--- | :--- |
| HTTP Server | Workers `fetch` handler | `@hono/node-server` |
| Static Web UI & LLM Docs | `[assets] directory = "public"` | `serveStatic` (HTML/Markdown for browsers & LLMs; JSON discovery on `/` for `curl`) |
| Cache (`FUEL_CACHE`) | Cloudflare KV Namespace (`fuel:v2:*`) | `FileKVStore` (`data/cache.json`) |
| History DB (`DB`) | Cloudflare D1 | `better-sqlite3` (`data/history.db`, WAL mode, transactional `batch`) |
| Scheduler | `[triggers] crons` in `wrangler.toml` | `setInterval` with valid `ExecutionContext.waitUntil` |

## Scraping, Validation & Aggregation Strategy

1. **Pure HTTP & Cheerio:** Zero browser engines. Every outbound call passes through `src/services/http-client.ts` with `AbortController` timeouts and retry/backoff on transient `429`/`5xx` errors.
2. **Cache Stampede Protection:** `src/services/orchestrator.ts` tracks in-flight scrapes per source in `pendingScrapes`. Concurrent cache misses share a single upstream request.
3. **Price Sanity & Canonicalization:** `src/scrapers/utils.ts` rejects implausible prices (`<= 1,000` or `> 500,000` VND/litre) and normalizes synonymous distributor labels via `toCanonicalFuelName`. Cache keys are versioned (`fuel:v2:`), and `src/db/repository.ts` upserts clean values while pruning legacy corrupt rows.
4. **Petrolimex Mirror Sync:** Petrolimex is scraped first via its VIEApps CMS JSON API (with GiaXangHomNay and WebGia fallbacks) and cloned to its 3 regional mirrors (`kv2_petrolimex`, `saigon_petrolimex`, `vungtau_petrolimex`).
5. **Parallel Secondary Scrapers:** Remaining independent sources (`pvoil`, `mipec`, `comeco`, `saigonpetro`, `petrotimes`, `webgia`, `giaxanghomnay`, `luatvietnam`) run concurrently via `Promise.allSettled`.
6. **Vietnam Timezone (UTC+7):** All effective date normalization and 90-day history retention cutoffs evaluate against `Asia/Ho_Chi_Minh` (`UTC+7`) with 35-day holiday tolerance.
7. **Stale Fallback:** When an upstream distributor is temporarily unreachable, cached data up to 6 hours old is served with `X-Cache: STALE`.

## Presentation & Agent Layer

* **Web Dashboard (`public/`):** 6 standalone semantic HTML pages (`/`, `/live`, `/history`, `/docs`, `/playground`, `/legal`) sharing modular vanilla ES modules (`core.js`, `components.js`, `orbit.js`) with instant VI/EN switching and OKLCH light/dark theming.
* **LLM-Friendly Docs:** `/docs.md`, `/docs.en.md`, `/llms.txt`, `/llms-full.txt`, and `/openapi.json` share one source of truth with `/docs`.
* **Bilingual Terminal CLI (`cli/index.ts`):** Responsive Unicode tables, searchable pickers, Vietnamese default (`--lang en` for English), and `--json` output for scripting.

## Adaptive Cron Schedule (`wrangler.toml`)

Aligned with Vietnam's Decree 80/2023/NĐ-CP fuel price adjustment cycle (Thursdays at 15:00 ICT / 08:00 UTC):

* **Mon–Wed:** Every 4 hours (`0 */4 * * MON-WED`)
* **Thursday 14:00–16:59 ICT (07:00–09:59 UTC):** Every 15 minutes (`*/15 7-9 * * THU`)
* **Fri–Sun:** Every 6 hours (`0 */6 * * FRI,SAT,SUN`)
