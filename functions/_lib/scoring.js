// Deterministic lead scorecard. AI never scores a lead; code does,
// and every point carries a human-readable reason (explainable = expert signal).
import { PRICE_BOOK } from "./pricing.js";

export function normalizePhone(raw) {
  const digits = String(raw || "").replace(/\D/g, "");
  if (digits.length === 10) return "+1" + digits;
  if (digits.length === 11 && digits.startsWith("1")) return "+" + digits;
  if (digits.length >= 11 && digits.length <= 15) return "+" + digits;
  return null;
}

export function scoreLead(lead) {
  const reasons = [];
  let score = 0;
  const add = (pts, why) => { score += pts; reasons.push(`${pts >= 0 ? "+" : ""}${pts} ${why}`); };

  if (lead.honeypot) return { score: 0, tier: "spam", reasons: ["honeypot field filled"] };

  if (PRICE_BOOK.services[lead.service]) add(20, `service match (${lead.service})`);
  const area = String(lead.area || "").trim().toLowerCase();
  if (PRICE_BOOK.serviceAreas.some((a) => a.toLowerCase() === area)) add(15, `inside service area (${lead.area})`);
  else if (area) add(0, `outside listed service areas (${lead.area}) — owner to confirm`);

  const budget = Number(lead.budget);
  if (Number.isFinite(budget) && lead.quoteMin && budget >= lead.quoteMin) add(25, "budget covers quote minimum");
  else if (Number.isFinite(budget) && budget > 0) add(5, "budget stated but below quote minimum");

  const days = Number(lead.timelineDays);
  if (Number.isFinite(days) && days <= 30) add(20, `timeline ${days} days (≤30)`);
  else if (Number.isFinite(days) && days <= 90) add(10, `timeline ${days} days (≤90)`);

  if (normalizePhone(lead.phone)) add(10, "valid phone");
  if (lead.quoteMin && lead.quoteMax) add(10, "quote completed before submitting");

  const tier = score >= 70 ? "hot" : score >= 40 ? "warm" : "cold";
  return { score, tier, reasons };
}

export function dedupeKey(lead) {
  const phone = normalizePhone(lead.phone) || String(lead.phone || "").replace(/\D/g, "");
  return `${phone}|${lead.service || ""}`;
}
