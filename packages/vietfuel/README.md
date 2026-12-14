# vietfuel

Zero-dependency bilingual CLI (Vietnamese & English) for real-time **Vietnam retail fuel prices** across **12 distributors** and **63 legacy provinces (34 post-merger)**, powered by [VietFuel API v2](https://vietfuel-api.tranqui.workers.dev/).

## Installation

```bash
# Install globally
npm install -g vietfuel

# Or run directly without installing
npx vietfuel prices
```

Requires **Node.js >= 18**. Zero runtime dependencies (~30 KB single-file ESM bundle).

## Quick Start

```bash
# Open interactive menu (Vietnamese default)
vietfuel

# Open interactive menu in English
vietfuel --lang en

# Aggregated retail prices across all 12 distributors (V1/V2)
vietfuel prices
vietfuel prices --zone 1

# Single distributor detail
vietfuel source petrolimex
vietfuel source pvoil

# Province retail prices (63 legacy / 34 post-merger)
vietfuel province ha-noi
vietfuel provinces --region 2 --q lao

# 90-day price history
vietfuel history --fuel "RON 95" --limit 10

# Pipeable raw JSON for jq, scripts, or AI agents
vietfuel prices --json

# API health & cache TTLs
vietfuel health
```

## Global Flags & Environment Variables

| Option / Env | Default | Description |
| --- | --- | --- |
| `--lang vi\|en` / `VIETFUEL_LANG` | `vi` | Switch between Vietnamese and English |
| `--json` | `false` | Print raw JSON to stdout |
| `--url <baseUrl>` / `VIETFUEL_API_URL` | Auto-probes `:8787` → `:3000` → production | Override API endpoint |
| `--token <token>` / `ADMIN_TOKEN` | *(unset)* | Bearer token for admin commands (`scrape`, `clear-cache`) |
| `-v`, `--version` | — | Print CLI version |
| `-h`, `--help` | — | Print help table |

## Links

- **CLI Documentation:** https://vietfuel-api.tranqui.workers.dev/cli
- **REST API & Playground:** https://vietfuel-api.tranqui.workers.dev/
- **Source Code:** https://github.com/TranQui004/vietfuel-api

### Station Lookup (`v2.0.1+`)

```bash
# List normalized fuel catalog & station counts
vietfuel fuels

# Search stations by fuel, province, brand, or GPS
vietfuel stations --fuel do-0001s-v --province ho-chi-minh --limit 10
vietfuel stations --brand comeco --verified-only

# Inspect a single station + reference prices + Google Maps link
vietfuel station comeco:cn-01
```
