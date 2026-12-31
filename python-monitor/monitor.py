#!/usr/bin/env python3
"""LeadForge competitor monitor (Python, stdlib only — no pip installs).

Reads public price pages (or local sample HTML), extracts item/price/rating
rows, compares with the previous run, and writes CSV + JSON + a diff report.

Rules: public data only, polite delay, robots.txt respected for live URLs,
source URL stored on every row. Demo competitor is fictional and labelled.

Usage:
  python3 monitor.py --sample            # two fictional runs + diff (demo)
  python3 monitor.py --url https://example.com/prices --name "Rival"
"""
import argparse
import csv
import json
import re
import sys
import time
import urllib.request
import urllib.robotparser
from datetime import datetime, timezone
from html.parser import HTMLParser
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = HERE / "output"
USER_AGENT = "LeadForgeMonitor/1.0 (portfolio demo; public prices only)"


class PriceParser(HTMLParser):
    """Collect elements carrying data-item / data-price / data-rating."""

    def __init__(self):
        super().__init__()
        self.rows = []

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if "data-item" in a and "data-price" in a:
            try:
                price = float(a["data-price"])
            except ValueError:
                return
            rating = None
            if a.get("data-rating"):
                try:
                    rating = float(a["data-rating"])
                except ValueError:
                    rating = None
            self.rows.append({"item": a["data-item"].strip(), "price": price, "rating": rating})


PRICE_RE = re.compile(r"\$\s?([0-9]+(?:\.[0-9]{1,2})?)")


def parse_html(html: str):
    parser = PriceParser()
    parser.feed(html)
    if parser.rows:
        return parser.rows
    # Fallback: bare "$x.xx" mentions become unlabelled rows (evidence kept).
    return [{"item": f"price mention {i+1}", "price": float(m), "rating": None}
            for i, m in enumerate(PRICE_RE.findall(html))]


def fetch(url: str) -> str:
    """Fetch a public page politely; refuse if robots.txt disallows us."""
    robots_url = urllib.request.urljoin(url, "/robots.txt")
    rp = urllib.robotparser.RobotFileParser()
    try:
        rp.set_url(robots_url)
        rp.read()
        if not rp.can_fetch(USER_AGENT, url):
            raise SystemExit(f"robots.txt disallows fetching {url} — skipped.")
    except SystemExit:
        raise
    except Exception:
        pass  # no robots.txt reachable -> proceed politely
    time.sleep(1)  # polite delay
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(req, timeout=20) as resp:
        return resp.read().decode("utf-8", "replace")


def snapshot(competitor: str, source: str, html: str, run_id: str):
    now = datetime.now(timezone.utc).isoformat(timespec="seconds")
    return [
        {"run_id": run_id, "competitor": competitor, "item": r["item"],
         "price": r["price"], "currency": "USD", "rating": r["rating"],
         "source_url": source, "captured_at": now}
        for r in parse_html(html)
    ]


def diff_snapshots(old, new):
    """Return change records: price moves, rating moves, new/removed items."""
    old_by = {(r["competitor"], r["item"]): r for r in old}
    new_by = {(r["competitor"], r["item"]): r for r in new}
    changes = []
    for key, cur in sorted(new_by.items()):
        prev = old_by.get(key)
        if prev is None:
            changes.append({**cur, "change": "new item", "old_price": None,
                            "change_pct": None})
            continue
        if cur["price"] != prev["price"]:
            pct = round((cur["price"] - prev["price"]) / prev["price"] * 100, 1) if prev["price"] else None
            changes.append({**cur, "change": "price change",
                            "old_price": prev["price"], "change_pct": pct})
        if cur["rating"] != prev["rating"] and cur["rating"] is not None and prev["rating"] is not None:
            changes.append({**cur, "change": "rating change",
                            "old_price": prev["price"], "change_pct": None,
                            "old_rating": prev["rating"]})
    for key, prev in sorted(old_by.items()):
        if key not in new_by:
            changes.append({**prev, "change": "removed item", "old_price": prev["price"],
                            "change_pct": None})
    return changes


def write_outputs(rows, changes, label):
    OUT.mkdir(exist_ok=True)
    csv_path = OUT / f"snapshot-{label}.csv"
    with csv_path.open("w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=list(rows[0].keys()) if rows else
                                ["run_id", "competitor", "item", "price"])
        writer.writeheader()
        writer.writerows(rows)
    json_path = OUT / f"snapshot-{label}.json"
    json_path.write_text(json.dumps(rows, indent=2), encoding="utf-8")
    diff_path = OUT / f"diff-{label}.json"
    diff_path.write_text(json.dumps(changes, indent=2), encoding="utf-8")
    return csv_path, json_path, diff_path


def load_previous():
    files = sorted(OUT.glob("snapshot-*.json"))
    if not files:
        return []
    try:
        return json.loads(files[-1].read_text(encoding="utf-8"))
    except Exception:
        return []


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--sample", action="store_true",
                    help="run fictional sample pages run1 -> run2 and diff them")
    ap.add_argument("--url", help="public price page URL to monitor")
    ap.add_argument("--name", default="Competitor", help="competitor name")
    args = ap.parse_args(argv)

    if args.sample:
        run1 = snapshot("Rival Floors Co (fictional)",
                        "sample-pages/rival-flooring-run1.html",
                        (HERE / "sample-pages/rival-flooring-run1.html").read_text(encoding="utf-8"),
                        "sample-run-1")
        run2 = snapshot("Rival Floors Co (fictional)",
                        "sample-pages/rival-flooring-run2.html",
                        (HERE / "sample-pages/rival-flooring-run2.html").read_text(encoding="utf-8"),
                        "sample-run-2")
        changes = diff_snapshots(run1, run2)
        write_outputs(run1, [], "sample-run-1")
        paths = write_outputs(run2, changes, "sample-run-2")
        print(f"Sample run 1: {len(run1)} items · run 2: {len(run2)} items · {len(changes)} changes")
        for c in changes:
            print(f"  - {c['item']}: {c['change']}"
                  + (f" ${c['old_price']} -> ${c['price']} ({c['change_pct']}%)"
                     if c["change"] == "price change" else f" now ${c['price']}"))
        print("Wrote:", ", ".join(str(p) for p in paths))
        return 0

    if args.url:
        rows = snapshot(args.name, args.url, fetch(args.url),
                        datetime.now(timezone.utc).strftime("%Y%m%d-%H%M%S"))
        changes = diff_snapshots(load_previous(), rows)
        paths = write_outputs(rows, changes, rows[0]["run_id"] if rows else "empty")
        print(f"{args.name}: {len(rows)} items, {len(changes)} changes vs previous run")
        print("Wrote:", ", ".join(str(p) for p in paths))
        return 0

    ap.print_help()
    return 2


if __name__ == "__main__":
    sys.exit(main())
