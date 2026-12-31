// Deterministic pricing engine — shared logic for browser display and
// authoritative server recompute. The LLM never prices anything.
// Price book mirrors data/price-book.json (versioned).
export const PRICE_BOOK = {
  version: "northpeak-pricebook-v1",
  currency: "USD",
  rangeLowFactor: 0.92,
  rangeHighFactor: 1.12,
  minimumJob: 450,
  services: {
    painting: { label: "Interior Painting", ratePerSqFt: 2.40 },
    flooring: { label: "Flooring Installation", ratePerSqFt: 6.50 },
    roofing: { label: "Roofing", ratePerSqFt: 4.80 },
    concrete: { label: "Concrete Work", ratePerSqFt: 9.00 },
  },
  tiers: {
    essential: { label: "Essential", multiplier: 0.85 },
    standard: { label: "Standard", multiplier: 1.00 },
    premium: { label: "Premium", multiplier: 1.35 },
  },
  extras: {
    removal: { label: "Old material removal & disposal", flat: 350 },
    cleanup: { label: "Deep cleanup after work", flat: 180 },
    warranty: { label: "Extended 5-year warranty", percentOfSubtotal: 0.06 },
    rush: { label: "Rush scheduling (start within 7 days)", percentOfSubtotal: 0.12 },
  },
  serviceAreas: ["Riverton", "Lakeview", "Northgate", "Elm District", "Harbor Town"],
};

const round2 = (n) => Math.round(n * 100) / 100;

export function computeQuote(input, book = PRICE_BOOK) {
  const errors = [];
  const service = book.services[input?.service];
  const tier = book.tiers[input?.tier || "standard"];
  const area = Number(input?.areaSqFt);
  if (!service) errors.push("unknown_service");
  if (!tier) errors.push("unknown_tier");
  if (!Number.isFinite(area) || area <= 0) errors.push("invalid_area");
  if (area > 100000) errors.push("area_too_large");
  const extrasIn = Array.isArray(input?.extras) ? input.extras : [];
  for (const e of extrasIn) if (!book.extras[e]) errors.push(`unknown_extra:${e}`);
  if (errors.length) return { ok: false, errors };

  const base = area * service.ratePerSqFt * tier.multiplier;
  const lineItems = [{
    label: `${service.label} — ${area} sq ft × $${service.ratePerSqFt.toFixed(2)} × ${tier.label} (${tier.multiplier})`,
    amount: round2(base),
  }];
  let subtotal = base;
  for (const key of extrasIn) {
    const ex = book.extras[key];
    const amount = ex.flat != null ? ex.flat : base * ex.percentOfSubtotal;
    lineItems.push({ label: ex.label, amount: round2(amount) });
    subtotal += amount;
  }
  const minimumApplied = subtotal < book.minimumJob;
  if (minimumApplied) {
    lineItems.push({ label: `Minimum job charge adjustment (minimum $${book.minimumJob})`, amount: round2(book.minimumJob - subtotal) });
    subtotal = book.minimumJob;
  }
  return {
    ok: true,
    pricingVersion: book.version,
    currency: book.currency,
    inputs: { service: input.service, areaSqFt: area, tier: input.tier || "standard", extras: extrasIn },
    lineItems,
    subtotal: round2(subtotal),
    totalMin: Math.round(subtotal * book.rangeLowFactor),
    totalMax: Math.round(subtotal * book.rangeHighFactor),
    minimumApplied,
    note: "Range estimate only. Final price after free site visit. Demo business — fictional prices.",
  };
}

// Every currency amount the chatbot is allowed to mention.
export function allowedAmounts(book = PRICE_BOOK) {
  const set = new Set();
  for (const s of Object.values(book.services)) set.add(s.ratePerSqFt);
  for (const e of Object.values(book.extras)) if (e.flat != null) set.add(e.flat);
  set.add(book.minimumJob);
  return set;
}
