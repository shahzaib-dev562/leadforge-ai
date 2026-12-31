// LeadForge AI frontend: instant quote (display) + server recompute (truth),
// lead capture, RAG chatbot widget. Works in demo mode if API is absent.
const FALLBACK_BOOK = {
  services: { painting: { label: "Interior Painting", ratePerSqFt: 2.4 }, flooring: { label: "Flooring Installation", ratePerSqFt: 6.5 }, roofing: { label: "Roofing", ratePerSqFt: 4.8 }, concrete: { label: "Concrete Work", ratePerSqFt: 9.0 } },
  tiers: { essential: { label: "Essential", multiplier: 0.85 }, standard: { label: "Standard", multiplier: 1 }, premium: { label: "Premium", multiplier: 1.35 } },
  extras: { removal: { label: "Old material removal & disposal", flat: 350 }, cleanup: { label: "Deep cleanup after work", flat: 180 }, warranty: { label: "Extended 5-year warranty", percentOfSubtotal: 0.06 }, rush: { label: "Rush scheduling (start within 7 days)", percentOfSubtotal: 0.12 } },
  rangeLowFactor: 0.92, rangeHighFactor: 1.12, minimumJob: 450,
};
let BOOK = FALLBACK_BOOK;
fetch("data/price-book.json").then(r => r.ok ? r.json() : null).then(b => { if (b) { BOOK = b; updateQuote(); } }).catch(() => {});

const $ = (id) => document.getElementById(id);
const money = (n) => "$" + Math.round(n).toLocaleString("en-US");

function quoteInputs() {
  return {
    service: $("service").value,
    areaSqFt: Number($("area").value),
    tier: $("tier").value,
    extras: [...document.querySelectorAll(".extra:checked")].map(e => e.value),
  };
}
function localQuote(inp) {
  const s = BOOK.services[inp.service], t = BOOK.tiers[inp.tier];
  if (!s || !t || !(inp.areaSqFt > 0)) return null;
  const base = inp.areaSqFt * s.ratePerSqFt * t.multiplier;
  const items = [{ label: `${s.label} — ${inp.areaSqFt} sq ft × $${s.ratePerSqFt.toFixed(2)} × ${t.label}`, amount: base }];
  let sub = base;
  for (const k of inp.extras) { const e = BOOK.extras[k]; const a = e.flat != null ? e.flat : base * e.percentOfSubtotal; items.push({ label: e.label, amount: a }); sub += a; }
  if (sub < BOOK.minimumJob) { items.push({ label: "Minimum job adjustment", amount: BOOK.minimumJob - sub }); sub = BOOK.minimumJob; }
  return { lineItems: items, totalMin: Math.round(sub * BOOK.rangeLowFactor), totalMax: Math.round(sub * BOOK.rangeHighFactor) };
}
function updateQuote() {
  const q = localQuote(quoteInputs());
  if (!q) { $("range").textContent = "—"; $("items").innerHTML = ""; return; }
  $("range").textContent = `${money(q.totalMin)} – ${money(q.totalMax)}`;
  $("items").innerHTML = q.lineItems.map(i => `<tr><td>${i.label}</td><td>${money(i.amount)}</td></tr>`).join("");
}
["service", "area", "tier"].forEach(id => $(id)?.addEventListener("input", updateQuote));
document.querySelectorAll(".extra").forEach(e => e.addEventListener("change", updateQuote));
updateQuote();

$("leadForm")?.addEventListener("submit", async (ev) => {
  ev.preventDefault();
  const out = $("leadResult"); out.textContent = "Sending…";
  const payload = {
    ...quoteInputs(),
    name: $("name").value, phone: $("phone").value, email: $("email").value,
    area: $("city").value, budget: Number($("budget").value) || undefined,
    timelineDays: Number($("timeline").value) || undefined,
    consent: $("consent").checked, website: $("website").value, source: "quote",
    idempotencyKey: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
  };
  try {
    const r = await fetch("/api/lead", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload) });
    const d = await r.json();
    if (!d.ok) { out.textContent = "Please check: " + (d.errors || [d.error]).join(", "); return; }
    out.innerHTML = `✅ Lead received (${d.mode}). Score <b>${d.score}</b> · Tier <b>${d.tier}</b>` +
      (d.quote ? ` · Server-verified range <b>${money(d.quote.totalMin)} – ${money(d.quote.totalMax)}</b>` : "") +
      `<br><span class="small">${d.scoreReasons.join(" · ")}</span>`;
  } catch {
    out.textContent = "Demo mode: API not reachable from this preview, but the form and quote engine work. Deploy to Cloudflare Pages for the live pipeline.";
  }
});

// Chat widget
const fab = $("chatFab"), box = $("chatBox"), log = $("chatLog");
fab?.addEventListener("click", () => {
  box.classList.toggle("open");
  if (!log.children.length) addMsg("bot", "Assalam o alaikum! I'm the NorthPeak assistant (fictional demo). Ask me about painting, flooring, roofing, concrete, areas or timelines — prices come only from our price book.");
});
function addMsg(who, text, cite) {
  const div = document.createElement("div");
  div.className = "msg " + who; div.textContent = text;
  if (cite?.length) { const c = document.createElement("div"); c.className = "cite"; c.textContent = "Source: " + cite.join(" · "); div.appendChild(c); }
  log.appendChild(div); log.scrollTop = log.scrollHeight;
}
async function sendChat() {
  const input = $("chatInput"); const text = input.value.trim(); if (!text) return;
  input.value = ""; addMsg("user", text);
  try {
    const r = await fetch("/api/chat", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ message: text }) });
    const d = await r.json();
    addMsg("bot", d.reply || "Something went wrong — please use the quote form.", d.citations);
  } catch {
    addMsg("bot", "Demo preview: chat API runs after Cloudflare deploy. The quote calculator above already works.");
  }
}
$("chatSend")?.addEventListener("click", sendChat);
$("chatInput")?.addEventListener("keydown", (e) => { if (e.key === "Enter") sendChat(); });
