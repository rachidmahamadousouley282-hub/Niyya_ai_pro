"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { extractExplicitMemoryRequest } = require("../src/engines/memory.engine");

test("A character stores a memory only when the user explicitly asks", () => {
  assert.deepEqual(
    extractExplicitMemoryRequest("Souviens-toi que j'aime les histoires de science-fiction."),
    { content: "j'aime les histoires de science-fiction", memoryType: "preference" }
  );
  assert.equal(extractExplicitMemoryRequest("Je préfère les histoires de science-fiction."), null);
});

test("Explicit memory requests exclude sensitive personal details", () => {
  assert.equal(extractExplicitMemoryRequest("Souviens-toi que mon mot de passe est secret123."), null);
  assert.equal(extractExplicitMemoryRequest("Remember that my exact home address is 123 Main Street."), null);
});
