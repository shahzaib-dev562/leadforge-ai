import { computeQuote } from "../_lib/pricing.js";
import { json, readJson, newId } from "../_lib/http.js";

// POST /api/quote — authoritative recompute. Client-sent totals are ignored.
export async function onRequestPost({ request, env }) {
  let body;
  try { body = await readJson(request); } catch { return json({ ok: false, error: "invalid_json" }, 400); }
  const quote = computeQuote(body);
  if (!quote.ok) return json({ ok: false, errors: quote.errors }, 422);
  const id = newId("quote");
  let stored = false;
  if (env.DB) {
    try {
      await env.DB.prepare(
        "INSERT INTO quotes(id,created_at,inputs_json,line_items_json,total_min,total_max,pricing_version) VALUES(?,?,?,?,?,?,?)"
      ).bind(id, new Date().toISOString(), JSON.stringify(quote.inputs), JSON.stringify(quote.lineItems),
             quote.totalMin, quote.totalMax, quote.pricingVersion).run();
      stored = true;
    } catch { /* demo mode: quote still returned */ }
  }
  return json({ ok: true, quoteId: id, stored, mode: env.DB ? "d1" : "demo-no-db", ...quote });
}
