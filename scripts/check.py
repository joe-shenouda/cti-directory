#!/usr/bin/env python3
"""Repository checks for the CTI Directory & Pricing Explorer (December 2026 edition)."""
import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
import build

errors = []


def check(cond, msg):
    print(("PASS " if cond else "FAIL ") + msg)
    if not cond:
        errors.append(msg)


def extract_literal(text, marker):
    start = text.find(marker)
    if start < 0:
        return None
    start += len(marker)
    try:
        obj, _ = json.JSONDecoder().raw_decode(text[start:])
        return obj
    except ValueError:
        return None


def main():
    dataset = json.loads((ROOT / "data" / "dataset_dec2026.json").read_text(encoding="utf-8"))
    summary = json.loads((ROOT / "data" / "summary_dec2026.json").read_text(encoding="utf-8"))
    insights = json.loads((ROOT / "data" / "market_update_2026-12-30.json").read_text(encoding="utf-8"))
    recheck = json.loads((ROOT / "data" / "published_price_recheck_2026-12-30.json").read_text(encoding="utf-8"))
    history = json.loads((ROOT / "data" / "price_history_dec2026.json").read_text(encoding="utf-8"))
    index = (ROOT / "index.html").read_text(encoding="utf-8")

    check(build.render_index() == index, "index.html matches src/ + data/ build output")
    check(len(dataset) == 205, "dataset holds 205 vendors")
    check(len({v["id"] for v in dataset}) == 205 and len({v["slug"] for v in dataset}) == 205, "vendor ids and slugs are unique")
    check(all(v.get("verified") == "2026-12-19" for v in dataset), "every vendor remains verified 2026-12-19 (link recheck never bumps verified)")
    check(all(str(v.get("pricing_url", "")).startswith("http") for v in dataset), "every vendor has a pricing URL")
    check(all(v.get("name") and v.get("category") and v.get("tiers") for v in dataset), "every vendor has name, category and tiers")

    tiers = sum(int(v.get("tierCount") or len(v.get("tiers", []))) for v in dataset)
    free = sum(1 for v in dataset if v.get("hasFree"))
    published = sum(1 for v in dataset if v.get("hasPublishedPrice"))
    quote = sum(1 for v in dataset if v.get("pricing_model") == "quote")
    cats = sorted({v["category"] for v in dataset})
    check(tiers == 319, f"named tiers total 319 (got {tiers})")
    check(free == 108, f"vendors with free/community access total 108 (got {free})")
    check(published == 22, f"vendors with published paid prices total 22 (got {published})")
    check(quote == 90, f"quote-only vendors total 90 (got {quote})")
    check(len(cats) == 6, f"categories total 6 (got {len(cats)})")
    check(summary.get("vendors") == 205 and summary.get("tiers") == tiers, "summary matches dataset counts")
    check(summary.get("has_free") == free and summary.get("has_published_price") == published and summary.get("quote_only") == quote, "summary matches pricing breakdown")
    check(summary.get("verified") == "2026-12-19", "summary keeps the source verification date 2026-12-19")

    # Published-price recheck metadata
    expected = {r["slug"]: r for r in recheck.get("results", [])}
    published_vendors = [v for v in dataset if v.get("hasPublishedPrice")]
    check(len(expected) == 22 and set(expected) == {v["slug"] for v in published_vendors},
          "recheck results cover exactly the 22 published-price or from-rate vendors")
    check(all(isinstance(v.get("priceRecheck"), dict) for v in published_vendors),
          "every published-price vendor carries priceRecheck metadata")
    check(all("priceRecheck" not in v for v in dataset if not v.get("hasPublishedPrice")),
          "no non-published vendor carries priceRecheck metadata")
    rc_ok = True
    for vendor in published_vendors:
        row = expected.get(vendor["slug"], {})
        pr = vendor.get("priceRecheck", {})
        if pr.get("checked") != recheck.get("checked") or pr.get("state") != row.get("state") or pr.get("httpStatus") != row.get("http_status"):
            rc_ok = False
    check(rc_ok, "vendor priceRecheck fields match the recheck JSON")
    check(recheck.get("ok_count") == 21 and recheck.get("blocked_count") == 1 and recheck.get("dead_count") == 0,
          "recheck totals are 21 OK, 1 blocked, 0 dead")
    check(summary.get("published_price_recheck") == {
        "checked": recheck.get("checked"), "vendor_count": recheck.get("vendor_count"),
        "ok_count": recheck.get("ok_count"), "blocked_count": recheck.get("blocked_count"),
        "dead_count": recheck.get("dead_count")}, "summary carries the recheck totals")

    # Price history validation
    by_slug = {v["slug"]: v for v in dataset}
    deltas_ok = True
    for item in history.get("deltas", []):
        vendor = by_slug.get(item.get("slug"))
        if not vendor or not vendor.get("hasPublishedPrice") or vendor.get("priceRecheck", {}).get("checked") != "2026-12-30":
            deltas_ok = False
            continue
        tier = next((t for t in vendor.get("tiers", []) if t.get("tier_name", "").lower() == item.get("tier", "").lower()), None)
        if not tier:
            deltas_ok = False
    check(deltas_ok and len(history.get("deltas", [])) == 3, "three documented price deltas resolve to current published tiers")
    check(len(insights.get("marketUpdate", {}).get("documentedPriceDeltas", [])) == 3,
          "derived insights carry the three documented numeric price deltas")

    check(bool(insights.get("inputs", {}).get("datasetSha256")), "derived insights record dataset SHA-256")
    check(insights.get("marketUpdate", {}).get("snapshot") == "2026-12-30" and
          insights["marketUpdate"].get("dataVerified") == "2026-12-19",
          "market update separates the 30 December snapshot from the 19 December verification date")
    check(len(insights.get("marketUpdate", {}).get("tierFeatureMatrix", [])) == 6,
          "tier feature matrix covers all six categories")

    m = re.search(r"const DATASET = (\[.*?\]);\nconst SUMMARY = (\{.*?\});\n", index, re.S)
    check(bool(m), "embedded DATASET and SUMMARY literals present in index.html")
    if m:
        check(json.loads(m.group(1)) == dataset, "embedded DATASET equals data/dataset_dec2026.json")
        check(json.loads(m.group(2)) == summary, "embedded SUMMARY equals data/summary_dec2026.json")
    check(extract_literal(index, "const INSIGHTS = ") == insights, "embedded INSIGHTS equals data/market_update_2026-12-30.json")
    check("__DATASET__" not in index and "__SUMMARY__" not in index, "no template placeholders left")

    check(index.count("<h1") == 1, "index.html has exactly one <h1>")
    for needle in [
        '<link rel="canonical" href="https://www.shenouda.nl/comparison/">',
        "CTI Directory &amp; Pricing Explorer: December 2026 Update",
        "source-checked directory of 205",
        "December 2026 year-end snapshot", 'id="marketOpenBtn"', 'id="insightModal"',
        'id="statsStrip"', 'id="cardsViewContainer"', 'id="compareDock"', 'id="detailModal"',
        "Documented December 2026 price correction", "Tier feature matrix by category",
        "G-DYDFW7EL6L", "Also published on shenouda.nl", "All 213 projects",
    ]:
        check(needle in index, "index.html contains " + needle)
    ld = re.search(r'<script type="application/ld\+json">(.*?)</script>', index, re.S)
    ok = False
    if ld:
        try:
            parsed = json.loads(ld.group(1))
            ok = bool(parsed.get("@graph"))
        except ValueError:
            ok = False
    check(ok, "JSON-LD parses and carries a @graph")

    for required_file in ["docs/MARKET-UPDATE-2026-12-30.md", "docs/CHANGES-2026-12-30.md", "docs/REFRESH-2027-CHECKLIST.md", "scripts/apply_recheck.py", "scripts/derive_insights.py", "scripts/make_change_report.py"]:
        check((ROOT / required_file).exists(), required_file + " exists")

    proc = subprocess.run([sys.executable, str(ROOT / "scripts" / "derive_insights.py"), "--check"],
                          cwd=str(ROOT), capture_output=True, text=True, timeout=120)
    check(proc.returncode == 0, "scripts/derive_insights.py --check exits 0")
    if proc.returncode != 0:
        print(proc.stdout[-500:])
        print(proc.stderr[-300:])

    print(f"vendors={len(dataset)} tiers={tiers} free={free} published={published} quote={quote} categories={len(cats)}")
    print("ERRORS:", len(errors))
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
