# SEO Module — LeadForge Module 7

Technical SEO audit script (Python stdlib, koi install nahi) + AEO
AI-visibility audit template.

## Chalana
```bash
cd seo-module
python3 seo_audit.py --sample                       # farzi sample page
python3 seo_audit.py --url https://howmanytobuy.com/  # asal site (apni)
python3 -m unittest test_seo_audit -v
```

## Kya check hota hai
HTTP status · title · meta description · H1 · canonical · schema (JSON-LD) ·
Open Graph · internal/external links · image alt · page weight ·
(live mode mein) robots.txt + sitemap.xml.

Output: `output/seo-audit-<site>.json` + `.html` report — har check ke saath
evidence aur fix. Score sirf in checks ka hai, ranking ka waada nahi.

## AEO template
`aeo-25-query-audit-template.md` — 25 sawal AI tools mein poochh kar naapna
ke business ka naam aata hai ya nahi, screenshot saboot ke saath. Mahina
baad dobara naapo; farq hi report hai.
