import { computeQuote } from "../_lib/pricing.js";
import { scoreLead, dedupeKey, normalizePhone } from "../_lib/scoring.js";
import { json, readJson, newId } from "../_lib/http.js";

// POST /api/lead — validate → recompute quote → dedupe → score (code, not AI)
// → store in D1 if bound → outbox events (owner alert, follow-up draft,
// Sheets mirror). Without D1 it runs in graceful demo mode and says so.
export async function onRequestPost({ request, env }) {
  let body;
  try { body = await readJson(request); } catch { return json({ ok: false, error: "invalid_json" }, 400); }

  const errors = [];
  if (!String(body.name || "").trim()) errors.push("name_required");
  if (!normalizePhone(body.phone)) errors.push("invalid_phone");
  if (body.consent !== true) errors.push("consent_required");
  if (errors.length) return json({ ok: false, errors }, 422);

  // Never trust a client-sent price: recompute from inputs when provided.
  let quote = null;
  if (body.service && body.areaSqFt) {
    const q = computeQuote(body);
    if (q.ok) quote = q;
  }
  const lead = {
    name: String(body.name).trim().slice(0, 80),
    phone: body.phone,
    email: String(body.email || "").slice(0, 120),
    service: body.service || "",
    area: String(body.area || "").slice(0, 60),
    budget: body.budget,
    timelineDays: body.timelineDays,
    quoteMin: quote?.totalMin,
    quoteMax: quote?.totalMax,
    honeypot: body.website || "", // honeypot field named "website"
    source: ["quote", "chat", "form"].includes(body.source) ? body.source : "form",
  };
  const { score, tier, reasons } = scoreLead(lead);
  const id = newId("lead");
  const now = new Date().toISOString();
  const followupDraft =
    `Hi ${lead.name}, thanks for your ${lead.service || "renovation"} enquiry with NorthPeak Renovations (demo). ` +
    (quote ? `Your online range was $${quote.totalMin}–$${quote.totalMax}. ` : "") +
    `We will confirm a free site visit shortly. Reply STOP to opt out.`;
  const outbox = [
    { type: "owner_alert", status: "simulated", payload: { tier, score, name: lead.name, service: lead.service } },
    { type: "followup_draft", status: "simulated", payload: { draft: followupDraft, channel: "whatsapp/email draft only — real sending needs official API + cost" } },
    { type: "sheets_mirror", status: env.SHEETS_WEBHOOK_URL ? "pending" : "simulated", payload: { note: "Apps Script webhook placeholder" } },
  ];

  let stored = false, duplicate = false;
  if (env.DB) {
    try {
      const existing = await env.DB.prepare(
        "SELECT id FROM leads WHERE dedupe_key=? AND created_at > datetime('now','-7 days')"
      ).bind(dedupeKey(lead)).first();
      if (existing) duplicate = true;
      await env.DB.prepare(
        `INSERT INTO leads(id,created_at,source,name,phone_raw,phone_norm,email,service,area,budget_band,timeline,
           quote_min,quote_max,quote_id,score,tier,score_reasons,status,dedupe_key,idempotency_key,consent,utm,raw_json)
         VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`
      ).bind(id, now, lead.source, lead.name, String(lead.phone), normalizePhone(lead.phone), lead.email,
             lead.service, lead.area, String(lead.budget ?? ""), String(lead.timelineDays ?? ""),
             lead.quoteMin ?? null, lead.quoteMax ?? null, body.quoteId || null,
             score, tier, JSON.stringify(reasons), duplicate ? "duplicate" : "new",
             dedupeKey(lead) + (duplicate ? `|${id}` : ""), body.idempotencyKey || id,
             1, String(body.utm || ""), JSON.stringify({ demo: true })).run();
      for (const ev of outbox) {
        await env.DB.prepare(
          "INSERT INTO outbox_events(id,created_at,type,lead_id,payload_json,status,attempts) VALUES(?,?,?,?,?,?,0)"
        ).bind(newId("evt"), now, ev.type, id, JSON.stringify(ev.payload), ev.status).run();
      }
      stored = true;
    } catch (e) {
      return json({ ok: false, error: "store_failed", detail: String(e).slice(0, 200) }, 500);
    }
  }

  // Sheets mirror (best-effort; failure never loses the lead).
  let sheets = "simulated-no-webhook";
  if (env.SHEETS_WEBHOOK_URL && env.SHEETS_TOKEN) {
    try {
      const r = await fetch(env.SHEETS_WEBHOOK_URL, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ token: env.SHEETS_TOKEN, lead: { id, ...lead, score, tier, reasons } }),
      });
      sheets = r.ok ? "mirrored" : `mirror_failed_${r.status}`;
    } catch { sheets = "mirror_failed_network"; }
  }

  return json({
    ok: true, leadId: id, mode: env.DB ? "d1" : "demo-no-db", stored, duplicate,
    score, tier, scoreReasons: reasons,
    quote: quote ? { totalMin: quote.totalMin, totalMax: quote.totalMax, pricingVersion: quote.pricingVersion } : null,
    outbox: outbox.map((e) => ({ type: e.type, status: e.status })),
    sheets,
    followupDraft,
  });
}
