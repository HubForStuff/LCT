import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { spawn, spawnSync, execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const port = 4331;
const session = `footer-align-${process.pid}`;
let outDir = "";
let server;
const ab = (...args) => execFileSync("agent-browser", ["--session", session, ...args], { encoding: "utf8" }).trim();

before(async () => {
  outDir = mkdtempSync(resolve(tmpdir(), "footer-align-"));
  const build = spawnSync("npm", ["run", "build", "--", "--outDir", outDir], { cwd: root, encoding: "utf8" });
  assert.equal(build.status, 0, build.stderr);
  server = spawn("python3", ["-m", "http.server", String(port), "--directory", outDir], { stdio: "ignore" });
  for (let i = 0; i < 50; i += 1) {
    try { await fetch(`http://127.0.0.1:${port}/`); break; } catch { await new Promise((r) => setTimeout(r, 100)); }
  }
});
after(() => {
  try { ab("close"); } catch {}
  server?.kill();
  rmSync(outDir, { force: true, recursive: true });
});

const lefts = () => JSON.parse(JSON.parse(ab("eval", `JSON.stringify({
  hero: Math.round(document.querySelector(".site-footer-hero-inner > *").getBoundingClientRect().left),
  grid: Math.round(document.querySelector(".site-footer-grid > *").getBoundingClientRect().left),
})`)));

for (const [w, h] of [[1440, 900], [390, 844]]) {
  test(`interior footer headline and columns share one left edge at ${w}px`, () => {
    ab("set", "viewport", String(w), String(h));
    ab("open", `http://127.0.0.1:${port}/events/`);
    const { hero, grid } = lefts();
    assert.equal(grid, hero, `hero starts at ${hero}px, columns at ${grid}px`);
  });
}
