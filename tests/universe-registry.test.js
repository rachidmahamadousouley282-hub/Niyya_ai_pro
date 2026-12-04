"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { UNIVERSES, getUniverseConfig, isSupportedUniverse } = require("../src/universes/registry");
const { buildSystemPrompt } = require("../src/services/ai.service");

test("registry exposes the core CHARIT.AI universes", () => {
  assert.deepEqual(
    Object.keys(UNIVERSES).sort(),
    ["characters", "cinema", "football", "gaming", "life"]
  );
});

test("unknown universes safely resolve to the legacy Characters universe", () => {
  assert.equal(isSupportedUniverse("unknown"), false);
  assert.equal(getUniverseConfig("unknown").key, "characters");
});

test("football universe guidance keeps players and clubs fictional", () => {
  const football = getUniverseConfig("football");
  assert.equal(football.stateNamespace, "football");
  assert.match(football.promptGuidance, /fictional players/i);
  assert.match(football.promptGuidance, /Do not impersonate real people/i);
  assert.match(football.promptGuidance, /Do not promote betting or gambling/i);
});

test("AI prompts receive universe-specific guidance", () => {
  const prompt = buildSystemPrompt({
    name: "Alex",
    tagline: "A fictional football coach.",
    personality_prompt: "Strategic and encouraging.",
    scenario: "A fictional club training ground.",
    universe_key: "football"
  }, "en", "unknown");
  assert.match(prompt, /Univers : Football/);
  assert.match(prompt, /original fictional players, clubs, coaches/i);
});

test("persona profile can provide a universe when no explicit key exists", () => {
  const prompt = buildSystemPrompt({
    name: "Ava",
    tagline: "A fictional film director.",
    personality_prompt: "Creative and thoughtful.",
    scenario: "A film studio.",
    persona_profile: { universe: "cinema" }
  }, "en", "unknown");
  assert.match(prompt, /Univers : Cinema/);
  assert.match(prompt, /original fictional cinema universe/i);
});
