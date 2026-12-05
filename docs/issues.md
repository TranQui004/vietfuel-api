# Issues & Triage Guide

> Bản tiếng Việt: [issues.vi.md](issues.vi.md)

This guide explains how to report issues effectively in **VietFuel API** and how maintainers triage them.

## Issue Templates

Choose the template that best matches your report on [GitHub Issues](https://github.com/TranQui004/vietfuel-api/issues/new/choose):

| Template | When to use | Labels |
| :--- | :--- | :--- |
| **Bug Report** | Errors in API endpoints, Web UI, Terminal CLI, or documentation | `bug` |
| **Scraper & Price Issue** | Wrong prices, missing fuel products, or broken upstream HTML parsing for any of the 12 sources | `bug`, `scraper` |
| **Feature Request** | New endpoints, distributor sources, CLI options, or Web UI enhancements | `enhancement` |
| **Translation & i18n** | Propose a new language or refine existing VI/EN wording | `documentation`, `i18n` |

> **Security vulnerabilities:** Do **not** open a public issue. Report privately via [GitHub Security Advisories](https://github.com/TranQui004/vietfuel-api/security/advisories/new) (see [SECURITY.md](../SECURITY.md)).

## What to Include for Faster Resolution

* **For API / Scraper issues:**
  * The exact endpoint URL (e.g. `GET /api/v1/fuel-prices/pvoil`) and `source` ID.
  * The official distributor URL and the actual price shown on their website.
  * The current JSON response snippet and `X-Cache` header (if available).
* **For Web UI issues:**
  * Page path (`/`, `/live`, `/history`, `/docs`, `/playground`, `/legal`), active theme (`light`/`dark`), active language (`vi`/`en`), and browser/viewport size.
  * A screenshot if the issue is visual.
* **For CLI issues:**
  * Exact command run (e.g. `npm run cli -- prices --lang en`), Node.js version, OS/shell, and terminal output.

## Triage Workflow

1. **Verification:** Maintainers reproduce the issue locally or against the live distributor site (`npm run test:live`).
2. **Prioritization:**
   * **High:** Wrong retail prices, broken primary scrapers, security bugs, or broken production routes.
   * **Medium:** Secondary scraper parsing issues, UI layout glitches, CLI formatting issues.
   * **Low:** Feature enhancements, new languages, documentation improvements.
3. **Resolution:** Fixes are merged via Pull Request with unit/integration tests and closed with a link to the commit or release.
