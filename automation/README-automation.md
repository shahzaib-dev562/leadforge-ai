# LeadForge Automation — n8n + Make (Day 2)

## n8n workflow import karna (Shahzaib ke steps)
1. n8n kholo (laptop par self-hosted). **Workflows → Import from File** → `leadforge-n8n-workflow.json` chuno.
2. Canvas par sticky notes parho — setup wahi likha hai.
3. **Execute Workflow** dabao: sample lead poora rasta chalega (validate → score 100/hot → CRM row shape → drafts).
4. Webhook test: node **"1. Webhook — Naya Lead"** kholo, **Test URL** copy karo (chat mein mat bhejo), phir terminal se:

```bash
curl -X POST "PASTE_TEST_URL_HERE" -H "Content-Type: application/json" -d "{\"name\":\"Test Lead\",\"phone\":\"+1 555 010 2233\",\"service\":\"flooring\",\"area\":\"Riverton\",\"budget\":7000,\"timelineDays\":14,\"quoteMin\":5980,\"quoteMax\":7280}"
```

Jawab mein score, tier aur reasons aane chahiyein.

5. Google Sheet jodna (baad mein): node 5 ko **Google Sheets → Append Row** se badlo, credential khud banao, pehle `dedupe_key` search kar ke duplicate roko. Key/token kabhi chat/screenshot mein nahi.

**Sachai:** n8n laptop par hai — laptop band to workflow band. Live demo ka asal automation Cloudflare Worker pipeline hai; n8n canvas portfolio/video proof hai. Client ke liye hosting un ke account par hogi, kharcha pehle bata kar.

## Make scenario outline (optional mirror, free 1,000 credits/month)
Make par wahi rasta, agar n8n install mein masla ho:
1. **Webhooks → Custom webhook** (lead receive)
2. **Tools → Set variables / JSON parse** (validate: name, phone digits, service list)
3. **Router** — valid / invalid do rastay
4. **Google Sheets → Search rows** (`dedupe_key`) → **Add a row** sirf jab duplicate na mile
5. **Tools → Text aggregator** se owner alert + follow-up draft banao
6. **Webhook response** — score/tier/reasons wapas

Scorecard formula n8n Code node wala hi hai; Make mein math module se wahi points jodo. Free plan: 2 active scenarios, 15-minute schedule limit — webhook foran chalta hai, schedule wala import slow hoga. Ye mirror hai, asal system nahi.

## Scorecard (dono jagah aik)
Service match +20 · service area +15 · budget ≥ quote minimum +25 (warna budget likha ho to +5) · timeline ≤30 din +20 (≤90 din +10) · valid phone +10 · quote mukammal +10. Hot ≥70, warm 40–69, cold <40. AI score nahi deta — code deta hai, wajah ke saath.
