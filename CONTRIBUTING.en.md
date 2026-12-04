# Contributing to VietFuel API

> Bản tiếng Việt: [CONTRIBUTING.md](CONTRIBUTING.md)

Thank you for contributing to **VietFuel API**! Bug reports, scraper fixes, feature ideas, UI improvements, and new language translations are all welcome.

---

## 1. Opening Issues

Before creating a new issue, please search existing issues to avoid duplicates. Use one of the repository templates under **New Issue**:

* **Bug Report:** Unexpected behavior in the API, Web UI, Terminal CLI, or documentation.
* **Scraper / Price Issue:** Price mismatch against an official distributor site, missing products, or broken HTML parsing. Please include the official distributor URL and a sample API response.
* **Feature Request:** New endpoints, distributor sources, CLI enhancements, or UI ideas.
* **Translation / New Language:** Propose a new language or refine existing wording.

> For security vulnerabilities, **do not open a public issue** — report privately following [SECURITY.md](SECURITY.md).

---

## 2. Pull Request Workflow

1. Fork and clone the repository:
   ```bash
   git clone https://github.com/<your-username>/vietfuel-api.git
   cd vietfuel-api
   npm install
   ```
2. Create a feature or fix branch from `main`:
   ```bash
   git checkout -b fix/pvoil-parser
   # or: feat/i18n-japanese, docs/update-api-guide
   ```
3. Run the local server:
   ```bash
   npm run dev:node   # Node.js on http://localhost:3000
   # or
   npm run dev        # Cloudflare Wrangler on http://localhost:8787
   ```
4. Commit your changes with clear, descriptive commit messages.
5. Run all quality checks below before opening your Pull Request.

---

## 3. Required Quality Gates

All pull requests must pass:

```bash
npm run typecheck         # TypeScript strict mode (0 errors)
npm test                  # Unit & integration tests
npm run deploy:dry-run    # Cloudflare Workers bundle verification
```

If you modified a scraper or parser, also run live upstream verification:

```bash
npm run test:live
```

If you modified frontend modules under `public/js/`, verify syntax with:

```bash
node --check public/js/core.js
```

---

## 4. Coding Guidelines

* **HTTP-only scrapers:** Use `fetchText` / `fetchJson` from `src/services/http-client.ts` with explicit timeouts. Never add headless browser dependencies.
* **Pure parsers & tests:** Export pure HTML/JSON parser functions from every scraper and add unit test fixtures in `tests/unit/parsers.test.ts`.
* **Schema-driven OpenAPI 3.1:** Validate all route inputs and responses through Zod schemas in `src/schemas/api.ts` so `/openapi.json` stays accurate.
* **Price sanity & canonicalization:** Parse prices with `parsePrice` / `isPlausiblePrice` and normalize fuel product names with `toCanonicalFuelName`.
* **Keep the repo clean:** Never commit secrets, `.env`, `wrangler.local.toml`, runtime databases (`data/`), build outputs (`dist/`), or local agent/skill artifacts (`.agents/`, `skills-lock.json`).

---

## 5. Contributing Translations (i18n)

VietFuel API ships with **Vietnamese (`vi`, default)** and **English (`en`)**, structured with flat translation dictionaries so adding more languages (`ja`, `ko`, `zh`, `fr`, etc.) is straightforward.

See the step-by-step guide in **[docs/i18n.md](docs/i18n.md)**.
