"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const {
  analyzeTurn,
  getCompletionTokenBudget
} = require("../src/engines/turn-analyzer.engine");

test("classifies short acknowledgements without forcing a follow-up", () => {
  const result = analyzeTurn({ message: "D'accord" });
  assert.equal(result.act, "ack");
  assert.ok(result.maxCompletionTokens < 150);
});

test("classifies direct questions", () => {
  const result = analyzeTurn({ message: "Pourquoi le ciel est bleu ?" });
  assert.equal(result.act, "question");
  assert.equal(result.maxCompletionTokens, 260);
});

test("classifies explicit memory requests", () => {
  const result = analyzeTurn({ message: "Souviens-toi que je préfère les réponses courtes." });
  assert.equal(result.act, "memory_command");
});

test("detects a topic change", () => {
  const result = analyzeTurn({ message: "Au fait, autre sujet : parlons du football." });
  assert.equal(result.act, "topic_change");
});

test("detects a response to a recent challenge", () => {
  const result = analyzeTurn({
    message: "Je relève le défi.",
    history: [{ role: "assistant", content: "Je te lance un défi : essaie de résoudre ceci." }]
  });
  assert.equal(result.act, "challenge_response");
});

test("classifies conversation closure and surprise", () => {
  assert.equal(analyzeTurn({ message: "Bonne nuit !" }).act, "closure");
  assert.equal(analyzeTurn({ message: "Wow, incroyable !" }).act, "surprise");
});

test("uses a safe default token budget for unknown turn types", () => {
  assert.equal(getCompletionTokenBudget("unknown"), 220);
});

test("uses English guidance by default for the English-first product", () => {
  const result = analyzeTurn({ message: "Thanks!" });
  assert.equal(result.act, "ack");
  assert.match(result.guidance, /^Turn type:/);
  assert.match(result.guidance, /briefly/);
});

test("keeps French guidance when the conversation language is French", () => {
  const result = analyzeTurn({ message: "Merci !", language: "fr" });
  assert.equal(result.act, "ack");
  assert.match(result.guidance, /^Type de tour/);
});

test("recognizes common English closure and topic-change messages", () => {
  assert.equal(analyzeTurn({ message: "That's all for now." }).act, "closure");
  assert.equal(analyzeTurn({ message: "By the way, let's talk about football." }).act, "topic_change");
});

test("recognizes English explicit memory requests", () => {
  assert.equal(analyzeTurn({ message: "Please remember this preference." }).act, "memory_command");
});

test("does not misclassify ordinary English questions as surprise", () => {
  assert.equal(analyzeTurn({ message: "What happened yesterday?" }).act, "question");
  assert.equal(analyzeTurn({ message: "Wow, that is amazing!" }).act, "surprise");
});
