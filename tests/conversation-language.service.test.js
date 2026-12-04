"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const {
  explicitLanguage,
  resolveConversationLanguage
} = require("../src/services/conversation-language.service");

test("English is the default when no interface language is supplied", () => {
  assert.equal(resolveConversationLanguage("Hello"), "en");
});

test("an explicitly selected interface language is preserved", () => {
  assert.equal(resolveConversationLanguage("Bonjour", [], "fr"), "fr");
});

test("a user can switch to English during a conversation", () => {
  assert.equal(
    resolveConversationLanguage("Please speak English from now on", [], "fr"),
    "en"
  );
});

test("the latest explicit language request remains active", () => {
  assert.equal(
    resolveConversationLanguage(
      "Let's continue",
      [
        { role: "user", content: "Speak English please" },
        { role: "assistant", content: "Sure." },
        { role: "user", content: "Parle-moi français" }
      ],
      "en"
    ),
    "fr"
  );
});

test("unsupported interface language falls back to English", () => {
  assert.equal(resolveConversationLanguage("Hi", [], "xx"), "en");
});

test("language detection ignores assistant turns", () => {
  assert.equal(
    resolveConversationLanguage(
      "How are you?",
      [{ role: "assistant", content: "Parle-moi français" }],
      "en"
    ),
    "en"
  );
});

test("explicit language detector recognizes English", () => {
  assert.equal(explicitLanguage("Can you reply in English?"), "en");
});
