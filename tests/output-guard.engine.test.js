"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const {
  inspectGeneratedOutput,
  combineUsage
} = require("../src/engines/output-guard.engine");

test("detects an exact repeated sentence", () => {
  const sentence = "Je comprends ce que tu veux dire et je vais répondre clairement.";
  const result = inspectGeneratedOutput(`${sentence} ${sentence}`);
  assert.equal(result.valid, true);
  assert.equal(result.shouldRetry, true);
  assert.deepEqual(result.reasons, ["repeated_sentence"]);
});

test("accepts a natural answer with distinct sentences", () => {
  const result = inspectGeneratedOutput(
    "Je comprends ton idée. Voici une première piste, puis une autre possibilité."
  );
  assert.equal(result.valid, true);
  assert.equal(result.shouldRetry, false);
});

test("marks empty generated output for repair", () => {
  const result = inspectGeneratedOutput("   ");
  assert.equal(result.valid, false);
  assert.equal(result.shouldRetry, true);
});

test("combines token usage when a repair attempt succeeds", () => {
  assert.deepEqual(
    combineUsage(
      { prompt_tokens: 100, completion_tokens: 40, total_tokens: 140 },
      { prompt_tokens: 110, completion_tokens: 25, total_tokens: 135 }
    ),
    { prompt_tokens: 210, completion_tokens: 65, total_tokens: 275 }
  );
});
