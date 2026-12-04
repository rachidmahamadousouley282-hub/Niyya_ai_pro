"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const {
  inspectGeneratedOutput,
  combineUsage
} = require("../src/engines/output-guard.engine");

test("detects an exact repeated sentence", () => {
  const sentence = "Je comprends ce que tu veux dire et je vais répondre clairement.";
  const result = inspectGeneratedOutput(`${sentence} ${sentence}`, { language: "fr" });
  assert.equal(result.valid, true);
  assert.equal(result.shouldRetry, true);
  assert.deepEqual(result.reasons, ["repeated_sentence"]);
});

test("accepts a natural answer with distinct sentences", () => {
  const result = inspectGeneratedOutput(
    "Je comprends ton idée. Voici une première piste, puis une autre possibilité.",
    { language: "fr" }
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

test("detects French language drift in an English conversation", () => {
  const result = inspectGeneratedOutput(
    "Je pense que nous pouvons faire cela avec une autre idée parce que c'est important pour vous.",
    { language: "en" }
  );
  assert.ok(result.reasons.includes("language_drift"));
});

test("detects English language drift in a French conversation", () => {
  const result = inspectGeneratedOutput(
    "The idea is good and we can work with it because you have enough time.",
    { language: "fr" }
  );
  assert.ok(result.reasons.includes("language_drift"));
});

test("detects generic AI phrases", () => {
  const result = inspectGeneratedOutput(
    "As an AI language model, I can provide some information about that.",
    { language: "en" }
  );
  assert.ok(result.reasons.includes("generic_ai_phrase"));
});

test("detects an opening repeated from recent assistant turns", () => {
  const result = inspectGeneratedOutput(
    "Absolutely, we can work through this step by step. First, let's define the goal.",
    { language: "en", recentOpenings: ["Absolutely, we can work through this step by step"] }
  );
  assert.ok(result.reasons.includes("repeated_opening"));
});

test("detects a response cut off after an unfinished English connector", () => {
  const result = inspectGeneratedOutput(
    "The plan has three steps. First, we define the goal and gather the required information. Then we compare the options and",
    { language: "en" }
  );
  assert.ok(result.reasons.includes("truncated_output"));
});

test("detects a response cut off after an unfinished French connector", () => {
  const result = inspectGeneratedOutput(
    "Nous avons déjà défini le projet et identifié les premières étapes. La prochaine chose à faire est de",
    { language: "fr" }
  );
  assert.ok(result.reasons.includes("truncated_output"));
});

test("does not flag a complete short answer as truncated", () => {
  const result = inspectGeneratedOutput("That sounds good. Let's do it.", { language: "en" });
  assert.ok(!result.reasons.includes("truncated_output"));
});


test("detects a full reply repeated from a recent assistant turn", () => {
  const previous = "Je t'écoute attentivement. Raconte-moi ce qui s'est passé aujourd'hui et nous verrons ensemble.";
  const result = inspectGeneratedOutput(previous, { language: "fr", recentReplies: [previous] });
  assert.ok(result.reasons.includes("repeated_reply"));
  assert.equal(result.shouldRetry, true);
});
