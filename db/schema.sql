-- LeadForge AI D1 schema (source of truth). Run in Cloudflare D1 console
-- or: wrangler d1 execute leadforge --remote --file=db/schema.sql
CREATE TABLE IF NOT EXISTS leads(
  id TEXT PRIMARY KEY, created_at TEXT, source TEXT,
  name TEXT, phone_raw TEXT, phone_norm TEXT, email TEXT,
  service TEXT, area TEXT, budget_band TEXT, timeline TEXT,
  quote_min INTEGER, quote_max INTEGER, quote_id TEXT,
  score INTEGER, tier TEXT, score_reasons TEXT,
  status TEXT, dedupe_key TEXT UNIQUE, idempotency_key TEXT UNIQUE,
  consent INTEGER, utm TEXT, raw_json TEXT);
CREATE TABLE IF NOT EXISTS quotes(
  id TEXT PRIMARY KEY, created_at TEXT, inputs_json TEXT,
  line_items_json TEXT, total_min INTEGER, total_max INTEGER,
  pricing_version TEXT);
CREATE TABLE IF NOT EXISTS conversations(
  id TEXT PRIMARY KEY, created_at TEXT, lead_id TEXT, channel TEXT);
CREATE TABLE IF NOT EXISTS messages(
  id TEXT PRIMARY KEY, conversation_id TEXT, role TEXT,
  content TEXT, retrieved_chunk_ids TEXT, model TEXT,
  guardrail_flags TEXT, created_at TEXT);
CREATE TABLE IF NOT EXISTS kb_chunks(
  id TEXT PRIMARY KEY, doc TEXT, heading TEXT, content TEXT,
  keywords TEXT, embedding_json TEXT, version TEXT);
CREATE TABLE IF NOT EXISTS competitor_snapshots(
  id TEXT PRIMARY KEY, run_id TEXT, competitor TEXT, item TEXT,
  price REAL, currency TEXT, rating REAL, source_url TEXT,
  captured_at TEXT, change_note TEXT);
CREATE TABLE IF NOT EXISTS seo_audits(
  id TEXT PRIMARY KEY, run_id TEXT, url TEXT, check_name TEXT,
  status TEXT, evidence TEXT, captured_at TEXT);
CREATE TABLE IF NOT EXISTS outbox_events(
  id TEXT PRIMARY KEY, created_at TEXT, type TEXT, lead_id TEXT,
  payload_json TEXT, status TEXT, attempts INTEGER);
CREATE INDEX IF NOT EXISTS idx_leads_phone ON leads(phone_norm);
CREATE INDEX IF NOT EXISTS idx_leads_created ON leads(created_at);
CREATE INDEX IF NOT EXISTS idx_leads_tier_status ON leads(tier,status);
CREATE INDEX IF NOT EXISTS idx_comp ON competitor_snapshots(competitor,item,captured_at);
