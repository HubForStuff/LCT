// tests/apps-script.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SOURCE = readFileSync(resolve(projectRoot, "scripts/apps-script/Code.gs"), "utf8");

function loadScript() {
  const sheets = new Map();
  const files = [];
  const sheetFor = (name) => {
    if (!sheets.has(name)) sheets.set(name, []);
    const rows = sheets.get(name);
    return { getLastRow: () => rows.length, appendRow: (row) => rows.push(row) };
  };
  const folder = {
    createFile(blob) {
      const file = {
        blob,
        sharing: null,
        setSharing(access, permission) { this.sharing = [access, permission]; },
        getUrl: () => `https://drive.example/${blob.name}`,
      };
      files.push(file);
      return file;
    },
  };
  const ctx = vm.createContext({
    SpreadsheetApp: {
      getActiveSpreadsheet: () => ({ getSheetByName: sheetFor, insertSheet: sheetFor }),
    },
    DriveApp: {
      getFoldersByName: () => ({ hasNext: () => true, next: () => folder }),
      createFolder: () => folder,
      Access: { ANYONE_WITH_LINK: "ANYONE_WITH_LINK" },
      Permission: { VIEW: "VIEW" },
    },
    Utilities: {
      base64Decode: (s) => Buffer.from(s, "base64"),
      newBlob: (bytes, type, name) => ({ bytes, type, name }),
    },
    ContentService: {
      createTextOutput: (text) => ({ setMimeType: () => ({ text }) }),
      MimeType: { JSON: "JSON" },
    },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
  });
  vm.runInContext(SOURCE, ctx);
  const post = (parameter) => JSON.parse(ctx.doPost({ parameter }).text);
  return { ctx, sheets, files, post };
}

const PREREG_MIN = { projectName: "Acme", email: "a@b.co", applicantName: "Ada" };

test("every row is exactly as long as its sheet's header", () => {
  const { ctx, sheets, post } = loadScript();
  assert.deepEqual(post({ ...PREREG_MIN }), { ok: true });
  assert.deepEqual(post({ formType: "eligibility", name: "Ada", email: "a@b.co" }), { ok: true });
  assert.deepEqual(post({ formType: "event-application", name: "Ada", email: "a@b.co" }), { ok: true });
  for (const [name, columns] of [
    ["Submissions", ctx.SHEET_COLUMNS],
    ["Eligibility", ctx.ELIGIBILITY_SHEET_COLUMNS],
    ["Event Applications", ctx.EVENT_APPLICATION_SHEET_COLUMNS],
  ]) {
    const rows = sheets.get(name);
    assert.equal(rows.length, 2, `${name}: header + one row`);
    assert.equal(rows[1].length, columns.length, `${name}: row length must equal header length`);
  }
});

test("raw JSON omits base64 payloads and fits a cell", () => {
  const { ctx, sheets, post } = loadScript();
  const bigBase64 = "A".repeat(300000); // ~225 KB file
  const result = post({
    ...PREREG_MIN,
    deckFile_base64: bigBase64, deckFile_name: "deck.pdf", deckFile_type: "application/pdf",
    suppFile_count: "1", suppFile_base64_0: bigBase64, suppFile_name_0: "a.pdf", suppFile_type_0: "application/pdf",
  });
  assert.deepEqual(result, { ok: true });
  const row = sheets.get("Submissions")[1];
  const raw = row[ctx.SHEET_COLUMNS.indexOf("Raw JSON")];
  assert.ok(raw.length < ctx.MAX_CELL_CHARS, "raw JSON must fit in one cell");
  assert.doesNotMatch(raw, /AAAAAAAAAA/, "base64 bodies must be omitted");
  assert.match(raw, /deckFile_base64/, "the key stays, with a size marker");
  for (const cell of row) {
    if (typeof cell === "string") assert.ok(cell.length <= ctx.MAX_CELL_CHARS);
  }
});

test("formula-looking input is stored as text", () => {
  const { ctx, sheets, post } = loadScript();
  post({ ...PREREG_MIN, projectName: '=IMPORTXML("http://x","//a")', wechat: "+55 11 99999-0000" });
  const row = sheets.get("Submissions")[1];
  assert.equal(row[ctx.SHEET_COLUMNS.indexOf("Project Name")], `'=IMPORTXML("http://x","//a")`);
  assert.equal(row[ctx.SHEET_COLUMNS.indexOf("WeChat Or WhatsApp")], "'+55 11 99999-0000");
  // Builtins are not properties of the sandbox object — fetch the context's own Date.
  assert.ok(row[0] instanceof vm.runInContext("Date", ctx), "Submitted At stays a Date");
});

test("uploads are private unless SHARE_UPLOADS_PUBLICLY is true", () => {
  const { files, post } = loadScript();
  post({ ...PREREG_MIN, deckFile_base64: "QUJD", deckFile_name: "d.pdf", deckFile_type: "application/pdf" });
  assert.equal(files.length, 1);
  assert.equal(files[0].sharing, null);
});

test("missing required fields are rejected without writing a row", () => {
  const { sheets, post } = loadScript();
  assert.equal(post({ formType: "eligibility", name: "Ada" }).ok, false);
  assert.equal(post({ projectName: "Acme" }).ok, false);
  assert.equal(sheets.size === 0 || [...sheets.values()].every((rows) => rows.length === 0), true);
});

test("too many supplementary files are rejected before anything is saved", () => {
  const { ctx, files, post } = loadScript();
  const result = post({ ...PREREG_MIN, suppFile_count: String(ctx.MAX_SUPP_FILES + 1) });
  assert.equal(result.ok, false);
  assert.equal(files.length, 0);
});
