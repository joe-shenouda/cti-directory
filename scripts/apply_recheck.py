#!/usr/bin/env python3
"""Apply the dated published-price recheck results to the CTI dataset and summary.

The vendor verified date is never bumped by a link recheck. Each of the 22
vendors with a published price or from-rate gets a priceRecheck object with the
recheck date, link state and HTTP status. Prices keep their 2026-12-19
verification date unless a new vendor-page verification is recorded separately.
"""
from __future__ import annotations

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data" / "dataset_dec2026.json"
SUMMARY = ROOT / "data" / "summary_dec2026.json"
RECHECK = ROOT / "data" / "published_price_recheck_2026-12-30.json"


def dump_crlf(path: Path, obj) -> None:
    text = json.dumps(obj, ensure_ascii=False, indent=1)
    path.write_bytes(text.replace("\r\n", "\n").replace("\n", "\r\n").encode("utf-8"))


def main() -> int:
    dataset = json.loads(DATA.read_text(encoding="utf-8"))
    summary = json.loads(SUMMARY.read_text(encoding="utf-8"))
    recheck = json.loads(RECHECK.read_text(encoding="utf-8"))
    by_slug = {v["slug"]: v for v in dataset}
    applied = 0
    for result in recheck.get("results", []):
        vendor = by_slug.get(result["slug"])
        if vendor is None:
            raise SystemExit("recheck references unknown vendor: " + str(result.get("slug")))
        if not vendor.get("hasPublishedPrice"):
            raise SystemExit("recheck references vendor without published price: " + result["slug"])
        vendor["priceRecheck"] = {
            "checked": result["checked"],
            "state": result["state"],
            "httpStatus": result["http_status"],
        }
        if result.get("note"):
            vendor["priceRecheck"]["note"] = result["note"]
        applied += 1
    expected = {r["slug"] for r in recheck.get("results", [])}
    for vendor in dataset:
        if vendor.get("hasPublishedPrice") and vendor["slug"] not in expected:
            raise SystemExit("published-price vendor missing from recheck: " + vendor["slug"])
        if not vendor.get("hasPublishedPrice") and "priceRecheck" in vendor:
            vendor.pop("priceRecheck", None)
    summary["published_price_recheck"] = {
        "checked": recheck["checked"],
        "vendor_count": recheck["vendor_count"],
        "ok_count": recheck["ok_count"],
        "blocked_count": recheck["blocked_count"],
        "dead_count": recheck["dead_count"],
    }
    dump_crlf(DATA, dataset)
    dump_crlf(SUMMARY, summary)
    print("applied published-price recheck to %d vendors" % applied)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
