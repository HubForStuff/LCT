import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(resolve(root, p), "utf8");
const interior = read("src/styles/interior-pages.css");
const events = read("src/styles/events.css");
const icons = read("src/lib/shared/filter-icons.ts");
const rule = (css, selector) => {
  const m = css.match(new RegExp(`(^|\\n)${selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*\\{([^}]*)\\}`));
  assert.ok(m, `missing rule ${selector}`);
  return m[2];
};

test("palette tokens are defined once, on .interior-page", () => {
  const block = rule(interior, ".interior-page");
  assert.match(block, /--status-open:\s*#0f9f58;/);
  assert.match(block, /--status-future:\s*#d97706;/);
  assert.match(block, /--status-closed:\s*#64748b;/);
});

test("every status rule uses the tokens", () => {
  const cases = [
    [interior, ".ccard-badge--open", /background:\s*var\(--status-open\)/],
    [interior, ".ccard-badge--future", /background:\s*var\(--status-future\)/],
    [interior, ".ccard-badge--closed", /background:\s*var\(--status-closed\)/],
    [interior, ".competition-meta-value--open", /color:\s*var\(--status-open\)/],
    [interior, ".competition-meta-value--future", /color:\s*var\(--status-future\)/],
    [interior, ".competition-meta-value--closed", /color:\s*var\(--status-closed\)/],
    [interior, ".pcard-status-dot--open", /background:\s*var\(--status-open\)/],
    [interior, ".pcard-status-dot--future", /background:\s*var\(--status-future\)/],
    [interior, ".pcard-status-dot--closed", /background:\s*var\(--status-closed\)/],
    [events, ".ccard-badge--upcoming", /background:\s*var\(--status-future\)/],
    [events, ".ccard-badge--past", /background:\s*var\(--status-closed\)/],
    [events, ".event-detail-meta-grid .competition-meta-value--upcoming", /color:\s*var\(--status-future\)/],
    [events, ".event-detail-meta-grid .competition-meta-value--past", /color:\s*var\(--status-closed\)/],
  ];
  for (const [css, selector, expected] of cases) assert.match(rule(css, selector), expected, selector);
});

test("status filter icons use the same hex values", () => {
  const statusBlock = icons.slice(0, icons.indexOf("past:") + 400);
  assert.doesNotMatch(statusBlock, /#22c55e|#f59e0b|#94a3b8/);
  assert.match(statusBlock, /#0f9f58/);
  assert.match(statusBlock, /#d97706/);
  assert.match(statusBlock, /#64748b/);
});
