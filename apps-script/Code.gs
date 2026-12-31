/**
 * LeadForge CRM mirror — paste into the Google Sheet's Apps Script editor,
 * set TOKEN below to the same value as the SHEETS_TOKEN secret in Cloudflare,
 * then Deploy → Web app → Execute as: Me, Access: Anyone.
 * D1 stays the source of truth; this sheet is the human-readable mirror.
 */
var TOKEN = "CHANGE-ME-SAME-AS-CLOUDFLARE-SECRET";

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var body = JSON.parse(e.postData.contents);
    if (body.token !== TOKEN) {
      return ContentService.createTextOutput(JSON.stringify({ ok: false, error: "bad_token" }))
        .setMimeType(ContentService.MimeType.JSON);
    }
    var lead = body.lead || {};
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(["created_at","lead_id","name","phone","service","area","quote_min","quote_max","score","tier","reasons","source"]);
    }
    sheet.appendRow([
      new Date().toISOString(), lead.id || "", lead.name || "", lead.phone || "",
      lead.service || "", lead.area || "", lead.quoteMin || "", lead.quoteMax || "",
      lead.score || "", lead.tier || "", (lead.reasons || []).join("; "), lead.source || ""
    ]);
    return ContentService.createTextOutput(JSON.stringify({ ok: true }))
      .setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}
