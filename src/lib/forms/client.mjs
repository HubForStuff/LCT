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
