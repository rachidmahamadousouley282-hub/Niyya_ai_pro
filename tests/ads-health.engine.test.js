"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { getUnityAdsHealth } = require("../src/engines/ads-health.engine");

test("Unity S2S health reports missing secrets without exposing values", () => {
  const result = getUnityAdsHealth("");
  assert.equal(result.status, "not_configured");
  assert.equal(result.s2sCallbackConfigured, false);
  assert.equal(result.secretConfigured, false);
  assert.equal(Object.prototype.hasOwnProperty.call(result, "secret"), false);
});

test("Unity S2S health reports configured state as a boolean only", () => {
  const result = getUnityAdsHealth("a-new-secret-value");
  assert.equal(result.status, "configured");
  assert.equal(result.s2sCallbackConfigured, true);
  assert.equal(result.secretConfigured, true);
  assert.equal(JSON.stringify(result).includes("a-new-secret-value"), false);
});

test("whitespace-only secret is treated as missing", () => {
  assert.equal(getUnityAdsHealth("   ").secretConfigured, false);
});
