"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const source = fs.readFileSync(path.join(__dirname, "../src/routes/chat.routes.js"), "utf8");

test("Conversation message history keeps user messages before assistant replies when timestamps tie", () => {
  const messagesRouteStart = source.indexOf('router.get("/:conversationId/messages"');
  const messagesRouteEnd = source.indexOf('router.post("/:conversationId/messages"', messagesRouteStart);
  const messagesRoute = source.slice(messagesRouteStart, messagesRouteEnd);
  assert.ok(messagesRoute.includes("ORDER BY created_at ASC, CASE role WHEN 'user' THEN 0 WHEN 'assistant' THEN 1 ELSE 2 END ASC, id ASC"));
  assert.ok(source.includes("ORDER BY created_at DESC, CASE role WHEN 'assistant' THEN 0 WHEN 'user' THEN 1 ELSE 2 END ASC, id DESC LIMIT 30"));
});

test("Conversation containers are ordered without referring to message-only columns", () => {
  const existingStart = source.indexOf("const existing = await client.query(");
  const existingEnd = source.indexOf("if (existing.rows.length)", existingStart);
  const existingQuery = source.slice(existingStart, existingEnd);
  assert.ok(existingQuery.includes("ORDER BY created_at ASC, id ASC"));
  assert.ok(!existingQuery.includes("CASE role"));
});
