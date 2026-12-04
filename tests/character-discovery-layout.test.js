"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(root, "public/index.html"), "utf8");
const app = fs.readFileSync(path.join(root, "public/scripts/app.js"), "utf8");
const home = fs.readFileSync(path.join(root, "public/styles/home.css"), "utf8");
const assets = fs.readFileSync(path.join(root, "scripts/generate-android-assets.mjs"), "utf8");

test("native Android splash uses the centered CHARIT.AI wordmark, not the C launcher icon", () => {
  assert.match(assets, /readFile\("public\/images\/charit-ai-logo\.svg"\)/);
  assert.match(assets, /resize\(1500, 844, \{ fit: "contain" \}\)/);
  assert.match(assets, /width: 2732,[\s\S]*height: 2732/);
});

test("web loading logo remains fully opaque during its subtle animation", () => {
  assert.match(html, /background-image: url\("\/images\/charit-ai-logo\.svg"\)/);
  assert.match(html, /opacity: 1;[\s\S]*animation: charitLogoPulse/);
  assert.match(html, /0%, 100% \{ opacity: 1; transform: scale\(\.985\); \}/);
  assert.doesNotMatch(html, /opacity: \.72/);
});

test("character category filters appear directly between search and the character grid", () => {
  const search = html.indexOf('id="character-search"');
  const categories = html.indexOf('id="character-categories"');
  const grid = html.indexOf('id="character-grid"');
  assert.ok(search >= 0 && categories > search && grid > categories);
  assert.equal((html.match(/id="character-categories"/g) || []).length, 1);
  assert.match(app, /const categorySection = document\.getElementById\("character-categories"\)/);
  assert.match(app, /if \(categorySection\) categorySection\.hidden = searching/);
  assert.match(home, /#discover \.character-category-filter \.category-list[\s\S]*overflow-x: auto/);
});
