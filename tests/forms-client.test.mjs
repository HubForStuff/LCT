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
