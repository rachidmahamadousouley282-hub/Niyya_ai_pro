"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const source = fs.readFileSync(path.join(__dirname, "../src/routes/chat.routes.js"), "utf8");

test("Conversation history keeps user messages before assistant replies when timestamps tie", () => {
  assert.ok(source.includes("ORDER BY created_at ASC, CASE role WHEN 'user' THEN 0 WHEN 'assistant' THEN 1 ELSE 2 END ASC, id ASC"));
  assert.ok(source.includes("ORDER BY created_at DESC, CASE role WHEN 'assistant' THEN 0 WHEN 'user' THEN 1 ELSE 2 END ASC, id DESC LIMIT 30"));
});
