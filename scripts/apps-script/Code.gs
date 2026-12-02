// scripts/apps-script/Code.gs
// Google Apps Script Web App for LATAM CHINA TECH pre-registration submissions.
// Deploy: bind to the destination spreadsheet, Deploy > New deployment > Web app,
// Execute as: Me, Who has access: Anyone. Paste the /exec URL into PUBLIC_PREREG_SCRIPT_URL.
// SHEET_COLUMNS MUST stay in sync with src/lib/pre-registration/sheet-columns.ts.
// ELIGIBILITY_SHEET_COLUMNS MUST stay in sync with src/lib/eligibility/sheet-columns.ts.
// EVENT_APPLICATION_SHEET_COLUMNS MUST stay in sync with src/lib/event-application/sheet-columns.ts.

var SHEET_NAME = "Submissions";
var ELIGIBILITY_SHEET_NAME = "Eligibility";
var EVENT_APPLICATION_SHEET_NAME = "Event Applications";
var DRIVE_FOLDER_NAME = "Pre-Registration Uploads";

// A Google Sheets cell holds at most 50,000 characters.
var MAX_CELL_CHARS = 50000;
var MAX_SUPP_FILES = 10;
// base64 length of the 20MB per-file cap enforced client-side (src/lib/pre-registration/files.mjs).
var MAX_FILE_BASE64_CHARS = Math.ceil((20 * 1024 * 1024) / 3) * 4;
// Uploaded files stay private to the script owner (who also owns the sheet). Set to true only
// if reviewers outside that account must open the links without being added to the folder.
var SHARE_UPLOADS_PUBLICLY = false;

var REQUIRED_FIELDS = {
  "pre-registration": ["projectName", "email"],
  "eligibility": ["name", "email"],
  "event-application": ["name", "email"]
};

function normalizeFormType_(formType) {
  return formType === "eligibility" || formType === "event-application" ? formType : "pre-registration";
}

function missingFields_(formType, p) {
  var required = REQUIRED_FIELDS[formType] || [];
  var missing = [];
  for (var i = 0; i < required.length; i++) {
    if (!String(p[required[i]] || "").trim()) missing.push(required[i]);
  }
  return missing;
}

function validateFiles_(p) {
  var count = parseInt(p.suppFile_count || "0", 10) || 0;
  if (count > MAX_SUPP_FILES) return "Too many supplementary files (max " + MAX_SUPP_FILES + ").";
  var payloads = [p.deckFile_base64];
  for (var i = 0; i < count; i++) payloads.push(p["suppFile_base64_" + i]);
  for (var j = 0; j < payloads.length; j++) {
    if (payloads[j] && String(payloads[j]).length > MAX_FILE_BASE64_CHARS) return "A file exceeds the 20MB limit.";
  }
  return "";
}

// Text starting with = + - @ (or a tab/CR) would be evaluated as a formula. A leading
// apostrophe makes Sheets store it as literal text (the apostrophe itself is not displayed).
function sanitizeCell_(value) {
  if (value instanceof Date) return value;
  var text = String(value == null ? "" : value);
  if (/^[=+\-@\t\r]/.test(text)) text = "'" + text;
  if (text.length > MAX_CELL_CHARS) text = text.slice(0, MAX_CELL_CHARS - 15) + " [truncated]";
  return text;
}

// The raw-JSON audit column must never contain file bodies: base64 payloads overflow a cell.
function rawJson_(p) {
  var copy = {};
  for (var key in p) {
    if (!Object.prototype.hasOwnProperty.call(p, key)) continue;
    copy[key] = /_base64(_\d+)?$/.test(key) ? "[omitted " + String(p[key]).length + " chars]" : p[key];
  }
  return JSON.stringify(copy);
}

var SHEET_COLUMNS = [
  "Submitted At", "Submission ID", "Language", "Competition Slug", "Competition Name",
  "Project Name", "Project Introduction", "Competition Field", "Company Headquarters",
  "Company Location", "Company Full Name", "Office Address", "Applicant Name", "Gender",
  "Date Of Birth", "Nationality", "Graduation Institution", "Highest Degree",
  "WeChat Or WhatsApp", "LinkedIn", "Email", "Elevator Pitch", "Project Overview",
  "Product Features", "Business Model", "Team Introduction", "Investment Value",
  "Funding Amount Requested", "Expected Benefits", "Hear About", "Expansion Plan",
  "Incorporation Timeline", "Pitch Deck Link", "Supplementary Links", "User Agent",
  "Referrer", "Raw JSON"
];

var ELIGIBILITY_SHEET_COLUMNS = [
  "Submitted At",
  "Submission ID",
  "Language",
  "Program Slug",
  "Program Name",
  "Name",
  "Email",
  "Company",
  "Message"
];

var EVENT_APPLICATION_SHEET_COLUMNS = [
  "Submitted At",
  "Submission ID",
  "Language",
  "Event Slug",
  "Event Name",
  "Name",
  "Email",
  "Company",
  "Message"
];

// Route a submission to the correct sheet + column order based on its formType.
// Absent / unknown formType falls back to the pre-registration Submissions sheet,
// so existing pre-registration behaviour is preserved unchanged.
function routeForFormType(formType) {
  if (formType === "eligibility") {
    return { sheetName: ELIGIBILITY_SHEET_NAME, columns: ELIGIBILITY_SHEET_COLUMNS };
  }
  if (formType === "event-application") {
    return { sheetName: EVENT_APPLICATION_SHEET_NAME, columns: EVENT_APPLICATION_SHEET_COLUMNS };
  }
  return { sheetName: SHEET_NAME, columns: SHEET_COLUMNS };
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    var p = (e && e.parameter) || {};
    var formType = normalizeFormType_(p.formType);
    var missing = missingFields_(formType, p);
    if (missing.length) return json_({ ok: false, error: "Missing required fields: " + missing.join(", ") });

    var row;
    if (formType === "eligibility") {
      row = [
        new Date(),
        p.submissionId || "", p.language || "", p.programSlug || "", p.programName || "",
        p.name || "", p.email || "", p.company || "", p.message || ""
      ];
    } else if (formType === "event-application") {
      row = [
        new Date(),
        p.submissionId || "", p.language || "", p.eventSlug || "", p.eventName || "",
        p.name || "", p.email || "", p.company || "", p.message || ""
      ];
    } else {
      var fileError = validateFiles_(p);
      if (fileError) return json_({ ok: false, error: fileError });

      var folder = getUploadFolder_();
      var deckLink = String(p.deckLink || "");
      if (p.deckFile_base64) {
        deckLink = saveFile_(folder, p.deckFile_base64, p.deckFile_type, p.deckFile_name || "pitch-deck");
      }
      var suppLinks = [];
      var suppCount = parseInt(p.suppFile_count || "0", 10) || 0;
      for (var i = 0; i < suppCount; i++) {
        var b64 = p["suppFile_base64_" + i];
        if (!b64) continue;
        suppLinks.push(saveFile_(folder, b64, p["suppFile_type_" + i], p["suppFile_name_" + i] || ("file-" + i)));
      }
      row = [
        new Date(),
        p.submissionId || "", p.language || "", p.competitionSlug || "", p.competitionName || "",
        p.projectName || "", p.projectIntro || "", p.compField || "", p.companyHeadquarters || "",
        p.compLocation || "", p.compFullName || "", p.officeAddress || "", p.applicantName || "",
        p.gender || "", p.dob || "", p.nationality || "", p.university || "", p.degree || "",
        p.wechat || "", p.linkedin || "", p.email || "", p.elevatorPitch || "", p.projectOverview || "",
        p.productFeatures || "", p.businessModel || "", p.teamIntroduction || "", p.investmentValue || "",
        p.fundingAmountRequested || "", p.benefits || "", p.hearAbout || "", p.beijingPlan || "",
        p.incorporationTimeline || "", deckLink, suppLinks.join("\n"), p.userAgent || "", p.referrer || "",
        rawJson_(p)
      ];
    }

    lock.waitLock(30000);
    appendRow_(routeForFormType(formType), row);
    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message ? err.message : err) });
  } finally {
    lock.releaseLock();
  }
}

function appendRow_(route, row) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(route.sheetName) || ss.insertSheet(route.sheetName);
  if (sheet.getLastRow() === 0) sheet.appendRow(route.columns);
  sheet.appendRow(row.map(sanitizeCell_));
}

function getUploadFolder_() {
  var existing = DriveApp.getFoldersByName(DRIVE_FOLDER_NAME);
  return existing.hasNext() ? existing.next() : DriveApp.createFolder(DRIVE_FOLDER_NAME);
}

function saveFile_(folder, base64, mimeType, name) {
  var bytes = Utilities.base64Decode(base64);
  var blob = Utilities.newBlob(bytes, mimeType || "application/octet-stream", name);
  var file = folder.createFile(blob);
  if (SHARE_UPLOADS_PUBLICLY) file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return file.getUrl();
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
