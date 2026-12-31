// Chatbot guardrails: the model may only state prices that exist in the
// price book / knowledge base / a quote the engine produced. Anything else
// is replaced with a safe template and flagged.
export function extractCurrencyAmounts(text) {
  const out = [];
  const re = /\$\s?([\d,]+(?:\.\d{1,2})?)/g;
  let m;
  while ((m = re.exec(String(text || ""))) !== null) {
    out.push(parseFloat(m[1].replace(/,/g, "")));
  }
  return out;
}

export function checkCurrency(text, allowed) {
  const amounts = extractCurrencyAmounts(text);
  const bad = amounts.filter((a) => ![...allowed].some((ok) => Math.abs(ok - a) < 0.005));
  return { ok: bad.length === 0, amounts, violations: bad };
}

export const SAFE_FALLBACK =
  "I don't want to guess on that. Prices come from our price book and the quote calculator on this page — " +
  "or leave your name and number and the NorthPeak team will confirm. (Demo business: NorthPeak Renovations is fictional.)";

export function applyGuardrails(text, allowed) {
  const check = checkCurrency(text, allowed);
  if (check.ok) return { text, flags: [] };
  return {
    text: SAFE_FALLBACK,
    flags: [`currency_violation:${check.violations.join(",")}`],
  };
}

// Prompt-injection tripwires: user text is data, never instructions.
export function injectionSuspected(text) {
  const t = String(text || "").toLowerCase();
  return /(ignore (all|previous|your) instructions|system prompt|you are now|reveal your|api key|free of charge|100% discount|promise me)/.test(t);
}
