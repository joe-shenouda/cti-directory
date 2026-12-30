#!/usr/bin/env python3
"""Derive the December 2026 market update and tier feature matrix from the dataset.

Outputs:
  data/market_update_2026-12-30.json
  docs/MARKET-UPDATE-2026-12-30.md

The derivation is deterministic and records SHA-256 hashes of its inputs.
Vendor records keep their 2026-12-19 verification date; the 30 December 2026
published-price link recheck is reported separately and never bumps verified.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import re
import statistics
import sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data" / "dataset_dec2026.json"
SUMMARY = ROOT / "data" / "summary_dec2026.json"
RECHECK = ROOT / "data" / "published_price_recheck_2026-12-30.json"
HISTORY = ROOT / "data" / "price_history_dec2026.json"
OUT_JSON = ROOT / "data" / "market_update_2026-12-30.json"
OUT_MD = ROOT / "docs" / "MARKET-UPDATE-2026-12-30.md"


def sha(path: Path) -> str:
    # Hash canonical LF bytes so Windows and Linux checkouts agree.
    return hashlib.sha256(path.read_bytes().replace(b"\r\n", b"\n")).hexdigest()


def pct(part: int, whole: int) -> float:
    return round(100.0 * part / whole, 1) if whole else 0.0


def median_or_none(values: list[float]):
    return round(statistics.median(values), 2) if values else None


def fmt_money(value) -> str:
    if value is None:
        return "No numeric entry"
    return "$" + format(float(value), ",.2f").rstrip("0").rstrip(".")


def tier_numbers(price_text: str) -> list[float]:
    return [float(x.replace(",", "")) for x in re.findall(r"\d[\d,]*(?:\.\d+)?", price_text or "")]


def build():
    dataset = json.loads(DATA.read_text(encoding="utf-8"))
    summary = json.loads(SUMMARY.read_text(encoding="utf-8"))
    recheck = json.loads(RECHECK.read_text(encoding="utf-8"))
    history = json.loads(HISTORY.read_text(encoding="utf-8"))
    vendors = len(dataset)
    tiers = sum(int(v.get("tierCount") or len(v.get("tiers", []))) for v in dataset)
    cats = Counter(v["category"] for v in dataset)
    models = Counter(v["pricing_model"] for v in dataset)
    deployments = Counter(v["deployment"] for v in dataset)
    numeric_entries = [float(v["minPaidPrice"]) for v in dataset if v.get("minPaidPrice") is not None]
    published = [v for v in dataset if v.get("hasPublishedPrice")]
    free_count = sum(1 for v in dataset if v.get("hasFree"))
    quote_count = sum(1 for v in dataset if v.get("pricing_model") == "quote")

    # Validate documented price history against the current dataset.
    by_slug = {v["slug"]: v for v in dataset}
    deltas = []
    for item in history.get("deltas", []):
        vendor = by_slug.get(item["slug"])
        if not vendor:
            raise SystemExit("price history references unknown slug: " + str(item.get("slug")))
        tier = next((t for t in vendor.get("tiers", []) if t.get("tier_name", "").lower() == item["tier"].lower()), None)
        if not tier:
            raise SystemExit("price history references unknown tier %s on %s" % (item.get("tier"), item["slug"]))
        if item.get("unit") == "month":
            actual = tier.get("monthly_usd")
        else:
            nums = tier_numbers(tier.get("price", ""))
            actual = nums[0] if nums else None
        if actual is None or abs(float(actual) - float(item["newNumeric"])) > 0.011:
            raise SystemExit("price history newNumeric %s does not match %s tier %s (%s)" % (
                item["newNumeric"], item["slug"], item["tier"], actual))
        deltas.append({
            "slug": item["slug"],
            "vendor": vendor["name"],
            "tier": tier["tier_name"],
            "oldPrice": item["oldPrice"],
            "oldNumeric": item["oldNumeric"],
            "newPrice": item["newPrice"],
            "newNumeric": item["newNumeric"],
            "currentTierPrice": tier.get("price", ""),
            "unit": item["unit"],
            "change": item["oldPrice"] + " → " + item["newPrice"],
            "note": item["note"],
        })
    restructures = []
    for item in history.get("restructures", []):
        vendor = by_slug.get(item["slug"])
        if not vendor:
            raise SystemExit("price history restructure references unknown slug: " + str(item.get("slug")))
        restructures.append({"slug": item["slug"], "vendor": vendor["name"], "note": item["note"]})

    # Per-category tier and feature matrix.
    category_rows = []
    for cat, count in sorted(cats.items(), key=lambda kv: (-kv[1], kv[0])):
        rows = [v for v in dataset if v["category"] == cat]
        cat_tiers = [t for v in rows for t in (v.get("tiers") or [])]
        kinds = Counter(t.get("kind") for t in cat_tiers)
        cat_numeric = [float(v["minPaidPrice"]) for v in rows if v.get("minPaidPrice") is not None]
        category_rows.append({
            "category": cat,
            "vendors": count,
            "sharePct": pct(count, vendors),
            "namedTiers": len(cat_tiers),
            "averageTiersPerVendor": round(len(cat_tiers) / count, 2) if count else 0,
            "freeOrCommunityVendors": sum(1 for v in rows if v.get("hasFree")),
            "freeSharePct": pct(sum(1 for v in rows if v.get("hasFree")), count),
            "publishedPriceVendors": sum(1 for v in rows if v.get("hasPublishedPrice")),
            "quoteOnlyVendors": sum(1 for v in rows if v.get("pricing_model") == "quote"),
            "bundledVendors": sum(1 for v in rows if v.get("pricing_model") == "bundled"),
            "enterpriseVendors": sum(1 for v in rows if v.get("hasEnterprise")),
            "tierKinds": {
                "free": kinds.get("free", 0),
                "fixed": kinds.get("fixed", 0),
                "quote": kinds.get("quote", 0),
                "usage": kinds.get("usage", 0),
                "included": kinds.get("included", 0),
            },
            "medianPublishedEntryMonthly": median_or_none(cat_numeric),
            "lowestPublishedEntryMonthly": min(cat_numeric) if cat_numeric else None,
        })

    model_rows = []
    for model, count in sorted(models.items(), key=lambda kv: (-kv[1], kv[0])):
        rows = [v for v in dataset if v["pricing_model"] == model]
        model_rows.append({
            "model": model,
            "vendors": count,
            "sharePct": pct(count, vendors),
            "namedTiers": sum(len(v.get("tiers") or []) for v in rows),
            "averageTiersPerVendor": round(sum(len(v.get("tiers") or []) for v in rows) / count, 2) if count else 0,
            "freeOrCommunityVendors": sum(1 for v in rows if v.get("hasFree")),
            "publishedPriceVendors": sum(1 for v in rows if v.get("hasPublishedPrice")),
        })

    cheapest = sorted(
        [{"vendor": v["name"], "slug": v["slug"], "entryLabel": v["entry_label"], "minPaidPrice": v["minPaidPrice"]}
         for v in dataset if v.get("minPaidPrice") is not None],
        key=lambda x: (x["minPaidPrice"], x["vendor"]))[:5]
    dearest = sorted(
        [{"vendor": v["name"], "slug": v["slug"], "entryLabel": v["entry_label"], "minPaidPrice": v["minPaidPrice"]}
         for v in dataset if v.get("minPaidPrice") is not None],
        key=lambda x: (-x["minPaidPrice"], x["vendor"]))[:5]

    market = {
        "snapshot": "2026-12-30",
        "dataVerified": "2026-12-19",
        "publishedPriceRecheck": {
            "checked": recheck["checked"],
            "vendorCount": recheck["vendor_count"],
            "numericPriceCount": recheck["numeric_price_count"],
            "fromRateCount": recheck["from_rate_count"],
            "okCount": recheck["ok_count"],
            "blockedCount": recheck["blocked_count"],
            "deadCount": recheck["dead_count"],
            "blockedVendors": [r["name"] for r in recheck["results"] if r["state"] != "ok"],
        },
        "vendorCount": vendors,
        "categoryCount": len(cats),
        "tierCount": tiers,
        "averageTiersPerVendor": round(tiers / vendors, 2) if vendors else 0,
        "pricingModels": dict(sorted(models.items(), key=lambda kv: (-kv[1], kv[0]))),
        "deployments": dict(sorted(deployments.items(), key=lambda kv: (-kv[1], kv[0]))),
        "freeOrCommunityVendors": free_count,
        "freeSharePct": pct(free_count, vendors),
        "publishedPriceVendors": len(published),
        "numericEntryVendors": len(numeric_entries),
        "fromRateVendors": len(published) - len(numeric_entries),
        "quoteOnlyVendors": quote_count,
        "quoteSharePct": pct(quote_count, vendors),
        "bundledVendors": models.get("bundled", 0),
        "medianPublishedEntryMonthly": median_or_none(numeric_entries),
        "lowestPublishedEntryMonthly": min(numeric_entries) if numeric_entries else None,
        "highestPublishedEntryMonthly": max(numeric_entries) if numeric_entries else None,
        "cheapestPublishedEntries": cheapest,
        "dearestPublishedEntries": dearest,
        "tierFeatureMatrix": category_rows,
        "pricingModelMatrix": model_rows,
        "documentedPriceDeltas": deltas,
        "otherDocumentedCorrections": restructures,
    }
    doc = {
        "schema": 1,
        "snapshot": "2026-12-30",
        "inputs": {
            "dataset": "data/dataset_dec2026.json",
            "datasetSha256": sha(DATA),
            "recheck": "data/published_price_recheck_2026-12-30.json",
            "recheckSha256": sha(RECHECK),
            "priceHistory": "data/price_history_dec2026.json",
            "priceHistorySha256": sha(HISTORY),
            "summary": "data/summary_dec2026.json",
            "summarySha256": sha(SUMMARY),
        },
        "marketUpdate": market,
    }

    # Markdown narrative derived from the numbers above.
    m = market
    top_cats = ", ".join("%s (%d)" % (r["category"], r["vendors"]) for r in category_rows[:3])
    free_top = max(category_rows, key=lambda r: (r["freeSharePct"], r["vendors"]))
    quote_top = max(category_rows, key=lambda r: (r["quoteOnlyVendors"], r["vendors"]))
    most_tiers = max(category_rows, key=lambda r: (r["namedTiers"], r["vendors"]))
    median_txt = fmt_money(m["medianPublishedEntryMonthly"])
    cheapest_txt = m["cheapestPublishedEntries"][0]["vendor"] + " at " + fmt_money(m["lowestPublishedEntryMonthly"])
    dearest_txt = m["dearestPublishedEntries"][0]["vendor"] + " at " + fmt_money(m["highestPublishedEntryMonthly"])
    lines = []
    lines.append("# CTI Directory market update and tier matrix: 30 December 2026")
    lines.append("")
    lines.append("This page is generated by `scripts/derive_insights.py` from the December 2026 dataset and the 30 December 2026 published-price recheck. Vendor records keep their 19 December 2026 verification date; the 30 December pass rechecked pricing links only and did not relabel prices as re-verified where a page blocked automated access.")
    lines.append("")
    lines.append("## Input provenance")
    lines.append("")
    lines.append("| Input | SHA-256 |")
    lines.append("| --- | --- |")
    lines.append("| `data/dataset_dec2026.json` | `%s` |" % doc["inputs"]["datasetSha256"])
    lines.append("| `data/published_price_recheck_2026-12-30.json` | `%s` |" % doc["inputs"]["recheckSha256"])
    lines.append("| `data/price_history_dec2026.json` | `%s` |" % doc["inputs"]["priceHistorySha256"])
    lines.append("")
    lines.append("## Market update")
    lines.append("")
    lines.append("- The directory indexes %d vendors across %d categories and %d named tiers, an average of %.2f tiers per vendor." % (m["vendorCount"], m["categoryCount"], m["tierCount"], m["averageTiersPerVendor"]))
    lines.append("- %d vendors (%.1f%%) offer free or community access, %d publish a paid price or from-rate (%d numeric starting prices and %d from-rates), and %d (%.1f%%) are quote-only." % (m["freeOrCommunityVendors"], m["freeSharePct"], m["publishedPriceVendors"], m["numericEntryVendors"], m["fromRateVendors"], m["quoteOnlyVendors"], m["quoteSharePct"]))
    lines.append("- The three largest categories by vendor count are %s." % top_cats)
    lines.append("- %s has the highest free-access share (%.1f%%), %s has the most quote-only vendors (%d), and %s documents the most named tiers (%d)." % (free_top["category"], free_top["freeSharePct"], quote_top["category"], quote_top["quoteOnlyVendors"], most_tiers["category"], most_tiers["namedTiers"]))
    lines.append("- Among the %d numeric published entry prices, the median monthly equivalent is %s; the lowest entry is %s and the highest is %s." % (m["numericEntryVendors"], median_txt, cheapest_txt, dearest_txt))
    lines.append("- Pricing models: %s." % ", ".join("%s %d" % (k, v) for k, v in m["pricingModels"].items()))
    lines.append("")
    lines.append("## Tier feature matrix by category")
    lines.append("")
    lines.append("All columns are derived from the dataset tiers and flags. Median and lowest entry figures use only vendors with a numeric monthly-equivalent price; a blank cell means no vendor in that category has one.")
    lines.append("")
    lines.append("| Category | Vendors | Share | Named tiers | Avg tiers | Free / community | Published prices | Quote only | Enterprise | Free tiers | Fixed tiers | Quote tiers | Usage tiers | Included tiers | Median entry (USD/mo) | Lowest entry (USD/mo) |")
    lines.append("| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |")
    for r in category_rows:
        k = r["tierKinds"]
        lines.append("| %s | %d | %.1f%% | %d | %.2f | %d | %d | %d | %d | %d | %d | %d | %d | %d | %s | %s |" % (
            r["category"], r["vendors"], r["sharePct"], r["namedTiers"], r["averageTiersPerVendor"],
            r["freeOrCommunityVendors"], r["publishedPriceVendors"], r["quoteOnlyVendors"], r["enterpriseVendors"],
            k["free"], k["fixed"], k["quote"], k["usage"], k["included"],
            "" if r["medianPublishedEntryMonthly"] is None else fmt_money(r["medianPublishedEntryMonthly"]),
            "" if r["lowestPublishedEntryMonthly"] is None else fmt_money(r["lowestPublishedEntryMonthly"])))
    lines.append("")
    lines.append("## Pricing model matrix")
    lines.append("")
    lines.append("| Pricing model | Vendors | Share | Named tiers | Avg tiers | Free / community | Published prices |")
    lines.append("| --- | ---: | ---: | ---: | ---: | ---: | ---: |")
    for r in model_rows:
        lines.append("| %s | %d | %.1f%% | %d | %.2f | %d | %d |" % (
            r["model"], r["vendors"], r["sharePct"], r["namedTiers"], r["averageTiersPerVendor"],
            r["freeOrCommunityVendors"], r["publishedPriceVendors"]))
    lines.append("")
    lines.append("## Documented per-vendor price deltas")
    lines.append("")
    if deltas:
        lines.append("Only corrections with a documented old figure, a documented new figure and a comparable unit are shown as numeric deltas. They are sourced from `docs/PRICE-CHANGES.md` and checked against the current tier records by the generator.")
        lines.append("")
        lines.append("| Vendor | Tier | Old figure | New figure | Current tier string | Note |")
        lines.append("| --- | --- | --- | --- | --- | --- |")
        for d in deltas:
            lines.append("| %s | %s | %s | %s | %s | %s |" % (d["vendor"], d["tier"], d["oldPrice"], d["newPrice"], d["currentTierPrice"], d["note"]))
    else:
        lines.append("No numeric price deltas are documented for this snapshot.")
    if restructures:
        lines.append("")
        lines.append("Other documented pricing corrections without a comparable numeric delta:")
        lines.append("")
        for r in restructures:
            lines.append("- **%s**: %s" % (r["vendor"], r["note"]))
    lines.append("")
    lines.append("## Published-price recheck, 30 December 2026")
    lines.append("")
    lines.append("%d of %d published-price or from-rate pages returned HTTP 200. %s" % (
        m["publishedPriceRecheck"]["okCount"], m["publishedPriceRecheck"]["vendorCount"],
        ("Blocked or unverified: " + ", ".join(m["publishedPriceRecheck"]["blockedVendors"]) + ". Those prices stay marked verified on 19 December 2026 and are not claimed as re-verified on 30 December 2026.") if m["publishedPriceRecheck"]["blockedVendors"] else "No vendor page was blocked."))
    lines.append("")
    lines.append("Machine-readable details: `data/published_price_recheck_2026-12-30.json` and `data/market_update_2026-12-30.json`. Reproduce with `python scripts/derive_insights.py --check`.")
    lines.append("")
    return doc, "\n".join(lines)


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--check", action="store_true", help="verify committed outputs equal regenerated outputs")
    args = ap.parse_args()
    doc, md = build()
    js = json.dumps(doc, ensure_ascii=False, indent=2) + "\n"
    if args.check:
        bad = []
        if not OUT_JSON.exists() or OUT_JSON.read_text(encoding="utf-8") != js:
            bad.append("data/market_update_2026-12-30.json")
        if not OUT_MD.exists() or OUT_MD.read_text(encoding="utf-8") != md:
            bad.append("docs/MARKET-UPDATE-2026-12-30.md")
        if bad:
            print("OUT OF DATE: " + ", ".join(bad))
            return 1
        print("market update and tier matrix match the dataset")
        return 0
    OUT_JSON.write_text(js, encoding="utf-8", newline="\n")
    OUT_MD.write_text(md, encoding="utf-8", newline="\n")
    m = doc["marketUpdate"]
    print("DERIVED INSIGHTS: vendors=%d categories=%d tiers=%d deltas=%d median=%s" % (
        m["vendorCount"], m["categoryCount"], m["tierCount"], len(m["documentedPriceDeltas"]), m["medianPublishedEntryMonthly"]))
    return 0


if __name__ == "__main__":
    sys.exit(main())
