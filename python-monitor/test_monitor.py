#!/usr/bin/env python3
"""Tests for monitor.py — run: python3 -m unittest test_monitor -v"""
import unittest
from pathlib import Path

from monitor import diff_snapshots, parse_html, snapshot

HERE = Path(__file__).resolve().parent


def load(name):
    return (HERE / "sample-pages" / name).read_text(encoding="utf-8")


class TestMonitor(unittest.TestCase):
    def test_parse_sample_run1(self):
        rows = parse_html(load("rival-flooring-run1.html"))
        self.assertEqual(len(rows), 4)
        flooring = next(r for r in rows if r["item"] == "Flooring installation")
        self.assertEqual(flooring["price"], 7.10)
        self.assertEqual(flooring["rating"], 4.6)

    def test_parse_fallback_prices(self):
        rows = parse_html("<p>Only $12.50 today and $3 tomorrow</p>")
        self.assertEqual([r["price"] for r in rows], [12.50, 3.0])

    def test_diff_detects_planted_changes(self):
        run1 = snapshot("Rival (fictional)", "run1", load("rival-flooring-run1.html"), "r1")
        run2 = snapshot("Rival (fictional)", "run2", load("rival-flooring-run2.html"), "r2")
        changes = diff_snapshots(run1, run2)
        by_item = {(c["item"], c["change"]) for c in changes}
        # Planted: flooring promo -8%, roofing price up + rating up, deck new.
        self.assertIn(("Flooring installation", "price change"), by_item)
        self.assertIn(("Roofing", "price change"), by_item)
        self.assertIn(("Roofing", "rating change"), by_item)
        self.assertIn(("Deck building", "new item"), by_item)
        flooring = next(c for c in changes if c["item"] == "Flooring installation")
        self.assertEqual(flooring["old_price"], 7.10)
        self.assertEqual(flooring["price"], 6.53)
        self.assertAlmostEqual(flooring["change_pct"], -8.0, delta=0.2)
        # Unchanged items must not appear.
        self.assertNotIn("Interior painting", {c["item"] for c in changes})
        self.assertNotIn("Concrete work", {c["item"] for c in changes})

    def test_diff_removed_item(self):
        old = [{"competitor": "X", "item": "A", "price": 1.0, "rating": None}]
        changes = diff_snapshots(old, [])
        self.assertEqual(changes[0]["change"], "removed item")

    def test_snapshot_keeps_source(self):
        rows = snapshot("Rival (fictional)", "sample-pages/x.html",
                        load("rival-flooring-run1.html"), "r1")
        self.assertTrue(all(r["source_url"] == "sample-pages/x.html" for r in rows))
        self.assertTrue(all(r["captured_at"] for r in rows))


if __name__ == "__main__":
    unittest.main()
