// Hybrid retrieval, CPU-safe: keyword scoring over a small KB (44 chunks).
// Vectorize/embeddings are an optional upgrade, never a dependency.
import { KB_CHUNKS } from "./kb-data.js";

// English + Roman Urdu filler, so "Kitna deposit dena hoga?" counts as the
// one content word it is, while "weather today" stays two content words.
const STOP = new Set(("the a an is are do you i me my we our for of to in on and or how much what when can it give tell please " +
  "kya aap hai hain mein kaam karte kitna kitne dena hoga batao milega sakta kar do ho ga gi ge mujhe apni").split(" "));
const tokens = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w));

export function retrieve(query, topN = 3, chunks = KB_CHUNKS) {
  const q = tokens(query);
  const scored = chunks.map((c) => {
    const kw = new Set(tokens(c.keywords));
    const head = new Set(tokens(c.heading));
    const body = new Set(tokens(c.content));
    let score = 0;
    let matched = 0;
    for (const w of new Set(q)) {
      let hit = false;
      if (kw.has(w)) { score += 3; hit = true; }
      if (head.has(w)) { score += 2; hit = true; }
      if (body.has(w)) { score += 1; hit = true; }
      if (hit) matched++;
    }
    return { chunk: c, score, matched };
  }).filter((s) => s.score > 0).sort((a, b) => b.score - a.score);
  return scored.slice(0, topN);
}

const OUT_OF_SCOPE = /\b(washing machine|plumbing|plumber|electrical|electrician|hvac|air condition|fridge|refrigerator|carpet cleaning|pest|landscap)/i;

export function retrievalAnswer(query) {
  if (OUT_OF_SCOPE.test(String(query || ""))) {
    return {
      confident: false, hits: [],
      text: "I don't have that in our documents — NorthPeak covers painting, flooring, roofing and concrete. Leave your name and number and the team will confirm. (Demo: NorthPeak Renovations is fictional.)",
      citations: [],
    };
  }
  const hits = retrieve(query, 3);
  const top = hits[0];
  // Confidence needs real evidence, not one shared word: a single keyword
  // hit (e.g. "weather" in a roofing-delay chunk, "match" in a price-match
  // chunk) must hand off instead of answering an unrelated question.
  const qTokens = new Set(tokens(query)).size;
  const confident = top && top.score >= 6 && (top.matched >= 2 || top.matched === qTokens);
  if (!confident) {
    return {
      confident: false,
      hits,
      text: "I don't have that in our documents, so I won't guess. Leave your name and number in the quote form and the NorthPeak team will answer. (Demo: NorthPeak Renovations is fictional.)",
      citations: [],
    };
  }
  const used = hits.filter((h, i) => i === 0 || h.score >= Math.max(6, top.score - 2)).slice(0, 2);
  return {
    confident: true,
    hits,
    text: used.map((h) => h.chunk.content).join(" "),
    citations: used.map((h) => `${h.chunk.doc}:${h.chunk.heading}`),
  };
}
