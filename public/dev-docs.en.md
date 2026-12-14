# VietFuel API — Developer & AI Agent Documentation

> Complete technical reference for VietFuel REST API v2.0 — JSON retail fuel prices across 12 Vietnam distributors and 63 legacy provinces (34 post-merger). Zero API key required, CORS enabled, Cloudflare Edge Cached, OpenAPI 3.1 spec, and LLM-ready docs.

This page is plain Markdown matching `/dev-docs`, readable by both developers and AI agents. Vietnamese version: `/dev-docs.md`. Looking for the plain-language guide? See **[User Guide](/docs)** (`/docs.en.md`). LLM index: `/llms.txt`. Machine-readable spec: `/openapi.json`.

## Quick Facts

| Item | Value |
| --- | --- |
| Production base URL | `https://vietfuel-api.tranqui.workers.dev` |
| Local base URL | `http://127.0.0.1:8787` (Wrangler) or `http://127.0.0.1:3000` (Node/Docker) |
| Versioning | `/api/v1/*` (backward-compatible alias: `/api/*`) |
| Auth | None for all `GET` endpoints. Admin endpoints require `Authorization: Bearer <ADMIN_TOKEN>` |
| Format | UTF-8 JSON. Prices are integer VND/litre. Dates are `YYYY-MM-DD` in Vietnam time (UTC+7) |
| Caching & Edge | `Cache-Control: public, max-age=<ttl>, stale-while-revalidate=60` and `X-Cache: EDGE-HIT \| HIT \| MISS \| STALE \| BYPASS` |
| Free-Tier Limits | `60 req/min/IP` general • `25 req/min/IP` for `/history` & `/province/*` • 4 KB max payload |

## How VietFuel Compares

| Criteria | VietFuel API | Typical price websites | Paid / single-source APIs |
| --- | --- | --- | --- |
| **Multi-Source & Direct Links** | **12 sources** (9 independent distributors + 3 Petrolimex mirrors), every price links directly to the official distributor page | Usually a single summary table with few direct verification links | Often relies on a single upstream source; fragile if that site changes layout |
| **Zones (V1/V2) & 63 Provinces** | Cleanly separates `region1`, `region2`, and `price` (Flat), covering all **63 legacy provinces (34 post-merger)** | Often merges zones into one column or lacks per-province lookup | Rarely supports all 63 provinces with clean V1/V2 separation |
| **4 Access Channels** | **Web + npm CLI** (`vietfuel` ~12 kB, 0 deps) + **REST API** (OpenAPI 3.1, UTF-8 for PowerShell/CMD/Bash) + **AI/LLM** | Manual browser viewing only | JSON API only — no Web dashboard or Terminal CLI included |
| **AI Agent & LLM-Ready** | Ships `/llms.txt`, `/llms-full.txt`, split User & Dev Markdown docs, and Function Calling schemas | Not structured for machine or AI ingestion | Requires building wrappers, schemas, and prompts from scratch |
| **90-Day History & Thu Schedule** | Deduplicated 90-day history, 15-minute polling on Thursday adjustments (14:00–17:00 ICT), filterable via Web & API | Scattered news posts per adjustment cycle | Current prices only, or historical data gated behind paid tiers |
| **Zero Ads, Zero Auth, Zero Tracking** | 100% free, zero ad banners, no API key required, and zero tracking cookies | Heavy ad banners and third-party tracking scripts | Requires account sign-up, API key management, or paid plans |
| **Lightweight & Self-Hostable** | MIT open-source, pure HTTP scraping (~343 KiB gzip), Edge Cached, deployable on Cloudflare / Node / Docker in minutes | Closed source; cannot be self-hosted | Closed source or resource-heavy headless browser stacks |

## Cloudflare Free Tier Infrastructure & Rate Limits

The public instance at `https://vietfuel-api.tranqui.workers.dev` runs entirely on **Cloudflare Workers Free Tier** (shared `100,000` Worker requests/day, `100,000` KV reads/day, `1,000` KV writes/day). To protect shared capacity and prevent abuse:

- **Edge Cache (`X-Cache: EDGE-HIT`)**: Public `GET` responses are cached in Cloudflare `caches.default` using a **canonicalized cache key** (arbitrary cache-busting params like `?rand=...` or `?_=...` are stripped). An `EDGE-HIT` costs **0 KV reads and 0 D1 queries**.
- **Per-IP Rate Limiting (Zero-KV)**:
  - Standard `/api/v1/*` endpoints: **60 req/min/IP**.
  - Heavy endpoints (`/api/v1/history*`, `/api/v1/fuel-prices/province/*`): **25 req/min/IP**.
- **Response headers**: `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset`, `X-Request-Id`.
- **When exceeded**: Returns `HTTP 429` with `RATE_LIMIT_EXCEEDED` and a `Retry-After` header (seconds).
- **Integration best practice**: Retail prices typically change **once per week** (Thursday 15:00 ICT). Cache responses on your side for **15–60 minutes**. For high-volume apps, [self-host for free](#self-hosting) on your own Cloudflare account.

## Calling the API by OS & Terminal (PowerShell, CMD, Bash)

> **Important note for Windows PowerShell users:** In Windows PowerShell, `curl` is a built-in alias for `Invoke-WebRequest` (not `curl.exe`), so running `curl -s https://...` prompts for `Uri:`. Windows also does not ship `jq` by default. Use the shell-native command for your OS below:

### Windows PowerShell (zero extra tools required)

```powershell
# Native JSON parsing & table formatting (no jq needed)
(Invoke-RestMethod "https://vietfuel-api.tranqui.workers.dev/api/v1/fuel-prices").data | Format-Table name, region1, region2

# Hanoi province prices in native PowerShell
(Invoke-RestMethod "https://vietfuel-api.tranqui.workers.dev/api/v1/fuel-prices/province/ha-noi").data | Format-Table name, region1

# Or call curl.exe explicitly for raw JSON output
curl.exe -s "https://vietfuel-api.tranqui.workers.dev/api/v1/fuel-prices/province/ha-noi"
```

### Windows Command Prompt (CMD)

```cmd
curl -s "https://vietfuel-api.tranqui.workers.dev/api/v1/fuel-prices/province/ha-noi"
```

### macOS / Linux / Git Bash

```bash
# Works out of the box without jq
curl -s "https://vietfuel-api.tranqui.workers.dev/api/v1/fuel-prices"
curl -s "https://vietfuel-api.tranqui.workers.dev/api/v1/fuel-prices/province/ha-noi"

# Optional: filter cleanly if jq is installed
curl -s "https://vietfuel-api.tranqui.workers.dev/api/v1/fuel-prices" | jq '.data[] | {name, region1, region2}'
```

## Data Concepts

- **Region 1 (`region1`)**: price in areas near ports and main depots.
- **Region 2 (`region2`)**: price in remote, mountainous, or island areas — at most +2% above Region 1.
- **Flat price (`price`)**: distributors publishing a single nationwide price (`pvoil`, `comeco`, `saigonpetro`, `luatvietnam`). `region1` and `region2` are `null`.
- **63 legacy provinces (34 post-merger)**: retains the 63 legacy provincial slugs matching Vietnam fuel-industry Region 1 / Region 2 tariff lists so zone classification stays exact.
- **Adjustment cycle**: under Decree 80/2023/NĐ-CP, prices change every Thursday at 15:00 Vietnam time (UTC+7).
- Any price field may be `null` when a source does not list that product.

### `FuelPriceItem` Object

| Field | Type | Description |
| --- | --- | --- |
| `name` | string | Normalized product name, e.g. `Xăng E10 RON 95-III` |
| `region1` | number \| null | Region 1 price (VND/litre) |
| `region2` | number \| null | Region 2 price (VND/litre) |
| `price` | number \| null | Flat price when the source has no zones |
| `unit` | string | Always `VND/lít` |

### Error Format

Every error uses the same JSON envelope with a matching HTTP status:

```json
{
  "success": false,
  "error": {
    "code": "PROVINCE_NOT_FOUND",
    "message": "Province \"abc\" not found. Check GET /api/v1/provinces for valid slugs."
  }
}
```

## Endpoints

### GET /api/v1/fuel-prices

Aggregated prices across all 12 sources, grouped by normalized product name. Each item contains a `sources` array with per-distributor prices.

```bash
curl -s "https://vietfuel-api.tranqui.workers.dev/api/v1/fuel-prices"
```

```json
{
  "success": true,
  "status": "ok",
  "meta": {
    "primarySourceId": "petrolimex",
    "primarySource": "Petrolimex",
    "sourceCount": 12,
    "priceDate": "2026-12-03",
    "priceDateDisplay": "03/12/2026",
    "cacheHit": true,
    "cacheTtlRemainingSeconds": 3412,
    "isStale": false,
    "totalItems": 6
  },
  "data": [
    {
      "name": "Xăng E10 RON 95-III",
      "unit": "VND/lít",
      "region1": 18580,
      "region2": 18950,
      "sources": [
        { "source": "petrolimex", "region1": 18580, "region2": 18950, "price": null },
        { "source": "pvoil", "region1": null, "region2": null, "price": 18580 }
      ]
    }
  ]
}
```

### GET /api/v1/fuel-prices/{source}

Prices from one source. `meta.sourceUrl` links to the official distributor page.

| Parameter | In | Required | Description |
| --- | --- | --- | --- |
| `source` | path | yes | Source ID, see [Data sources](#data-sources) |
| `refresh` | query | no | `1` to purge cache and re-scrape. Requires Bearer token |

Errors: `400 INVALID_SOURCE`, `401 UNAUTHORIZED`, `429 RATE_LIMIT_EXCEEDED`, `503 SOURCE_UNAVAILABLE`.

```bash
curl -s "https://vietfuel-api.tranqui.workers.dev/api/v1/fuel-prices/pvoil"
```

### GET /api/v1/fuel-prices/province/{slug}

Retail prices in one province or city. Each province belongs to Region 1 or Region 2 (`meta.region`). Protected with in-flight scrape deduplication.

| Parameter | In | Required | Description |
| --- | --- | --- | --- |
| `slug` | path | yes | Province slug, e.g. `ha-noi`, `ho-chi-minh`, `lao-cai` |

Errors: `404 PROVINCE_NOT_FOUND`, `429 RATE_LIMIT_EXCEEDED`, `502 UPSTREAM_SCRAPE_ERROR`.

```bash
curl -s "https://vietfuel-api.tranqui.workers.dev/api/v1/fuel-prices/province/ha-noi"
```

### GET /api/v1/provinces

All 63 legacy provinces (34 post-merger) and their pricing zones.

| Parameter | In | Required | Description |
| --- | --- | --- | --- |
| `region` | query | no | `1` or `2` |
| `q` | query | no | Case-insensitive match on name or slug |

```bash
curl -s "https://vietfuel-api.tranqui.workers.dev/api/v1/provinces?region=2"
```

### GET /api/v1/sources

All 12 sources with official URLs and cache status (`populated`, `scrapedAt`, `ttlRemainingSeconds`, `isStale`).

### GET /api/v1/history

Stored price snapshots (Cloudflare D1 or SQLite), retained for 90 days. Also available as `GET /api/v1/history/{fuel_name}`.

| Parameter | In | Required | Description |
| --- | --- | --- | --- |
| `fuel` | query | no | Partial product name, e.g. `RON 95` |
| `source` | query | no | Source ID |
| `from`, `to` | query | no | Valid calendar date range `YYYY-MM-DD` (`from <= to`) |
| `limit` | query | no | `1`–`500`, default `100` |
| `offset` | query | no | Default `0` |

Errors: `400 VALIDATION_ERROR`, `429 RATE_LIMIT_EXCEEDED`, `501 DATABASE_NOT_CONFIGURED`.

```bash
curl -s "https://vietfuel-api.tranqui.workers.dev/api/v1/history?fuel=RON%2095&limit=20"
```

### GET /api/v1/health

System status (`healthy` or `degraded`), version, storage backends, and per-source TTL. Never cached at the edge.

### GET /api/v1/fuels

Normalized fuel product catalog (`do-0001s-v`, `ron-95-v`, `e10-ron-95-iii`, `e5-ron-92-ii`…) with `officialStations` vs `brandDefaultStations` counts.

### GET /api/v1/stations

Search ~3,150 official stations in D1 via `?fuel=&province=&brand=&q=&verifiedOnly=true&lat=&lng=&radiusKm=&limit=&offset=`.

- **GPS privacy (`lat`, `lng`, `radiusKm`):** Bypasses shared Edge Cache and returns `Cache-Control: private, no-store` (never stored or logged).
- **Nullable `lat`/`lng`:** Stations without verified upstream coordinates (COMECO, Saigon Petro) return `null` rather than fabricated coordinates.

### GET /api/v1/stations/{id}

Station details + fuel list + `referencePrices` with `isReferenceOnly: true` and `referencePriceDisclaimer` (brand/zone reference only, not verified pump prices).

### POST /api/v1/admin/stations/sync

Batch upsert validated stations into D1 (up to 200 stations/request). Requires `Authorization: Bearer <ADMIN_TOKEN>`.

### POST /api/v1/admin/cache/clear

Clears every cached price in KV. Requires `Authorization: Bearer <ADMIN_TOKEN>`.

### POST /api/v1/admin/scrape

Re-scrapes immediately. Without `source` it scrapes all sources and prunes history older than 90 days. Requires Bearer token.

| Parameter | In | Required | Description |
| --- | --- | --- | --- |
| `source` | query | no | Scrape only one source |

```bash
curl -X POST "https://vietfuel-api.tranqui.workers.dev/api/v1/admin/scrape?source=petrolimex" \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN"
```

Locally (`npm run dev` or `npm run dev:node`), the server runs in `development` mode so admin endpoints work without a token. In production, admin endpoints fail closed (`401`) whenever `ADMIN_TOKEN` is unset.

## Data Sources

| ID (`source`) | Distributor | Price Type | Official Page to Verify |
| --- | --- | --- | --- |
| `petrolimex` | Petrolimex | Region 1 + Region 2 | https://www.petrolimex.com.vn |
| `kv2_petrolimex` | Petrolimex KV2 (mirror) | Region 1 + Region 2 | https://kv2.petrolimex.com.vn |
| `saigon_petrolimex` | Petrolimex Sài Gòn (mirror) | Region 1 + Region 2 | https://saigon.petrolimex.com.vn |
| `vungtau_petrolimex` | Petrolimex Vũng Tàu (mirror) | Region 1 + Region 2 | https://vungtau.petrolimex.com.vn |
| `pvoil` | PVOil | Flat | https://www.pvoil.com.vn/tin-gia-xang-dau |
| `mipec` | Mipec | Region 1 + Region 2 | https://www.mipec.com.vn/pages/gia-xang-dau-ban-le |
| `comeco` | COMECO | Flat | https://comeco.vn |
| `saigonpetro` | Saigon Petro | Flat | https://saigonpetro.com.vn/ban-le-xang-dau |
| `petrotimes` | Petro Times | Region 1 + Region 2 | https://petrotimesgroup.com |
| `webgia` | WebGia | Region 1 + Region 2 | https://webgia.com/gia-xang-dau/petrolimex/ |
| `giaxanghomnay` | GiaXangHomNay | Region 1 + Region 2 | https://giaxanghomnay.com |
| `luatvietnam` | LuatVietnam | Flat | https://luatvietnam.vn/bang-gia-xang-dau-hom-nay.html |

The three Petrolimex mirrors share data with `petrolimex`.

## Integration Examples

### JavaScript / TypeScript

```js
const res = await fetch('https://vietfuel-api.tranqui.workers.dev/api/v1/fuel-prices');
if (!res.ok) throw new Error((await res.json()).error.message);
const { meta, data } = await res.json();

console.log('Effective from', meta.priceDateDisplay);
for (const item of data) {
  console.log(item.name, item.region1, item.region2);
}
```

### Python

```python
import requests

r = requests.get("https://vietfuel-api.tranqui.workers.dev/api/v1/fuel-prices/province/ha-noi", timeout=10)
r.raise_for_status()
body = r.json()
for item in body["data"]:
    print(item["name"], item["region1"] or item["region2"])
```

### PHP

```php
$json = json_decode(file_get_contents('https://vietfuel-api.tranqui.workers.dev/api/v1/fuel-prices'), true);
foreach ($json['data'] as $item) {
    echo $item['name'] . ': ' . $item['region1'] . PHP_EOL;
}
```

### Best Practices

- **Cache on your side**: respect `Cache-Control`. Prices change about once a week; polling every 15–60 minutes is ideal and preserves the shared Cloudflare Free Tier quota.
- **Handle `429` & `503`**: on `429`, honor `Retry-After`; on `503`, retry after 30–60 seconds.
- **`null` values**: render `—`, not `0`. For flat-price sources, read `price` instead of `region1`.
- **Normalized product names**: safe to use as keys (e.g. `Xăng E10 RON 95-III`, `DO 0,05S-II`).
- **Typed SDKs**: import `/openapi.json` into Postman, Bruno, Insomnia, or `openapi-generator`.

## HTTP Status & Error Codes

| HTTP | `error.code` | Meaning |
| --- | --- | --- |
| 200 | — | Success — full JSON payload or asset returned |
| 304 | — | **Not Modified (not an error):** Conditional cache validation (`If-None-Match` / `If-Modified-Since`) confirmed the static asset is unchanged, so the server returns an empty body to reuse local cache |
| 400 | `INVALID_SOURCE`, `VALIDATION_ERROR` | Bad source ID, invalid date range, or invalid parameter |
| 401 | `UNAUTHORIZED` | Missing or invalid Bearer token on an admin endpoint |
| 403 | `FORBIDDEN` | Blocked User-Agent (scanner tools) |
| 404 | `PROVINCE_NOT_FOUND`, `NOT_FOUND` | Unknown province slug or route |
| 405 | `METHOD_NOT_ALLOWED` | Disallowed HTTP method |
| 413 | `PAYLOAD_TOO_LARGE` | Request payload exceeds 4 KB |
| 429 | `RATE_LIMIT_EXCEEDED` | Per-IP rate limit exceeded (`60 req/min` general or `25 req/min` heavy). Honor `Retry-After` before retrying |
| 501 | `DATABASE_NOT_CONFIGURED` | Server has no D1/SQLite configured for history |
| 502 | `UPSTREAM_SCRAPE_ERROR` | Upstream province source page failed to load |
| 503 | `SERVICE_UNAVAILABLE`, `SOURCE_UNAVAILABLE` | Source is down and no valid cache remains |

## Terminal CLI (`npm: vietfuel`)

Standalone zero-dependency npm package **`vietfuel`** (~12 kB, Node >= 18) ideal for scripts, CI/CD, and AI agents:

```bash
# Install globally or run immediately via npx
npm install -g vietfuel
npx vietfuel prices --lang en

# Common commands
vietfuel --lang en                           # interactive menu (1-7)
vietfuel prices --zone both --lang en        # comparison table (--zone 1 | 2 | both)
vietfuel source pvoil --lang en
vietfuel province ha-noi --lang en
vietfuel provinces --region 2 --q lao --lang en
vietfuel history --fuel "RON 95" --limit 20 --lang en
vietfuel health --lang en
vietfuel prices --json                       # raw JSON to stdout for scripts / AI
```

The CLI probes `http://127.0.0.1:8787` and `http://127.0.0.1:3000` (350ms timeout), then connects directly to production (`https://vietfuel-api.tranqui.workers.dev`). Override with `--url <baseUrl>` or `VIETFUEL_API_URL`. Full guide on [CLI Docs](/cli).

## For AI and Agents

### Machine-Readable Resources

| Resource | Purpose |
| --- | --- |
| `/llms.txt` | Short index following llmstxt.org |
| `/llms-full.txt` | Full English developer reference in a single file |
| `/docs.md`, `/docs.en.md` | User Guide Markdown (Vietnamese / English) |
| `/dev-docs.md`, `/dev-docs.en.md` | Developer & API Markdown (Vietnamese / English) |
| `/cli.md`, `/cli.en.md` | Terminal CLI docs & real outputs (Vietnamese / English) |
| `/openapi.json` | OpenAPI 3.1 spec for every endpoint |

### Rules for Answering Users

- Latest prices: call `GET /api/v1/fuel-prices`, read `data[].region1` (Region 1) and `data[].region2` (Region 2). Effective date is `meta.priceDate`.
- One province: call `GET /api/v1/provinces?q=<name>` for `slug`, then `GET /api/v1/fuel-prices/province/<slug>`.
- Compare sources: read `data[].sources[]`. For flat-price sources, read `price`.
- Never guess a price when a field is `null`. Always state the effective date and unit VND/litre.
- Cite `meta.sourceUrl` or the official URL from the sources table.
- Freshness: `meta.isStale = true` or `X-Cache: STALE` means cached data is past its TTL but within the 6-hour staleness cap.

### Tool Definition (Function Calling)

Paste into the `tools` array for OpenAI, Anthropic, Gemini, or an MCP server:

```json
{
  "name": "get_vietnam_fuel_prices",
  "description": "Get current Vietnam retail fuel prices (VND/litre). Optionally for one province or one distributor.",
  "parameters": {
    "type": "object",
    "properties": {
      "province_slug": { "type": "string", "description": "Province slug such as ha-noi or ho-chi-minh. Get it from /api/v1/provinces?q=" },
      "source": { "type": "string", "enum": ["petrolimex", "pvoil", "mipec", "comeco", "saigonpetro", "petrotimes", "webgia", "giaxanghomnay", "luatvietnam"] }
    }
  }
}
```

HTTP mapping: with `province_slug` call `/api/v1/fuel-prices/province/{province_slug}`; with `source` call `/api/v1/fuel-prices/{source}`; otherwise call `/api/v1/fuel-prices`.

### System Prompt Template

```text
You are a Vietnam fuel price assistant. Use only data from VietFuel API (https://vietfuel-api.tranqui.workers.dev).
Always state the effective date (meta.priceDate) and the unit VND/litre. Distinguish Region 1, Region 2 and Flat prices.
If a price is null, say no data is available. Include the source page link so the user can verify.
```

## Self-Hosting

Need your own quota or private deployment?

```bash
# Cloudflare Workers (your own Free Tier account)
npx wrangler kv namespace create FUEL_CACHE
npx wrangler d1 create vietfuel-history
npx wrangler d1 execute vietfuel-history --remote --file=./src/db/schema.sql
npx wrangler secret put ADMIN_TOKEN
npm run deploy

# Node.js or Docker
npm run dev:node
docker compose up -d --build
```

## Legal

Data is collected automatically from public websites for reference only. The project is independent and does not represent any company or government agency. Source code is MIT licensed.
