#!/usr/bin/env python3
"""Tests for seo_audit.py — run: python3 -m unittest test_seo_audit -v"""
import unittest
from pathlib import Path

from seo_audit import audit_html, render_html_report

HERE = Path(__file__).resolve().parent


class TestSeoAudit(unittest.TestCase):
    def setUp(self):
        html = (HERE / "sample-page.html").read_text(encoding="utf-8")
        self.audit = audit_html(html, "https://northpeak.example/flooring")
        self.by_name = {c["check"]: c for c in self.audit["checks"]}

    def test_sample_page_mostly_passes(self):
        self.assertGreaterEqual(self.audit["score"], 80)
        self.assertEqual(self.by_name["Title tag"]["status"], "pass")
        self.assertEqual(self.by_name["H1 heading"]["status"], "pass")
        self.assertEqual(self.by_name["Canonical"]["status"], "pass")
        self.assertEqual(self.by_name["Schema (JSON-LD)"]["status"], "pass")
        self.assertEqual(self.by_name["Internal links"]["status"], "pass")

    def test_missing_alt_is_flagged(self):
        # Sample page deliberately has one image without alt.
        self.assertEqual(self.by_name["Image alt text"]["status"], "warn")
        self.assertIn("1 without alt", self.by_name["Image alt text"]["evidence"])

    def test_broken_page_fails(self):
        audit = audit_html("<html><body><p>hi</p></body></html>",
                           "https://x.example/", status_code=404)
        by_name = {c["check"]: c for c in audit["checks"]}
        self.assertEqual(by_name["HTTP status"]["status"], "fail")
        self.assertEqual(by_name["Title tag"]["status"], "fail")
        self.assertEqual(by_name["H1 heading"]["status"], "fail")
        self.assertLess(audit["score"], 50)

    def test_report_renders_evidence(self):
        report = render_html_report(self.audit)
        self.assertIn("Technical SEO Audit", report)
        self.assertIn("No ranking guarantee", report)


if __name__ == "__main__":
    unittest.main()
