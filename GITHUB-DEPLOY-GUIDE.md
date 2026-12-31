# LeadForge AI — GitHub se Live Karna (Roman Urdu Guide)

**Masla kya tha:** Zip upload (Direct Upload) se website live ho gayi lekin
peeche wala hissa — chatbot, lead pipeline (`/api/...`) — deploy nahi hua.
**Hal:** Code GitHub par rakho, Cloudflare Pages ko GitHub se jodo. Phir har
update khud-ba-khud live hoga aur Functions bhi chalengi.

**Usool:** Har click tum khud karo ge. Password, OTP, API key kabhi chat ya
screenshot mein nahi. Har step ke baad screenshot bhejo, main check karungi.
Card kahin maanga jaye to ruk kar pehle mujhe batao — hum muft walay hisay
par hain, card ki zaroorat nahi.

---

## Step 1 — GitHub account (agar nahi hai)
1. github.com kholo → **Sign up** → apna email, password khud rakho.
2. Username saaf rakho, maslan `shahzaibkhan` type ka (jo mile).
3. Login ke baad **Settings → Password and authentication → Two-factor
   authentication** on karo (mobile app se).
📸 Screenshot: profile page (password nazar na aaye).

## Step 2 — Nayi repository banana
1. Oopar right par **+ → New repository**.
2. Repository name: `leadforge-ai`
3. **Public** rakho (portfolio hai, code dikhana hi maqsad hai; GitHub
   Actions bhi public par muft hai).
4. "Add a README" **off** rakho (hamara README pehle se hai).
5. **Create repository**.
📸 Screenshot: khaali repo wali screen.

## Step 3 — Files upload karna
1. `leadforge-ai-day2.zip` computer par kholo (extract) — andar ki saari
   files/folders chahiyein, zip khud nahi.
2. Repo page par **uploading an existing file** link par click karo.
3. Extract kiye hue folder ke **andar ki sab cheezein** drag karo
   (`index.html`, `functions`, `assets`, `data`, `python-monitor` waghera).
   ⚠️ Folder ko folder ke andar mat dalo — `index.html` sab se oopar hona
   chahiye, warna site khaali aayegi.
4. Neeche **Commit changes** dabao.
📸 Screenshot: repo mein files ki list.

> Note: `.github` folder drag se kabhi kabhi chhup jata hai. Agar
> `.github/workflows` nazar na aaye to batao, us ka alag tareeqa dungi.

## Step 4 — Cloudflare Pages ko GitHub se jodna
1. Cloudflare dashboard → **Workers & Pages → Create → Pages →
   Connect to Git** (wording thodi badal sakti hai: "Import an existing
   Git repository").
2. **Connect GitHub** → apna account authorize karo → repo `leadforge-ai`
   chuno. Sirf is repo ki ijazat do, saaray repos ki nahi.
3. Project name: `leadforge-ai-shahzaib` (wahi purana naam, taake link
   waisa hi rahe) — agar Cloudflare naya project banaye to purana
   Direct Upload wala baad mein delete kar denge, pehle naya chala kar
   check karenge.
4. Build settings: **Framework preset: None** · Build command: **khaali** ·
   Build output directory: **`/`** (ya khaali).
5. **Save and Deploy** → 1-2 minute intezaar.
📸 Screenshot: deployment success + link.

## Step 5 — API check (sab se ahem)
Browser mein kholo: `https://leadforge-ai-shahzaib.pages.dev/api/health`
- Agar JSON aaye (module status likha ho) → Functions chal gayi hain. 🎉
- Agar homepage khul jaye → abhi bhi purana Direct Upload wala project
  jawab de raha hai; screenshot bhejo, project settings check karenge.
📸 Screenshot: health wala page.

## Step 6 — D1 database jodna
1. Cloudflare → **Storage & Databases → D1 → Create database** → naam
   `leadforge`.
2. Database ke **Console** mein pehle `db/schema.sql` ka poora text paste
   kar ke chalao, phir `db/seed-kb.sql` chalao.
3. Pages project → **Settings → Bindings → Add → D1 database**:
   Variable name bilkul **`DB`**, database `leadforge`. Save.
4. **Deployments → Retry deployment** (ya GitHub par choti si tabdeeli
   commit karo, khud deploy ho jayega).
5. `/api/health` dobara kholo — database "connected" aana chahiye.
📸 Screenshot: health page (koi key nazar na aaye).

## Step 7 — Secrets (optional, khud paste karo)
Pages project → **Settings → Variables and Secrets → Add → Secret**:
- `GEMINI_API_KEY` — Google AI Studio (aistudio.google.com/apikey) se khud
  banao. **Billing/card bilkul nahi jodna.** Baghair key ke chatbot
  retrieval-only mode mein chalta hai, demo ke liye bilkul thek hai.
- `SHEETS_WEBHOOK_URL` + `SHEETS_TOKEN` — Sheets mirror ke liye (README
  mein tareeqa hai), jab chaho.
Key banate waqt screen ki screenshot **mat** bhejo. Sirf ye bata do
"key dal di".

## Step 8 — Aakhri test (video se pehle)
1. Live link kholo → quote banao → qeemat aani chahiye.
2. Chatbot se poochho: "flooring ki qeemat kya hai?" → jawab saboot
   (citation) ke saath aana chahiye.
3. Lead form bharo (farzi naam/number) → score ke saath jawab aana chahiye.
4. Dashboard kholo → charts nazar aane chahiyein.
📸 Screenshot: teeno ka result. Phir 90-second video ki tayyari karenge.

---

## Aam galtiyan
- **Site khaali / 404:** files aik folder ke andar chali gayi hain.
  `index.html` repo ke sab se oopar hona chahiye.
- **/api/health par homepage:** project abhi Direct Upload wala hai ya
  `functions` folder repo mein nahi gaya. Dono check karo.
- **Chatbot jawab nahi deta:** baghair Gemini key ke bhi retrieval jawab
  aana chahiye; na aaye to health page ka screenshot bhejo.
- **Purana project:** naya Git wala chal jaye to purana Direct Upload
  project delete kar sakte ho — pehle mujh se poochh kar, ghalti se
  howmanytobuy.com wala project (`plain-bread-b581`) **kabhi** delete
  nahi karna.
