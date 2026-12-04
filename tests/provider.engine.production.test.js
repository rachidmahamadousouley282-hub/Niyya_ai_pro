"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const providerEngine = require("../src/engines/provider.engine");

function withEnvironment(values, callback) {
  const previous = {};
  for (const key of Object.keys(values)) {
    previous[key] = process.env[key];
    if (values[key] === undefined) delete process.env[key];
    else process.env[key] = values[key];
  }

  try {
    return callback();
  } finally {
    for (const key of Object.keys(values)) {
      if (previous[key] === undefined) delete process.env[key];
      else process.env[key] = previous[key];
    }
  }
}

test("production cannot use the mock provider", () => {
  withEnvironment({
    NODE_ENV: "production",
    AI_PROVIDER: "mock"
  }, () => {
    assert.throws(
      () => providerEngine.getProviderConfig(),
      /mock est interdit en production/
    );
  });
});

test("production mock status is unavailable and contains no credentials", () => {
  withEnvironment({
    NODE_ENV: "production",
    AI_PROVIDER: "mock"
  }, () => {
    const status = providerEngine.getProviderStatus();
    assert.equal(status.provider, "mock");
    assert.equal(status.ready, false);
    assert.equal(status.blocked, true);
    assert.equal(status.configured, true);
    assert.equal(JSON.stringify(status).includes("TOKEN"), false);
    assert.equal(JSON.stringify(status).includes("SECRET"), false);
  });
});

test("development can still use the mock provider", () => {
  withEnvironment({
    NODE_ENV: "development",
    AI_PROVIDER: "mock"
  }, () => {
    assert.equal(providerEngine.getProviderConfig().provider, "mock");
    assert.equal(providerEngine.getProviderStatus().ready, true);
  });
});

test("Cloudflare status is unavailable when credentials are missing", () => {
  withEnvironment({
    NODE_ENV: "production",
    AI_PROVIDER: "cloudflare",
    CLOUDFLARE_ACCOUNT_ID: undefined,
    CLOUDFLARE_API_TOKEN: undefined
  }, () => {
    const status = providerEngine.getProviderStatus();
    assert.equal(status.provider, "cloudflare");
    assert.equal(status.configured, false);
    assert.equal(status.ready, false);
    assert.equal(status.blocked, false);
    assert.equal(providerEngine.getAvailableProviders().find(
      item => item.name === "cloudflare"
    ).configured, false);
  });
});
