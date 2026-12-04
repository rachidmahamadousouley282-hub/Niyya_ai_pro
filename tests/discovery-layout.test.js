"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(root, "public/index.html"), "utf8");
const assets = fs.readFileSync(path.join(root, "scripts/generate-android-assets.mjs"), "utf8");
const app = fs.readFileSync(path.join(root, "public/scripts/app.js"), "utf8");

test("CHARIT.AI loading screen keeps the horizontal logo fully opaque", () => {
  assert.match(html, /background-image: url\("\/images\/charit-ai-logo\.svg"\)/);
  assert.match(html, /opacity: 1;\s*animation: charitLogoSettle/);
  assert.match(html, /0%, 100% \{ opacity: 1; transform: scale\(\.985\); \}/);
  assert.doesNotMatch(html, /charitLogoPulse|opacity: \.72/);
});

test("Android splash uses the horizontal CHARIT.AI logo instead of the launcher icon", () => {
  assert.match(assets, /readFile\("public\/images\/charit-ai-logo\.svg"\)/);
  assert.match(assets, /resize\(760, 760, \{ fit: "contain" \}\)/);
});

test("character categories appear immediately below search and stay visible during filtering", () => {
  const search = html.indexOf('id="character-search"');
  const categories = html.indexOf('id="character-categories"');
  const grid = html.indexOf('id="character-grid"');
  assert.ok(search >= 0 && categories > search && grid > categories);
  assert.match(html.slice(categories, grid), /class="category-list"/);
  assert.doesNotMatch(app, /categorySection\.hidden = searching/);
});
