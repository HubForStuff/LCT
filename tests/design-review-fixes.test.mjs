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
