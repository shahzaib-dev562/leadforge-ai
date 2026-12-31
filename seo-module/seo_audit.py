#!/usr/bin/env python3
"""LeadForge technical SEO audit (Python stdlib only).

Checks a page for: HTTP status, title, meta description, H1 count,
canonical, schema (JSON-LD), Open Graph, robots.txt, sitemap.xml,
internal/external link counts, image alt coverage, page weight.
Outputs JSON + a readable HTML report with evidence per check.

Usage:
  python3 seo_audit.py --sample                 # bundled sample page
  python3 seo_audit.py --url https://example.com/
No ranking guarantees — this is tracking + fixes, labelled with the date.
"""
import argparse
import html as html_mod
import json
import re
import sys
import urllib.request
from datetime import datetime, timezone
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlparse

HERE = Path(__file__).resolve().parent
OUT = HERE / "output"
USER_AGENT = "LeadForgeSEOAudit/1.0 (portfolio demo)"


class PageParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.title = ""
        self._in_title = False
        self.meta = {}
        self.h1 = []
        self._in_h1 = False
        self._h1_buf = []
        self.canonical = None
        self.links = []
        self.images = []
        self.jsonld = 0
        self._in_jsonld = False

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "title":
            self._in_title = True
        elif tag == "meta":
            key = a.get("name") or a.get("property")
            if key:
                self.meta[key.lower()] = a.get("content", "")
        elif tag == "link" and a.get("rel") == "canonical":
            self.canonical = a.get("href")
        elif tag == "h1":
            self._in_h1 = True
            self._h1_buf = []
        elif tag == "a" and a.get("href"):
            self.links.append(a["href"])
        elif tag == "img":
            self.images.append({"src": a.get("src", ""), "alt": a.get("alt")})
        elif tag == "script" and a.get("type") == "application/ld+json":
            self.jsonld += 1

    def handle_endtag(self, tag):
        if tag == "title":
            self._in_title = False
        elif tag == "h1" and self._in_h1:
            self.h1.append("".join(self._h1_buf).strip())
            self._in_h1 = False

    def handle_data(self, data):
        if self._in_title:
            self.title += data
        if self._in_h1:
            self._h1_buf.append(data)


def check(name, status, evidence, fix=""):
    return {"check": name, "status": status, "evidence": evidence, "fix": fix}


def audit_html(html: str, url: str, status_code=200, extra=None):
    """Pure function: HTML in, audit dict out. Easy to test offline."""
    p = PageParser()
    p.feed(html)
    title = p.title.strip()
    desc = p.meta.get("description", "").strip()
    host = urlparse(url).netloc
    internal = [l for l in p.links
                if l.startswith("/") or (host and urlparse(urljoin(url, l)).netloc == host)]
    external = [l for l in p.links if l.startswith("http") and urlparse(l).netloc != host]
    imgs_no_alt = [i for i in p.images if not (i["alt"] or "").strip()]
    checks = [
        check("HTTP status", "pass" if status_code == 200 else "fail",
              f"status {status_code}", "" if status_code == 200 else "Fix server/redirect chain."),
        check("Title tag",
              "pass" if 15 <= len(title) <= 65 else ("warn" if title else "fail"),
              f'"{title}" ({len(title)} chars)',
              "Keep 15-65 chars, main keyword first." if not (15 <= len(title) <= 65) else ""),
        check("Meta description",
              "pass" if 70 <= len(desc) <= 165 else ("warn" if desc else "fail"),
              f"{len(desc)} chars" + (f': "{desc[:120]}"' if desc else " — missing"),
              "Write 70-165 chars with a reason to click." if not (70 <= len(desc) <= 165) else ""),
        check("H1 heading",
              "pass" if len(p.h1) == 1 else ("warn" if p.h1 else "fail"),
              f"{len(p.h1)} H1" + (f': "{p.h1[0]}"' if p.h1 else ""),
              "Exactly one H1 per page." if len(p.h1) != 1 else ""),
        check("Canonical", "pass" if p.canonical else "warn",
              p.canonical or "missing", "" if p.canonical else "Add self-referencing canonical."),
        check("Schema (JSON-LD)", "pass" if p.jsonld else "warn",
              f"{p.jsonld} JSON-LD block(s)",
              "" if p.jsonld else "Add WebPage/Organization/Service schema where truthful."),
        check("Open Graph", "pass" if p.meta.get("og:title") else "warn",
              p.meta.get("og:title", "og:title missing"),
              "" if p.meta.get("og:title") else "Add og:title/description/image for shares."),
        check("Internal links", "pass" if len(internal) >= 3 else "warn",
              f"{len(internal)} internal, {len(external)} external",
              "Link related pages contextually." if len(internal) < 3 else ""),
        check("Image alt text",
              "pass" if not imgs_no_alt else "warn",
              f"{len(p.images)} images, {len(imgs_no_alt)} without alt",
              "Describe each meaningful image in alt text." if imgs_no_alt else ""),
        check("Page weight (HTML)", "pass" if len(html) < 150_000 else "warn",
              f"{len(html) / 1024:.1f} KB HTML",
              "Trim inline bloat; keep calculators fast." if len(html) >= 150_000 else ""),
    ]
    if extra:
        checks.extend(extra)
    score = round(sum(1 if c["status"] == "pass" else 0.5 if c["status"] == "warn" else 0
                      for c in checks) / len(checks) * 100)
    return {"url": url, "audited_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
            "score": score, "checks": checks,
            "note": "Tracking + fixes only. No ranking guarantee."}


def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(req, timeout=20) as resp:
        return resp.status, resp.read().decode("utf-8", "replace")


def site_file_checks(base_url):
    """robots.txt + sitemap.xml presence for a live site."""
    out = []
    for path, label in [("/robots.txt", "robots.txt"), ("/sitemap.xml", "sitemap.xml")]:
        try:
            status, body = fetch(urljoin(base_url, path))
            has_sitemap_line = "sitemap" in body.lower()
            out.append(check(label, "pass" if status == 200 else "fail",
                             f"{path} status {status}"
                             + ("; sitemap line present" if path == "/robots.txt" and has_sitemap_line else ""),
                             "" if status == 200 else f"Create {path}."))
        except Exception as e:  # network/404 -> evidence, not a crash
            out.append(check(label, "fail", f"{path} fetch failed: {e}", f"Create {path}."))
    return out


def render_html_report(audit):
    rows = "\n".join(
        f'<tr><td>{html_mod.escape(c["check"])}</td>'
        f'<td class="{c["status"]}">{c["status"].upper()}</td>'
        f'<td>{html_mod.escape(c["evidence"])}</td>'
        f'<td>{html_mod.escape(c["fix"])}</td></tr>'
        for c in audit["checks"])
    return f"""<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<title>SEO Audit — {html_mod.escape(audit['url'])}</title>
<style>body{{font-family:system-ui,sans-serif;max-width:900px;margin:40px auto;padding:0 16px;color:#14201c}}
table{{border-collapse:collapse;width:100%}}td,th{{border:1px solid #d8e2dc;padding:8px;text-align:left;vertical-align:top}}
.pass{{color:#137547;font-weight:700}}.warn{{color:#b7791f;font-weight:700}}.fail{{color:#b42318;font-weight:700}}
.score{{font-size:44px;font-weight:800}}</style></head>
<body><h1>Technical SEO Audit</h1>
<p><strong>URL:</strong> {html_mod.escape(audit['url'])}<br>
<strong>Audited:</strong> {html_mod.escape(audit['audited_at'])} (UTC)</p>
<p class="score">{audit['score']}/100</p>
<table><tr><th>Check</th><th>Status</th><th>Evidence</th><th>Fix</th></tr>{rows}</table>
<p>{html_mod.escape(audit['note'])}</p>
<footer>LeadForge AI SEO module · by Muhammad Shahzaib</footer></body></html>"""


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--sample", action="store_true", help="audit bundled sample page")
    ap.add_argument("--url", help="live URL to audit (also checks robots/sitemap)")
    args = ap.parse_args(argv)

    if args.sample:
        html = (HERE / "sample-page.html").read_text(encoding="utf-8")
        audit = audit_html(html, "https://northpeak.example/flooring (fictional sample)")
        label = "sample"
    elif args.url:
        status, html = fetch(args.url)
        audit = audit_html(html, args.url, status, extra=site_file_checks(args.url))
        label = re.sub(r"[^a-z0-9]+", "-", urlparse(args.url).netloc.lower()).strip("-")
    else:
        ap.print_help()
        return 2

    OUT.mkdir(exist_ok=True)
    json_path = OUT / f"seo-audit-{label}.json"
    html_path = OUT / f"seo-audit-{label}.html"
    json_path.write_text(json.dumps(audit, indent=2), encoding="utf-8")
    html_path.write_text(render_html_report(audit), encoding="utf-8")
    print(f"SEO audit {audit['url']}: score {audit['score']}/100")
    for c in audit["checks"]:
        print(f"  [{c['status'].upper():4}] {c['check']}: {c['evidence']}")
    print("Wrote:", json_path, "and", html_path)
    return 0


if __name__ == "__main__":
    sys.exit(main())
