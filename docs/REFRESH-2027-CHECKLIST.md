# 2027 refresh checklist: CTI Directory & Pricing Explorer

Use this checklist for the first real 2027 edition. Do not relabel the December 2026 dataset as 2027 data and do not invent future prices. The current live snapshot remains:

- vendor records verified 19 December 2026;
- published-price and from-rate links rechecked 30 December 2026 (21 of 22 returned HTTP 200; SecurityTrails returned a 403 bot challenge and stays unverified for that pass);
- market update and tier matrix derived on 30 December 2026 from the December 2026 dataset.

## 1. Recheck every source URL

1. Run `python scripts/link_check.py` and review the report for hard 404/410/451 responses.
2. Record bot blocks, rate limits and timeouts as blocked or unverified, never as dead or verified.
3. Replace dead vendor URLs only when the vendor has a clear official replacement page; otherwise remove the vendor record and document why.

## 2. Re-verify published prices on the vendor page

1. Open all 22 pricing pages with a published price or from-rate. A link check alone is not price verification.
2. For each page that loads, record what the page states today and update the vendor tier strings, `pricing_model`, `minPaidPrice`, `hasPublishedPrice`, `hasFree` and `verified` date only where the page supports the change.
3. For blocked pages, keep the previous `verified` date and record the blocked recheck state. Do not copy a stale price forward as freshly verified.
4. Append every numeric correction (old figure, new figure, tier and comparable unit) to `docs/PRICE-CHANGES.md` and `data/price_history_dec2026.json` or a new dated history file. Record billing restructures without a numeric delta under `restructures`.

## 3. Snapshot the recheck and rebuild

1. Create a dated recheck JSON in `data/` with per-vendor fields `name`, `slug`, `pricing_url`, `entry_label`, `minPaidPrice`, `numeric_price`, `http_status`, `final_url`, `state`, `checked`, `verified` and an optional `note`.
2. Point `scripts/apply_recheck.py` at the new file (or update its default) and run it. It must update exactly the vendors with published prices or from-rates and must not bump `verified`.
3. Run `python scripts/derive_insights.py` to regenerate `data/market_update_<date>.json` and `docs/MARKET-UPDATE-<date>.md` from the new dataset and recheck inputs. Update the dated output names in `scripts/derive_insights.py`, `scripts/build.py` and `scripts/check.py`.
4. Run `python scripts/build.py`, `python scripts/check.py` and `node --check src/app.js`.
5. Generate a new two-snapshot change report with `scripts/make_change_report.py` against the 30 December 2026 dataset snapshot and publish it under `docs/`.
6. Update the page snapshot labels, README, project page, `screenshot.png` and any changed inventory fields. Never describe a link recheck as fresh price verification.
7. Deploy atomically with a server backup, verify remote SHA-256, and check the live page at desktop and mobile widths through the Cloudflare edge.

## 4. Editorial gate

1. Only add market-update claims that are derived from the dataset or explicitly sourced to a vendor page.
2. Keep the main editorial content off the long top panel in the demo. The update strip stays one compact line with the market-update modal trigger.
3. Keep the tier matrix and price deltas in the modal and in `docs/MARKET-UPDATE-<date>.md`; disclose the snapshot date and which pages were blocked.
