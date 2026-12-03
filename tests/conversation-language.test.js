"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { explicitLanguage, resolveConversationLanguage } = require("../src/services/conversation-language.service");

test("recognizes natural and imperfect explicit English requests", () => {
  for (const text of ["Speak English", "Speak me English", "Talk to me in English", "English please"]) {
    assert.equal(explicitLanguage(text), "en", text);
  }
});

test("keeps the latest explicitly requested language across turns", () => {
  const history = [
    { role: "user", content: "Hi there" },
    { role: "assistant", content: "Hello!" },
    { role: "user", content: "Speak English please" },
    { role: "assistant", content: "Sure, what would you like to talk about?" }
  ];
  assert.equal(resolveConversationLanguage("How are you?", history, "fr"), "en");
});

test("a later language request replaces the previous conversation language", () => {
  const history = [{ role: "user", content: "Speak English" }];
  assert.equal(resolveConversationLanguage("Parle-moi français maintenant", history, "en"), "fr");
});

test("does not mistake ordinary language discussion for a language switch", () => {
  assert.equal(resolveConversationLanguage("How do you say bonjour in English?", [], "fr"), "fr");
});
