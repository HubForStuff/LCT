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
