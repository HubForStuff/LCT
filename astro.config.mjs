import { defineConfig } from "astro/config";
import mdx from "@astrojs/mdx";
import react from "@astrojs/react";
import tailwind from "@astrojs/tailwind";
import keystatic from "@keystatic/astro";
import { existsSync, readFileSync } from "node:fs";
import { isConfiguredAppsScriptEndpoint } from "./src/lib/forms/apps-script-submit.mjs";
import { isConfiguredWeb3FormsKey } from "./src/lib/forms/client.mjs";

const keystaticEnabled = process.env.NODE_ENV !== "production" || process.env.ENABLE_KEYSTATIC === "true";

// One definition of "configured" shared with the client bundles.
const FORM_ENV_CHECKS = {
  PUBLIC_WEB3FORMS_ACCESS_KEY: isConfiguredWeb3FormsKey,
  PUBLIC_PREREG_SCRIPT_URL: isConfiguredAppsScriptEndpoint,
};

// Minimal .env reader: vite is not a top-level dependency, so loadEnv cannot be imported here.
function readDotenv(file) {
  if (!existsSync(file)) return {};
  const values = {};
  for (const line of readFileSync(file, "utf8").split("\n")) {
    const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*?)\s*$/);
    if (match) values[match[1]] = match[2].replace(/^(["'])(.*)\1$/, "$2");
  }
  return values;
}

function formEnvCheck() {
  return {
    name: "form-env-check",
    hooks: {
      "astro:build:done": ({ logger }) => {
        const env = { ...readDotenv(".env"), ...readDotenv(".env.production"), ...process.env };
        const missing = Object.keys(FORM_ENV_CHECKS).filter((key) => !FORM_ENV_CHECKS[key](env[key]));
        if (missing.length > 0) {
          logger.warn(`Forms will not submit — set ${missing.join(", ")} in the build environment.`);
        }
      },
    },
  };
}

export default defineConfig({
  site: "https://bruehstdio.github.io",
  base: "/",
  integrations: [mdx(), react(), tailwind(), formEnvCheck(), ...(keystaticEnabled ? [keystatic()] : [])],
  output: "static",
  outDir: "./dist",
  devToolbar: {
    enabled: false,
  },
});
