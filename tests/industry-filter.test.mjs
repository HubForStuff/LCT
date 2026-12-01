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
