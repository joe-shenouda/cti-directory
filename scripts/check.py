#!/usr/bin/env python3
"""Repository checks for the CTI Directory & Pricing Explorer (December 2026 edition)."""
import json
import re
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


def main():
    dataset = json.loads((ROOT / "data" / "dataset_dec2026.json").read_text(encoding="utf-8"))
    summary = json.loads((ROOT / "data" / "summary_dec2026.json").read_text(encoding="utf-8"))
    index = (ROOT / "index.html").read_text(encoding="utf-8")

    check(build.render_index() == index, "index.html matches src/ + data/ build output")
    check(len(dataset) == 205, "dataset holds 205 vendors")
    check(len({v["id"] for v in dataset}) == 205 and len({v["slug"] for v in dataset}) == 205, "vendor ids and slugs are unique")
    check(all(v.get("verified") == "2026-12-19" for v in dataset), "every vendor verified 2026-12-19")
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

    m = re.search(r"const DATASET = (\[.*?\]);\nconst SUMMARY = (\{.*?\});\n", index, re.S)
    check(bool(m), "embedded DATASET and SUMMARY literals present in index.html")
    if m:
        check(json.loads(m.group(1)) == dataset, "embedded DATASET equals data/dataset_dec2026.json")
        check(json.loads(m.group(2)) == summary, "embedded SUMMARY equals data/summary_dec2026.json")
    check("__DATASET__" not in index and "__SUMMARY__" not in index, "no template placeholders left")

    check(index.count("<h1") == 1, "index.html has exactly one <h1>")
    for needle in [
        '<link rel="canonical" href="https://www.shenouda.nl/comparison/">',
        "CTI Directory &amp; Pricing Explorer — December 2026 Update",
        "source-checked directory of 205",
        'id="statsStrip"', 'id="cardsViewContainer"', 'id="compareDock"', 'id="detailModal"',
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

    print(f"vendors={len(dataset)} tiers={tiers} free={free} published={published} quote={quote} categories={len(cats)}")
    print("ERRORS:", len(errors))
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
