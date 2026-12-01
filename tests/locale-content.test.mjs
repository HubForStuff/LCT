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
