# Price change log and published-price recheck

This log records price corrections from the December 2026 rebuild and the link recheck of every vendor with a published price or from-rate on 30 December 2026. The prices themselves were verified against vendor pages on 19 December 2026; a link recheck does not re-verify a figure when a page is bot-blocked.

## Published-price recheck, 30 December 2026

Twenty-two vendors list a published paid price or from-rate: 20 carry a numeric starting price (monthly equivalent in `minPaidPrice`) and 2 (`Snort Subscriber Ruleset`, `runZero`) publish from-rates only. The machine-readable result is in `data/published_price_recheck_2026-12-30.json`.

| Vendor | Lowest paid tier or from-rate | Numeric monthly equivalent | Link check 30 Dec 2026 | Price verified |
| --- | --- | --- | --- | --- |
| AbuseIPDB | $25 / month (or $228 / year) | 25/mo | 200 OK | 2026-12-19 |
| CrowdStrike Falcon Adversary Intelligence | $99.99 / device / year (or $14.99 / device / month) | 8.33/mo | 200 OK | 2026-12-19 |
| CTM360 | Starts at $5,000 / year+ | 416.67/mo | 200 OK | 2026-12-19 |
| Detectify | From €2,500 / year annual platform fee | 208.33/mo | 200 OK | 2026-12-19 |
| DomainTools | $99 / month (or $995 / year) | 99/mo | 200 OK | 2026-12-19 |
| FOFA | $25 / month (list $49) | 25/mo | 200 OK | 2026-12-19 |
| HackNotice Credential Monitoring | $5,000 / year | 416.67/mo | 200 OK | 2026-12-19 |
| Have I Been Pwned | From $4.39 / month, billed annually | 4.39/mo | 200 OK | 2026-12-19 |
| IPinfo | $26 / month (or $310 billed annually) | 26/mo | 200 OK | 2026-12-19 |
| MaxMind GeoIP | From $34.83 / month (billed $418 annually) | 34.83/mo | 200 OK | 2026-12-19 |
| Patchstack | $5 / licence / month (December campaign; list $9) | 5/mo | 200 OK | 2026-12-19 |
| runZero | Starts at $5,000 | from-rate only | 200 OK | 2026-12-19 |
| SecurityTrails | $500 / month | 500/mo | 403 bot challenge, unverified | 2026-12-19 |
| Shodan | $69 / month | 69/mo | 200 OK | 2026-12-19 |
| Snort Subscriber Ruleset | $29.99 / sensor / year | from-rate only | 200 OK | 2026-12-19 |
| SOCRadar Digital Risk Protection | $4,550 / year (or $600 / month) | 600/mo | 200 OK | 2026-12-19 |
| Tenable Nessus | $4,790 / year | 399.17/mo | 200 OK | 2026-12-19 |
| UpGuard | From $1,667 / month, billed annually | 600/mo | 200 OK | 2026-12-19 |
| urlscan.io | $5,000 / year | 416.67/mo | 200 OK | 2026-12-19 |
| VirusTotal | From $5,000 / year | 416.67/mo | 200 OK | 2026-12-19 |
| Vulners | $600 / month | 600/mo | 200 OK | 2026-12-19 |
| ZoomEye | $190 / year (list $708) | 15.83/mo | 200 OK | 2026-12-19 |

Result: 21 of 22 pricing pages returned HTTP 200. SecurityTrails returned a 403 bot challenge in both the scripted check and a headless browser, so its $500/month Professional figure stays marked as verified on 19 December 2026 and unverified on 30 December 2026. No pricing URL was dead.

## Price corrections in the December 2026 rebuild

The December rebuild rechecked 20 old numeric-price entries: 19 were retained with corrected prices or pricing models and 1 (GitHub Advanced Security) was removed as out of scope.

- AbuseIPDB Basic: $25/month, corrected from $99/month.
- Shodan Membership: $49 one-time, corrected from $59.
- SecurityTrails Professional: $500/month, corrected from $99/month.
- Have I Been Pwned Core: from $4.39/month, billed annually.
- Snort Personal: $29.99 per sensor per year, a from-rate rather than a numeric monthly value.
- Tenable Nessus Professional: $4,790 per year.
- Censys, ANY.RUN, GreyNoise, SentinelOne, SecurityScorecard, BitSight, Flashpoint and others no longer carry unsupported numeric prices and are recorded as quote-only or free/community where applicable.
- Added: urlscan.io, CTM360, Feedly Threat Intelligence and YARAify.

## URL corrections on 30 December 2026

- **Outpost24 (Blueliv)**: the previous product URL `https://outpost24.com/products/blueliv` returned HTTP 404 during the 30 December link check. The record now points to the official replacement page `https://outpost24.com/products/threat-intelligence-feed/`. Quote-only status was unchanged on the replacement page; the record keeps its 19 December 2026 pricing verification date because no price figure was re-verified.

## Next recheck

Run `python scripts/link_check.py` or wait for the monthly `Link check` workflow. When a vendor price changes, update `data/dataset_dec2026.json` and `data/summary_dec2026.json`, append an entry to this log, run `python scripts/build.py` and `python scripts/check.py`, and mark bot-blocked pages as unverified rather than checked.
