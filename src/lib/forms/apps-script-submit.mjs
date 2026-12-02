// src/lib/forms/apps-script-submit.mjs
/**
 * Shared submit adapter for every form that posts to the Google Apps Script web app
 * (pre-registration, eligibility, event application). Sends multipart FormData — a
 * CORS-safelisted content type, so no preflight — and never sets Content-Type.
 * The FormData must carry `formType` for non-pre-registration forms (see Code.gs).
 */
export function isConfiguredAppsScriptEndpoint(endpoint) {
  return typeof endpoint === "string" && /^https:\/\/\S+$/.test(endpoint);
}

/**
 * @param {string} endpoint  Apps Script /exec URL
 * @param {FormData} formData
 * @param {typeof fetch} [fetchImpl]
 * @returns {Promise<{ ok: boolean, error?: string }>}
 */
export async function submitToAppsScript(endpoint, formData, fetchImpl = globalThis.fetch) {
  if (!isConfiguredAppsScriptEndpoint(endpoint)) {
    return { ok: false, error: "not-configured" };
  }
  try {
    const response = await fetchImpl(endpoint, { method: "POST", body: formData });
    const data = await response.json().catch(() => ({}));
    if (response.ok && data && data.ok) return { ok: true };
    return { ok: false, error: (data && data.error) || `Request failed (${response.status})` };
  } catch (error) {
    return { ok: false, error: error && error.message ? error.message : "Network error" };
  }
}
