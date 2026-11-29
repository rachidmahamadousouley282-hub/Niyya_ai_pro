"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const source = fs.readFileSync(path.join(__dirname, "../public/scripts/app.js"), "utf8");
const start = source.indexOf("function openCreator");
const end = source.indexOf('window.addEventListener("niyya:open-my-characters"', start);
const creator = source.slice(start, end);

test("Character image preparation avoids base64-loading the original full-size photo", () => {
  assert.ok(creator.includes("URL.createObjectURL(file)"));
  assert.ok(creator.includes("URL.revokeObjectURL(imageUrl)"));
  assert.ok(!creator.includes("reader.readAsDataURL(file)"));
  assert.ok(creator.includes("encoded.readAsDataURL(blob)"));
});

test("Changing or removing a photo invalidates stale asynchronous image work", () => {
  assert.ok(creator.includes("let avatarSelectionToken = 0"));
  assert.ok(creator.includes("const selectionToken = ++avatarSelectionToken"));
  assert.ok(creator.includes("avatarSelectionToken += 1"));
  assert.ok(creator.includes("selectionToken !== avatarSelectionToken"));
});
