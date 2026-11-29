"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const source = fs.readFileSync(path.join(__dirname, "../public/scripts/app.js"), "utf8");

test("Trending loads independently from the discovery catalogue", () => {
  assert.ok(source.includes("  loadTrending();\n  loadCharacters();"));
  assert.ok(!source.includes("characters = Array.isArray(data.characters) ? data.characters : [];\n      loadTrending();"));
});

test("Trending UI displays its last successful refresh time", () => {
  assert.ok(source.includes("data.updated_at ? new Date(data.updated_at) : new Date()"));
  assert.ok(source.includes("Actualisé à "));
  assert.ok(source.includes("messages envoyés au total"));
  assert.ok(source.includes("comptes au total"));
});

test("The creator library receives and displays each character message count", () => {
  const route = fs.readFileSync(path.join(__dirname, "../src/routes/characters.routes.js"), "utf8");
  assert.ok(route.includes("AS message_count"));
  assert.ok(source.includes("messages envoyés à ce personnage"));
});
