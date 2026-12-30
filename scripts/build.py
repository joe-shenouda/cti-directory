#!/usr/bin/env python3
"""Assemble index.html from src/ and data/ (Python standard library only)."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def render_index() -> str:
    template = (ROOT / "src" / "index.template.html").read_text(encoding="utf-8")
    styles = (ROOT / "src" / "styles.css").read_text(encoding="utf-8")
    app_js = (ROOT / "src" / "app.js").read_text(encoding="utf-8")
    dataset = json.loads((ROOT / "data" / "dataset_dec2026.json").read_text(encoding="utf-8"))
    summary = json.loads((ROOT / "data" / "summary_dec2026.json").read_text(encoding="utf-8"))
    insights = json.loads((ROOT / "data" / "market_update_2026-12-30.json").read_text(encoding="utf-8"))
    script = (
        "\n/* December 2026 CTI Directory app: data embedded, no network calls. */\nconst DATASET = "
        + json.dumps(dataset, ensure_ascii=False)
        + ";\nconst SUMMARY = "
        + json.dumps(summary, ensure_ascii=False)
        + ";\nconst INSIGHTS = "
        + json.dumps(insights, ensure_ascii=False)
        + ";\n"
        + app_js
    )
    out = template.replace("@@STYLES@@", styles).replace("@@SCRIPT@@", script)
    if "@@STYLES@@" in out or "@@SCRIPT@@" in out:
        raise SystemExit("placeholder left in output")
    return out


def main() -> None:
    out = ROOT / "index.html"
    out.write_text(render_index(), encoding="utf-8", newline="\n")
    print("built", out.name, out.stat().st_size, "bytes")


if __name__ == "__main__":
    main()
