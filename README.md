# LeadForge AI — Lead & Growth System (Day 1 + Day 2)

Flagship portfolio system by **Muhammad Shahzaib**: website + quote engine,
RAG AI chatbot, lead automation, Python competitor monitor, SEO/AEO module,
n8n visual workflow and owner dashboard — demoed on fictional
**NorthPeak Renovations** (labelled everywhere).

**Expert rules built in:** AI never prices and never scores. Pricing is a
deterministic, versioned price book recomputed on the server. Lead scoring is
a published scorecard with reasons. The chatbot answers only from business
documents, cites sources, and a currency guardrail blocks invented prices.

## Run tests
```bash
node tests/run-tests.mjs   # pricing, scoring, guardrails, 20-question chat suite (36 tests)
cd python-monitor && python3 -m unittest test_monitor -v && python3 monitor.py --sample
cd ../seo-module && python3 -m unittest test_seo_audit -v && python3 seo_audit.py --sample
```

## Deploy — Shahzaib ke steps (har click khud, key kabhi chat mein nahi)

### 1) Cloudflare Pages (Direct Upload)
1. Cloudflare dashboard → **Workers & Pages → Create → Pages → Upload assets**
   (dashboard wording changes; look for "Pages" + "Upload"/"Drag and drop").
2. Project name soch kar rakho, maslan `leadforge-ai` — link banega
   `leadforge-ai.pages.dev` type ka.
3. `leadforge-ai-day1.zip` drag karo (index.html zip ke top level par hai).
4. **Deploy site** → link phone aur laptop dono par kholo, quote + chat test karo.
5. Screenshot bhej do (koi key/password nazar na aaye).

> ⚠️ Seekha hua sabak (31 Dec): Direct Upload se static site live ho gayi
> lekin Pages Functions deploy **nahi** huin (`/api/health` homepage deta tha).
> Is liye asal rasta GitHub hai — poori Roman Urdu guide: `GITHUB-DEPLOY-GUIDE.md`.
> Zip sirf backup/demo ke liye hai.

### 2) D1 database (source of truth)
1. Cloudflare → **Storage & Databases → D1 → Create database**, naam: `leadforge`.
2. Us database ke **Console** mein `db/schema.sql` ka poora text paste kar ke chalao,
   phir `db/seed-kb.sql` chalao.
3. Pages project → **Settings → Bindings → Add → D1 database**:
   Variable name bilkul `DB`, database `leadforge`. Save → redeploy
   (Deployments → Retry / new deployment).
4. `/api/health` kholo — database "connected" aana chahiye.

### 3) Secrets (optional, khud paste karo — chat mein kabhi nahi)
Pages project → **Settings → Variables and Secrets → Add** (type: Secret):
- `GEMINI_API_KEY` — Google AI Studio se khud banao, billing/card nahi jodna.
  Baghair key ke chatbot retrieval-only mode mein chalta hai (bilkul thek demo hai).
- `GEMINI_MODEL` — optional; AI Studio mein jo free Flash model dikhe wo likho.
- `SHEETS_WEBHOOK_URL` + `SHEETS_TOKEN` — neeche wale Sheets step ke baad.

### 4) Google Sheets CRM mirror (optional)
1. Nayi Sheet banao: `LeadForge CRM`, share setting **Restricted** rakho.
2. Extensions → Apps Script → `apps-script/Code.gs` paste karo,
   `TOKEN` apni marzi ka lamba random text rakho.
3. Deploy → Web app → Execute as **Me**, Access **Anyone** → authorize karo.
4. Web app URL ko `SHEETS_WEBHOOK_URL` aur wahi token `SHEETS_TOKEN` secret mein dalo.
   URL/token chat mein mat bhejo.

## API
| Route | Kaam |
|---|---|
| `POST /api/quote` | Authoritative quote recompute (client totals ignored) |
| `POST /api/lead` | Validate → dedupe → score with reasons → D1 → outbox → Sheets mirror |
| `POST /api/chat` | KB retrieval → guardrails → Gemini only if key secret exists |
| `GET /api/health` | Module status (demo video ke liye) |

## Real vs simulated
| Cheez | Haalat |
|---|---|
| Quote formula + server recompute | ✅ Real, tested (36 tests) |
| Chatbot retrieval, citations, guardrails | ✅ Real; LLM sirf key secret ho to |
| Lead validation/dedupe/scoring/D1/outbox | ✅ Real jab D1 bound ho; warna demo mode (API khud batata hai) |
| Business, prices, sample leads | 🎭 Fictional, labelled |
| WhatsApp/email bhejna | 📝 Sirf draft — asal bhejna official API + approval + per-message cost mangta hai |
| Dashboard numbers | 🎭 Sample data, labelled |
| Ranking guarantee | ❌ Koi daawa nahi |

## Structure
```
index.html  dashboard.html  case-study.html   static site
assets/                                        CSS + frontend JS
functions/api/                                 quote · lead · chat · health
functions/_lib/                                pricing · scoring · retrieval · guardrails · kb-data
data/price-book.json  data/kb-chunks.json      versioned config + KB source
db/schema.sql  db/seed-kb.sql                  D1 schema + 44 KB chunks seed
apps-script/Code.gs                            Sheets mirror placeholder
tests/run-tests.mjs  tests/chat-questions.json
automation/          n8n workflow JSON (importable) + Make outline
python-monitor/      competitor monitor + sample pages + tests + output/
seo-module/          SEO audit script + AEO 25-query template + reports
.github/workflows/   daily competitor-monitor GitHub Actions cron
data/dashboard-sample.json   dashboard sample data (labelled)
GITHUB-DEPLOY-GUIDE.md       GitHub → Cloudflare Pages guide (Roman Urdu)
```

## Security
Keys sirf Cloudflare secrets mein — frontend, repo, chat, screenshot mein kabhi
nahi. Honeypot + validation + payload caps forms par hain. Free-tier AI sirf
farzi demo data par; client ka asal kaam un ke paid accounts par hoga, kharcha
pehle bata kar.
