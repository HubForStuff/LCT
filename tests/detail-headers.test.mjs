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
