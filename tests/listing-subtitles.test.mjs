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
    assert.match(html, /class="interior-wrap page-header-inner page-header-inner--split page-header-inner--title-first"[\s\S]*?<\/h1>\s*<\/div>\s*<p class="page-subtitle page-subtitle--balanced" data-i18n="page\.subtitle">\s*[^\s<]/);
    const content = island(html);
    for (const code of ["EN", "BR", "CN"]) assert.ok(content[code].page.subtitle?.trim(), `${route} ${code} subtitle`);
  });
}

test("title-first header keeps the title on one line and lets the subtitle shrink", () => {
  const css = readFileSync(resolve(root, "src/styles/interior-pages.css"), "utf8");
  assert.match(css, /\.page-header-inner--title-first > :first-child \{\s*flex: 0 0 auto;\s*\}/);
  assert.match(css, /\.page-header-inner--title-first > \.page-subtitle \{\s*flex: 0 1 auto;\s*min-width: 0;\s*\}/);
});

test("Programs and Advisory stay bare (customer feedback)", () => {
  for (const route of ["programs", "advisory"]) {
    assert.doesNotMatch(page(route), /<p class="page-subtitle[^"]*"[^>]*>\s*[^\s<]/, route);
  }
});
