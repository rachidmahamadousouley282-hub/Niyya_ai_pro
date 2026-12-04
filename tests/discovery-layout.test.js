import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const html = readFileSync(new URL("../public/index.html", import.meta.url), "utf8");
const assets = readFileSync(new URL("../scripts/generate-android-assets.mjs", import.meta.url), "utf8");
const app = readFileSync(new URL("../public/scripts/app.js", import.meta.url), "utf8");

test("CHARIT.AI loading screen uses the horizontal logo at full opacity", () => {
  assert.match(html, /background-image: url\("\/images\/charit-ai-logo\.svg"\)/);
  assert.match(html, /opacity: 1;\s*animation: charitLogoSettle/);
  assert.match(html, /0%, 100% \{ opacity: 1; transform: scale\(\.985\); \}/);
  assert.doesNotMatch(html, /charitLogoPulse|opacity: \.72/);
});

test("Android splash uses the horizontal CHARIT.AI logo, not the C launcher icon", () => {
  assert.match(assets, /readFile\("public\/images\/charit-ai-logo\.svg"\)/);
  assert.match(assets, /resize\(760, 760, \{ fit: "contain" \}\)/);
});

test("character categories are placed directly after search and remain visible while searching", () => {
  const search = html.indexOf('id="character-search"');
  const categories = html.indexOf('id="character-categories"');
  const grid = html.indexOf('id="character-grid"');
  assert.ok(search >= 0 && categories > search && grid > categories);
  assert.match(html.slice(categories, grid), /class="category-list"/);
  assert.doesNotMatch(app, /categorySection\.hidden = searching/);
});
