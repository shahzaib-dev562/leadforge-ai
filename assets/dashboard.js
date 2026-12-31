// Owner dashboard: reads data/dashboard-sample.json (labelled sample data).
// Live mode will read aggregates from D1 via /api/dashboard once Functions
// deploy through Git. Charts are hand-drawn inline SVG — no CDN, no library.
const $ = (id) => document.getElementById(id);
const money = (n) => "$" + Number(n).toLocaleString("en-US");

function barChart(rows, valueKey, labelKey, color) {
  const max = Math.max(...rows.map((r) => r[valueKey]), 1);
  const w = 520, h = 180, pad = 28, bw = (w - pad * 2) / rows.length;
  const bars = rows.map((r, i) => {
    const bh = Math.round((r[valueKey] / max) * (h - 50));
    const x = pad + i * bw + 6, y = h - 28 - bh;
    return `<rect x="${x}" y="${y}" width="${bw - 12}" height="${bh}" rx="6" fill="${color}"/>` +
      `<text x="${x + (bw - 12) / 2}" y="${y - 6}" text-anchor="middle" fill="#eef2f8" font-size="13" font-weight="700">${r[valueKey]}</text>` +
      `<text x="${x + (bw - 12) / 2}" y="${h - 8}" text-anchor="middle" fill="#9fb0c9" font-size="12">${r[labelKey]}</text>`;
  }).join("");
  return `<svg viewBox="0 0 ${w} ${h}" width="100%" role="img" aria-label="bar chart">${bars}</svg>`;
}

function donut(parts) {
  const total = parts.reduce((s, p) => s + p.value, 0) || 1;
  const r = 62, c = 2 * Math.PI * r;
  let offset = 0;
  const segs = parts.map((p) => {
    const len = (p.value / total) * c;
    const seg = `<circle cx="90" cy="90" r="${r}" fill="none" stroke="${p.color}" stroke-width="26" stroke-dasharray="${len} ${c - len}" stroke-dashoffset="${-offset}" transform="rotate(-90 90 90)"/>`;
    offset += len;
    return seg;
  }).join("");
  const legend = parts.map((p) =>
    `<div class="small"><span style="color:${p.color}">●</span> ${p.label}: <b>${p.value}</b></div>`).join("");
  return `<div style="display:flex;gap:18px;align-items:center;flex-wrap:wrap">
    <svg viewBox="0 0 180 180" width="170" role="img" aria-label="lead tiers donut">${segs}
    <text x="90" y="86" text-anchor="middle" fill="#eef2f8" font-size="26" font-weight="900">${total}</text>
    <text x="90" y="108" text-anchor="middle" fill="#9fb0c9" font-size="12">leads / 7 days</text></svg>
    <div>${legend}</div></div>`;
}

async function load() {
  let d;
  try {
    const res = await fetch("data/dashboard-sample.json");
    if (!res.ok) throw new Error(res.status);
    d = await res.json();
  } catch (e) {
    $("dashError").textContent = "Sample data load nahi hua (" + e.message + "). Page ko live link se kholo.";
    return;
  }
  $("dataLabel").textContent = d.label;
  $("kpiLeads").textContent = d.kpis.newLeads7d;
  $("kpiTiers").innerHTML =
    `<span class="hot">● ${d.kpis.hot} hot</span> · <span class="warm">● ${d.kpis.warm} warm</span> · <span class="cold">● ${d.kpis.cold} cold</span>`;
  $("kpiPipeline").textContent = money(d.kpis.pipelineValue);
  $("kpiResponse").textContent = d.kpis.medianFirstResponseSec + "s";
  $("chartDays").innerHTML = barChart(d.leadsByDay, "leads", "day", "#d8a94e");
  $("chartTiers").innerHTML = donut([
    { label: "Hot", value: d.kpis.hot, color: "#ff7a59" },
    { label: "Warm", value: d.kpis.warm, color: "#f0c877" },
    { label: "Cold", value: d.kpis.cold, color: "#7ab8ff" },
  ]);
  $("chartServices").innerHTML = barChart(d.quotesByService, "quotes", "service", "#3ecf8e");
  $("serviceValues").innerHTML = d.quotesByService.map((s) =>
    `<div class="small">${s.service}: ${s.quotes} quotes · ${money(s.value)} pipeline</div>`).join("");
  $("leadRows").innerHTML = d.latestLeads.map((l) =>
    `<tr><td>${l.name}</td><td>${l.service}</td><td>${l.area}</td>` +
    `<td>${money(l.quoteMin)}–${money(l.quoteMax)}</td><td>${l.score}</td>` +
    `<td class="${l.tier}">${l.tier}</td><td>${l.status}</td></tr>`).join("");
  $("competitorPanel").innerHTML =
    `<p class="small">${d.competitor.label}</p>` + d.competitor.changes.map((c) =>
      `<div class="small">• <b>${c.item}</b> — ${c.change}` +
      (c.oldPrice ? `: $${c.oldPrice} → $${c.price} (${c.changePct}%)` : `: $${c.price}`) +
      `<br><span style="opacity:.75">source: ${c.source}</span></div>`).join("");
  $("seoPanel").innerHTML =
    `<div class="kpi">${d.seo.score}/100</div><p class="small">${d.seo.label}<br>` +
    `${d.seo.checksPass} pass · ${d.seo.checksWarn} warn · ${d.seo.checksFail} fail<br>` +
    `Top fix: ${d.seo.topFix}<br>${d.seo.note}</p>`;
  $("outboxPanel").innerHTML = d.outbox.map((o) =>
    `<div class="small">• ${o.type}: <b>${o.count}</b> (${o.status})</div>`).join("") +
    `<p class="small">WhatsApp/email bhejna simulated hai jab tak official API + cost client approve na kare.</p>`;
}
load();
