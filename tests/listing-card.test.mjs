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
