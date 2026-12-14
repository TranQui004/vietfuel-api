# API Reference

> Bản tiếng Việt: [api-reference.vi.md](api-reference.vi.md)

Base URL (production): `https://vietfuel-api.tranqui.workers.dev`  
OpenAPI 3.1 schema: `GET /openapi.json`  
LLM docs index: `GET /llms.txt` · Full Markdown: `GET /docs.en.md` / `GET /llms-full.txt`

All public `/api/v1/*` routes also work at `/api/*` for backward compatibility.

---

## Common Response Headers

| Header | Description |
| :--- | :--- |
| `Cache-Control` | `public, max-age=<ttl>, stale-while-revalidate=60` on cacheable reads; `no-store` on health/errors/admin |
| `X-Cache` | `HIT`, `MISS`, `STALE`, or `BYPASS` |
| `X-Content-Type-Options` | `nosniff` |
| `X-Frame-Options` | `DENY` |

> **Note on `304 Not Modified`:** Static assets (`/css/*`, `/js/*`, `/brand/*`, `/docs*.md`) support HTTP conditional caching (`ETag` / `If-None-Match`). Receiving `304 Not Modified` in logs or browser DevTools is completely normal and means the client safely reused its cached copy without re-downloading.

## Standard Error Format

```json
{
  "success": false,
  "error": {
    "code": "PROVINCE_NOT_FOUND",
    "message": "Province \"unknown\" not found. Check GET /api/v1/provinces for valid slugs."
  }
}
```

---

## Public Endpoints

### `GET /api/v1/fuel-prices`
Returns aggregated retail fuel prices across all 12 distributors, grouped by canonical product name and sorted by market convention.

* **200 OK:** `{ success: true, status: "ok", disclaimer, meta, data: AggregatedFuelItem[] }`
* **503 Service Unavailable:** All upstreams failed and cache is empty.

### `GET /api/v1/fuel-prices/:source`
Returns prices for a single distributor.

* **Valid `:source` values:** `petrolimex`, `kv2_petrolimex`, `saigon_petrolimex`, `vungtau_petrolimex`, `pvoil`, `mipec`, `comeco`, `saigonpetro`, `petrotimes`, `webgia`, `giaxanghomnay`, `luatvietnam`.
* **Query params:**
  * `refresh=1` *(optional, requires `Authorization: Bearer <ADMIN_TOKEN>`)* — deletes cache for `:source` and scrapes immediately.
* **Status codes:** `200`, `400` (`INVALID_SOURCE`), `401` (`UNAUTHORIZED`), `503` (`SOURCE_UNAVAILABLE`).

### `GET /api/v1/fuel-prices/province/:slug`
Returns retail prices for one of 63 Vietnamese provinces/cities (e.g. `ha-noi`, `ho-chi-minh`, `da-nang`, `lao-cai`).

* **Status codes:** `200`, `404` (`PROVINCE_NOT_FOUND`), `502` (`UPSTREAM_SCRAPE_ERROR`).

### `GET /api/v1/sources`
Lists all 12 distributors with labels, short codes, official verification URLs, mirror flags, and current cache TTL status.

### `GET /api/v1/provinces`
Lists all **63 legacy provinces** (`34` post-merger administrative units — preserved according to official fuel-industry Region 1 / Region 2 tariff tables) with `id`, `name`, `slug`, `region` (`"1"` or `"2"`), and partial Region 2 district notes.

* **Query params:**
  * `region`: `"1"` or `"2"`
  * `q`: case-insensitive substring match against name or slug

### `GET /api/v1/history` & `GET /api/v1/history/:fuel_name`
Queries historical fuel price snapshots from D1/SQLite. Each record includes normalized `fuel_name`, `region1_price`, `region2_price`, `isFlat`, `source`, and `price_date`.

* **Query params:**
  * `fuel` *(only on `/api/v1/history`)*: fuel name substring
  * `source`: distributor source ID
  * `from`: start date (`YYYY-MM-DD`)
  * `to`: end date (`YYYY-MM-DD`)
  * `limit`: integer `1..500` (default `100`)
  * `offset`: integer `>= 0` (default `0`)
* **Status codes:** `200`, `400` (`VALIDATION_ERROR`), `501` (`DATABASE_NOT_CONFIGURED`).

### `GET /api/v1/health`
Returns overall API status (`healthy` or `degraded`), version, active storage backends, and per-source cache population metrics.

---

## Discovery & LLM Documentation Endpoints

| Method | Endpoint | Content-Type | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/openapi.json` | `application/json` | OpenAPI 3.1 machine-readable schema |
| `GET` | `/llms.txt` | `text/plain` | Concise LLM discovery index |
| `GET` | `/llms-full.txt` | `text/plain` | Complete English documentation in one file |
| `GET` | `/docs.md` | `text/markdown` | Complete Vietnamese documentation |
| `GET` | `/docs.en.md` | `text/markdown` | Complete English documentation |

---

## Admin Endpoints (Bearer Auth Required)

Pass header: `Authorization: Bearer <ADMIN_TOKEN>`.  
In local development (`ENVIRONMENT=development`) with no `ADMIN_TOKEN` configured, admin endpoints are accessible locally. In production, omitting `ADMIN_TOKEN` locks admin endpoints (`401`).

### `POST /api/v1/admin/cache/clear`
Clears all cached national and province entries from KV.

### `POST /api/v1/admin/scrape`
Forces an immediate scrape and history write.

* **Query params:**
  * `source` *(optional)*: scrape only one distributor; omit to run full parallel sync + 90-day history & corrupt-row pruning.

---

## Fuel Station Endpoints

### `GET /api/v1/fuels`
Returns the normalized fuel catalog (`do-0001s-v`, `ron-95-v`, `e10-ron-95-iii`, `e5-ron-92-ii`, etc.) with `officialStations` (per-station verified) and `brandDefaultStations` (brand-catalog) counts.

### `GET /api/v1/stations`
Searches ~3,150 official retail fuel stations in D1 (Petrolimex, COMECO, Saigon Petro; PVOil is linked directly due to Cloudflare HTTP 403).

* **Query params:** `fuel`, `province`, `brand`, `q`, `verifiedOnly`, `lat`, `lng`, `radiusKm` (`1..50`), `limit` (`1..100`), `offset`.
* **Privacy & Cache:** Requests with `lat`/`lng` bypass shared Edge Cache and coordinates are never stored. Rate-limited to `25 req/min/IP`.

### `GET /api/v1/stations/:id`
Returns full details for a single station, its verified fuel list, Google Maps directions URL, `sourceUrl` (`#:~:text=` for COMECO/Saigon Petro, `stations.html` plus Petrolimex portal JSON record link on `/stations`), and **brand/zone reference retail prices** (with `disclaimer`).

### `POST /api/v1/admin/stations/sync` *(Bearer `ADMIN_TOKEN`)*
Accepts a Zod-validated `{ stations: StationUpsertInput[] }` batch to upsert into D1.
