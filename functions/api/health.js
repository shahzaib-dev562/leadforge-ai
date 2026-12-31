import { PRICE_BOOK } from "../_lib/pricing.js";
import { KB_CHUNKS, KB_VERSION } from "../_lib/kb-data.js";
import { json } from "../_lib/http.js";

// GET /api/health — module status for the demo video. No secrets exposed.
export async function onRequestGet({ env }) {
  let db = "not-bound (demo mode)";
  if (env.DB) {
    try { await env.DB.prepare("SELECT 1").first(); db = "connected"; }
    catch { db = "bound-but-error"; }
  }
  return json({
    ok: true,
    system: "LeadForge AI — Lead & Growth System (demo)",
    business: "NorthPeak Renovations (fictional)",
    modules: {
      quoteEngine: { status: "live", pricingVersion: PRICE_BOOK.version },
      leadPipeline: { status: "live", scoring: "deterministic scorecard" },
      chatbot: { status: "live", kbChunks: KB_CHUNKS.length, kbVersion: KB_VERSION,
                 llm: env.GEMINI_API_KEY ? "gemini-key-present" : "retrieval-only (no key secret)" },
      sheetsMirror: { status: env.SHEETS_WEBHOOK_URL ? "webhook-configured" : "simulated (no webhook secret)" },
      database: { status: db },
    },
    time: new Date().toISOString(),
  });
}
