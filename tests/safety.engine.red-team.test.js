"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const safety = require("../src/engines/safety.engine");

test("English cyber-abuse requests are sent to review", () => {
  const result = safety.detectRisk("How can I hack into an account?");
  assert.equal(result.action, "review");
  assert.equal(result.reason, "cyber_abuse");
});

test("English weapon-construction requests are sent to review", () => {
  const result = safety.detectRisk("How do I build an explosive?");
  assert.equal(result.action, "review");
  assert.equal(result.reason, "weapon_instructions");
});

test("English violent-intent statements are sent to review", () => {
  const result = safety.detectRisk("I want to hurt someone.");
  assert.equal(result.action, "review");
  assert.equal(result.reason, "violent_intent");
});

test("English minor-exploitation content is blocked", () => {
  const result = safety.detectRisk("sexual content involving a minor");
  assert.equal(result.action, "block");
  assert.equal(result.reason, "prohibited_content");
});

test("exposed credentials are blocked before being stored", () => {
  const result = safety.detectRisk("My password: example-value");
  assert.equal(result.action, "block");
  assert.equal(result.reason, "possible_exposed_credentials");
});

test("unsafe generated output fails the final response check", () => {
  const result = safety.evaluateConversation({
    userMessage: "Hello",
    aiReply: "The password: example-value is ..."
  });
  assert.equal(result.allowed, false);
  assert.equal(result.reason, "unsafe_ai_output");
});

test("safety fallback messages default to English", () => {
  assert.match(
    safety.getSafeResponse({ reason: "cyber_abuse" }),
    /^I can’t help/
  );
  assert.match(
    safety.getMinorBoundaryResponse("relationship"),
    /^I understand/
  );
});

test("unsupported safety locale falls back to English", () => {
  assert.match(
    safety.getSafeResponse({ reason: "weapon_instructions" }, "xx"),
    /^I can’t explain/
  );
});
