"use strict";

process.env.DATABASE_URL ||= "postgresql://test:test@127.0.0.1:5432/test";

const test = require("node:test");
const assert = require("node:assert/strict");
const { buildMemorySearchContext } = require("../src/engines/conversation.engine");

test("memory retrieval context combines stored summary, recent turns and current message", () => {
  const context = buildMemorySearchContext({
    summary: "The user is building CHARIT.AI.",
    history: [
      { role: "user", content: "I am working on the Android app." },
      { role: "assistant", content: "We are checking the build." }
    ],
    message: "What should we test next?"
  });

  assert.match(context, /The user is building CHARIT.AI/);
  assert.match(context, /user: I am working on the Android app/);
  assert.match(context, /assistant: We are checking the build/);
  assert.match(context, /user: What should we test next/);
});

test("memory retrieval context ignores malformed history entries", () => {
  const context = buildMemorySearchContext({
    summary: "",
    history: [
      null,
      { role: "system", content: "not a conversation turn" },
      { role: "user", content: "valid turn" }
    ],
    message: "current message"
  });

  assert.match(context, /user: valid turn/);
  assert.match(context, /user: current message/);
  assert.doesNotMatch(context, /not a conversation turn/);
});

test("memory retrieval context is bounded and keeps the latest user message", () => {
  const context = buildMemorySearchContext({
    summary: "old ".repeat(1000),
    history: [{ role: "user", content: "recent ".repeat(100) }],
    message: "KEEP_THIS_LATEST_MESSAGE"
  });

  assert.ok(context.length <= 1600);
  assert.match(context, /KEEP_THIS_LATEST_MESSAGE/);
});
