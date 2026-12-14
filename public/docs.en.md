# VietFuel — User Guide

> Free, real-time Vietnam retail fuel price lookup across 12 distributors and 63 legacy provinces (34 post-merger), clearly separating Region 1 & Region 2 pricing. Browse directly on the Web or run from your terminal via the `vietfuel` npm CLI.

This page is plain Markdown matching `/docs`, readable by both humans and AI assistants. Vietnamese version: `/docs.md`. If you are a developer integrating the REST API, switch to the **[Developer & AI Documentation](/dev-docs)** (`/dev-docs.en.md`).

## At a Glance

| Item | Details |
| --- | --- |
| Website | `https://vietfuel-api.tranqui.workers.dev` |
| Pricing & Account | **100% free**, no sign-up, no ads, no tracking |
| Coverage | 12 distributors & 63 legacy provinces (34 post-merger) |
| Currency & Unit | VND/litre (retail price as published by each distributor) |
| Update Schedule | Polls every 15 minutes during Thursday adjustments (14:00–17:00 ICT / UTC+7) |
| Terminal CLI | Install via npm: `npm install -g vietfuel` or run `npx vietfuel` |

## Why Choose VietFuel?

Compared to typical fuel-price news sites, VietFuel offers:

- **12 Sources with Direct Verification:** Aggregates 9 independent distributors (+3 Petrolimex mirrors), with direct links to each official distributor website so you can cross-check any price.
- **Clean V1 / V2 / Flat Split & 63 Legacy Provinces (34 Post-Merger):** Separates Region 1, Region 2, and Flat prices clearly and preserves all 63 legacy provincial tariff zones.
- **Zero Ads, Zero Tracking, Zero Sign-Up:** No ad banners, no pop-ups, no tracking cookies, and no account required.
- **4 Access Channels from One Core:** Browse on the Web (`/live`), inspect 90-day charts (`/history`), query from your terminal via `vietfuel`, or integrate with AI & apps.
- **Thursday Adjustment Schedule:** Automatically polls every 15 minutes during the 14:00–17:00 ICT Thursday adjustment window.

## Where to Check Prices

### 1. Live Price Table on the Web (`/live`)

- Open **[Live Prices](/live)** to compare retail prices across major distributors (Petrolimex, PVOil, Mipec, COMECO, Saigon Petro, Petro Times, LuatVietnam, and more).
- Use the **Both Zones / Region 1 / Region 2** switch to view the pricing zone relevant to you.
- Use the **63 Legacy Provinces Lookup (34 post-merger)** to search by Vietnamese or ASCII name (e.g. `ha-noi`, `Ho Chi Minh`, `Lao Cai`).
- Click any **distributor name** to open its official website and verify the source price directly.

### 2. Find Stations by Fuel Product (`/stations`)

- Open **[Stations](/stations)** to search official gas stations by specific fuel product (`DO 0,001S-V`, `RON 95-V`, `E10 RON 95-III`, `E5 RON 92-II`…), province, brand (`Petrolimex`, `COMECO`, `Saigon Petro`), or nearby GPS with **Google Maps Directions**.
- **Transparent labels:** **Verified at station** (Petrolimex & COMECO publish per-station fuel lists) is strictly separated from **Brand default** (Saigon Petro). Reference prices shown in station details are **brand/zone reference prices only**, not verified pump prices.

### 3. 90-Day Price History & Charts (`/history`)

- Open **[Price History](/history)** to inspect recorded fuel prices over the **past 90 days**.
- Filter by fuel product (`RON 95`, `E5 RON 92`, `DO 0,05S`…), distributor, or quick presets (**7 days / 30 days / 90 days**).

### 4. Terminal CLI (`vietfuel`)

If you prefer checking prices right from your terminal (Windows, macOS, Linux) with **Node.js >= 18**:

```bash
# Install once globally (~12 kB, zero dependencies)
npm install -g vietfuel

# Open the interactive menu in English — just pick 1–9, no commands to memorize
vietfuel --lang en

# Or run one-shot lookup commands directly
vietfuel prices --lang en
vietfuel province ha-noi --lang en
vietfuel source petrolimex --lang en
```

Prefer not to install globally? Run immediately via `npx`:

```bash
npx vietfuel prices --lang en
```

See real captured outputs and all flags on the **[CLI Documentation](/cli)** page (`/cli.en.md`).

## How to Read Price Labels & Zones

| Label | Meaning |
| --- | --- |
| `V1` | **Region 1** — Provinces near ports and primary fuel depots (Hanoi, HCMC, Da Nang, Hai Phong, Can Tho…). |
| `V2` | **Region 2** — Remote, highland, or island provinces far from depots. At most **+2% above Region 1** to cover transport costs. |
| `Flat` | The distributor publishes **one uniform retail price** nationwide without a Region 1 / Region 2 split (PVOil, COMECO, Saigon Petro, LuatVietnam). |
| `—` | The distributor does not sell or list that fuel grade in the current adjustment cycle. |

> **About 63 legacy provinces (34 post-merger):** VietFuel retains the 63 legacy provincial names used by official Vietnam fuel-industry Region 1 / Region 2 tariff lists (following Vietnam's administrative merger to 34 provinces) so every former locality maps cleanly to its exact pricing zone.

## 12 Data Sources & Official Verification Links

Click any official link below to cross-check displayed prices:

| Distributor | Pricing Type | Official Website |
| --- | --- | --- |
| Petrolimex | Region 1 + Region 2 | https://www.petrolimex.com.vn |
| Petrolimex KV2 (mirror) | Region 1 + Region 2 | https://kv2.petrolimex.com.vn |
| Petrolimex Sài Gòn (mirror) | Region 1 + Region 2 | https://saigon.petrolimex.com.vn |
| Petrolimex Vũng Tàu (mirror) | Region 1 + Region 2 | https://vungtau.petrolimex.com.vn |
| PVOil | Flat | https://www.pvoil.com.vn/tin-gia-xang-dau |
| Mipec | Region 1 + Region 2 | https://www.mipec.com.vn/pages/gia-xang-dau-ban-le |
| COMECO | Flat | https://comeco.vn |
| Saigon Petro | Flat | https://saigonpetro.com.vn/ban-le-xang-dau |
| Petro Times | Region 1 + Region 2 | https://petrotimesgroup.com |
| WebGia | Region 1 + Region 2 | https://webgia.com/gia-xang-dau/petrolimex/ |
| GiaXangHomNay | Region 1 + Region 2 | https://giaxanghomnay.com |
| LuatVietnam | Flat | https://luatvietnam.vn/bang-gia-xang-dau-hom-nay.html |

## Free Infrastructure Notice (Cloudflare Free Tier)

VietFuel is a non-profit open-source community project hosted entirely on **Cloudflare Workers Free Tier**. Because it runs on free infrastructure, a few fair-use limitations apply:

- **Shared daily quota:** Up to `100,000` API requests/day across all users. (Static web pages and docs do not count against this Worker request limit).
- **Per-IP rate limiting:** Up to **60 requests/minute** for standard lookups and **25 requests/minute** for history and province lookups. Rapid repeated refreshes may briefly ask you to wait a few seconds.
- **Short cache lag:** Responses are edge-cached for speed. Right after Thursday 15:00 adjustments, prices may lag by **5–15 minutes** behind distributor websites.

If you are building a high-traffic app, see the Self-hosting guide in **[Developer Docs](/dev-docs#self-hosting)** to deploy your own free instance on Cloudflare.

## Frequently Asked Questions (FAQ)

- **When do Vietnam fuel prices change?**
  Under Decree 80/2023/NĐ-CP, retail prices are adjusted every **Thursday at 15:00 Vietnam time (UTC+7)** (shifted to an adjacent day on public holidays). VietFuel automatically checks every 15 minutes between 14:00 and 17:00 on Thursdays.
- **Why do multiple distributors list the exact same price?**
  The Ministry of Industry and Trade & Ministry of Finance set maximum retail ceilings, so most distributors publish prices at or right below that ceiling.
- **How do I check whether my province is Region 1 or Region 2?**
  Search your province on the **[Live Prices](/live)** page — a `V1` or `V2` badge appears right beside the name.
- **Why might a gas station pump differ slightly?**
  The price posted at the station pump is always authoritative. Differences can happen if a location is in Region 2 (+2% cap) or right after a Thursday adjustment before caches refresh. Click the distributor name to verify its official site or report issues on [GitHub Issues](https://github.com/TranQui004/vietfuel-api/issues).
- **Do I need an account, or am I tracked?**
  No. No sign-up, no ads, and no tracking cookies. Your browser only stores two local preferences: Light/Dark theme and VI/EN language.
- **I'm a developer integrating JSON into an app, script, or AI agent — where do I go?**
  Switch to **[Developer & AI Documentation](/dev-docs)** (`/dev-docs.en.md`) or test endpoints interactively in the **[API Playground](/playground)**.

## Legal & Disclaimer

All prices are automatically collected from public distributor websites for **reference purposes only**. VietFuel operates independently and is not affiliated with any fuel company or government agency. Read more on the **[Legal & Privacy](/legal)** page.
