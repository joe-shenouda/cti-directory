# CTI Directory & Pricing Explorer

Independent, source-checked directory of 205 cyber threat intelligence vendors with December 2026 pricing, free tiers, quote-only checks and a side-by-side comparison matrix.

**Project page:** [www.shenouda.nl/cti-directory](https://www.shenouda.nl/cti-directory/)  
**Live demo:** [www.shenouda.nl/comparison](https://www.shenouda.nl/comparison/)

[![CI](https://github.com/joe-shenouda/cti-directory/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/joe-shenouda/cti-directory/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Live demo](https://img.shields.io/badge/Live%20demo-online-2ea44f?style=flat-square)](https://www.shenouda.nl/comparison/)

![CTI Directory & Pricing Explorer with stats strip, filters and vendor cards](screenshot.png)

## Snapshot at a glance

| Metric | Value |
| --- | --- |
| Vendors indexed | 205 |
| Categories | 6: Strategic & Geopolitical TI, Technical IOC Feeds, Dark Web & Brand Protection, Attack Surface Management, Vulnerability & Exploit Intel, ICS/SCADA Threat Intel |
| Named plans / tiers documented | 319 |
| Vendors with published paid prices | 22 (20 numeric starting prices and 2 from-rates) |
| Vendors with free / community access | 108 |
| Quote-only vendors | 90 |
| Included in a bundle | 1 |
| Sources checked | 19 December 2026 (vendor records and prices) |
| Published-price link recheck | 30 December 2026: 21 of 22 HTTP 200, 1 blocked (SecurityTrails) |
| Documented numeric price corrections | 3 (AbuseIPDB, Shodan, SecurityTrails) |

## Features

- **Search** vendors, tiers and notes, with combinable filters for category, solution type, deployment model, pricing model, budget band and free-tier availability.
- **Quick filters** for Free / open source, Published paid prices, Quote only and Included in bundle; a reset-filters control clears everything.
- **Cards or table view**, expandable tier details, and sorting by name or lowest published price.
- **Detail modal** per vendor with every tier, feature notes and pricing/source links.
- **Compare matrix** for up to four vendors side by side, plus **Export CSV** and **Copy full JSON**.
- **Market update and tier matrix**: a compact update-strip control opens a modal with derived market statistics, a category tier feature matrix, a pricing-model matrix and documented numeric price corrections. All figures come from `scripts/derive_insights.py` and disclose the 19 December verification date versus the 30 December link recheck.
- **Per-vendor price evidence**: each vendor with a published price or from-rate carries a `priceRecheck` object (date, state, HTTP status); its detail modal shows the recheck result, and documented numeric corrections appear as a callout. Blocked pages stay marked unverified rather than freshly verified.
- **One self-contained HTML file**: data is embedded, so it makes no network calls at runtime and requires no account.

## Repository layout

| Path | Purpose |
| --- | --- |
| `src/index.template.html` | Page shell with `@@STYLES@@` and `@@SCRIPT@@` placeholders |
| `src/styles.css` | Stylesheet inlined by the build |
| `src/app.js` | Application code (filters, views, modal, compare matrix, exports) |
| `data/dataset_dec2026.json` | 205 vendor records with pricing tiers and verification dates |
| `data/summary_dec2026.json` | Aggregate counts embedded on the page and checked in CI |
| `data/url_audit_dec2026.json` | December 2026 vendor URL audit results |
| `scripts/build.py` | Assembles `index.html` from `src/` and `data/` |
| `scripts/check.py` | Rebuild comparison, dataset/summary invariants and HTML checks |
| `scripts/link_check.py` | Owned and vendor pricing URL checker used by the monthly link-check workflow |
| `docs/PRICE-CHANGES.md` | Price correction log and 30 December 2026 published-price recheck |
| `data/published_price_recheck_2026-12-30.json` | Per-vendor link status for the 22 published-price/from-rate vendors |
| `data/price_history_dec2026.json` | Documented numeric price corrections and billing restructures |
| `data/market_update_2026-12-30.json` | Derived market update, tier feature matrix and pricing-model matrix |
| `scripts/apply_recheck.py` | Applies a dated recheck JSON to vendor records without changing `verified` |
| `scripts/derive_insights.py` | Deterministically regenerates the market update JSON and Markdown; supports `--check` |
| `scripts/make_change_report.py` | Two-snapshot change report generator |
| `docs/MARKET-UPDATE-2026-12-30.md` | Generated market update, tier matrix and price-delta report |
| `docs/CHANGES-2026-12-30.md` | What-changed report between two exact dataset snapshots with SHA-256 hashes |
| `docs/REFRESH-2027-CHECKLIST.md` | First 2027 renewal checklist |
| `docs/VERIFICATION-2026-12-19.md` | Verification report for the December 2026 edition |

## Build and test

```bash
python scripts/build.py   # writes index.html
python scripts/check.py   # must exit 0
node --check src/app.js   # syntax check
python scripts/derive_insights.py --check   # market update, tier matrix and Markdown must match the dataset
```

GitHub Actions runs the syntax check and `scripts/check.py` on every push and pull request. A monthly `Link check` workflow runs `scripts/link_check.py` against the owned URLs and all 205 vendor pricing URLs; hard 404/410/451 responses fail, while bot blocks, rate limits and timeouts are reported as blocked or unverified.

## Dataset and provenance

Each vendor record carries `id`, `slug`, `name`, `domain`, `category`, `pricing_url`, `deployment`, `solution_types`, `pricing_model`, `tiers`, `entry_label`, `minPaidPrice`, `hasFree`, `hasEnterprise`, `hasPublishedPrice`, `tierCount` and `verified`.

The December 2026 rebuild narrowed the candidate list from 450 entries to 205 CTI-relevant vendors, dropping out-of-scope listings, duplicates and dead brands; a 450-URL audit had flagged 105 dead or unreachable URLs, and every remaining vendor URL and numeric price was re-checked on 19 December 2026. Confirm current pricing with the vendor before relying on a figure. Vendor names and trademarks belong to their owners.

## Price rechecks

The December 2026 rebuild rechecked 20 old numeric-price entries and recorded the corrections in `docs/PRICE-CHANGES.md`. On 30 December 2026 all 22 vendors with a published price or from-rate were rechecked: 21 pricing pages returned HTTP 200 and SecurityTrails returned a 403 bot challenge, so its figure stays marked unverified for the December 30 pass. Separately, the full pricing-link check found that the old Outpost24 (Blueliv) product path returned HTTP 404; its record now points to `https://outpost24.com/products/threat-intelligence-feed/` and keeps its 19 December 2026 pricing verification date because the quote-only status was unchanged and no price was re-verified. The machine-readable result is in `data/published_price_recheck_2026-12-30.json`, and `scripts/apply_recheck.py` copies the result onto each matching vendor record as a `priceRecheck` object. The vendor `verified` field stays at 2026-12-19: a link check never re-verifies a price.

Each record carries its own source-specific date. The 30 December snapshot adds a separate recheck date and derived market analysis, and does not relabel December 2026 data as 2027 data. `docs/CHANGES-2026-12-30.md` records the diff between the initial release snapshot and the year-end snapshot with both SHA-256 hashes.

## Year-end snapshot and next edition

The 30 December 2026 year-end pass added `priceRecheck` metadata to 22 published-price vendors, generated `data/market_update_2026-12-30.json` and `docs/MARKET-UPDATE-2026-12-30.md` (market update, category tier feature matrix, pricing-model matrix and three documented numeric price deltas), and wrote `docs/REFRESH-2027-CHECKLIST.md`. No 2027 prices are claimed or invented. For the first real 2027 edition, re-open the pricing pages, refresh the recheck JSON, run `scripts/apply_recheck.py`, `scripts/derive_insights.py` and the checks, then publish a new two-snapshot change report.

## License

MIT for the application code (see [LICENSE](LICENSE)); the dataset compiles factual pricing and feature information from public vendor pages with links in each record. Built by [Joseph Shenouda](https://www.shenouda.nl/).
