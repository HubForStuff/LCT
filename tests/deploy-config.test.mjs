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

test("astro config shares the client's definition of a configured endpoint/key", () => {
  const config = read("astro.config.mjs");
  assert.match(config, /isConfiguredAppsScriptEndpoint/);
  assert.match(config, /isConfiguredWeb3FormsKey/);
});
