# Verification report - CTI Directory & Pricing Explorer, December 2026 update
Generated 2026-12-19. Re-run from this folder:
  python build_dataset.py && python build_page.py
  python validate_dec2026.py
  python render_check_dec2026.py
  python deploy_dec2026.py --check

THE SHIPPED BUILD
------------------------------------------------------------------------------
  vendors indexed                         : 205
  categories                              : 6
  published paid-price vendors            : 22
  free / community / open-source access   : 108
  quote-only vendors                      : 90
  included-in-bundle vendors              : 1
  vendor-named tiers documented           : 319
  every vendor verified                   : 2026-12-19
  page headline / update label            : compact strip only - "Updated December 2026 · sources checked 19 December 2026"
  long editorial panel and verification note: removed
  vendor titles                           : one line, full card width, badges on their own row

WHAT CHANGED
------------------------------------------------------------------------------
  1. Scope: 450 -> 205 entries. Kept only vendors with a named CTI product or
     free public CTI resource; removed generic SIEM/endpoint/email/identity/fraud,
     bug-bounty, attack-simulation and AppSec listings, duplicates and dead brands.
  2. Old 450-URL audit (19 Dec 2026): 63 HTTP 404, 40 request errors, 1 HTTP 522,
     1 HTTP 500 = 105 dead/unreachable, plus 3 parked/hijacked/unrelated. All were
     removed or replaced; all remaining vendor URLs were re-checked.
  3. All 20 old numeric-price entries were rechecked: 19 retained with corrected
     prices or pricing models; 1 (GitHub Advanced Security) removed as out of scope.
     Key corrections include AbuseIPDB Basic $25/mo (not $99), Shodan Membership
     $49 one-time (not $59), SecurityTrails Professional $500/mo (not $99), HIBP Core
     from $4.39/mo, Snort Personal $29.99/sensor/yr, Nessus Professional $4,790/yr.
     Censys, ANY.RUN, GreyNoise, SentinelOne, SecurityScorecard, BitSight, Flashpoint
     and others no longer carry unsupported numeric prices.
  4. Added: urlscan.io, CTM360, Feedly Threat Intelligence, YARAify.
  5. Ownership / name / URL corrections: Google Threat Intelligence, Dataminr for
     Cyber Defense, ReliaQuest Digital Shadows, Bitsight CTI, Securonix ThreatQ,
     LevelBlue OTX, Axur (Infoblox), GroupSense (Cognyte), TrendAI, Searchlight Cyber,
     S2W, NCSC New Zealand, Samsik, CVE Program and others.
  6. Page design: the long December editorial panel and amber verification note were
     removed at the user's request. The directory now opens with the KPI strip, one
     slim "Updated December 2026" line, filters and cards. Card headers give vendor
     names the full width on one line; badges sit underneath.

URL AUDIT OF THE NEW 205-VENDOR DATASET
------------------------------------------------------------------------------
  HTTP 200                                : 182
  HTTP 403 (bot protection, valid sites)  : 20
  Timeout/reset, verified in Chrome       : 3 (Trellix, Sophos X-Ops, ACSC Australia)
  Dead 404 / 5xx / unresolved in dataset  : 0
  Raw audit                               : url_audit_dec2026.json

AUTOMATED GATES (after the compact-page change)
------------------------------------------------------------------------------
  validate_dec2026.py                    : PASS - compact label present, long editorial
                                           panel and verification note absent, data
                                           counts and known corrections intact.
  render_check_dec2026.py (Playwright)   : PASS - desktop 1440x1000: 205 cards, KPI
                                           205/22/108/90/19 Dec 2026, quick chips
                                           free=108 / published=22 / quote=90 /
                                           bundle=1, search and category filters work,
                                           table 205 rows, detail modal, compare 11x3,
                                           CSV export 206 lines with corrected prices,
                                           0 console/page errors. Mobile 390x844: no
                                           horizontal overflow, 205 cards, compact label.
  Live through Cloudflare                : HTTP 200; compact strip present; editionPanel
                                           and verification note absent; 205 cards;
                                           0 console errors; 0 truncated and 0 multi-line
                                           vendor names at 1440px; filter panel starts at
                                           y=304 instead of below the fold; remote SHA-256
                                           matches local build; redirects unchanged.

FILES
------------------------------------------------------------------------------
  index_dec2026.html    345013 bytes  sha256 4cb81d1dcc40a2895e50ca01831191174e9bfd674971e429712d65ac019ad803
  dataset_dec2026.json  273215 bytes  sha256 de5219e7c0536422fbe7341e43c96fe3eb76d5c2d78034bd0dac5440d9cfac8d
  llms.txt                1425 bytes  sha256 4ecb6a7e739356cb8e720738eb69005324485041928a9a6a6c637781561127de
  Pre-December backup  : source/index.backup-dec2026.html
