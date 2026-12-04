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
