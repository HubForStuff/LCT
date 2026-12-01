# Code Audit Fixes Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fix the bugs, security gaps, and inconsistencies found in the 2026-10-11 whole-repo audit, from broken form submissions down to repo hygiene.

**Architecture:** Each task is a small, independently shippable fix. It follows the repo's existing patterns: pure `.mjs` helpers with `node --test` unit tests, build-and-assert tests over the built HTML, Keystatic/locale-JSON-driven content, and the shared interior shell. No new runtime dependencies.

**Tech Stack:** Astro 5 (static output, GitHub Pages), Keystatic 0.5, Tailwind 3, vanilla client scripts, Google Apps Script (`scripts/apps-script/Code.gs`), `node --test`.

**Spec:** The **Audit Findings** section below is the spec. Every finding ID (`A-NN`) maps to a task. Also read `AGENTS.md` (repo rules) before starting.

**Branch:** `fix/code-audit` (already created from `main` @ `75d4a56`). Baseline: `npm run build` ✅ (56 pages), `npm test` ✅ (all pass, ~2 min).

---

## Decisions Already Taken (defaults — change only if the human says so)

| ID | Decision | Default used by this plan |
|----|----------|---------------------------|
| D1 | Events/competitions show `open`/`upcoming` even though their dates passed in 2025–Q1 2026. | **Derive** `past` / `closed` from dates at build time, and rebuild nightly (Task 5). The live site will then show every seed event as Past until the seed data is replaced. |
| D2 | Pre-registration uploads are saved to Drive with "anyone with the link can view". | **Private by default.** Add a `SHARE_UPLOADS_PUBLICLY` flag, set to `false` (Task 1). |
| D3 | Dead code, unused assets and accidentally committed lock files. | **Delete only the items listed in Task 10.** Root-level working docs (`REVIEW.md`, `Changes.md`, …) are left alone. |
| D4 | Closed competitions still appear in the pre-registration dropdown, but past events are excluded from the event form. | **Keep as is.** The closed → `pre-registration` application mode works as a waitlist, so this difference is intentional. Do not "fix" it. |
| D5 | Detail pages show an empty dashed box at the top (competitions always; events with no `detailImage`). | **Competitions: show the competition photo in the wide hero slot.** Customer request #52 asked for a wide photo there, and every competition has a `detailImage` (with a per-track fallback). The feature card keeps its photo too (the human accepted the repeat). **Events: hide the slot when there is no image**, as program detail already does. (Task 11) |
| D6 | Program detail puts its subtitle under the title (right-aligned), while advisory detail puts it beside the title. | **Use the advisory side-by-side header on program detail too** (Task 11). The alternative was left-aligning the subtitle under the title on both. |
| D7 | Should Events and Programs get a coloured active tab like Competitions? | **No, they stay black for now** (Task 13). The variables make adding one later a two-line change. |

## Needs Human Input (NOT tasks — do not invent values)

- **WhatsApp link is empty:** `src/content/homepage/site-settings.json` → `"whatsapp": "https://wa.me/"` has no phone number, so every footer's WhatsApp button goes nowhere.
- **WeChat QR is fake:** `InteriorFooter.astro`, `DesktopFooter.astro` and `MobileHome.astro` draw a hand-made placeholder SVG, not a real QR code. A real QR image is needed.
- **Seed data is stale:** all 25 events and every non-draft competition have 2025 or early-2026 dates. Replace them via Keystatic. This matters most once Task 5 lands.
- **Newsletter input does nothing:** the footer `<input type="email">` is never read. "Subscribe" is just a link to `https://substack.com/@latamchinatech`, so the typed email is thrown away. Choose one: remove the input, or point to a Substack `/subscribe?email=` URL.
- **BR diacritics are inconsistent.** The repo convention is ASCII-only BR copy, but these strings have accents: `filters.mjs` "Março", competitions reader "Premiação Total", programs reader "Missões de Negócios" / "próxima". Pick a direction; Task 7 moves the reader strings verbatim and keeps them as they are.
- **Future competitions say "Apply Now":** the CTA label comes from each entry's `ctaLabel` (e.g. `src/content/competitions/andes-agri-systems-prize.json`). Change it to something like "Learn more" for Future entries in Keystatic. This is a content edit (D-10), not code.
- **Favicon:** there is none. A square icon asset is needed. The current logo is a wordmark.
- **Apps Script redeploy:** after Task 1 the human must create a **new deployment version** of `Code.gs`. Changes are not live until then.
- **GitHub repo variables:** after Task 3 the human must set `PUBLIC_WEB3FORMS_ACCESS_KEY`, `PUBLIC_PREREG_SCRIPT_URL` (and optionally `PUBLIC_HCAPTCHA_SITE_KEY`, `PUBLIC_ENABLE_AI_ASSISTANCE`) under *Settings → Secrets and variables → Actions → Variables*.

## Global Constraints

- Follow `AGENTS.md`: keep route files thin, ship localized strings in the `localized-content` JSON with the shared `data-i18n*` hooks, reuse `InteriorHeader` / `InteriorFooter` / `LanguageSwitcher` / `BrandLogo`, and never move or delete `mockup/`.
- No new npm dependencies.
- BR locale copy stays diacritic-free ASCII for any **new** string you add.
- Locale JSON files `src/content/interior-pages/locales/{en,br,cn}.json` must keep identical key structure (Task 4 adds a test for this).
- After every task: `npm run build` and `npm test` must both pass. One browser-driven test sometimes fails with "Timed out waiting for local server on port". Re-run it once before you debug.
- Ignore these known LSP diagnostics (they are not defects): `Cannot find name 'process'`, `Cannot find module 'astro:content'`, Keystatic `slugField is missing`, `collections.<x> does not exist`, `Property 'env' does not exist on type 'ImportMeta'`.
- Commits: one per task, authored by the configured git user (Ash). Per the user's standing preference, **no `Co-Authored-By` trailer**. Message format: `fix(<area>): <summary> — A-NN, A-NN`.
- If a task touches visible UI (Tasks 2, 5, 6, 9), take a screenshot of the affected page in EN and one other language before you mark it done (AGENTS.md → Verification).
- When all tasks are done, update `CHECKLIST.md` to reflect any item whose status changed (Task 10, last step).

## Review Focus

1. **A pre-registration with a real 2–20 MB pitch deck must land in the sheet.** Today it always fails because the Raw JSON cell includes the base64 payload. Pinned by Task 1 test "raw JSON omits base64 payloads and fits a cell".
2. **A BR/CN visitor who submits the pre-registration form with a missing field must see the message in their language.** Today it is always English. Pinned by Task 2 test "pre-registration copy resolves from the route's page key".
3. **If the deploy has no form env vars, submitting must show the localized error state, not POST to a relative `REPLACE_WITH_…` URL.** Pinned by Task 2 test "unconfigured endpoint never calls fetch".
4. **When `localStorage` throws (Safari private mode, blocked storage), language menus, the mobile menu and the contact modal must still work.** Pinned by Task 6 tests "storage helpers swallow storage exceptions" and "LocalizationClient never touches localStorage directly".
5. **If an editor reorders competition focus filters in one locale, each filter must still filter by its own industry.** Pinned by Task 4 test "every competitions filter carries an explicit value".

---

## Audit Findings

Severity: **P0** = users or data are hurt today. **P1** = wrong behaviour or a latent bug. **P2** = inconsistency or maintainability problem. **P3** = hygiene.

| ID | Sev | Where | Finding | Task |
|----|-----|-------|---------|------|
| A-01 | P0 | `scripts/apps-script/Code.gs:112` | The `Raw JSON` column is `JSON.stringify(p)`, which includes `deckFile_base64` / `suppFile_base64_N`. A Sheets cell holds at most 50,000 characters, so any upload over ~37 KB makes `appendRow` throw. The user sees an error, and the files already saved to Drive are orphaned. **Every pre-registration with an uploaded deck fails.** | 1 |
| A-02 | P0 | `Code.gs:122-127` | User input is written to cells unescaped. Values starting with `=`, `+`, `-` or `@` run as formulas (formula injection, e.g. `=IMPORTXML(...)` exfiltration). | 1 |
| A-03 | P0 | `Code.gs:138` | Every upload is shared `ANYONE_WITH_LINK`, and the `/exec` endpoint is public. Anyone can POST arbitrary files and get back a public Drive link (free public file hosting / abuse). | 1 |
| A-04 | P1 | `Code.gs` | No server-side validation (required fields, supplementary-file count, per-file size), and no `LockService` (concurrent first submissions can each write the header row). The bot honeypot is client-only. | 1 |
| A-05 | P0 | `PreRegistrationPage.astro:896` | `copy()` reads `content[lang].preRegistrationPage`, but the route payload stores page copy under `.page` (verified in `dist/pre-registration/index.html`). Every status, validation and draft message falls back to hard-coded English for BR/CN users. | 2 |
| A-06 | P0 | `lib/pre-registration/config.ts`, `lib/contact/config.ts`, all form scripts | With no env vars, the forms POST to the literal `REPLACE_WITH_APPS_SCRIPT_URL` (a relative URL → 404 on Pages), and contact sends a placeholder access key. Nothing detects the unconfigured state. `??` also lets an empty-string env var through. | 2, 3 |
| A-07 | P1 | `lib/{pre-registration,eligibility,event-application}/submit.mjs` | Three byte-for-byte identical Apps Script adapters. | 2 |
| A-08 | P1 | Eligibility / event-application / pre-reg scripts | `window.localStorage` is read without try/catch (it throws in some private modes). Email is only checked for non-empty, while the contact form checks its format. | 2 |
| A-09 | P0 | `.github/workflows/deploy.yml` | The build step passes no `PUBLIC_*` env vars, so production can **never** have working forms, even after the human creates the keys. `.env.example` is missing `PUBLIC_PREREG_SCRIPT_URL` and `PUBLIC_ENABLE_AI_ASSISTANCE`. | 3 |
| A-10 | P2 | `lib/interior-pages/types.ts:307` | `InteriorPageLocaleContent` does not declare `eventsPage`, which forces `as unknown as` casts in `events/reader.ts` and `event-application/reader.ts`. | 4 |
| A-11 | P1 | `lib/competitions/reader.ts:79-99,359-366` | Competition status and focus filter values are assigned **by array index** to the locale JSON filter lists. Reordering or adding a filter in one locale silently mismatches values. Events already store explicit `value` keys. | 4 |
| A-12 | P2 | `locales/*.json` → `competitionsPage.tabs[].featured/cards/count` | About 200 lines of stale 2025 mock cards (e.g. "AI Founders Battle", "Food Future Challenge") that the reader always overwrites. Dead and misleading. | 4 |
| A-13 | P2 | `lib/events/reader.ts:210-265` | `INDUSTRY_LABELS` copies `eventsPage.industryFilters` from the locale JSON by hand (its own comment admits this). | 4 |
| A-14 | P1 | Events & competitions content + readers | Status is a static CMS field. As of 2026-10-11, 24 events marked open/upcoming already ended, and 6 "open" competitions are past their deadline. The event form still offers them. There is no scheduled rebuild. | 5 |
| A-15 | P1 | `LocalizationClient.astro:16`, `ContactModal.astro:65` | JSON islands use `set:html={JSON.stringify(...)}`. Any CMS string containing `</script>` ends the script tag early, which breaks the page (and is an injection vector). | 6 |
| A-16 | P1 | `LocalizationClient.astro:111,114` | Unguarded `localStorage`. If it throws, the whole inline script dies: no language switching, no mobile menu, no WeChat overlay. | 6 |
| A-17 | P2 | `ContactModal.astro:105-109` | Listens for language-option clicks with `setTimeout(0)` and re-reads `localStorage`, because `LocalizationClient` emits no language-change event. | 6 |
| A-18 | P2 | `competitions/reader.ts:28-77`, `events/reader.ts:172-203`, `programs/reader.ts:39-104`, `eligibility/reader.ts` (copy + `META_BY_CODE`), `event-application/reader.ts` (same) | Localized UI copy is hard-coded in TS. This breaks the AGENTS.md rule that interior locale content lives in `locales/{en,br,cn}.json`, and it cannot be edited alongside the other copy. | 7 |
| A-19 | P2 | 10 readers in `src/lib/*/reader.ts` | Each one re-implements the same route-locale shell (`ui`, `navItems`, `footer`, `desktopMenuSections`, `navExploreLabel` + `siteSettings` / `languages` / `defaultLanguage` / `defaultLocale`). `htmlLang` is borrowed from `competitionsPage.meta` on unrelated pages. | 8 |
| A-20 | P2 | `lib/homepage/reader.ts` | `getHomepageData()` re-reads every competition, news, program and locale entry for each of the 56 routes. | 8 |
| A-21 | P2 | `src/pages/pre-registration.astro` | The route builds localized content inline, which breaks the "thin routes" rule. | 8 |
| A-22 | P2 | `homepage/reader.ts:40` vs `competitions/reader.ts:107` | `buildCompetitionHref` is duplicated. `news/reader.ts:36` duplicates the site-settings normalization from `homepage/reader.ts`. | 8 |
| A-23 | P2 | `src/pages/` | No `404.astro`, so GitHub Pages serves its generic 404 with no site shell or language switch. | 9 |
| A-24 | P3 | `src/components/{Navigation,Footer,Hero}.astro` | Dead components (imported nowhere). | 10 |
| A-25 | P3 | `public/images/image{1..5}.png` | Unused assets (zero references in `src/`), yet shipped to `dist/`. | 10 |
| A-26 | P3 | `feedback/~$v4_site updates.pptx`, `.claude/scheduled_tasks.lock` | An Office lock file and a Claude lock file are committed. | 10 |
| A-27 | P2 | `tests/no-network-routes.test.mjs`, `tests/homepage-design.test.mjs` | They read or build the shared `dist/`, unlike the other tests (temp `--outDir`). `no-network-routes` passes only because `homepage-design` happens to run first alphabetically. | 10 |

**Design review findings (added 2026-10-13).** Source: `docs/audits/2026-10-11-design-review/index.html` (evidence screenshots in `shots/`). Every finding except D-06 is now a task: D-01 to D-05 (Task 11), D-10 (Task 12), D-07 (Task 13), D-08 (Task 14), D-09 (Task 15), D-11 (Task 16), D-12 (Task 17), D-13 (Task 18), D-14 (Task 19). D-06 (two visual styles) is kept as a record only, by the human's choice. Where a decision conflicted with earlier customer feedback in `CHECKLIST.md`, the human chose each time; the task text says which way.

| ID | Sev | Where | Problem | Task |
|----|-----|-------|---------|------|
| D-01 | P1 | `StaticPage.astro`, `NewsIndexPage.astro`, `AdvisoryDetailPage.astro`, `ProgramDetailPage.astro` | `data-i18n` sits on the whole `.page-eyebrow`, so the language script deletes the orange dot on 10 pages. | 11 |
| D-02 | P1 | `interior-pages.css:2684-2701` | At 390 px the closed mobile menu is only moved off-screen with `translateX(100%)`, so interior pages scroll sideways into it (`scrollX` reaches 390). | 11 |
| D-03 | P2 | `CompetitionDetailPage.astro:48-50`, `EventDetailPage.astro:62-64` | Competition detail always shows an empty dashed placeholder even though every competition has a photo. Event detail shows the same empty box when the event has no image. | 11 |
| D-04 | P2 | `AdvisoryDetailPage.astro:57-68` | Body text touches the bottom of the advisory hero image, because nothing adds space after it. | 11 |
| D-05 | P2 | `ProgramDetailPage.astro:47-52` | The program detail subtitle sits under the title but is right-aligned (`.page-subtitle` defaults to `text-align: right` for the split header), so it looks indented. | 11 |
| D-07 | P3 | `interior-pages.css:838-876` | The active-tab colour is hard-coded per track in four rules. Keep orange/blue on Competitions (the human decided this), but make it a variable so it can be customized later. | 13 |
| D-08 | P2 | `interior-pages.css:1216-1229, 1541-1551, 3555-3565`, `events.css:304-310, 535-541`, `filter-icons.ts:5-16` | The same status is a different colour on listing cards (orange/blue/black), detail pages (green/amber/grey; events blue), program dots and filter icons. The human chose the detail-page palette. | 14 |
| D-09 | P2 | `locales/*.json`, `CompetitionsPage.astro:46-100`, `EventsPage.astro:141-156`, `events.css:139-187` | The industry filter is labelled "Focus" on Competitions and "Industry" on Events, uses different pill names and sizes (`.filter-pill` 14px vs `.industry-pill` 13px), and on mobile Competitions hides it off-screen. | 15 |
| D-10 | P3 | `CompetitionsPage.astro:236-299`, `events/EventCard.astro`, `events.css` | Competition and event cards are two copies of the same component with renamed classes. Their visual differences are intended (the human decided this), but the duplicated markup and CSS will drift. | 12 |
| D-11 | P3 | `EventDetailPage.astro`, `ProgramDetailPage.astro`, `AdvisoryDetailPage.astro` | The category label renders even when empty, and event detail puts Status first while competitions and programs put it last. | 16 |
| D-12 | P3 | `CompetitionsPage.astro:34-44`, `EventsPage.astro:35-45` | Listing intros come in three styles. Competitions and Events have no subtitle, while News and the forms use the split header. | 17 |
| D-13 | P2 | `interior-pages.css:2301-2309, 2366` | The interior footer headline starts at 88 px but its link columns start at 58 px. | 18 |
| D-14 | P3 | `MobileHome.astro:32-36` | The mobile homepage shows a text wordmark, while every other page shows the logo image. | 19 |

**Out of scope (noted, deliberately deferred):** consolidating the 3.6k-line `interior-pages.css`; deduplicating the social-icon SVGs across three footers; keyboard arrow navigation for tab lists; running `npm test` in CI (it needs the `agent-browser` CLI + python3); index-based mega-menu link mapping in `links.ts`; date-derived status for programs; the hot-linked Pexels placeholder images.

---

### Task 1: Harden the Apps Script backend

Fixes A-01, A-02, A-03, A-04.

**Files:**
- Modify: `scripts/apps-script/Code.gs`
- Modify: `scripts/apps-script/README.md` (add a "Redeploy after changes" note and the `SHARE_UPLOADS_PUBLICLY` flag)
- Create: `tests/apps-script.test.mjs`

**Interfaces:**
- Consumes: nothing new.
- Produces: `Code.gs` globals `sanitizeCell_(value)`, `rawJson_(params)`, `MAX_CELL_CHARS`, `MAX_SUPP_FILES`, `SHARE_UPLOADS_PUBLICLY`. The existing `var SHEET_COLUMNS` / `ELIGIBILITY_SHEET_COLUMNS` / `EVENT_APPLICATION_SHEET_COLUMNS` declarations keep **exactly** their current text, because three existing tests regex them.

- [ ] **Step 1: Write the failing tests**

`Code.gs` is plain ES5, so load it into a `node:vm` context with fake Google services:

```js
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
```

- [ ] **Step 2: Run the tests and confirm they fail**

Run: `node --test tests/apps-script.test.mjs`
Expected: FAIL. `MAX_CELL_CHARS` is undefined, the raw JSON contains `AAAA…`, the formula is not prefixed, and `sharing` is set.

- [ ] **Step 3: Implement in `Code.gs`**

Insert below the `DRIVE_FOLDER_NAME` line (leave the three column arrays untouched):

```js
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
```

Replace the whole `doPost` function with the version below. The row arrays are copied **unchanged** from the current file, except that the last pre-registration cell becomes `rawJson_(p)`:

```js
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
```

Note: `routeForFormType("pre-registration")` already falls through to the Submissions sheet, so it needs no change.

Change `appendRow_` so it sanitizes data rows:

```js
function appendRow_(route, row) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(route.sheetName) || ss.insertSheet(route.sheetName);
  if (sheet.getLastRow() === 0) sheet.appendRow(route.columns);
  sheet.appendRow(row.map(sanitizeCell_));
}
```

Change `saveFile_` so it shares only when the flag is set:

```js
function saveFile_(folder, base64, mimeType, name) {
  var bytes = Utilities.base64Decode(base64);
  var blob = Utilities.newBlob(bytes, mimeType || "application/octet-stream", name);
  var file = folder.createFile(blob);
  if (SHARE_UPLOADS_PUBLICLY) file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return file.getUrl();
}
```

- [ ] **Step 4: Update `scripts/apps-script/README.md`**

Add a section "After changing Code.gs". Content: *Deploy → Manage deployments → Edit → Version: New version → Deploy. The `/exec` URL stays the same. Uploads are private by default (`SHARE_UPLOADS_PUBLICLY = false`); add reviewers to the "Pre-Registration Uploads" Drive folder instead.*

- [ ] **Step 5: Run the tests and confirm they pass**

Run: `node --test tests/apps-script.test.mjs tests/eligibility-form.test.mjs tests/event-application.test.mjs tests/pre-registration-form.test.mjs`
Expected: PASS. The column-sync tests must still pass because the arrays were not touched.

- [ ] **Step 6: Commit**

```bash
git add scripts/apps-script/Code.gs scripts/apps-script/README.md tests/apps-script.test.mjs
git commit -m "fix(apps-script): fit raw JSON in a cell, block formula injection, keep uploads private — A-01, A-02, A-03, A-04"
```

---

### Task 2: Shared form client helpers + pre-registration copy bug

Fixes A-05, A-06 (client side), A-07, A-08.

**Files:**
- Create: `src/lib/forms/apps-script-submit.mjs`
- Create: `src/lib/forms/client.mjs`
- Modify: `src/lib/pre-registration/submit.mjs`, `src/lib/eligibility/submit.mjs`, `src/lib/event-application/submit.mjs` (each becomes a one-line re-export)
- Modify: `src/lib/pre-registration/config.ts`, `src/lib/contact/config.ts` (`??` → `||`)
- Modify: `src/components/pre-registration/PreRegistrationPage.astro` (script, lines ~877-974)
- Modify: `src/components/eligibility/EligibilityPage.astro` (script, lines ~201-240)
- Modify: `src/components/event-application/EventApplicationPage.astro` (script, lines ~201-240)
- Modify: `src/components/contact/ContactModal.astro` (script)
- Create: `tests/forms-client.test.mjs`

**Interfaces:**
- Produces (`src/lib/forms/apps-script-submit.mjs`):
  - `isConfiguredAppsScriptEndpoint(endpoint: unknown): boolean`
  - `submitToAppsScript(endpoint: string, formData: FormData, fetchImpl?: typeof fetch): Promise<{ ok: boolean, error?: string }>`. Returns `{ ok: false, error: "not-configured" }` without calling fetch when the endpoint is not configured.
- Produces (`src/lib/forms/client.mjs`):
  - `LANGUAGE_STORAGE_KEY = "preferredLanguage"`
  - `readStoredLanguage(storage?): string | null` (never throws)
  - `writeStoredLanguage(code: string, storage?): void` (never throws)
  - `resolveLanguage(content: object, stored: string | null): string`
  - `readLocalizedContent(doc?): object` (never throws)
  - `getPageCopy(content: object, code: string): object`, which returns `content[code].page ?? {}`
  - `isValidEmail(value: unknown): boolean`
  - `isConfiguredWeb3FormsKey(key: unknown): boolean`
- Task 6 reuses `readStoredLanguage` / `writeStoredLanguage`.

- [ ] **Step 1: Write the failing tests**

```js
// tests/forms-client.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  isConfiguredAppsScriptEndpoint,
  submitToAppsScript,
} from "../src/lib/forms/apps-script-submit.mjs";
import {
  readStoredLanguage,
  writeStoredLanguage,
  resolveLanguage,
  getPageCopy,
  isValidEmail,
  isConfiguredWeb3FormsKey,
} from "../src/lib/forms/client.mjs";
import { submitPreRegistration } from "../src/lib/pre-registration/submit.mjs";
import { submitEligibility } from "../src/lib/eligibility/submit.mjs";
import { submitEventApplication } from "../src/lib/event-application/submit.mjs";

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(resolve(projectRoot, p), "utf8");

test("unconfigured endpoint never calls fetch", async () => {
  for (const endpoint of ["", "REPLACE_WITH_APPS_SCRIPT_URL", "/relative", undefined]) {
    let called = false;
    const result = await submitToAppsScript(endpoint, new FormData(), async () => { called = true; });
    assert.deepEqual(result, { ok: false, error: "not-configured" });
    assert.equal(called, false);
    assert.equal(isConfiguredAppsScriptEndpoint(endpoint), false);
  }
  assert.equal(isConfiguredAppsScriptEndpoint("https://script.google.com/macros/s/x/exec"), true);
});

test("the three form adapters are the shared implementation", () => {
  assert.equal(submitPreRegistration, submitToAppsScript);
  assert.equal(submitEligibility, submitToAppsScript);
  assert.equal(submitEventApplication, submitToAppsScript);
});

test("storage helpers swallow storage exceptions", () => {
  const throwing = { getItem() { throw new Error("SecurityError"); }, setItem() { throw new Error("QuotaExceeded"); } };
  assert.equal(readStoredLanguage(throwing), null);
  assert.doesNotThrow(() => writeStoredLanguage("BR", throwing));
  assert.equal(readStoredLanguage(undefined), null);
});

test("resolveLanguage falls back to EN, then the first locale", () => {
  assert.equal(resolveLanguage({ EN: {}, BR: {} }, "BR"), "BR");
  assert.equal(resolveLanguage({ EN: {}, BR: {} }, "XX"), "EN");
  assert.equal(resolveLanguage({ CN: {} }, null), "CN");
});

test("pre-registration copy resolves from the route's page key", () => {
  const br = JSON.parse(read("src/content/interior-pages/locales/br.json"));
  const content = { BR: { page: br.preRegistrationPage } };
  assert.equal(getPageCopy(content, "BR").submission.validationMessage, br.preRegistrationPage.submission.validationMessage);
  assert.deepEqual(getPageCopy(content, "CN"), {});
});

test("form scripts use the shared helpers, not raw storage or the wrong copy key", () => {
  for (const file of [
    "src/components/pre-registration/PreRegistrationPage.astro",
    "src/components/eligibility/EligibilityPage.astro",
    "src/components/event-application/EventApplicationPage.astro",
    "src/components/contact/ContactModal.astro",
  ]) {
    const src = read(file);
    assert.doesNotMatch(src, /window\.localStorage\.getItem\("preferredLanguage"\)/, `${file} reads storage directly`);
    assert.match(src, /lib\/forms\/client\.mjs/, `${file} must import the shared client helpers`);
  }
  assert.doesNotMatch(read("src/components/pre-registration/PreRegistrationPage.astro"), /\.preRegistrationPage\b/);
});

test("email and web3forms key guards", () => {
  assert.equal(isValidEmail(" a@b.co "), true);
  assert.equal(isValidEmail("a@b"), false);
  assert.equal(isValidEmail(""), false);
  assert.equal(isConfiguredWeb3FormsKey("REPLACE_WITH_WEB3FORMS_ACCESS_KEY"), false);
  assert.equal(isConfiguredWeb3FormsKey(""), false);
  assert.equal(isConfiguredWeb3FormsKey("0f1e-real-key"), true);
});
```

- [ ] **Step 2: Run and confirm failure**

Run: `node --test tests/forms-client.test.mjs`
Expected: FAIL with `Cannot find module '.../src/lib/forms/apps-script-submit.mjs'`.

- [ ] **Step 3: Create the shared modules**

```js
// src/lib/forms/apps-script-submit.mjs
/**
 * Shared submit adapter for every form that posts to the Google Apps Script web app
 * (pre-registration, eligibility, event application). Sends multipart FormData — a
 * CORS-safelisted content type, so no preflight — and never sets Content-Type.
 * The FormData must carry `formType` for non-pre-registration forms (see Code.gs).
 */
export function isConfiguredAppsScriptEndpoint(endpoint) {
  return typeof endpoint === "string" && /^https:\/\/\S+$/.test(endpoint);
}

/**
 * @param {string} endpoint  Apps Script /exec URL
 * @param {FormData} formData
 * @param {typeof fetch} [fetchImpl]
 * @returns {Promise<{ ok: boolean, error?: string }>}
 */
export async function submitToAppsScript(endpoint, formData, fetchImpl = globalThis.fetch) {
  if (!isConfiguredAppsScriptEndpoint(endpoint)) {
    return { ok: false, error: "not-configured" };
  }
  try {
    const response = await fetchImpl(endpoint, { method: "POST", body: formData });
    const data = await response.json().catch(() => ({}));
    if (response.ok && data && data.ok) return { ok: true };
    return { ok: false, error: (data && data.error) || `Request failed (${response.status})` };
  } catch (error) {
    return { ok: false, error: error && error.message ? error.message : "Network error" };
  }
}
```

```js
// src/lib/forms/client.mjs
/** Browser helpers shared by every form script. Pure and storage-safe so they unit-test under node. */
export const LANGUAGE_STORAGE_KEY = "preferredLanguage";

export function readStoredLanguage(storage = globalThis.localStorage) {
  try {
    return storage ? storage.getItem(LANGUAGE_STORAGE_KEY) : null;
  } catch {
    return null;
  }
}

export function writeStoredLanguage(code, storage = globalThis.localStorage) {
  try {
    if (storage) storage.setItem(LANGUAGE_STORAGE_KEY, code);
  } catch {
    // Storage blocked (private mode / quota) — the language still applies for this page view.
  }
}

export function resolveLanguage(content, stored) {
  if (stored && content && content[stored]) return stored;
  if (content && content.EN) return "EN";
  return Object.keys(content || {})[0];
}

export function readLocalizedContent(doc = globalThis.document) {
  const island = doc && doc.getElementById("localized-content");
  if (!island) return {};
  try {
    return JSON.parse(island.textContent || "{}");
  } catch {
    return {};
  }
}

/** Route payloads always nest the page's copy under `page` (see src/lib/interior-pages/reader.ts). */
export function getPageCopy(content, code) {
  const locale = content && content[code];
  return (locale && locale.page) || {};
}

export function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value ?? "").trim());
}

export function isConfiguredWeb3FormsKey(key) {
  const value = String(key ?? "").trim();
  return value.length > 0 && !value.startsWith("REPLACE_WITH_");
}
```

Replace the body of each adapter file with a re-export (keep the path comment on line 1):

```js
// src/lib/pre-registration/submit.mjs
export { submitToAppsScript as submitPreRegistration } from "../forms/apps-script-submit.mjs";
```
```js
// src/lib/eligibility/submit.mjs
export { submitToAppsScript as submitEligibility } from "../forms/apps-script-submit.mjs";
```
```js
// src/lib/event-application/submit.mjs
export { submitToAppsScript as submitEventApplication } from "../forms/apps-script-submit.mjs";
```

In `src/lib/pre-registration/config.ts` and `src/lib/contact/config.ts`, change every `import.meta.env.X ?? "…"` to `import.meta.env.X || "…"`. GitHub Actions passes an unset variable as an empty string, which `??` lets through.

- [ ] **Step 4: Rewire the form scripts**

`PreRegistrationPage.astro`: next to the existing `import { submitPreRegistration } …` line, add

```js
  import {
    readLocalizedContent,
    readStoredLanguage,
    resolveLanguage,
    getPageCopy,
    isValidEmail,
  } from "../../lib/forms/client.mjs";
```

and replace the current `island` / `content` / `lang` / `copy` block (lines ~890-896) with

```js
    const content = readLocalizedContent();
    const lang = () => resolveLanguage(content, readStoredLanguage());
    const copy = () => getPageCopy(content, lang());
```

In `validate()`, after the `REQUIRED` loop, add `if (!isValidEmail(fieldValue("email"))) return false;`.

`EligibilityPage.astro` and `EventApplicationPage.astro`: make the same import (without `isValidEmail` if unused, but both use it). Replace their `island` / `content` / `lang` / `copy` lines with the same three lines. Change `validate` to:

```js
    const validate = () =>
      Boolean(fieldValue("program") && fieldValue("name") && isValidEmail(fieldValue("email")) && fieldValue("company"));
```

(Use `"event"` instead of `"program"` in `EventApplicationPage.astro`.)

In all three scripts, the existing `result.ok === false` branch already shows `sc.errorMessage`. Add a `console.warn` when `result.error === "not-configured"` so a developer sees why:

```js
      } else {
        if (result.error === "not-configured") console.warn("Form endpoint not configured: set PUBLIC_PREREG_SCRIPT_URL at build time.");
        setStatus("error", sc.errorMessage || "We could not submit the form. Please try again.");
      }
```

`ContactModal.astro` script: add

```js
  import { readStoredLanguage, isConfiguredWeb3FormsKey } from "../../lib/forms/client.mjs";
```

and change `currentLang` to `const currentLang = () => validLang(readStoredLanguage() || "EN");`. In the submit handler, directly after the e-mail format check, add:

```js
      if (!isConfiguredWeb3FormsKey(data.access_key)) {
        console.warn("Contact form not configured: set PUBLIC_WEB3FORMS_ACCESS_KEY at build time.");
        setStatus("error", c.errorBody);
        return;
      }
```

- [ ] **Step 5: Run the tests**

Run: `node --test tests/forms-client.test.mjs tests/pre-registration-submit.test.mjs tests/contact-form.test.mjs tests/eligibility-form.test.mjs tests/event-application.test.mjs tests/pre-registration-form.test.mjs`
Expected: PASS. If an existing adapter test passes a non-`https://` endpoint, update that test to use `https://script/exec`. That URL shape is what the adapter now requires.

- [ ] **Step 6: Verify in the browser**

Run `npm run build && npx astro preview`. Open `/pre-registration/`, switch to BR, and submit empty. The status must read "Preencha os campos obrigatorios…". Do the same on `/eligibility/` with an invalid e-mail: the localized validation message must appear. Screenshot both.

- [ ] **Step 7: Full suite + commit**

Run: `npm run build && npm test`. Expected: all pass.

```bash
git add src/lib/forms src/lib/pre-registration src/lib/eligibility/submit.mjs src/lib/event-application/submit.mjs src/lib/contact/config.ts src/components/pre-registration src/components/eligibility src/components/event-application src/components/contact tests/forms-client.test.mjs
git commit -m "fix(forms): localized pre-reg messages, shared Apps Script adapter, unconfigured-endpoint guard — A-05, A-06, A-07, A-08"
```

---

### Task 3: Wire form env vars through the deploy and warn when missing

Fixes A-06 (build side), A-09.

**Files:**
- Modify: `.github/workflows/deploy.yml`
- Modify: `.env.example`
- Modify: `astro.config.mjs`
- Create: `tests/deploy-config.test.mjs`

**Interfaces:**
- Produces: the `FORM_ENV_KEYS` list in `astro.config.mjs`. Task 5 edits the same workflow file to add a `schedule:` trigger, so don't move the `on:` block.

- [ ] **Step 1: Write the failing test**

```js
// tests/deploy-config.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(resolve(projectRoot, p), "utf8");
const PUBLIC_KEYS = [
  "PUBLIC_WEB3FORMS_ACCESS_KEY",
  "PUBLIC_HCAPTCHA_SITE_KEY",
  "PUBLIC_PREREG_SCRIPT_URL",
  "PUBLIC_ENABLE_AI_ASSISTANCE",
];

test("deploy workflow passes every PUBLIC_* build variable", () => {
  const workflow = read(".github/workflows/deploy.yml");
  for (const key of PUBLIC_KEYS) {
    assert.match(workflow, new RegExp(`${key}:\\s*\\$\\{\\{\\s*vars\\.${key}\\s*\\}\\}`), `${key} missing from build env`);
  }
});

test(".env.example documents every PUBLIC_* build variable", () => {
  const example = read(".env.example");
  for (const key of PUBLIC_KEYS) assert.match(example, new RegExp(`^${key}=`, "m"), `${key} missing`);
});

test("astro config warns at build time when form endpoints are unset", () => {
  const config = read("astro.config.mjs");
  assert.match(config, /astro:build:done/);
  assert.match(config, /PUBLIC_WEB3FORMS_ACCESS_KEY/);
  assert.match(config, /PUBLIC_PREREG_SCRIPT_URL/);
});
```

- [ ] **Step 2: Run it and confirm it fails**

Run: `node --test tests/deploy-config.test.mjs`. Expected: FAIL on all three tests.

- [ ] **Step 3: Implement**

In `deploy.yml`, replace the `Build site` step with:

```yaml
      - name: Build site
        run: npm run build
        env:
          PUBLIC_WEB3FORMS_ACCESS_KEY: ${{ vars.PUBLIC_WEB3FORMS_ACCESS_KEY }}
          PUBLIC_HCAPTCHA_SITE_KEY: ${{ vars.PUBLIC_HCAPTCHA_SITE_KEY }}
          PUBLIC_PREREG_SCRIPT_URL: ${{ vars.PUBLIC_PREREG_SCRIPT_URL }}
          PUBLIC_ENABLE_AI_ASSISTANCE: ${{ vars.PUBLIC_ENABLE_AI_ASSISTANCE }}
```

(`vars`, not `secrets`: all four values are public by design and end up in the HTML anyway.)

Append to `.env.example`:

```bash

# Google Apps Script web app (/exec URL) for the pre-registration, eligibility and
# event-application forms. See scripts/apps-script/README.md.
PUBLIC_PREREG_SCRIPT_URL=REPLACE_WITH_APPS_SCRIPT_URL

# Set to "true" to show the (not yet implemented) AI assistance panel on pre-registration.
PUBLIC_ENABLE_AI_ASSISTANCE=
```

In `astro.config.mjs`, add `import { loadEnv } from "vite";` (vite ships with astro) and this integration. Put it in `integrations` after `tailwind()`:

```js
const FORM_ENV_KEYS = ["PUBLIC_WEB3FORMS_ACCESS_KEY", "PUBLIC_PREREG_SCRIPT_URL"];

function formEnvCheck() {
  return {
    name: "form-env-check",
    hooks: {
      "astro:build:done": ({ logger }) => {
        const env = { ...loadEnv("production", process.cwd(), "PUBLIC_"), ...process.env };
        const missing = FORM_ENV_KEYS.filter(
          (key) => !env[key] || String(env[key]).startsWith("REPLACE_WITH_"),
        );
        if (missing.length > 0) {
          logger.warn(`Forms will not submit — set ${missing.join(", ")} in the build environment.`);
        }
      },
    },
  };
}
```

- [ ] **Step 4: Verify**

Run: `node --test tests/deploy-config.test.mjs`. Expected: PASS.
Run: `npm run build 2>&1 | grep "Forms will not submit"`. Expected: the warning prints locally, because no `.env` exists.

- [ ] **Step 5: Commit**

```bash
git add .github/workflows/deploy.yml .env.example astro.config.mjs tests/deploy-config.test.mjs
git commit -m "fix(deploy): pass PUBLIC_* form config to the Pages build and warn when unset — A-06, A-09"
```

---

### Task 4: Locale typing, explicit filter values, dead mock data, parity test

Fixes A-10, A-11, A-12, A-13.

**Files:**
- Modify: `src/lib/interior-pages/types.ts` (lines 44-49, 80-105, 307-325)
- Modify: `src/lib/events/types.ts` (add `EventsPageSource`)
- Modify: `src/content/interior-pages/locales/en.json`, `br.json`, `cn.json` (`competitionsPage.statusFilters`, `competitionsPage.focusFilters`, `competitionsPage.tabs`)
- Modify: `src/lib/competitions/reader.ts` (delete `statusFilterValues` / `focusFilterValues`, lines 79-99 and 359-366)
- Modify: `src/lib/events/reader.ts` (remove casts at 133 and 313, replace `INDUSTRY_LABELS`)
- Modify: `src/lib/event-application/reader.ts:176` (remove cast)
- Create: `tests/locale-content.test.mjs`

**Interfaces:**
- Produces: `CompetitionFilter.value: string` (now **required**). `EventsPageSource` = `Omit<EventsPageContent, "tabs"> & { tabs: { id: string; label: string }[] }`. `InteriorPageLocaleContent.eventsPage: EventsPageSource`. Tasks 5, 7 and 9 extend `InteriorPageLocaleContent` the same way.

- [ ] **Step 1: Write the failing tests**

```js
// tests/locale-content.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const LOCALES = ["en", "br", "cn"];
const load = (code) =>
  JSON.parse(readFileSync(resolve(projectRoot, `src/content/interior-pages/locales/${code}.json`), "utf8"));
const locales = Object.fromEntries(LOCALES.map((code) => [code, load(code)]));

function keyPaths(value, prefix = "") {
  if (Array.isArray(value)) return value.flatMap((item, i) => keyPaths(item, `${prefix}[${i}]`));
  if (value && typeof value === "object") {
    return Object.entries(value).flatMap(([k, v]) => keyPaths(v, prefix ? `${prefix}.${k}` : k));
  }
  return [prefix];
}

test("interior locale files share an identical key structure", () => {
  const en = new Set(keyPaths(locales.en));
  for (const code of ["br", "cn"]) {
    const other = new Set(keyPaths(locales[code]));
    assert.deepEqual([...en].filter((k) => !other.has(k)), [], `keys in en.json missing from ${code}.json`);
    assert.deepEqual([...other].filter((k) => !en.has(k)), [], `keys in ${code}.json missing from en.json`);
  }
});

test("every competitions filter carries an explicit value, identical across locales", () => {
  for (const list of ["statusFilters", "focusFilters"]) {
    const values = LOCALES.map((code) => locales[code].competitionsPage[list].map((f) => f.value));
    for (const vs of values) assert.ok(vs.every((v) => typeof v === "string" && v.length > 0), `${list} needs value keys`);
    assert.deepEqual(values[1], values[0]);
    assert.deepEqual(values[2], values[0]);
  }
});

test("competitions tabs carry no stale mock cards", () => {
  for (const code of LOCALES) {
    for (const tab of locales[code].competitionsPage.tabs) {
      assert.equal(tab.featured, undefined, `${code}:${tab.id} still has a mock featured card`);
      assert.equal(tab.cards, undefined, `${code}:${tab.id} still has mock cards`);
      assert.equal(tab.count, undefined, `${code}:${tab.id} still has a hard-coded count`);
    }
  }
});

test("every industry used by an event has an events industry filter in every locale", () => {
  const dir = resolve(projectRoot, "src/content/events");
  const industries = new Set(
    readdirSync(dir).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(readFileSync(resolve(dir, f), "utf8")).industry),
  );
  for (const code of LOCALES) {
    const values = new Set(locales[code].eventsPage.industryFilters.map((f) => f.value));
    for (const industry of industries) assert.ok(values.has(industry), `${code}: no industry filter for "${industry}"`);
  }
});

test("events reader derives industry labels from the locale JSON", () => {
  const src = readFileSync(resolve(projectRoot, "src/lib/events/reader.ts"), "utf8");
  assert.doesNotMatch(src, /INDUSTRY_LABELS\s*:/);
  assert.doesNotMatch(src, /as unknown as/);
});
```

- [ ] **Step 2: Run and confirm failure**

Run: `node --test tests/locale-content.test.mjs`. Expected: the parity test passes. The filter-value, mock-card, and reader tests fail.

- [ ] **Step 3: Edit the locale JSON (all three files)**

Make these changes with a small one-off node script so all three files stay identical in shape. Do not hand-edit. Save the script in the scratchpad, not the repo. For each locale:

- `competitionsPage.statusFilters[i].value` = `["all", "open", "future", "closed"][i]`
- `competitionsPage.focusFilters[i].value` = the i-th entry of the current `focusFilterValues` array in `src/lib/competitions/reader.ts:80-99` (`"all", "ai", "biotech", "deep-tech", "education", "energy-and-climate", "entertainment", "fintech", "food-and-agritech", "healthtech", "manufacturing", "marketplaces", "media-and-community", "mobility", "proptech", "robotics", "security", "other"`). First confirm that each locale's `focusFilters.length === 18`, and stop if it is not.
- For each `competitionsPage.tabs[j]`: `delete tab.featured; delete tab.cards; delete tab.count;`. Keep `id`, `label`, `placeholderLabel`, `emptyStateTitle` and `emptyStateBody`.
- Write with `JSON.stringify(obj, null, 2) + "\n"`. Run `git diff --stat` and check that only these keys changed. A large whitespace-only diff means the original indentation differed; match it.

- [ ] **Step 4: Update the types**

In `src/lib/interior-pages/types.ts`:
- `CompetitionFilter.value?: string` → `value: string`.
- `CompetitionTab.count: number` → `count?: number`. The reader still sets it; the JSON no longer does.
- `InteriorPageLocaleContent`: add `eventsPage: EventsPageSource;`, imported with `import type { EventsPageSource } from "../events/types";`.

In `src/lib/events/types.ts`, export:

```ts
/** `eventsPage` as stored in the locale JSON — tabs are config only; the reader builds the rest. */
export type EventsPageSource = Omit<EventsPageContent, "tabs"> & {
  tabs: { id: string; label: string }[];
};
```

- [ ] **Step 5: Update the readers**

`src/lib/competitions/reader.ts`: delete `statusFilterValues` and `focusFilterValues`. Replace the `statusFilters` / `focusFilters` mapping (lines 359-366) with plain pass-through, `statusFilters: locale.competitionsPage.statusFilters, focusFilters: locale.competitionsPage.focusFilters,`. That means simply deleting the two override lines, because `...locale.competitionsPage` already spreads them. `CompetitionsPage.astro:54,79` already reads `filter.value ?? filter.tone`; leave it.

`src/lib/events/reader.ts`:
- Line 133: `const source = locale.eventsPage;` (no cast; delete the local `EventTabConfig` type and use `EventsPageSource["tabs"]`).
- Line 313: `const eventsMeta = interior.eventsPage.meta;`, and delete the cast comment above it.
- Replace the `INDUSTRY_LABELS` constant and its comment (lines 205-265) with:

```ts
function getIndustryLabel(code: HomepageLocaleCode, industry: string): string {
  return INTERIOR_LOCALES[code].eventsPage.industryFilters.find((filter) => filter.value === industry)?.label ?? industry;
}
```

  and in `buildDetail` use `industryLabel: getIndustryLabel(code, entry.industry),`.

`src/lib/event-application/reader.ts:176`: `const eventsMeta = interior.eventsPage.meta;`. Delete the cast comment and the now-unused `EventsPageContent` import.

- [ ] **Step 6: Verify no rendered output changed**

Run on `main` and on this branch, then diff:

```bash
git stash && npm run build -- --outDir /tmp/audit-before && git stash pop
npm run build -- --outDir /tmp/audit-after
diff -r /tmp/audit-before /tmp/audit-after | grep -v "_astro" | head -40
```

Expected: the only differences are inside `<script id="localized-content">` on `/competitions/`: added `"value"` keys on filters, and no stale tab data. Visible markup, including `data-*` filter attributes and labels, must be identical. Use your scratchpad instead of `/tmp` if your harness requires it.

- [ ] **Step 7: Full suite + commit**

Run: `npm run build && npm test`. Expected: all pass.

```bash
git add src/content/interior-pages/locales src/lib/interior-pages/types.ts src/lib/events src/lib/competitions/reader.ts src/lib/event-application/reader.ts tests/locale-content.test.mjs
git commit -m "fix(i18n): explicit competition filter values, typed eventsPage, drop stale mock tabs — A-10, A-11, A-12, A-13"
```

---

### Task 5: Date-derived statuses + nightly rebuild

Fixes A-14. Depends on Task 4 (typed `eventsPage`, `CompetitionFilter.value`).

**Files:**
- Create: `src/lib/shared/effective-status.mjs`
- Modify: `src/lib/events/types.ts` (`EventCollectionEntry`: add `statusOverridden?: boolean`; add `endDate: string` if it is missing)
- Modify: `src/lib/events/reader.ts` (`getAllEventEntries`, `buildListingCard`, `buildDetail`)
- Modify: `src/lib/competitions/types.ts` (`CompetitionCollectionEntry`: add `statusOverridden?: boolean`)
- Modify: `src/lib/competitions/reader.ts` (`getAllCompetitionEntries`, `buildListingCard`, `buildFeaturedCard`, `buildCompetitionDetail`)
- Modify: `package.json` (`test` script pins the date)
- Modify: `.github/workflows/deploy.yml` (nightly `schedule`)
- Create: `tests/effective-status.test.mjs`

**Interfaces:**
- Produces (`src/lib/shared/effective-status.mjs`):
  - `getBuildDate(env?: Record<string,string|undefined>, now?: Date): string` returns `YYYY-MM-DD`. It honours `SITE_BUILD_DATE`.
  - `effectiveEventStatus(entry: { status: string, endDate?: string }, today: string): string` returns `"past"` when `endDate < today`; otherwise `entry.status`.
  - `effectiveCompetitionTone(entry: { statusTone: string, applicationDeadlineAt?: string }, today: string): string` returns `"closed"` when the deadline is before today; otherwise `entry.statusTone`. **Do not** auto-promote `future` → `open`: an opening date alone does not prove applications opened.

- [ ] **Step 1: Pin the date for the existing suite**

Edit `package.json`: `"test": "SITE_BUILD_DATE=2025-06-01 node --test --test-concurrency=1"`.

Why this date: on 2025-06-01 no seed entry's status changes (every event ends ≥ 2025-11-13, and the only competitions with deadlines before then are already `closed`). Every existing test therefore keeps seeing today's CMS statuses. Child `npm run build` processes inherit the variable.

- [ ] **Step 2: Write the failing tests**

```js
// tests/effective-status.test.mjs
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import {
  getBuildDate,
  effectiveEventStatus,
  effectiveCompetitionTone,
} from "../src/lib/shared/effective-status.mjs";

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");

test("getBuildDate honours SITE_BUILD_DATE and ignores junk", () => {
  assert.equal(getBuildDate({ SITE_BUILD_DATE: "2026-10-11" }), "2026-10-11");
  assert.equal(getBuildDate({ SITE_BUILD_DATE: "soon" }, new Date("2030-01-02T12:00:00Z")), "2030-01-02");
  assert.equal(getBuildDate({}, new Date("2030-01-02T12:00:00Z")), "2030-01-02");
});

test("events become past the day after they end", () => {
  assert.equal(effectiveEventStatus({ status: "open", endDate: "2026-01-17" }, "2026-01-17"), "open");
  assert.equal(effectiveEventStatus({ status: "open", endDate: "2026-01-17" }, "2026-01-18"), "past");
  assert.equal(effectiveEventStatus({ status: "upcoming", endDate: "2027-01-01" }, "2026-10-11"), "upcoming");
  assert.equal(effectiveEventStatus({ status: "past", endDate: "2027-01-01" }, "2026-10-11"), "past");
});

test("competitions close the day after their deadline; rolling and undated stay put", () => {
  assert.equal(effectiveCompetitionTone({ statusTone: "open", applicationDeadlineAt: "2025-09-30" }, "2025-09-30"), "open");
  assert.equal(effectiveCompetitionTone({ statusTone: "open", applicationDeadlineAt: "2025-09-30" }, "2025-10-01"), "closed");
  assert.equal(effectiveCompetitionTone({ statusTone: "open", applicationDeadlineAt: "9999-12-31" }, "2026-10-11"), "open");
  assert.equal(effectiveCompetitionTone({ statusTone: "future" }, "2026-10-11"), "future");
});

let pages;
before(() => {
  const outDir = mkdtempSync(resolve(tmpdir(), "effective-status-"));
  const build = spawnSync("npm", ["run", "build", "--", "--outDir", outDir], {
    cwd: projectRoot,
    encoding: "utf8",
    env: { ...process.env, SITE_BUILD_DATE: "2026-10-11" },
  });
  assert.equal(build.status, 0, `build failed:\n${build.stdout}\n${build.stderr}`);
  const island = (route) => {
    const html = readFileSync(resolve(outDir, route, "index.html"), "utf8");
    return JSON.parse(html.match(/<script id="localized-content"[^>]*>([\s\S]*?)<\/script>/)[1]);
  };
  pages = { events: island("events"), competitions: island("competitions"), eventApplication: island("event-application") };
});

test("built events listing marks ended events as past, with the localized label", () => {
  for (const [code, label] of [["EN", "Past"], ["BR", "Encerrados"]]) {
    const cards = pages.events[code].page.tabs.flatMap((tab) => tab.months.flatMap((month) => month.cards));
    assert.ok(cards.length > 0);
    for (const card of cards) {
      assert.equal(card.status, "past", `${card.slug} should be past on 2026-10-11`);
      assert.equal(card.statusLabel, label);
    }
  }
});

test("the event application form offers no ended events", () => {
  assert.deepEqual(pages.eventApplication.EN.eventOptions, []);
});

test("built competitions listing closes past-deadline entries but not rolling ones", () => {
  const all = pages.competitions.EN.page.tabs.flatMap((tab) => [tab.featured, ...(tab.cards ?? [])]).filter(Boolean);
  const bySlug = Object.fromEntries(all.map((card) => [card.slug, card]));
  assert.equal(bySlug["greater-tech-challenge-2025"].statusTone, "closed");
  assert.equal(bySlug["greater-tech-challenge-2025"].status, "Closed");
  assert.equal(bySlug["sme-export-accelerator"].statusTone, "open");
});
```

Note: the `BR` events status-filter label is `"Encerrados"` (from `br.json` → `eventsPage.statusFilters`). If Task 7 or an editor changes it, update the test from the JSON instead of hard-coding.

- [ ] **Step 3: Run and confirm failure**

Run: `node --test tests/effective-status.test.mjs`. Expected: FAIL with `Cannot find module …/effective-status.mjs`.

- [ ] **Step 4: Implement the helper**

```js
// src/lib/shared/effective-status.mjs
/**
 * Build-time status derivation. CMS status fields go stale on a static site, so dates win:
 * an event that has ended is "past"; a competition past its deadline is "closed".
 * The site rebuilds nightly (.github/workflows/deploy.yml) so this stays current.
 * Tests pin the date with SITE_BUILD_DATE.
 */
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export function getBuildDate(env = process.env, now = new Date()) {
  const pinned = env && env.SITE_BUILD_DATE;
  return pinned && ISO_DATE.test(pinned) ? pinned : now.toISOString().slice(0, 10);
}

export function effectiveEventStatus(entry, today) {
  return entry.endDate && entry.endDate < today ? "past" : entry.status;
}

export function effectiveCompetitionTone(entry, today) {
  return entry.applicationDeadlineAt && entry.applicationDeadlineAt < today ? "closed" : entry.statusTone;
}
```

- [ ] **Step 5: Apply it in the readers**

`src/lib/events/reader.ts`:

```ts
import { effectiveEventStatus, getBuildDate } from "../shared/effective-status.mjs";
// …
async function getAllEventEntries(options: { includeDrafts?: boolean } = {}): Promise<EventCollectionEntry[]> {
  const today = getBuildDate();
  const entries = (await keystaticReader.collections.events.all()) as {
    slug: string;
    entry: Omit<EventCollectionEntry, "slug">;
  }[];

  return entries
    .map(({ slug, entry }) => {
      const status = effectiveEventStatus(entry, today) as EventCollectionEntry["status"];
      return { ...entry, slug, status, statusOverridden: status !== entry.status } as EventCollectionEntry;
    })
    .filter((entry) => options.includeDrafts || entry.draft !== true)
    .sort((left, right) => left.order - right.order);
}

function getStatusLabel(entry: EventCollectionEntry, code: HomepageLocaleCode): string {
  if (!entry.statusOverridden) return entry[localeFieldByCode[code]].statusLabel;
  return INTERIOR_LOCALES[code].eventsPage.statusFilters.find((filter) => filter.value === entry.status)?.label ?? entry.status;
}
```

Then use `statusLabel: getStatusLabel(entry, code),` in both `buildListingCard` and `buildDetail`. `getEventFormOptions` and `EventDetailPage`'s "hide Apply on past" already key off `status`, so they need no change.

`src/lib/competitions/reader.ts`: do the same in `getAllCompetitionEntries`, using `effectiveCompetitionTone` and `statusTone`. Add:

```ts
function getStatusLabel(entry: CompetitionLocalizedEntry, code: HomepageLocaleCode): string {
  if (!entry.statusOverridden) return entry.localized.statusLabel;
  return INTERIOR_LOCALES[code].competitionsPage.statusFilters.find((filter) => filter.value === entry.statusTone)?.label ?? entry.localized.statusLabel;
}
```

`buildListingCard` and `buildFeaturedCard` currently take only `entry`. Add a `code: HomepageLocaleCode` parameter, pass it at the two call sites in `getCompetitionsListingPageData`, and set `status: getStatusLabel(entry, code)`. In `buildCompetitionDetail`, set `statusLabel: getStatusLabel(entry, code)`.

- [ ] **Step 6: Nightly rebuild**

In `.github/workflows/deploy.yml`, extend `on:`:

```yaml
on:
  push:
    branches: [ main ]
  schedule:
    # Nightly rebuild so date-derived event/competition statuses stay current.
    - cron: "15 3 * * *"
  workflow_dispatch:
```

- [ ] **Step 7: Verify**

Run: `node --test tests/effective-status.test.mjs`. Expected: PASS.
Run: `npm run build && npm test`. Expected: all pass (the suite is pinned to 2025-06-01).
Run `SITE_BUILD_DATE=2026-10-11 npm run build && npx astro preview`, open `/events/` and `/competitions/` in EN and CN, and take screenshots. Every event shows a Past badge, and "Greater Tech Challenge 2025" shows Closed.

- [ ] **Step 8: Commit**

```bash
git add src/lib/shared/effective-status.mjs src/lib/events src/lib/competitions package.json .github/workflows/deploy.yml tests/effective-status.test.mjs
git commit -m "fix(content): derive past/closed status from dates and rebuild nightly — A-14"
```

---

### Task 6: Harden the localization runtime

Fixes A-15, A-16, A-17. Depends on Task 2 (`src/lib/forms/client.mjs`).

**Files:**
- Create: `src/lib/shared/json-island.mjs`
- Modify: `src/components/i18n/LocalizationClient.astro`
- Modify: `src/components/contact/ContactModal.astro`
- Create: `tests/i18n-runtime.test.mjs`

**Interfaces:**
- Produces: `serializeJsonForScript(value: unknown): string`, which is JSON safe to inline inside `<script>`.
- Produces: the DOM event `site:languagechange`, dispatched on `document` with `detail: { language: "EN" | "BR" | "CN" }` every time `applyLanguage` runs.

**Constraint:** `LocalizationClient`'s main script is `is:inline`. Vite does not bundle it, so it **cannot import** `client.mjs`. Inline the two storage wrappers inside it instead. The test below enforces that `localStorage` is only touched through them.

- [ ] **Step 1: Write the failing tests**

```js
// tests/i18n-runtime.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { serializeJsonForScript } from "../src/lib/shared/json-island.mjs";

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(resolve(projectRoot, p), "utf8");

test("serializeJsonForScript cannot terminate a script element and round-trips", () => {
  const value = { html: "<p>x</p></script><script>alert(1)</script>", sep: "a b c" };
  const out = serializeJsonForScript(value);
  assert.doesNotMatch(out, /<\/?script/i);
  assert.doesNotMatch(out, /[  ]/);
  assert.deepEqual(JSON.parse(out), value);
});

test("JSON islands use the safe serializer", () => {
  for (const file of ["src/components/i18n/LocalizationClient.astro", "src/components/contact/ContactModal.astro"]) {
    const src = read(file);
    assert.doesNotMatch(src, /set:html=\{JSON\.stringify\(/, `${file} still inlines raw JSON.stringify`);
    assert.match(src, /serializeJsonForScript\(/);
  }
});

test("LocalizationClient never touches localStorage directly", () => {
  const src = read("src/components/i18n/LocalizationClient.astro");
  const direct = src.match(/window\.localStorage\.(getItem|setItem)/g) ?? [];
  // Only the two guarded wrappers may reference storage.
  assert.ok(direct.length <= 2, `found ${direct.length} direct storage calls`);
  assert.match(src, /try\s*\{[^}]*window\.localStorage\.getItem/s);
  assert.match(src, /try\s*\{[^}]*window\.localStorage\.setItem/s);
});

test("language changes are broadcast and the contact modal listens instead of polling clicks", () => {
  assert.match(read("src/components/i18n/LocalizationClient.astro"), /new CustomEvent\("site:languagechange"/);
  const modal = read("src/components/contact/ContactModal.astro");
  assert.match(modal, /addEventListener\("site:languagechange"/);
  assert.doesNotMatch(modal, /setTimeout\(\(\) => applyLang/);
});
```

- [ ] **Step 2: Run and confirm failure**

Run: `node --test tests/i18n-runtime.test.mjs`. Expected: FAIL (module not found).

- [ ] **Step 3: Implement**

```js
// src/lib/shared/json-island.mjs
/**
 * JSON for inlining inside <script type="application/json">. Escaping "<" stops any CMS string
 * containing "</script>" from closing the element; U+2028/U+2029 are escaped for old parsers.
 * JSON.parse restores every character unchanged.
 */
export function serializeJsonForScript(value) {
  return JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/ /g, "\\u2028")
    .replace(/ /g, "\\u2029");
}
```

`LocalizationClient.astro` frontmatter: add `import { serializeJsonForScript } from "../../lib/shared/json-island.mjs";`. Change line 16 to `set:html={serializeJsonForScript(localizedContent)}`. In the inline script:

```js
  const readStoredLanguage = () => {
    try {
      return window.localStorage.getItem("preferredLanguage");
    } catch {
      return null;
    }
  };
  const writeStoredLanguage = (code) => {
    try {
      window.localStorage.setItem("preferredLanguage", code);
    } catch {
      // Storage blocked — the language still applies for this page view.
    }
  };
```

At the end of `applyLanguage`, replace `window.localStorage.setItem("preferredLanguage", language);` with:

```js
    writeStoredLanguage(language);
    document.dispatchEvent(new CustomEvent("site:languagechange", { detail: { language } }));
```

Change line 114 to `const storedLanguage = readStoredLanguage();`.

`ContactModal.astro`: import the serializer in the frontmatter and use it on line 65. In the script, replace the `document.querySelectorAll("[data-lang-option]").forEach(… setTimeout …)` block with:

```js
    document.addEventListener("site:languagechange", (event) => {
      applyLang(event.detail && event.detail.language ? event.detail.language : currentLang());
    });
```

Keep the existing `applyLang(currentLang());` initial call. The modal's script is a bundled module that runs after the inline `LocalizationClient`, so the stored language is already set.

- [ ] **Step 4: Fix tests that grep the raw island**

Run: `npm test`. If any existing test regex-matches raw HTML **inside** the `localized-content` island (e.g. `<em>` inside `titleHtml`), change it to parse the island with `JSON.parse` and assert on the value. Do not loosen what it checks.

- [ ] **Step 5: Verify in the browser**

`npm run build && npx astro preview`:
1. On `/events/`, switch to CN, open the contact modal (any "List Your Event" link), and confirm its labels are Chinese.
2. In DevTools, run `Object.defineProperty(window, "localStorage", { get() { throw new Error("blocked"); } })` before reload. A simple alternative is Safari private mode. Confirm the language menu and the mobile menu (390px viewport) still open.
Take screenshots of both.

- [ ] **Step 6: Commit**

```bash
git add src/lib/shared/json-island.mjs src/components/i18n/LocalizationClient.astro src/components/contact/ContactModal.astro tests/
git commit -m "fix(i18n): script-safe JSON islands, storage-safe language runtime, languagechange event — A-15, A-16, A-17"
```

---

### Task 7: Move hard-coded reader copy into the locale JSON

Fixes A-18. Depends on Task 4 (parity test, `InteriorPageLocaleContent`).

**Files:**
- Modify: `src/content/interior-pages/locales/{en,br,cn}.json` (new top-level keys below)
- Modify: `src/lib/interior-pages/types.ts` (`InteriorPageLocaleContent`)
- Modify: `src/lib/competitions/reader.ts` (delete `detailCopyByCode`, `challengeDetailCopyByCode`)
- Modify: `src/lib/events/reader.ts` (delete `detailCopyByCode`)
- Modify: `src/lib/programs/reader.ts` (delete `tabLabelsByCode`, `listingCopyByCode`, `detailCopyByCode`)
- Modify: `src/lib/eligibility/reader.ts` (delete `ELIGIBILITY_COPY`, `META_BY_CODE`)
- Modify: `src/lib/event-application/reader.ts` (delete `EVENT_APPLICATION_COPY` and its meta map)
- Modify: `tests/locale-content.test.mjs` (add a guard)

**Interfaces:**
- New locale JSON keys, the same shape in all three files. **Copy every string verbatim from the TS object it replaces, and do not re-translate.**
  - `competitionDetailPage`: `{ backLabel, challengeBackLabel, statusLabel, deadlineLabel, trackLabel, focusLabel, totalAwardLabel, registrationLabel, applyLabel, viewAllLabel }`. `challengeBackLabel` comes from `challengeDetailCopyByCode[code].backLabel`.
  - `eventDetailPage`: the `EventDetailCopy` shape (`backLabel, viewAllLabel, statusLabel, datesLabel, locationLabel, industryLabel, applyLabel, boothLabel`).
  - `programsPage`: `{ tabsAriaLabel, emptyStateTitle, emptyStateBody, tabLabels: { "market-entry", "business-mission" } }`.
  - `programDetailPage`: the `ProgramDetailCopy` shape.
  - `eligibilityPage`: `{ meta: { title, description, htmlLang }, …EligibilityPageCopy }`. `htmlLang` is the locale's existing `competitionsPage.meta.htmlLang` value.
  - `eventApplicationPage`: `{ meta: { title, description, htmlLang }, …EventApplicationPageCopy }`.
- `InteriorPageLocaleContent` gains these six keys, typed with the existing copy types (`CompetitionDetailPageCopy & { challengeBackLabel: string }`, `EventDetailCopy`, `ProgramDetailCopy`, etc.). Import them as types only. If a type import would create a cycle, move the type into `src/lib/interior-pages/types.ts` and re-export it from its old module.

- [ ] **Step 1: Write the failing guard test**

Append to `tests/locale-content.test.mjs`:

```js
test("readers carry no hard-coded localized copy", () => {
  const readers = [
    "src/lib/competitions/reader.ts",
    "src/lib/events/reader.ts",
    "src/lib/programs/reader.ts",
    "src/lib/eligibility/reader.ts",
    "src/lib/event-application/reader.ts",
  ];
  for (const file of readers) {
    const src = readFileSync(resolve(projectRoot, file), "utf8");
    // CN strings are the giveaway: every hard-coded copy map contains Chinese.
    assert.doesNotMatch(src, /[一-鿿]/, `${file} still hard-codes localized copy`);
  }
});

test("moved copy blocks exist in every locale", () => {
  for (const code of LOCALES) {
    for (const key of ["competitionDetailPage", "eventDetailPage", "programsPage", "programDetailPage", "eligibilityPage", "eventApplicationPage"]) {
      assert.ok(locales[code][key], `${code}.json missing ${key}`);
    }
  }
});
```

- [ ] **Step 2: Run and confirm failure**

Run: `node --test tests/locale-content.test.mjs`. Expected: both new tests FAIL.

- [ ] **Step 3: Generate the JSON blocks from the TS source**

Do not retype strings by hand. Write a one-off scratchpad script that imports each TS object (run it with `npx tsx`, already available through astro's toolchain; if not, temporarily export the objects and read them with `node --experimental-strip-types`). The script writes each locale's block into the matching JSON file with `JSON.stringify(obj, null, 2) + "\n"`, preserving key order. Do not commit the script.

- [ ] **Step 4: Rewire the readers**

Each deleted map becomes a lookup on `INTERIOR_LOCALES[code]`:
- competitions: `const copy = INTERIOR_LOCALES[code].competitionDetailPage;` then `detailPage: { ...copy, backLabel: localizedEntry.track === "corporate" ? copy.challengeBackLabel : copy.backLabel }`.
- events: `detail: INTERIOR_LOCALES[code].eventDetailPage`.
- programs: `label: INTERIOR_LOCALES[code].programsPage.tabLabels[track]`; `tabsAriaLabel` / `emptyStateTitle` / `emptyStateBody` from `programsPage`; `detail: INTERIOR_LOCALES[code].programDetailPage`.
- eligibility: `meta: interior.eligibilityPage.meta`, and `page` = `interior.eligibilityPage` without `meta`. Destructure as `const { meta, ...page } = interior.eligibilityPage;`.
- event-application: the same, using `eventApplicationPage`.

- [ ] **Step 5: Verify that rendered output is unchanged**

Use the same before/after `diff -r` method as in Task 4 Step 6. Expected: no differences in visible HTML. Island JSON may only differ where `eligibility` / `event-application` now include `htmlLang` inside `page.meta`; check that one by eye.

- [ ] **Step 6: Full suite + commit**

Run: `npm run build && npm test`. Expected: all pass.

```bash
git add src/content/interior-pages/locales src/lib tests/locale-content.test.mjs
git commit -m "refactor(i18n): move reader-embedded copy into interior locale JSON — A-18"
```

---

### Task 8: One shared interior shell, memoized homepage data, thin pre-registration route

Fixes A-19, A-20, A-21, A-22. Pure refactor: rendered output must not change.

**Files:**
- Create: `src/lib/interior-pages/shell.ts`
- Create: `src/lib/competitions/links.ts`
- Create: `src/lib/homepage/site-settings.ts`
- Create: `src/lib/pre-registration/reader.ts`
- Modify: `src/lib/homepage/reader.ts`, `src/lib/news/reader.ts`, `src/pages/pre-registration.astro`
- Modify (adopt the shell): every file currently containing `navExploreLabel: homepageLocale.navExploreLabel`. Today that is `src/lib/{interior-pages,competitions,events,programs,static-pages,eligibility,event-application,advisory,news,network}/reader.ts`.
- Create: `tests/reader-architecture.test.mjs`

**Interfaces:**
- Produces (`src/lib/interior-pages/shell.ts`):

```ts
import type { HomepageData, HomepageLocaleCode, SiteSettings, LanguageOption, DesktopMenuSection } from "../homepage/types";
import { HOMEPAGE_LOCALE_CODES } from "../homepage/types";
import { INTERIOR_LOCALES } from "./locales";
import type { InteriorFooterContent, InteriorNavItem, InteriorPageUi } from "./types";

export type InteriorShell = {
  ui: InteriorPageUi;
  navItems: InteriorNavItem[];
  footer: InteriorFooterContent;
  desktopMenuSections: DesktopMenuSection[];
  navExploreLabel: string;
};

export type LocalizedPageData<TLocale> = {
  siteSettings: SiteSettings;
  languages: LanguageOption[];
  defaultLanguage: HomepageLocaleCode;
  defaultLocale: TLocale;
  localizedContent: Record<HomepageLocaleCode, TLocale>;
};

/** The one place that knows each locale's <html lang>. */
export function getHtmlLang(code: HomepageLocaleCode): string {
  return INTERIOR_LOCALES[code].competitionsPage.meta.htmlLang;
}

export function buildInteriorShell(code: HomepageLocaleCode, homepageData: HomepageData): InteriorShell {
  const locale = INTERIOR_LOCALES[code];
  const homepageLocale = homepageData.localizedContent[code];
  return {
    ui: locale.ui,
    navItems: locale.navItems,
    footer: locale.footer,
    desktopMenuSections: homepageLocale.desktopMenuSections,
    navExploreLabel: homepageLocale.navExploreLabel,
  };
}

export function buildLocalizedPageData<TLocale>(
  homepageData: HomepageData,
  buildLocale: (code: HomepageLocaleCode) => TLocale,
): LocalizedPageData<TLocale> {
  const localizedContent = Object.fromEntries(
    HOMEPAGE_LOCALE_CODES.map((code) => [code, buildLocale(code)]),
  ) as Record<HomepageLocaleCode, TLocale>;
  return {
    siteSettings: homepageData.siteSettings,
    languages: homepageData.siteSettings.languages,
    defaultLanguage: homepageData.defaultLanguage,
    defaultLocale: localizedContent[homepageData.defaultLanguage],
    localizedContent,
  };
}
```

- Produces (`src/lib/competitions/links.ts`): `buildCompetitionHref(entry: { track: string; slug: string }): string`. It has no imports, which breaks the would-be cycle `homepage/reader` ↔ `competitions/reader`.
- Produces (`src/lib/homepage/site-settings.ts`): `normalizeSiteSettings(raw: SiteSettings): SiteSettings`. This is the `defaultLanguage` fallback plus `languages` filter currently duplicated in `homepage/reader.ts:174-183` and `news/reader.ts:36-46`.
- Produces (`src/lib/pre-registration/reader.ts`): `getPreRegistrationPageData()`. It returns what `src/pages/pre-registration.astro` builds inline today.

- [ ] **Step 1: Capture the "before" build**

```bash
npm run build -- --outDir "$SCRATCH/before-task8"
```

(`$SCRATCH` = your scratchpad directory.)

- [ ] **Step 2: Write the failing architecture test**

```js
// tests/reader-architecture.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { resolve, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const libDir = resolve(projectRoot, "src/lib");
const readers = readdirSync(libDir)
  .map((dir) => join(libDir, dir, "reader.ts"))
  .filter((file) => existsSync(file));

test("only the shared shell assembles the interior chrome", () => {
  for (const file of readers) {
    const src = readFileSync(file, "utf8");
    assert.doesNotMatch(src, /navExploreLabel:\s*homepageLocale\.navExploreLabel/, `${file} rebuilds the shell by hand`);
    assert.doesNotMatch(src, /competitionsPage\.meta\.htmlLang/, `${file} borrows htmlLang from competitionsPage`);
  }
});

test("pre-registration route is thin", () => {
  const route = readFileSync(resolve(projectRoot, "src/pages/pre-registration.astro"), "utf8");
  assert.doesNotMatch(route, /Object\.fromEntries/);
  assert.match(route, /getPreRegistrationPageData/);
});

test("competition hrefs and site-settings normalization each have one implementation", () => {
  const home = readFileSync(resolve(libDir, "homepage/reader.ts"), "utf8");
  const news = readFileSync(resolve(libDir, "news/reader.ts"), "utf8");
  assert.doesNotMatch(home, /function buildCompetitionHref/);
  assert.doesNotMatch(news, /async function getSiteSettings/);
});
```

- [ ] **Step 3: Run and confirm failure**

Run: `node --test tests/reader-architecture.test.mjs`. Expected: FAIL, listing the readers that build the shell by hand.

- [ ] **Step 4: Refactor**

For each reader, the per-locale object becomes `{ meta, ...buildInteriorShell(code, homepageData), <page-specific keys> }`. Swap the `Object.fromEntries(HOMEPAGE_LOCALE_CODES.map(...))` plus the return block for `return buildLocalizedPageData(homepageData, (code) => ({ … }));`. Swap `locale.competitionsPage.meta.htmlLang` / `interior.competitionsPage.meta.htmlLang` for `getHtmlLang(code)`, **except** inside `getHtmlLang` itself. Keep each reader's exported function names and return types. `eligibility` and `event-application` gain a `languages` field, which no component reads, so that is harmless.

Memoize the homepage data in production builds only. In dev, Keystatic edits must show up without a restart.

```ts
// src/lib/homepage/reader.ts
let homepageDataPromise: Promise<HomepageData> | undefined;

export function getHomepageData(): Promise<HomepageData> {
  if (!import.meta.env.PROD) return loadHomepageData();
  homepageDataPromise ??= loadHomepageData();
  return homepageDataPromise;
}
```

Rename the existing `getHomepageData` body to `async function loadHomepageData()`. Callers must not mutate the returned object. Check with `grep -rn "getHomepageData()" src/lib` that every caller only reads it; they all spread into new objects today.

`src/lib/pre-registration/reader.ts`: move the body of `src/pages/pre-registration.astro`'s frontmatter here as `export async function getPreRegistrationPageData()`, using `buildLocalizedPageData`. The route becomes:

```astro
---
import LocalizationClient from "../components/i18n/LocalizationClient.astro";
import PreRegistrationPage from "../components/pre-registration/PreRegistrationPage.astro";
import Layout from "../layouts/Layout.astro";
import { getPreRegistrationPageData } from "../lib/pre-registration/reader";
import "../styles/interior-pages.css";

const { defaultLanguage, defaultLocale, localizedContent, siteSettings } =
  await getPreRegistrationPageData();
---
```

Keep the template part of the file unchanged.

- [ ] **Step 5: Verify identical output**

```bash
npm run build -- --outDir "$SCRATCH/after-task8"
diff -r "$SCRATCH/before-task8" "$SCRATCH/after-task8"
```

Expected: **no differences**. Hashed `_astro/*` filenames may differ only if bundled client code changed, which it should not in this task. Investigate any other diff before you continue.

- [ ] **Step 6: Full suite + commit**

Run: `node --test tests/reader-architecture.test.mjs && npm test`. Expected: all pass. Also time `npm run build` before and after, and mention the speedup from memoization in the commit body.

```bash
git add src/lib src/pages/pre-registration.astro tests/reader-architecture.test.mjs
git commit -m "refactor(readers): shared interior shell, memoized homepage data, thin pre-registration route — A-19, A-20, A-21, A-22"
```

---

### Task 9: Localized 404 page

Fixes A-23. Uses the shell from Task 8 and the locale-parity test from Task 4.

**Files:**
- Create: `src/pages/404.astro`
- Create: `src/components/not-found/NotFoundPage.astro`
- Modify: `src/content/interior-pages/locales/{en,br,cn}.json` (add `notFoundPage`)
- Modify: `src/lib/interior-pages/types.ts` (add `NotFoundPageContent`, extend `InteriorPageLocaleContent`, `InteriorPageKey`, `InteriorPageContentByKey`)
- Create: `tests/not-found-page.test.mjs`

**Interfaces:**
- Consumes: `getInteriorPageData("notFoundPage")` from `src/lib/interior-pages/reader.ts`.
- Produces: `NotFoundPageContent = { meta: InteriorPageMeta; eyebrow: string; title: string; body: string; homeLabel: string; homeHref: string }`.

- [ ] **Step 1: Write the failing test**

```js
// tests/not-found-page.test.mjs
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
let html = "";

before(() => {
  const outDir = mkdtempSync(resolve(tmpdir(), "not-found-"));
  const build = spawnSync("npm", ["run", "build", "--", "--outDir", outDir], { cwd: projectRoot, encoding: "utf8" });
  assert.equal(build.status, 0, `build failed:\n${build.stdout}\n${build.stderr}`);
  const file = resolve(outDir, "404.html");
  assert.ok(existsSync(file), "GitHub Pages serves /404.html — it must be emitted at the root");
  html = readFileSync(file, "utf8");
});

test("404 uses the shared interior shell", () => {
  assert.match(html, /class="site-footer"/);
  assert.match(html, /data-lang-option="BR"/);
});

test("404 copy is localized through the shared hooks", () => {
  assert.match(html, /data-i18n="page\.title"/);
  const content = JSON.parse(html.match(/<script id="localized-content"[^>]*>([\s\S]*?)<\/script>/)[1]);
  for (const code of ["EN", "BR", "CN"]) {
    assert.ok(content[code].page.title, `${code} 404 title`);
    assert.equal(content[code].page.homeHref, "/");
  }
});
```

- [ ] **Step 2: Run and confirm failure**

Run: `node --test tests/not-found-page.test.mjs`. Expected: FAIL, because `404.html` is not emitted.

- [ ] **Step 3: Add the content (all three locales, same keys)**

```json
"notFoundPage": {
  "meta": { "title": "Page not found | LATAM China Tech", "description": "The page you are looking for does not exist.", "htmlLang": "en" },
  "eyebrow": "404",
  "title": "Page not found",
  "body": "The page you are looking for has moved or no longer exists.",
  "homeLabel": "Back to home",
  "homeHref": "/"
}
```

BR (ASCII, per convention): title "Pagina nao encontrada", body "A pagina que voce procura foi movida ou nao existe mais.", homeLabel "Voltar ao inicio", meta.title "Pagina nao encontrada | LATAM China Tech", meta.description "A pagina que voce procura nao existe.". `htmlLang` = the BR file's existing `competitionsPage.meta.htmlLang`.
CN: title "页面未找到", body "您要查找的页面已移动或不存在。", homeLabel "返回首页", meta.title "页面未找到 | LATAM China Tech", meta.description "您要查找的页面不存在。". `htmlLang` = the CN file's existing value.

- [ ] **Step 4: Types, component, route**

In `types.ts`, add `NotFoundPageContent` (the shape above). Add `notFoundPage: NotFoundPageContent` to `InteriorPageLocaleContent` and `InteriorPageContentByKey`, and add `"notFoundPage"` to the `InteriorPageKey` union.

```astro
---
// src/components/not-found/NotFoundPage.astro
import InteriorFooter from "../site/InteriorFooter.astro";
import InteriorHeader from "../site/InteriorHeader.astro";

import type { HomepageLocaleCode, SiteSettings } from "../../lib/homepage/types";
import type { InteriorPageRouteLocale, NotFoundPageContent } from "../../lib/interior-pages/types";

interface Props {
  locale: InteriorPageRouteLocale<NotFoundPageContent>;
  siteSettings: SiteSettings;
  currentLanguage: HomepageLocaleCode;
}

const { locale, siteSettings, currentLanguage } = Astro.props;
const page = locale.page;
---

<div class="interior-page">
  <InteriorHeader
    navItems={locale.navItems}
    activeHref=""
    siteSettings={siteSettings}
    currentLanguage={currentLanguage}
    languageLabel={locale.ui.chooseLanguage}
    homeLabel={locale.ui.homeLabel}
    menuLabel={locale.ui.menu}
    desktopMenuSections={locale.desktopMenuSections}
    navExploreLabel={locale.navExploreLabel}
  />
  <main>
    <section class="page-header">
      <div class="interior-wrap page-header-inner">
        <div>
          <div class="page-eyebrow"><span data-i18n="page.eyebrow">{page.eyebrow}</span></div>
          <h1 class="page-title" data-i18n="page.title">{page.title}</h1>
        </div>
        <p class="page-subtitle" data-i18n="page.body">{page.body}</p>
        <a href={page.homeHref} class="site-btn site-btn--primary" data-i18n="page.homeLabel">{page.homeLabel}</a>
      </div>
    </section>
  </main>
  <InteriorFooter footer={locale.footer} ui={locale.ui} siteSettings={siteSettings} currentLanguage={currentLanguage} />
</div>
```

Check `InteriorHeader`'s props: if `activeHref` is required to be a string, `""` is fine. If no nav item should be highlighted and the prop is typed differently, pass whatever value highlights nothing.

```astro
---
// src/pages/404.astro
import LocalizationClient from "../components/i18n/LocalizationClient.astro";
import NotFoundPage from "../components/not-found/NotFoundPage.astro";
import Layout from "../layouts/Layout.astro";
import { getInteriorPageData } from "../lib/interior-pages/reader";
import "../styles/interior-pages.css";

const { defaultLanguage, defaultLocale, localizedContent, siteSettings } =
  await getInteriorPageData("notFoundPage");
---

<Layout
  title={defaultLocale.meta.title}
  description={defaultLocale.meta.description}
  htmlLang={defaultLocale.meta.htmlLang}
  bodyClass="interior-body"
>
  <NotFoundPage locale={defaultLocale} siteSettings={siteSettings} currentLanguage={defaultLanguage} />
  <LocalizationClient defaultLanguage={defaultLanguage} localizedContent={localizedContent} />
</Layout>
```

- [ ] **Step 5: Verify**

Run: `node --test tests/not-found-page.test.mjs tests/locale-content.test.mjs`. Expected: PASS.
Run `npm run build && npx astro preview`, then open `/definitely-missing/` (Astro preview serves `404.html`). Take EN and CN screenshots. If the button sits awkwardly inside `page-header-inner`, add a minimal rule in `src/styles/interior-pages.css` scoped to a new `.not-found-actions` wrapper. Do not restyle the shared classes.

- [ ] **Step 6: Commit**

```bash
git add src/pages/404.astro src/components/not-found src/content/interior-pages/locales src/lib/interior-pages/types.ts src/styles/interior-pages.css tests/not-found-page.test.mjs
git commit -m "feat(site): localized 404 page on the shared interior shell — A-23"
```

---

### Task 10: Repo hygiene, hermetic tests, checklist update

Fixes A-24, A-25, A-26, A-27.

**Files:**
- Delete: `src/components/Navigation.astro`, `src/components/Footer.astro`, `src/components/Hero.astro`
- Delete: `public/images/image1.png` … `image5.png`
- Untrack: `feedback/~$v4_site updates.pptx`, `.claude/scheduled_tasks.lock`
- Modify: `.gitignore`
- Modify: `tests/no-network-routes.test.mjs`, `tests/homepage-design.test.mjs`
- Modify: `CHECKLIST.md`
- **Do not touch:** `src/components/network/NetworkListingPage.astro` and `src/lib/network/*`. Network is *temporarily* unpublished (see the `src/lib/homepage/links.ts` header comment).

- [ ] **Step 1: Re-verify every deletion is unreferenced**

```bash
grep -rnE "components/(Navigation|Footer|Hero)\.astro|import (Navigation|Footer|Hero) " src tests
grep -rnE "image[1-5]\.png" src tests keystatic.config.ts mockup/*.htm* 2>/dev/null | grep -v "^mockup/" 
```

Expected: no output from either command. If anything matches, keep that file and note it in the report.

- [ ] **Step 2: Delete and untrack**

```bash
git rm src/components/Navigation.astro src/components/Footer.astro src/components/Hero.astro
git rm public/images/image1.png public/images/image2.png public/images/image3.png public/images/image4.png public/images/image5.png
git rm --cached "feedback/~\$v4_site updates.pptx" .claude/scheduled_tasks.lock
```

Append to `.gitignore`:

```gitignore

# Office lock files and local agent state
~$*
.claude/*.lock
```

- [ ] **Step 3: Make the dist-dependent tests hermetic**

`tests/no-network-routes.test.mjs`: add a `before` hook that builds into a temp dir, then point both tests at it:

```js
import { before } from "node:test";
import { mkdtempSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { resolve } from "node:path";

let outDir;
before(() => {
  outDir = mkdtempSync(resolve(tmpdir(), "no-network-"));
  const build = spawnSync("npm", ["run", "build", "--", "--outDir", outDir], { encoding: "utf8" });
  assert.equal(build.status, 0, `build failed:\n${build.stdout}\n${build.stderr}`);
});
```

Then replace both `allHtml("dist")` calls with `allHtml(outDir)`.

`tests/homepage-design.test.mjs`: its `buildSite()` writes to the shared `dist/`, and the browser tests serve `dist`. Make `buildSite()` build into a `mkdtempSync` dir once per file, cached in a module variable. Point `distIndexPath` and the two `python3 -m http.server … -d dist` spawns at that directory. Mirror how `tests/interior-pages.test.mjs:68` does it.

Prove hermeticity:

```bash
rm -rf dist && node --test tests/no-network-routes.test.mjs
```

Expected: PASS without a prior build.

- [ ] **Step 4: Full verification**

Run: `npm run build && npm test`. Expected: all pass.
Run: `git status --short`. Expected: only the intended deletions and edits.

- [ ] **Step 5: Update `CHECKLIST.md`**

For every checklist item whose status this branch changed (e.g. anything about forms, i18n, 404), update the mark and add a one-line note that references the finding ID. Leave all other items untouched.

- [ ] **Step 6: Commit**

```bash
git add -A .gitignore src/components public/images tests CHECKLIST.md
git commit -m "chore: remove dead components and assets, untrack lock files, hermetic dist tests — A-24, A-25, A-26, A-27"
```

---

### Task 11: Visual bugs approved from the design review (D-01 to D-05)

Fixes D-01, D-02, D-03, D-04, D-05 from the design review (`docs/audits/2026-10-11-design-review/index.html`, which has the evidence screenshots). The human approved these five on 2026-10-13. Do **not** touch D-06 to D-14: D-06 is kept as a record only, and the rest are still waiting on decisions. Task 8 changes the reader files, not these components, so this task can run before or after it.

**Files:**
- Modify: `src/components/static-pages/StaticPage.astro:36-39`, `src/components/news/NewsIndexPage.astro:35-38`, `src/components/advisory/AdvisoryDetailPage.astro:43-46`, `src/components/programs/ProgramDetailPage.astro:42-45` (D-01)
- Modify: `src/styles/interior-pages.css:2684-2701` (D-02)
- Modify: `src/components/competitions/CompetitionDetailPage.astro:48-50`, `src/components/events/EventDetailPage.astro:53-64`, `src/styles/interior-pages.css:1466-1472` (D-03)
- Modify: `src/components/advisory/AdvisoryDetailPage.astro:57`, `src/styles/interior-pages.css` (D-04)
- Modify: `src/components/programs/ProgramDetailPage.astro:32-55` (D-05; the same block as its D-01 edit)
- Modify: `tests/interior-pages.test.mjs:1395-1399` (the old placeholder assertion)
- Create: `tests/design-review-fixes.test.mjs`

**Interfaces:** none. These are markup and CSS changes only.

**D-03 (decision D5):** competition detail shows `locale.page.detailImage` in the wide hero slot. That slot exists because customer request #52 (`CHECKLIST.md`) asked for a "wide photo placeholder", so keep its size. The same photo stays in the text/photo feature card, which was another customer-feedback change (`tests/interior-pages.test.mjs:1519-1523`); do **not** remove it. Event detail hides the slot when there is no `detailImage`, matching program detail. None of the 25 seed events has a `detailImage` today, so every event detail page loses its empty dashed box.

**D-05 default (decision D6):** program detail switches to the same side-by-side header that advisory detail uses: eyebrow and title on the left, subtitle on the right. That makes both detail types match. Customer feedback already removed the under-title subtitle from competition detail (see `tests/interior-pages.test.mjs:1509-1513`), so the under-title pattern is not used anywhere else.

- [ ] **Step 1: Write the failing test**

```js
// tests/design-review-fixes.test.mjs
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const styles = readFileSync(resolve(projectRoot, "src/styles/interior-pages.css"), "utf8");
let outDir = "";
const page = (route) => readFileSync(resolve(outDir, route, "index.html"), "utf8");

before(() => {
  outDir = mkdtempSync(resolve(tmpdir(), "design-review-"));
  const build = spawnSync("npm", ["run", "build", "--", "--outDir", outDir], { cwd: projectRoot, encoding: "utf8" });
  assert.equal(build.status, 0, `build failed:\n${build.stdout}\n${build.stderr}`);
});
after(() => rmSync(outDir, { force: true, recursive: true }));

// D-01: data-i18n on the eyebrow wrapper makes LocalizationClient replace textContent, which deletes the dot.
test("D-01 eyebrow dot sits outside the localized text", () => {
  const routes = ["programs", "advisory", "news", "advisory/consulting", "programs/business-mission-china-q1"];
  for (const route of routes) {
    const html = page(route);
    assert.doesNotMatch(html, /class="page-eyebrow"[^>]*data-i18n=/, `${route}: data-i18n must not be on .page-eyebrow`);
    assert.match(html, /class="page-eyebrow"[^>]*>\s*<span class="dot"><\/span>\s*<span data-i18n="page\.(detailE|e)yebrow">/, `${route}: dot then localized span`);
  }
});

// D-02: the closed menu is translated off-screen; it must not be reachable by sideways scroll.
test("D-02 closed mobile menu is hidden until opened", () => {
  assert.match(styles, /\.site-mobile-menu\s*\{[^}]*transform:\s*translateX\(100%\);[^}]*visibility:\s*hidden;/s);
  assert.match(styles, /\.site-mobile-menu\.is-open\s*\{[^}]*visibility:\s*visible;/s);
});

// D-03: competitions show their photo in the wide hero slot; events without an image show no box.
test("D-03 detail pages never render an empty hero placeholder", () => {
  const comp = page("competitions/china-latam-fintech-cup");
  assert.match(comp, /class="competition-hero-image"[^>]*style="background-image:url\([^)]+\)"/, "competition hero shows the photo");
  assert.match(comp, /class="competition-feature-media"/, "feature-card photo stays");
  for (const route of ["competitions/china-latam-fintech-cup", "events/andean-infrastructure-construction-expo"]) {
    assert.doesNotMatch(page(route), /competition-hero-image-placeholder/, route);
  }
  assert.doesNotMatch(styles, /\.competition-hero-image-placeholder\s*\{/, "dead placeholder CSS removed");
});

// D-05: program detail uses the advisory split header, so the subtitle is no longer right-aligned under the title.
test("D-05 program detail header matches advisory detail", () => {
  const html = page("programs/business-mission-china-q1");
  assert.match(html, /class="page-header-inner page-header-inner--split"[\s\S]*?<h1 class="page-title program-detail-title"[\s\S]*?<\/div>\s*<p class="page-subtitle page-subtitle--wide page-subtitle--balanced" data-i18n="page\.detailSubtitle">/);
  assert.doesNotMatch(html, /program-detail-intro/);
});

// D-04: space between the advisory hero image and the body.
test("D-04 advisory hero image has a gap below it", () => {
  assert.match(page("advisory/consulting"), /<section class="interior-wrap advisory-detail-hero">\s*<div[^>]*class="news-article-hero-image"/);
  assert.match(styles, /\.advisory-detail-hero\s*\{[^}]*margin-bottom:\s*28px;/s);
});
```

The slugs above existed on 2026-10-13 (`ls dist/programs dist/competitions dist/events dist/advisory`). If one has been renamed, pick another. `advisory/consulting` must stay, because it is the advisory page that has a hero image.

- [ ] **Step 2: Run and confirm failure**

Run: `node --test tests/design-review-fixes.test.mjs`. Expected: all five tests FAIL.

- [ ] **Step 3: D-01, move `data-i18n` onto an inner span (4 files)**

Copy the pattern already used in `src/components/events/EventsPage.astro:38-41`. In `StaticPage.astro` and `NewsIndexPage.astro`:

```astro
<div class="page-eyebrow">
  <span class="dot"></span>
  <span data-i18n="page.eyebrow">{locale.page.eyebrow}</span>
</div>
```

In `AdvisoryDetailPage.astro`, the variable is `page.eyebrow`:

```astro
<div class="page-eyebrow">
  <span class="dot"></span>
  <span data-i18n="page.eyebrow">{page.eyebrow}</span>
</div>
```

In `ProgramDetailPage.astro`, the key is `page.detailEyebrow`:

```astro
<div class="page-eyebrow">
  <span class="dot"></span>
  <span data-i18n="page.detailEyebrow">{page.detailEyebrow}</span>
</div>
```

Then search for any other wrapper that has `data-i18n` and also contains child elements: `grep -rn 'data-i18n="[^"]*"[^>]*>\s*$' src/components`. Fix only eyebrows. List anything else in the report, but leave it unchanged.

- [ ] **Step 4: D-02, hide the closed menu**

In the `@media (max-width: 980px)` block at `interior-pages.css:2684`, add `visibility` so the slide-out animation still plays before the menu is hidden:

```css
  .site-mobile-menu {
    /* …existing declarations unchanged… */
    transform: translateX(100%);
    visibility: hidden;
    transition: transform 0.28s cubic-bezier(0.19, 1, 0.22, 1), visibility 0s linear 0.28s;
  }

  .site-mobile-menu.is-open {
    transform: translateX(0);
    visibility: visible;
    transition: transform 0.28s cubic-bezier(0.19, 1, 0.22, 1), visibility 0s;
  }
```

`visibility: hidden` also takes the closed menu's links out of the tab order, which is correct.

- [ ] **Step 5: D-03, show the competition photo; hide the empty event box**

In `CompetitionDetailPage.astro`, replace the placeholder block (lines 48-50) with:

```astro
    <div class="interior-wrap">
      <div
        class="competition-hero-image"
        role="img"
        aria-label={locale.page.featureImageAlt}
        data-i18n-aria-label="page.featureImageAlt"
        style={`background-image:url('${locale.page.detailImage}')`}
      ></div>
    </div>
```

In `interior-pages.css:1466-1472`, replace the `.competition-hero-image-placeholder { … }` rule with a photo rule that keeps the customer-approved size:

```css
.competition-hero-image {
  min-height: 320px;
  margin-bottom: 22px;
  overflow: hidden;
  border: 1px solid rgba(15, 23, 42, 0.08);
  border-radius: 24px;
  background-color: #dbeafe;
  background-position: center;
  background-size: cover;
}
```

In `EventDetailPage.astro`, change the ternary at lines 53-64 so the slot renders only when an image exists, matching `ProgramDetailPage.astro:57-66`:

```astro
    {page.detailImage && (
      <div class="interior-wrap">
        <div
          class="event-detail-hero-image"
          role="img"
          aria-label={page.name}
          style={`background-image:url('${page.detailImage}')`}
        ></div>
      </div>
    )}
```

Update the comment above `.event-detail-hero-image` in `events.css`, which still mentions the dashed placeholder. In `tests/interior-pages.test.mjs:1395-1399`, change the assertion on `.competition-hero-image-placeholder` so it checks `.competition-hero-image` with `min-height: 320px` and `border-radius: 24px`, and keep its message about the customer's wide photo slot. On event detail, check that the meta cards still have breathing room under the header now that the box is gone. If they don't, add `padding-top` on `.event-detail-meta-grid`'s shell to match program detail without an image.

- [ ] **Step 6: D-04, add a gap under the advisory hero**

`.static-page-shell` is shared with `/programs/` and `/advisory/`, so do not add padding to it. In `AdvisoryDetailPage.astro:57`, change `<section class="interior-wrap">` to `<section class="interior-wrap advisory-detail-hero">` and add this next to the other advisory/static-page rules in `interior-pages.css`:

```css
.advisory-detail-hero {
  margin-bottom: 28px;
}
```

28px matches `.program-detail-hero-image { margin-bottom: 28px }`. Pages without a hero image (`tech-transfer`) are unaffected.

- [ ] **Step 7: D-05, give program detail the advisory header**

In `ProgramDetailPage.astro`, replace the `<div class="program-detail-intro">…</div>` block (lines 41-53) with the advisory structure. The D-01 eyebrow fix from Step 3 is already included here:

```astro
        <div class="page-header-inner page-header-inner--split">
          <div>
            <div class="page-eyebrow">
              <span class="dot"></span>
              <span data-i18n="page.detailEyebrow">{page.detailEyebrow}</span>
            </div>
            <h1 class="page-title program-detail-title" data-i18n="page.name">{page.name}</h1>
          </div>
          <p class="page-subtitle page-subtitle--wide page-subtitle--balanced" data-i18n="page.detailSubtitle">
            {page.detailSubtitle}
          </p>
        </div>
```

Delete the now-unused `.program-detail-intro { … }` rule (`interior-pages.css:3603-3607`). Keep `.program-detail-header-inner` (it spaces the back link from the header) and `.program-detail-title`. Then compare `/programs/<slug>/` with `/advisory/consulting/` at 1440 px and 390 px: the headers should line up the same way. At 390 px, `.page-header-inner--split` already stacks (see the `@media (max-width: 980px)` rule that lists `.page-header-inner--split`), so check that the subtitle reads left-aligned there, as it does on advisory.

- [ ] **Step 8: Run tests and build**

Run: `node --test tests/design-review-fixes.test.mjs tests/interior-pages.test.mjs`, then `npm run build`. Expected: PASS, with 56 pages (or 57 if Task 9 has already landed).

- [ ] **Step 9: Screenshot check (AGENTS.md)**

Run `npx astro preview`, then capture the following and compare against the matching evidence shots in `docs/audits/2026-10-11-design-review/shots/` (`01*` to `05*`):
- D-01: `/programs/`, `/news/`, `/advisory/consulting/` at 1440 px, after switching to BR and back to EN. The dot must survive both switches.
- D-02: `/competitions/` and `/events/` at 390 px. Run `window.scrollTo(390, 0); window.scrollX` and expect `0`. Then open the menu and confirm it still slides in and out.
- D-03: one competition detail page (the photo is in the wide slot, and the feature card still has its photo) and one event detail page (no dashed box), at 1440 px and 390 px.
- D-04: `/advisory/consulting/` at 1440 px. There should be a visible gap between the image and the first paragraph.
- D-05: `/programs/business-mission-china-q1/` next to `/advisory/consulting/` at 1440 px and 390 px.

- [ ] **Step 10: Update CHECKLIST.md and commit**

Add a one-line note referencing D-01 to D-05 to any checklist item these fixes change.

```bash
git add src/components src/styles/interior-pages.css tests/design-review-fixes.test.mjs tests/interior-pages.test.mjs CHECKLIST.md
git commit -m "fix(ui): eyebrow dot, mobile menu overflow, competition hero photo, detail header spacing — D-01, D-02, D-03, D-04, D-05"
```

---

### Task 12: One shared listing card with per-page variants (D-10)

Fixes D-10. The human decided on 2026-10-13 that competition and event cards are different things, so their visual differences are intended. Both should still render from **one reusable component**, with each page customizing it. Today the competition card is inline markup in `CompetitionsPage.astro:236-299`, and the event card is a near-copy in `EventCard.astro` with renamed classes (`ccard-img`/`ccard-image`, `ccard-cat`/`ccard-category`, `ccard-desc`/`ccard-description`, `ccard-img-wm`/`ccard-watermark`, `ccard-img-grid`/`ccard-grid`) and its own CSS in `events.css`.

**This is a refactor. Pixels must not change.** The orange gradient border and black description stay on competitions; the grey border, `#666` description and hover lift stay on events. Do it after Task 11, because both tasks touch `interior-pages.css`.

**Files:**
- Create: `src/components/site/ListingCard.astro` (the shared card)
- Create: `src/components/competitions/CompetitionCard.astro` (maps a competition card to `ListingCard`)
- Modify: `src/components/events/EventCard.astro` (becomes a mapper onto `ListingCard`; keeps its current props so `EventsPage.astro:208` does not change)
- Modify: `src/components/competitions/CompetitionsPage.astro:236-299` (render `<CompetitionCard>`)
- Modify: `src/styles/events.css:232-520` (rename the event-only class selectors to the shared names, scoped under `.ccard--event`)
- Create: `tests/listing-card.test.mjs`

**Interfaces:**
- Produces `ListingCard.astro`. The props and slots are listed below; later work (for example a programs card) should reuse them.

```ts
interface Props {
  variant: "competition" | "event";          // adds .ccard--<variant>; all per-page styling hangs off this class
  modifiers?: Array<string | false | null | undefined>; // extra classes, e.g. "ccard--cool", "ccard--flagship"
  dataset: Record<string, string | number | boolean>;    // data-* attrs the page's filter script reads; `true` renders a bare attribute
  href: string;
  linkMode: "card" | "title";                // "card": image + body wrapped in <a class="ccard-link"> (events today); "title": only the h3 is a link (competitions today)
  status: { tone: string; label: string; i18nKey: string };
  corner: { kind: "prize" | "date"; text: string; i18nKey: string }; // top-right overlay: competitions show the prize, events show the date
  watermark: { text: string; i18nKey?: string };
  category: { text: string; i18nKey: string; iconMarkup?: string | null };
  title: { text: string; i18nKey: string; id?: string; linkAttrs?: Record<string, string> };
  description: { text: string; i18nKey: string };
  cta: { label: string; i18nKey: string };
}
// Slots: "meta" = footer left (competition deadline / event location),
//        "actions" = extra buttons rendered before the CTA (event booth button).
```

- [ ] **Step 1: Capture "before" screenshots (the pixel baseline)**

On the current code, run `npm run build && npx astro preview --port 4329`. Then save full-page screenshots of `/competitions/` and `/events/` at 1440×900 and 390×844 to `$TMPDIR/cards-before/` (use `agent-browser --session cards set viewport W H`, `open`, `screenshot --full`). Wait for the fonts to load (`agent-browser wait 800`) before each shot.

- [ ] **Step 2: Write the failing test**

```js
// tests/listing-card.test.mjs
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const src = (p) => readFileSync(resolve(projectRoot, p), "utf8");
let outDir = "";
const page = (route) => readFileSync(resolve(outDir, route, "index.html"), "utf8");
const cards = (html) => html.match(/<article class="ccard[\s\S]*?<\/article>/g) ?? [];

before(() => {
  outDir = mkdtempSync(resolve(tmpdir(), "listing-card-"));
  const build = spawnSync("npm", ["run", "build", "--", "--outDir", outDir], { cwd: projectRoot, encoding: "utf8" });
  assert.equal(build.status, 0, `build failed:\n${build.stdout}\n${build.stderr}`);
});
after(() => rmSync(outDir, { force: true, recursive: true }));

test("both listing pages render cards through ListingCard", () => {
  assert.match(src("src/components/competitions/CompetitionCard.astro"), /import ListingCard from "\.\.\/site\/ListingCard\.astro"/);
  assert.match(src("src/components/events/EventCard.astro"), /import ListingCard from "\.\.\/site\/ListingCard\.astro"/);
  assert.doesNotMatch(src("src/components/competitions/CompetitionsPage.astro"), /class="ccard-body"/, "no inline card markup left");
});

test("cards share one class vocabulary, with the variant as the only switch", () => {
  const comp = cards(page("competitions"));
  const ev = cards(page("events"));
  assert.ok(comp.length > 0 && ev.length > 0);
  for (const html of [...comp, ...ev]) {
    for (const cls of ["ccard-image", "ccard-grid", "ccard-watermark", "ccard-category", "ccard-name", "ccard-description", "ccard-footer", "ccard-apply"]) {
      assert.match(html, new RegExp(`class="[^"]*\\b${cls}\\b`), `missing .${cls}`);
    }
    assert.doesNotMatch(html, /\bccard-(img|img-grid|img-wm|cat|cat-icon|desc)\b/, "old event-only class names must be gone");
  }
  assert.ok(comp.every((c) => /class="ccard ccard--competition/.test(c)));
  assert.ok(ev.every((c) => /class="ccard ccard--event/.test(c)));
});

test("filter hooks and links survive the refactor", () => {
  const comp = cards(page("competitions"));
  assert.ok(comp.every((c) => /data-filter-item/.test(c) && /data-focuses="/.test(c) && /data-competition-name-link="/.test(c)));
  const ev = cards(page("events"));
  assert.ok(ev.every((c) => /data-event-card/.test(c) && /data-industry="/.test(c) && /class="ccard-link"/.test(c)));
  assert.doesNotMatch(src("src/styles/events.css"), /\.ccard-(img|img-grid|img-wm|cat|cat-icon|desc)\b/);
});
```

- [ ] **Step 3: Run and confirm failure**

Run: `node --test tests/listing-card.test.mjs`. Expected: FAIL, because `CompetitionCard.astro` does not exist.

- [ ] **Step 4: Write `ListingCard.astro`**

```astro
---
interface Props {
  variant: "competition" | "event";
  modifiers?: Array<string | false | null | undefined>;
  dataset: Record<string, string | number | boolean>;
  href: string;
  linkMode: "card" | "title";
  status: { tone: string; label: string; i18nKey: string };
  corner: { kind: "prize" | "date"; text: string; i18nKey: string };
  watermark: { text: string; i18nKey?: string };
  category: { text: string; i18nKey: string; iconMarkup?: string | null };
  title: { text: string; i18nKey: string; id?: string; linkAttrs?: Record<string, string> };
  description: { text: string; i18nKey: string };
  cta: { label: string; i18nKey: string };
}

const { variant, modifiers = [], dataset, href, linkMode, status, corner, watermark, category, title, description, cta } = Astro.props;
const dataAttrs = Object.fromEntries(Object.entries(dataset).map(([key, value]) => [`data-${key}`, value === true ? true : String(value)]));
const cornerClass = corner.kind === "prize" ? "ccard-prize" : "ccard-date-badge";
const Wrapper = linkMode === "card" ? "a" : "div";
const wrapperAttrs = linkMode === "card"
  ? { class: "ccard-link", href, "aria-labelledby": title.id }
  : { class: "ccard-main" };
---

<article class:list={["ccard", `ccard--${variant}`, ...modifiers]} {...dataAttrs}>
  <Wrapper {...wrapperAttrs}>
    <div class="ccard-image">
      <div class="ccard-grid"></div>
      <span class:list={["ccard-badge", `ccard-badge--${status.tone}`]}>
        <span data-i18n={status.i18nKey}>{status.label}</span>
      </span>
      <div class={cornerClass} data-i18n={corner.i18nKey}>{corner.text}</div>
      <div class="ccard-watermark" data-i18n={watermark.i18nKey}>{watermark.text}</div>
    </div>

    <div class="ccard-body">
      <div class="ccard-category">
        {category.iconMarkup && <span class="ccard-category-icon" aria-hidden="true" set:html={category.iconMarkup}></span>}
        <span data-i18n={category.i18nKey}>{category.text}</span>
      </div>
      {linkMode === "title" ? (
        <h3 class="ccard-name" id={title.id}>
          <a href={href} class="competition-name-link" data-i18n={title.i18nKey} {...title.linkAttrs}>{title.text}</a>
        </h3>
      ) : (
        <h3 class="ccard-name" id={title.id} data-i18n={title.i18nKey}>{title.text}</h3>
      )}
      <p class="ccard-description" data-i18n={description.i18nKey}>{description.text}</p>
    </div>
  </Wrapper>

  <div class="ccard-footer">
    <slot name="meta" />
    <div class="ccard-footer-btns">
      <slot name="actions" />
      <a href={href} class="ccard-apply"><span data-i18n={cta.i18nKey}>{cta.label}</span></a>
    </div>
  </div>
</article>
```

Notes:
- `data-i18n={undefined}` renders no attribute. Today the event watermark is not localized, so pass no `i18nKey` for it.
- The competition footer has no `.ccard-footer-btns` wrapper today. Add `.ccard--competition .ccard-footer-btns { display: contents; }` to `interior-pages.css` so its layout is unchanged.
- `.ccard-main` is a new layout-neutral wrapper. Add `.ccard-main { display: flex; flex: 1; flex-direction: column; }`, which mirrors `.ccard-link`. Without it the competition footer can move, so check the screenshots in Step 8.

- [ ] **Step 5: Write the two page mappers**

`src/components/competitions/CompetitionCard.astro`:

```astro
---
import ListingCard from "../site/ListingCard.astro";
import { getCardFocusIcon } from "../../lib/shared/filter-icons";
import type { CompetitionListCard } from "../../lib/competitions/types";

interface Props { card: CompetitionListCard; tabIndex: number; cardIndex: number }
const { card, tabIndex, cardIndex } = Astro.props;
const base = `page.tabs.${tabIndex}.cards.${cardIndex}`;
---

<ListingCard
  variant="competition"
  modifiers={[`ccard--${card.accent}`]}
  dataset={{ "filter-item": true, status: card.statusTone, focuses: card.focusKeys.join(" "), "sort-date": card.sortDate, "display-order": card.displayOrder }}
  href={card.href}
  linkMode="title"
  status={{ tone: card.statusTone, label: card.status, i18nKey: `${base}.status` }}
  corner={{ kind: "prize", text: card.prize, i18nKey: `${base}.prize` }}
  watermark={{ text: card.watermark, i18nKey: `${base}.watermark` }}
  category={{ text: card.category, i18nKey: `${base}.category`, iconMarkup: getCardFocusIcon(card.focusKeys) }}
  title={{ text: card.name, i18nKey: `${base}.name`, linkAttrs: { "data-competition-name-link": card.slug } }}
  description={{ text: card.description, i18nKey: `${base}.description` }}
  cta={{ label: card.ctaLabel, i18nKey: `${base}.ctaLabel` }}
>
  <div class="ccard-deadline" slot="meta">
    <span data-i18n={`${base}.deadlinePrefix`}>{card.deadlinePrefix}</span>{" "}
    <strong data-i18n={`${base}.deadlineValue`}>{card.deadlineValue}</strong>
  </div>
</ListingCard>
```

In `CompetitionsPage.astro`, replace the whole `<article class:list={["ccard", …]}> … </article>` block inside `tab.cards.map` with `<CompetitionCard card={card} tabIndex={tabIndex} cardIndex={cardIndex} />`, and add the import. `card.accent` is `"warm" | "cool"`. `ccard--warm` has no CSS rule today, and that's fine.

`src/components/events/EventCard.astro`: keep the existing `Props` and `i18nBase`. Replace the markup with:

```astro
<ListingCard
  variant="event"
  modifiers={[card.flagship && "ccard--flagship"]}
  dataset={{ "event-card": true, status: card.status, region: card.region, country: card.country, location: card.location, industry: card.industry, "start-date": card.startDate, order: card.order }}
  href={card.href}
  linkMode="card"
  status={{ tone: card.status, label: card.statusLabel, i18nKey: `${i18nBase}.statusLabel` }}
  corner={{ kind: "date", text: card.dateLabel, i18nKey: `${i18nBase}.dateLabel` }}
  watermark={{ text: card.code }}
  category={{ text: card.categoryLabel, i18nKey: `${i18nBase}.categoryLabel`, iconMarkup: industryIcon }}
  title={{ text: card.name, i18nKey: `${i18nBase}.name`, id: `event-${card.slug}` }}
  description={{ text: card.description, i18nKey: `${i18nBase}.description` }}
  cta={{ label: card.ctaLabel, i18nKey: `${i18nBase}.ctaLabel` }}
>
  <div class="ccard-location" slot="meta">
    <!-- keep the existing 10×10 pin <svg> exactly as it is today -->
    <span data-i18n={`${i18nBase}.location`}>{card.location}</span>
  </div>
  {card.booth && (
    <a class="ccard-booth" href={card.boothHref} data-contact-trigger slot="actions">
      <span data-i18n={`${i18nBase}.boothCtaLabel`}>{card.boothCtaLabel}</span>
    </a>
  )}
</ListingCard>
```

Copy the pin `<svg>…</svg>` from the current `EventCard.astro` verbatim in place of the comment.

- [ ] **Step 6: Point events.css at the shared class names**

In `src/styles/events.css`, rename these selectors (and the ones inside the `@media` block near line 511):

| Old | New |
|-----|-----|
| `.ccard--event .ccard-img` | `.ccard--event .ccard-image` |
| `.ccard-img-grid` | `.ccard--event .ccard-grid` |
| `.ccard-img-wm` | `.ccard--event .ccard-watermark` |
| `.ccard-cat` | `.ccard--event .ccard-category` |
| `.ccard-cat-icon` (and `… svg`) | `.ccard--event .ccard-category-icon` (and `… svg`) |
| `.ccard--event .ccard-desc` | `.ccard--event .ccard-description` |

Event cards now also pick up the base competition rules for `.ccard-image` (`height: 260px`, gradient), `.ccard-grid`, both `.ccard-watermark` rules (`interior-pages.css:955` and `:1184`), `.ccard-category`, `.ccard-category-icon` and `.ccard-description`. Wherever a base property is not overridden in the event rule, add an explicit override in the `.ccard--event` rule, so the event card renders exactly as before. The Step 8 diff finds any leak.

- [ ] **Step 7: Run tests**

Run: `node --test tests/listing-card.test.mjs tests/events-list.test.mjs tests/events-filters.test.mjs tests/interior-pages.test.mjs`. Expected: PASS. The browser tests at `interior-pages.test.mjs:1873-1925` exercise the competition filters through `[data-filter-item]` and `[data-competition-name-link]`, so they must stay green.

- [ ] **Step 8: Pixel diff against the baseline**

Capture the same four screenshots into `$TMPDIR/cards-after/`, then run:

```bash
python3 - "$TMPDIR/cards-before" "$TMPDIR/cards-after" <<'EOF'
import sys, pathlib
from PIL import Image, ImageChops
a, b = map(pathlib.Path, sys.argv[1:])
for f in sorted(a.glob("*.png")):
    x, y = Image.open(f).convert("RGB"), Image.open(b / f.name).convert("RGB")
    box = ImageChops.difference(x, y).getbbox() if x.size == y.size else "size differs"
    print(f.name, "identical" if box is None else f"DIFF {box}")
EOF
```

Expected: all four `identical`. If a page differs, crop the diff box from both images and look at it. The cause is almost always a base rule leaking into event cards (Step 6) or the competition footer wrapper (Step 4). Fix it and re-diff. Do not accept a diff as "close enough".

- [ ] **Step 9: Commit**

```bash
git add src/components/site/ListingCard.astro src/components/competitions src/components/events/EventCard.astro src/styles tests/listing-card.test.mjs
git commit -m "refactor(ui): one shared ListingCard with competition and event variants — D-10"
```

---

### Task 13: Tab accent colour as a customizable variable (D-07)

Fixes D-07. The human decided on 2026-10-13 to **keep** the orange (Startup) and blue (Corporate) active tab on Competitions, and asked that the colour be easy to customize later. Today the colours are hard-coded in four separate rules. This task moves them into two CSS custom properties, so a page or track can change colour by setting one variable. **Pixels must not change:** Competitions stays orange/blue, while Events (`EventsPage.astro:168`, no `tab--*` class) and Programs (`tab--market-entry`, `tab--business-mission`) stay black (decision D7).

**Files:**
- Modify: `src/styles/interior-pages.css:822-876` (`.tab` … `.tab--corporate.is-active .tab-count`)
- Create: `tests/tab-accent.test.mjs`

**Interfaces:**
- Produces two CSS custom properties, set on `.tab`: `--tab-accent` (underline and count-bubble colour, default `#111`) and `--tab-active-text` (active label colour, default `#000`). To recolour a tab later, set them on that tab's class, or on any ancestor that is a page wrapper, e.g. `.events-page .tab { --tab-accent: …; }`.

- [ ] **Step 1: Write the failing test**

```js
// tests/tab-accent.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const css = readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), "..", "src/styles/interior-pages.css"), "utf8");

test("tab colours come from variables with black defaults", () => {
  assert.match(css, /\.tab\s*\{[^}]*--tab-accent:\s*#111;[^}]*--tab-active-text:\s*#000;/s);
  assert.match(css, /\.tab\.is-active\s*\{[^}]*border-bottom-color:\s*var\(--tab-accent\);[^}]*color:\s*var\(--tab-active-text\);/s);
  assert.match(css, /\.tab\.is-active \.tab-count\s*\{[^}]*background:\s*var\(--tab-accent\);/s);
});

test("Competitions tracks only set variables", () => {
  assert.match(css, /\.tab--startup\s*\{[^}]*--tab-accent:\s*var\(--site-red\);[^}]*--tab-active-text:\s*var\(--site-red\);/s);
  assert.match(css, /\.tab--corporate\s*\{[^}]*--tab-accent:\s*var\(--site-blue\);[^}]*--tab-active-text:\s*var\(--site-blue\);/s);
  assert.doesNotMatch(css, /\.tab--(startup|corporate)\.is-active/, "no per-track colour rules left");
});
```

- [ ] **Step 2: Run and confirm failure**

Run: `node --test tests/tab-accent.test.mjs`. Expected: FAIL.

- [ ] **Step 3: Replace the hard-coded rules**

In `.tab { … }`, after `color: #000;`, add these two lines (the base `color: #000` stays, for inactive tabs):

```css
  --tab-accent: #111;
  --tab-active-text: #000;
```

Replace `.tab.is-active`, `.tab--startup.is-active`, `.tab--corporate.is-active`, `.tab.is-active .tab-count`, `.tab--startup.is-active .tab-count` and `.tab--corporate.is-active .tab-count` with:

```css
.tab.is-active {
  border-bottom-color: var(--tab-accent);
  color: var(--tab-active-text);
}

/* Track accents (D-07). To recolour a tab, set these two variables; nothing else. */
.tab--startup {
  --tab-accent: var(--site-red);
  --tab-active-text: var(--site-red);
}

.tab--corporate {
  --tab-accent: var(--site-blue);
  --tab-active-text: var(--site-blue);
}
```

and, in place of the three `.tab-count` rules:

```css
.tab.is-active .tab-count {
  background: var(--tab-accent);
  color: #fff;
}
```

Leave the `.tab-count` base rule (`rgba(0, 0, 0, 0.07)`) unchanged.

- [ ] **Step 4: Run tests and confirm pixels are unchanged**

Run: `node --test tests/tab-accent.test.mjs tests/interior-pages.test.mjs tests/events-list.test.mjs` and expect PASS. Then capture the tab bar of `/competitions/` (Startup active, then click Corporate), `/events/` and `/programs/` at 1440×900, before and after. Save the before shots to `$TMPDIR/tabs-before/` and the after shots to `$TMPDIR/tabs-after/`, then compare:

```bash
python3 - "$TMPDIR/tabs-before" "$TMPDIR/tabs-after" <<'EOF'
import sys, pathlib
from PIL import Image, ImageChops
a, b = map(pathlib.Path, sys.argv[1:])
for f in sorted(a.glob("*.png")):
    x, y = Image.open(f).convert("RGB"), Image.open(b / f.name).convert("RGB")
    box = ImageChops.difference(x, y).getbbox() if x.size == y.size else "size differs"
    print(f.name, "identical" if box is None else f"DIFF {box}")
EOF
```

Expected: every file `identical`.

- [ ] **Step 5: Commit**

```bash
git add src/styles/interior-pages.css tests/tab-accent.test.mjs
git commit -m "refactor(ui): tab accent colours as CSS variables, keep competitions orange/blue — D-07"
```

---

### Task 14: One status colour palette, shared by listings, details and events (D-08)

Fixes D-08. The human decided on 2026-10-13 to keep the detail-page palette, the most complete set: green Open `#0f9f58`, amber Future `#d97706`, grey Closed `#64748b` (`interior-pages.css:1541-1551`). Every status indicator reuses it. Events map onto it (`open` → open, `upcoming` → future, `past` → closed). Today the colours are:

| Where | Open | Future / Upcoming | Closed / Past |
|-------|------|-------------------|---------------|
| Listing card badge (`.ccard-badge--*`, `interior-pages.css:1216-1229`; events `events.css:304-310`) | brand orange | blue `rgba(0,21,255,.85)` | black 35% / 50% |
| Detail meta value (`.competition-meta-value--*`, `interior-pages.css:1541-1551`; events `events.css:535-541`) | green | amber (events: **blue** `#0015ff`) | grey |
| Programs card dot (`.pcard-status-dot--*`, `interior-pages.css:3555-3565`) | brand orange | blue | muted |
| Status filter icons (`src/lib/shared/filter-icons.ts:5-16`) | `#22c55e` | `#f59e0b` | `#94a3b8` |

The homepage is out of scope; it has its own components.

**Files:**
- Modify: `src/styles/interior-pages.css` (tokens on `.interior-page` at line 49; rules at 1216-1229, 1541-1551, 3555-3565)
- Modify: `src/styles/events.css:303-310, 533-541`
- Modify: `src/lib/shared/filter-icons.ts:5-16`
- Create: `tests/status-palette.test.mjs`

**Interfaces:**
- Produces three CSS custom properties on `.interior-page`: `--status-open`, `--status-future`, `--status-closed`. All status colours must come from these from now on.

- [ ] **Step 1: Write the failing test**

```js
// tests/status-palette.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(resolve(root, p), "utf8");
const interior = read("src/styles/interior-pages.css");
const events = read("src/styles/events.css");
const icons = read("src/lib/shared/filter-icons.ts");
const rule = (css, selector) => {
  const m = css.match(new RegExp(`(^|\\n)${selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*\\{([^}]*)\\}`));
  assert.ok(m, `missing rule ${selector}`);
  return m[2];
};

test("palette tokens are defined once, on .interior-page", () => {
  const block = rule(interior, ".interior-page");
  assert.match(block, /--status-open:\s*#0f9f58;/);
  assert.match(block, /--status-future:\s*#d97706;/);
  assert.match(block, /--status-closed:\s*#64748b;/);
});

test("every status rule uses the tokens", () => {
  const cases = [
    [interior, ".ccard-badge--open", /background:\s*var\(--status-open\)/],
    [interior, ".ccard-badge--future", /background:\s*var\(--status-future\)/],
    [interior, ".ccard-badge--closed", /background:\s*var\(--status-closed\)/],
    [interior, ".competition-meta-value--open", /color:\s*var\(--status-open\)/],
    [interior, ".competition-meta-value--future", /color:\s*var\(--status-future\)/],
    [interior, ".competition-meta-value--closed", /color:\s*var\(--status-closed\)/],
    [interior, ".pcard-status-dot--open", /background:\s*var\(--status-open\)/],
    [interior, ".pcard-status-dot--future", /background:\s*var\(--status-future\)/],
    [interior, ".pcard-status-dot--closed", /background:\s*var\(--status-closed\)/],
    [events, ".ccard-badge--upcoming", /background:\s*var\(--status-future\)/],
    [events, ".ccard-badge--past", /background:\s*var\(--status-closed\)/],
    [events, ".event-detail-meta-grid .competition-meta-value--upcoming", /color:\s*var\(--status-future\)/],
    [events, ".event-detail-meta-grid .competition-meta-value--past", /color:\s*var\(--status-closed\)/],
  ];
  for (const [css, selector, expected] of cases) assert.match(rule(css, selector), expected, selector);
});

test("status filter icons use the same hex values", () => {
  const statusBlock = icons.slice(0, icons.indexOf("past:") + 400);
  assert.doesNotMatch(statusBlock, /#22c55e|#f59e0b|#94a3b8/);
  assert.match(statusBlock, /#0f9f58/);
  assert.match(statusBlock, /#d97706/);
  assert.match(statusBlock, /#64748b/);
});
```

- [ ] **Step 2: Run and confirm failure**

Run: `node --test tests/status-palette.test.mjs`. Expected: FAIL.

- [ ] **Step 3: Add the tokens and point every rule at them**

In `.interior-page { … }` (`interior-pages.css:49`), after `--site-lilac`, add:

```css
  /* Status palette (D-08). Every status badge, dot and label uses these. */
  --status-open: #0f9f58;
  --status-future: #d97706;
  --status-closed: #64748b;
```

Then change only the colour declaration in each rule; leave the `::before` icons and the white text alone:
- `.ccard-badge--open`: `background: var(--status-open);`. `--future`: `background: var(--status-future);`. `--closed`: `background: var(--status-closed);`
- `.competition-meta-value--open|future|closed`: `color: var(--status-open|future|closed);`
- `.pcard-status-dot--open|future|closed`: `background: var(--status-open|future|closed);`
- `events.css`: `.ccard-badge--upcoming { background: var(--status-future); }`, `.ccard-badge--past { background: var(--status-closed); }`, `.event-detail-meta-grid .competition-meta-value--upcoming { color: var(--status-future); }`, `… --past { color: var(--status-closed); }`. Update the two comments above them to say the colours come from the shared palette.

In `src/lib/shared/filter-icons.ts`, replace `#22c55e` with `#0f9f58`, `#f59e0b` with `#d97706`, and `#94a3b8` with `#64748b`, **only in the five status entries** (`open`, `future`, `closed`, `upcoming`, `past`). The focus icons further down also use `#f59e0b` (mobility, …); leave those. Add a comment: `// Status colours mirror --status-* in interior-pages.css (D-08).`

- [ ] **Step 4: Check contrast**

The badges keep white text at 11px, 700 weight and uppercase, which WCAG does not count as large text, so AA needs 4.5:1. White on `#64748b` (Closed) is 4.76:1 and passes. White on `#0f9f58` (Open) is 3.43:1 and white on `#d97706` (Future) is 3.19:1; both fail. The detail pages are not affected, because there the colours are text on white. Do **not** change the palette on your own: the human chose these values. In the report, list the two failing badges, together with darker values of the same hue that pass (`#047857`, 5.48:1, and `#b45309`, 5.02:1), so the human can decide.

- [ ] **Step 5: Run tests and look at it**

Run: `node --test tests/status-palette.test.mjs tests/interior-pages.test.mjs tests/events-list.test.mjs`. Expected: PASS. Then take screenshots at 1440 px of `/competitions/` (Open, Future and Closed cards all visible: use the status filter if needed), `/events/`, `/programs/`, one competition detail page and one event detail page. The same status should be the same colour everywhere.

- [ ] **Step 6: Commit**

```bash
git add src/styles/interior-pages.css src/styles/events.css src/lib/shared/filter-icons.ts tests/status-palette.test.mjs
git commit -m "fix(ui): one status palette for listing badges, detail labels, program dots and filters — D-08"
```

---

### Task 15: One industry filter on Competitions and Events (D-09)

Fixes D-09. The human agreed on 2026-10-13 to:
- **Label:** use "Industry", with "All Industries", on both pages.
- **Pill names:** use "Food & AgriTech" and "Media & Community" on both pages.
- **Pill size:** use the 14px `.filter-pill` everywhere. This retires `.industry-pill`.
- **Mobile:** put the industry filters on their own row on Competitions, as Events already does.

Run this **after Task 4**, which adds explicit `value`s to `competitionsPage.focusFilters`. Both tasks edit the same locale arrays.

Out of scope: Events allows several industries at once, while Competitions allows one. That behaviour difference stays. Do not touch the filter scripts.

**Files:**
- Modify: `src/content/interior-pages/locales/{en,br,cn}.json` (`competitionsPage.focusLabel`, `eventsPage.industryFilters`)
- Modify: `src/components/competitions/CompetitionsPage.astro:46-100` (split the filter bar)
- Modify: `src/components/events/EventsPage.astro:141-156` (`.industry-pill` → `.filter-pill`)
- Modify: `src/styles/events.css:37-39, 139-187` (move `.filters-bar--industry` to `interior-pages.css`, delete `.industry-pill` rules)
- Modify: `src/styles/interior-pages.css` (add `.filters-bar--industry`)
- Create: `tests/industry-filter.test.mjs`

**Interfaces:**
- Consumes: `competitionsPage.focusFilters[i].value` from Task 4.
- Keeps unchanged: the `data-focus-filter` / `data-industry-filter` attribute names and values that the page scripts read.

- [ ] **Step 1: Write the failing test**

```js
// tests/industry-filter.test.mjs
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const locale = (code) => JSON.parse(readFileSync(resolve(root, `src/content/interior-pages/locales/${code}.json`), "utf8"));
let outDir = "";
const page = (route) => readFileSync(resolve(outDir, route, "index.html"), "utf8");

before(() => {
  outDir = mkdtempSync(resolve(tmpdir(), "industry-filter-"));
  const build = spawnSync("npm", ["run", "build", "--", "--outDir", outDir], { cwd: root, encoding: "utf8" });
  assert.equal(build.status, 0, `build failed:\n${build.stdout}\n${build.stderr}`);
});
after(() => rmSync(outDir, { force: true, recursive: true }));

test("both pages use the same industry labels in every locale", () => {
  for (const code of ["en", "br", "cn"]) {
    const l = locale(code);
    assert.equal(l.competitionsPage.focusLabel, l.eventsPage.industryLabel, `${code} group label`);
    const comp = Object.fromEntries(l.competitionsPage.focusFilters.map((f) => [f.value, f.label]));
    for (const f of l.eventsPage.industryFilters) {
      assert.equal(f.label, comp[f.value], `${code} ${f.value}`);
    }
  }
  assert.equal(locale("en").competitionsPage.focusLabel, "Industry");
});

test("events industry pills are standard filter pills", () => {
  const html = page("events");
  assert.doesNotMatch(html, /industry-pill|class="isvg"/);
  assert.match(html, /class="filter-pill[^"]*"[^>]*data-industry-filter="ai"/);
  assert.doesNotMatch(readFileSync(resolve(root, "src/styles/events.css"), "utf8"), /\.industry-pill/);
});

test("competitions puts industry filters on their own row", () => {
  const html = page("competitions");
  assert.match(html, /class="filters-bar filters-bar--industry"[^>]*>\s*<span class="filter-group-label" data-i18n="page\.focusLabel">/);
  assert.doesNotMatch(html, /class="filter-separator"/);
});
```

- [ ] **Step 2: Run and confirm failure**

Run: `node --test tests/industry-filter.test.mjs`. Expected: FAIL.

- [ ] **Step 3: Align the locale strings**

The Competitions list is the reference. In each locale, set `competitionsPage.focusLabel` to the Events label: EN `"Industry"`, BR `"Setor"`, CN `"行业"`. Then make each `eventsPage.industryFilters[i].label` equal the Competitions label with the same `value`. In practice:

| value | EN | BR | CN |
|-------|----|----|----|
| `all` | All Industries | Todos os setores | 全部行业 |
| `food-and-agritech` | Food & AgriTech | (already) | (already) |
| `media-and-community` | Media & Community | Midia e Comunidade | 媒体与社区 |

Do not add `marketplaces` to Events. Its industry list is driven by the events data, so the test only compares the values Events has.

- [ ] **Step 4: Swap `.industry-pill` for `.filter-pill` on Events**

In `EventsPage.astro`, change the button class to `class:list={["filter-pill", filter.value === "all" && "is-active"]}` and the icon span to `<span class="filter-pill-icon" aria-hidden="true" set:html={…}></span>`. Keep `data-industry-filter` and `data-val`. In `events.css`, delete every `.industry-pill` rule (lines 139-187). The shared `.filter-pill` / `.filter-pill-icon` rules in `interior-pages.css:759-800` take over, including the 13px mobile size at `:2809`.

- [ ] **Step 5: Split the Competitions filter bar**

In `CompetitionsPage.astro`:
1. Delete `<span class="filter-separator" aria-hidden="true"></span>`.
2. Close the first `.filters-bar` after the status pills.
3. Wrap the `focusLabel` span and the focus pills in `<div class="filters-bar filters-bar--industry" role="group" aria-label={page.focusLabel} data-i18n-aria-label="page.focusLabel">…</div>`.

Move `.filters-bar--industry { padding-top: 0; }` from `events.css:37-39` into `interior-pages.css`, right after `.filters-bar`. On desktop, Competitions now shows status and industry on two rows, the same as Events. Because this is a visible change, show it in the screenshots. `.filter-separator` CSS can stay; other pages may still use it (`grep -rn filter-separator src/components`). Delete it only if nothing references it.

- [ ] **Step 6: Run tests, then check filters in the browser**

Run: `node --test tests/industry-filter.test.mjs tests/interior-pages.test.mjs tests/events-list.test.mjs tests/events-filters.test.mjs`. Expected: PASS. The browser tests at `interior-pages.test.mjs:1800-1930` click `[data-focus-filter='fintech']` and measure `.filter-pill`, so they cover the Competitions scripts.

Take screenshots of `/competitions/` and `/events/` at 1440×900 and 390×844, in EN and BR. Then:
- At 390 px on Competitions, scroll the industry row sideways and confirm every pill is reachable.
- On Events, click two industries and confirm that multi-select still works.

- [ ] **Step 7: Commit**

```bash
git add src/content/interior-pages/locales src/components/competitions/CompetitionsPage.astro src/components/events/EventsPage.astro src/styles tests/industry-filter.test.mjs
git commit -m "fix(ui): one industry filter vocabulary and pill style on competitions and events — D-09"
```

---

### Task 16: Detail-page headers: optional category label, Status box last (D-11)

Fixes D-11, within limits set by earlier customer feedback. The human decided on 2026-10-13 that **earlier customer feedback wins** where it conflicts (`CHECKLIST.md`):
- **Competition detail:** keeps **no** category label (#49 "Remove eyebrow").
- **Competition detail:** keeps Status as the **last** info box (Competitions row: "Total Award / Timeline / Focus / Status").
- **News article:** keeps its back link reading "Back" (#45), and its header is unchanged.

What this task does change:
1. **Optional category label.** On event, program and advisory detail, the dotted category label is **optional**. If the value is empty, render nothing: no dot, no empty div, no gap.
2. **Status last everywhere.** Event detail moves its Status box from first to last (Dates, Location, Industry, Status). Program detail already ends with Status.

Run this **after Task 11**, which rewrites these same eyebrow blocks (D-01) and the program header (D-05).

**Files:**
- Modify: `src/components/events/EventDetailPage.astro` (eyebrow block, around 43-46; meta grid, around 69-104)
- Modify: `src/components/programs/ProgramDetailPage.astro` (eyebrow inside the split header written by Task 11)
- Modify: `src/components/advisory/AdvisoryDetailPage.astro` (eyebrow block, around 43-46)
- Create: `tests/detail-headers.test.mjs`

**Interfaces:** none.

- [ ] **Step 1: Write the failing test**

```js
// tests/detail-headers.test.mjs
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const src = (p) => readFileSync(resolve(root, p), "utf8");
let outDir = "";
const page = (route) => readFileSync(resolve(outDir, route, "index.html"), "utf8");

before(() => {
  outDir = mkdtempSync(resolve(tmpdir(), "detail-headers-"));
  const build = spawnSync("npm", ["run", "build", "--", "--outDir", outDir], { cwd: root, encoding: "utf8" });
  assert.equal(build.status, 0, `build failed:\n${build.stdout}\n${build.stderr}`);
});
after(() => rmSync(outDir, { force: true, recursive: true }));

test("category label renders only when the value exists", () => {
  assert.match(src("src/components/events/EventDetailPage.astro"), /\{page\.categoryLabel && \(/);
  assert.match(src("src/components/programs/ProgramDetailPage.astro"), /\{page\.detailEyebrow && \(/);
  assert.match(src("src/components/advisory/AdvisoryDetailPage.astro"), /\{page\.eyebrow && \(/);
  // Populated today, so the label must still render:
  assert.match(page("events/andean-infrastructure-construction-expo"), /class="page-eyebrow"/);
  assert.match(page("advisory/consulting"), /class="page-eyebrow"/);
});

test("customer-feedback exceptions are untouched", () => {
  const comp = page("competitions/china-latam-fintech-cup");
  assert.doesNotMatch(comp.slice(0, comp.indexOf("</h1>")), /class="page-eyebrow"/, "#49: no eyebrow on competition detail");
  assert.match(comp, /detailPage\.totalAwardLabel[\s\S]*detailPage\.deadlineLabel[\s\S]*detailPage\.focusLabel[\s\S]*detailPage\.statusLabel/, "#30: Status last");
});

test("event detail puts Status last", () => {
  assert.match(
    page("events/andean-infrastructure-construction-expo"),
    /data-i18n="detail\.datesLabel"[\s\S]*data-i18n="detail\.locationLabel"[\s\S]*data-i18n="detail\.industryLabel"[\s\S]*data-i18n="detail\.statusLabel"/,
  );
});
```

- [ ] **Step 2: Run and confirm failure**

Run: `node --test tests/detail-headers.test.mjs`. Expected: the first and third tests FAIL, and the second PASSES. The second test is a guard, so if it fails, stop and report.

- [ ] **Step 3: Make the label conditional**

In each of the three files, wrap the eyebrow block (already in its Task 11 form) in a conditional. For example, in `EventDetailPage.astro`:

```astro
            {page.categoryLabel && (
              <div class="page-eyebrow">
                <span class="dot"></span>
                <span data-i18n="page.categoryLabel">{page.categoryLabel}</span>
              </div>
            )}
```

Use `page.detailEyebrow` in `ProgramDetailPage.astro` and `page.eyebrow` in `AdvisoryDetailPage.astro`. Then check that an empty value does not throw elsewhere: `grep -n "categoryLabel\|detailEyebrow" src/lib/events/*.ts src/lib/programs/*.ts`. Readers must keep passing an empty string through, not throw. Do **not** add a label to `CompetitionDetailPage.astro`.

- [ ] **Step 4: Move Status to the end on event detail**

In `EventDetailPage.astro`, move the whole Status `<article class="competition-meta-card">…</article>` (the one with `detail.statusLabel`) so it comes after the Industry card. Change nothing inside it.

- [ ] **Step 5: Verify that an empty label really disappears**

Temporarily blank one event's `categoryLabel` in a local copy (for example, edit `src/content/events/andean-infrastructure-construction-expo.json` for EN only) and run `npm run build`. Open the page and confirm the title sits directly under the back link with no stray gap, comparing against competition detail. Then **revert the content edit**. Capture screenshots at 1440 px of one event, one program and one advisory detail page, plus one competition detail page to show it is unchanged.

- [ ] **Step 6: Run tests and commit**

Run: `node --test tests/detail-headers.test.mjs tests/interior-pages.test.mjs tests/events-list.test.mjs`. Expected: PASS.

```bash
git add src/components/events/EventDetailPage.astro src/components/programs/ProgramDetailPage.astro src/components/advisory/AdvisoryDetailPage.astro tests/detail-headers.test.mjs
git commit -m "fix(ui): optional detail category label, Status box last on events — D-11"
```

---

### Task 17: Short subtitle on the Competitions and Events listing headers (D-12)

Fixes D-12, within limits set by earlier customer feedback. The human agreed on 2026-10-13 to standardise listing intros on the News pattern: title on the left, a short subtitle on the right (`.page-header-inner--split` + `.page-subtitle`). Each page:
- **News and the three forms:** no change.
- **Programs and Advisory:** stay **bare**. Customer requests "Programs: List: remove description and right-side text" and "Advisory: Remove text below title and on the right" (`CHECKLIST.md:29,34`) cleared their `summary` on purpose. Do not refill it.
- **Competitions and Events:** each gets a one-line subtitle.

Guardrail: use `.page-subtitle` only inside `.page-header-inner--split`. Using it under the title is what caused D-05.

**Files:**
- Modify: `src/content/interior-pages/locales/{en,br,cn}.json` (add `competitionsPage.subtitle` and `eventsPage.subtitle`)
- Modify: `src/lib/interior-pages/types.ts:90-95` (`CompetitionsPageContent.subtitle: string`) and `src/lib/events/types.ts:97-102` (`EventsPageContent.subtitle: string`)
- Modify: `src/components/competitions/CompetitionsPage.astro:34-44`, `src/components/events/EventsPage.astro:35-45`
- Create: `tests/listing-subtitles.test.mjs`

**Copy.** Events reuses the summary already written for the old static Events page (`src/content/static-pages/events.json`). Competitions is new copy. List both in the PR description so the human can have them reviewed. BR stays ASCII-only, following the repo convention.

| Key | EN | BR | CN |
|-----|----|----|----|
| `competitionsPage.subtitle` | Startup and corporate challenges connecting China and Latin America, with prizes, pilots and partner access. | Desafios para startups e corporacoes que conectam a China e a America Latina, com premios, pilotos e acesso a parceiros. | 连接中国与拉美的初创企业与企业挑战赛，提供奖金、试点项目和合作伙伴资源。 |
| `eventsPage.subtitle` | Curated trade fairs, expos, summits, and corridor briefings designed for practical cross-border deal flow. | Feiras, exposicoes, summits e briefings do corredor desenhados para gerar conexoes cross-border praticas. | 面向真实跨境合作的展会、博览会、峰会和走廊简报。 |

- [ ] **Step 1: Write the failing test**

```js
// tests/listing-subtitles.test.mjs
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
let outDir = "";
const page = (route) => readFileSync(resolve(outDir, route, "index.html"), "utf8");
const island = (html) => JSON.parse(html.match(/<script id="localized-content"[^>]*>([\s\S]*?)<\/script>/)[1]);

before(() => {
  outDir = mkdtempSync(resolve(tmpdir(), "listing-subtitles-"));
  const build = spawnSync("npm", ["run", "build", "--", "--outDir", outDir], { cwd: root, encoding: "utf8" });
  assert.equal(build.status, 0, `build failed:\n${build.stdout}\n${build.stderr}`);
});
after(() => rmSync(outDir, { force: true, recursive: true }));

for (const route of ["competitions", "events"]) {
  test(`${route} header uses the split pattern with a localized subtitle`, () => {
    const html = page(route);
    assert.match(html, /class="interior-wrap page-header-inner page-header-inner--split"[\s\S]*?<\/h1>\s*<\/div>\s*<p class="page-subtitle page-subtitle--wide page-subtitle--balanced" data-i18n="page\.subtitle">\s*[^\s<]/);
    const content = island(html);
    for (const code of ["EN", "BR", "CN"]) assert.ok(content[code].page.subtitle?.trim(), `${route} ${code} subtitle`);
  });
}

test("Programs and Advisory stay bare (customer feedback)", () => {
  for (const route of ["programs", "advisory"]) {
    assert.doesNotMatch(page(route), /<p class="page-subtitle[^"]*"[^>]*>\s*[^\s<]/, route);
  }
});
```

- [ ] **Step 2: Run and confirm failure**

Run: `node --test tests/listing-subtitles.test.mjs`. Expected: the two split-header tests FAIL. The "stay bare" test passes, because `summary` is empty there. If it fails, stop and report.

- [ ] **Step 3: Add the copy and types**

Add the keys from the table above to all three locale files, next to each page's `titleHtml`. Add `subtitle: string;` to `CompetitionsPageContent` and `EventsPageContent`. Then check that each reader passes the key through: `grep -n "titleHtml" src/lib/competitions/reader.ts src/lib/events/reader.ts`. If a reader lists fields explicitly instead of spreading the locale block, add `subtitle` there too.

- [ ] **Step 4: Switch both headers to the split pattern**

In `CompetitionsPage.astro` and `EventsPage.astro`, change the header to:

```astro
    <section class="page-header">
      <div class="interior-wrap page-header-inner page-header-inner--split">
        <div>
          <div class="page-eyebrow">
            <span class="dot"></span>
            <span data-i18n="page.eyebrow">{page.eyebrow}</span>
          </div>
          <h1 class="page-title" data-i18n-html="page.titleHtml" set:html={page.titleHtml}></h1>
        </div>
        <p class="page-subtitle page-subtitle--wide page-subtitle--balanced" data-i18n="page.subtitle">
          {page.subtitle}
        </p>
      </div>
    </section>
```

- [ ] **Step 5: Run tests and check the result**

Run: `node --test tests/listing-subtitles.test.mjs tests/interior-pages.test.mjs tests/events-list.test.mjs`. Expected: PASS. Then take screenshots of `/competitions/`, `/events/` and `/news/` at 1440×900 and 390×844 in EN, BR and CN. The headers should look alike. At 390 px the subtitle must be left-aligned under the title, which the existing `@media (max-width: 980px) .page-subtitle { text-align: left }` handles.

- [ ] **Step 6: Commit**

```bash
git add src/content/interior-pages/locales src/lib/interior-pages/types.ts src/lib/events/types.ts src/lib/competitions src/lib/events src/components/competitions/CompetitionsPage.astro src/components/events/EventsPage.astro tests/listing-subtitles.test.mjs
git commit -m "fix(ui): short split-header subtitle on competitions and events listings — D-12"
```

---

### Task 18: Line up the interior footer (D-13)

Fixes D-13. On interior pages the footer headline row starts 88 px from the left (`.site-footer-hero-inner { padding: 0 88px }`, `interior-pages.css:2301-2309`), but the link columns start at 58 px (`.site-footer-grid` inherits `.interior-wrap`'s `padding: 0 58px`, `:73-78`). On the homepage both start at 88 px. The human decided on 2026-10-13:
- **Fix the alignment:** use 88 px for both, matching the homepage. `CHECKLIST.md` #11 also asks for the "wider guide margins".
- **Keep the red buttons:** the interior footer keeps its red buttons with white text (customer request #34).
- **Leave the stripe alone:** it was never different. Both footers use the same animated gradient, and the audit screenshots only caught it at different points in the animation.
- **Keep the background difference:** the interior footer stays light and the homepage footer dark.

**Files:**
- Modify: `src/styles/interior-pages.css` (`.site-footer-grid`, plus its ≤980 px override)
- Create: `tests/footer-alignment.test.mjs`

- [ ] **Step 1: Write the failing test (measured in a real browser)**

```js
// tests/footer-alignment.test.mjs
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { spawn, spawnSync, execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const port = 4331;
const session = `footer-align-${process.pid}`;
let outDir = "";
let server;
const ab = (...args) => execFileSync("agent-browser", ["--session", session, ...args], { encoding: "utf8" }).trim();

before(async () => {
  outDir = mkdtempSync(resolve(tmpdir(), "footer-align-"));
  const build = spawnSync("npm", ["run", "build", "--", "--outDir", outDir], { cwd: root, encoding: "utf8" });
  assert.equal(build.status, 0, build.stderr);
  server = spawn("python3", ["-m", "http.server", String(port), "--directory", outDir], { stdio: "ignore" });
  for (let i = 0; i < 50; i += 1) {
    try { await fetch(`http://127.0.0.1:${port}/`); break; } catch { await new Promise((r) => setTimeout(r, 100)); }
  }
});
after(() => {
  try { ab("close"); } catch {}
  server?.kill();
  rmSync(outDir, { force: true, recursive: true });
});

const lefts = () => JSON.parse(JSON.parse(ab("eval", `JSON.stringify({
  hero: Math.round(document.querySelector(".site-footer-hero-inner > *").getBoundingClientRect().left),
  grid: Math.round(document.querySelector(".site-footer-grid > *").getBoundingClientRect().left),
})`)));

for (const [w, h] of [[1440, 900], [390, 844]]) {
  test(`interior footer headline and columns share one left edge at ${w}px`, () => {
    ab("set", "viewport", String(w), String(h));
    ab("open", `http://127.0.0.1:${port}/events/`);
    const { hero, grid } = lefts();
    assert.equal(grid, hero, `hero starts at ${hero}px, columns at ${grid}px`);
  });
}
```

If `agent-browser eval` output is not double-encoded JSON on this machine, adjust the `JSON.parse` wrapping. Check how `tests/interior-pages.test.mjs:32-36` (`runAgentBrowser`) parses `eval` output, and copy that.

- [ ] **Step 2: Run and confirm failure**

Run: `node --test tests/footer-alignment.test.mjs`. Expected: the 1440 px case FAILS (hero 88, columns 58).

- [ ] **Step 3: Fix the padding**

Right after `.site-footer-grid { … }` (`interior-pages.css:2366`), add:

```css
/* D-13: columns share the footer headline's 88px guide margin (homepage parity). */
.interior-wrap.site-footer-grid {
  padding: 0 88px;
}
```

Inside the existing `@media (max-width: 980px)` block, next to `.site-footer-hero-inner { padding: 0 24px; }` (`:2716`), add `.interior-wrap.site-footer-grid { padding: 0 24px; }` so both edges stay together on mobile.

- [ ] **Step 4: Run tests and check the footer**

Run: `node --test tests/footer-alignment.test.mjs tests/interior-pages.test.mjs tests/homepage-design.test.mjs`. Expected: PASS. Take screenshots of the footer on `/events/` and `/` at 1440 px and 390 px, and on `/events/` at 1200 px, where the footer grid switches to a column.

- [ ] **Step 5: Commit**

```bash
git add src/styles/interior-pages.css tests/footer-alignment.test.mjs
git commit -m "fix(ui): align interior footer columns with its headline — D-13"
```

---

### Task 19: Image logo on the mobile homepage (D-14)

Fixes D-14. The mobile homepage header draws a text "LATAM CHINA TECH" SVG wordmark (`BrandLogo variant="mobile-wordmark"`), while every interior page, Events included, shows the logo image. The human decided on 2026-10-13 to "keep the events one", meaning the image logo everywhere.

**Files:**
- Modify: `src/components/home/MobileHome.astro:32-36`
- Modify: `tests/interior-pages.test.mjs:1038-1047` (the two assertions that pin the wordmark)
- Leave in place: the `mobile-wordmark` branch in `src/components/site/BrandLogo.astro` and `.mob-brand-wordmark` CSS. They become unused; delete them only if `grep -rn "mobile-wordmark\|mob-brand-wordmark" src` shows no other user.

- [ ] **Step 1: Change the test first**

In `tests/interior-pages.test.mjs`, replace the two wordmark assertions (around 1038-1047) with:

```js
    assert.doesNotMatch(homeHtml, /home-logo--mobile-wordmark/, "D-14: mobile homepage uses the image logo, like interior pages");
    assert.match(
      homeHtml,
      /class="mob-brand"[\s\S]*?<img[^>]*src="\/images\/latam-china-tech-logo\.png"[^>]*class="[^"]*mob-brand-image/,
      "D-14: mobile homepage renders the shared logo image",
    );
```

Read the current `<img>` attribute order in `src/components/site/BrandLogo.astro` and adjust the regex to it, for example if `class` comes before `src`.

- [ ] **Step 2: Run and confirm failure**

Run: `node --test --test-name-pattern="compact|mobile" tests/interior-pages.test.mjs`, or the whole file. Expected: FAIL on the new assertions.

- [ ] **Step 3: Swap the logo**

In `MobileHome.astro`:

```astro
      <BrandLogo alt={siteSettings.siteName} className="mob-brand-image" />
```

`.mobile-home .mob-brand-image` already exists in `homepage.css:95-99` (26px high, `max-width: min(56vw, 200px)`), which matches the interior mobile logo (`interior-pages.css:2666-2669`).

- [ ] **Step 4: Check that it is readable**

Take screenshots of `/` and `/events/` at 390×844 and compare the headers. The mobile homepage header background may be dark. If the logo PNG is hard to read on it, **stop and report with the screenshot**. Do not invent a filter or a new asset; that is a design decision for the human.

- [ ] **Step 5: Run tests and commit**

Run: `node --test tests/interior-pages.test.mjs tests/homepage-design.test.mjs tests/homepage-architecture.test.mjs`. Expected: PASS.

```bash
git add src/components/home/MobileHome.astro tests/interior-pages.test.mjs
git commit -m "fix(ui): use the image logo on the mobile homepage — D-14"
```

---

## Final Verification (after Task 19)

- [ ] `npm run build` passes, and the only warning is the expected "Forms will not submit" (no `.env` locally).
- [ ] `npm test` passes.
- [ ] Browser check (AGENTS.md): language switching works on `/` and `/events/`, and `/pre-registration/` shows BR validation copy. Run `SITE_BUILD_DATE=2026-10-11 npm run build` and confirm the Past/Closed badges, and that `/definitely-missing/` renders the 404 page. Attach screenshots to the final report.
- [ ] The final report lists the **Needs Human Input** items, explicitly including "redeploy Apps Script" and "set the four repo variables", because neither fix works in production until the human does them.
