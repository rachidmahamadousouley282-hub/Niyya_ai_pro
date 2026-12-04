"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");

// The route imports the database-backed quota service. Tests replace its
// reward method, so provide a harmless local URL without opening a connection.
process.env.DATABASE_URL ||= "postgresql://test:test@127.0.0.1:5432/test";

const quotaService = require("../src/services/quota.service");
const router = require("../src/routes/ads.routes");
const layer = router.stack.find(item =>
  item.route && item.route.path === "/unity/s2s" && item.route.methods.get
);
assert.ok(layer, "Unity S2S callback route must exist");
const handler = layer.route.stack.at(-1).handle;

const USER_ID = "123e4567-e89b-42d3-a456-426614174000";
const SECRET = "local-test-secret";

function sign(parameters) {
  const input = Object.keys(parameters).sort()
    .map(key => key + "=" + parameters[key])
    .join(",");
  return crypto.createHmac("md5", SECRET).update(input).digest("hex");
}

function createResponse() {
  return {
    statusCode: 200,
    body: null,
    contentType: null,
    headers: {},
    status(code) { this.statusCode = code; return this; },
    set(name, value) { this.headers[name] = value; return this; },
    type(value) { this.contentType = value; return this; },
    send(value) { this.body = value; return this; }
  };
}

test("Unity callback fails closed when the signing secret is missing", async () => {
  const previous = process.env.UNITYADS_S2S_SECRET;
  delete process.env.UNITYADS_S2S_SECRET;
  try {
    const res = createResponse();
    await handler({ query: { sid: USER_ID, oid: "offer-1", hmac: "0".repeat(32) } }, res);
    assert.equal(res.statusCode, 503);
  } finally {
    if (previous === undefined) delete process.env.UNITYADS_S2S_SECRET;
    else process.env.UNITYADS_S2S_SECRET = previous;
  }
});

test("Unity callback rejects an invalid signature without granting a reward", async () => {
  process.env.UNITYADS_S2S_SECRET = SECRET;
  const original = quotaService.grantRewardedVideoAfterVerification;
  let called = false;
  quotaService.grantRewardedVideoAfterVerification = async () => { called = true; };
  try {
    const res = createResponse();
    await handler({ query: { sid: USER_ID, oid: "offer-2", hmac: "0".repeat(32) } }, res);
    assert.equal(res.statusCode, 403);
    assert.equal(called, false);
  } finally {
    quotaService.grantRewardedVideoAfterVerification = original;
  }
});

test("Unity callback verifies the full sorted parameter string and grants once", async () => {
  process.env.UNITYADS_S2S_SECRET = SECRET;
  const original = quotaService.grantRewardedVideoAfterVerification;
  let received = null;
  quotaService.grantRewardedVideoAfterVerification = async event => {
    received = event;
    return { granted: true, messages_added: 10, reason: "ok" };
  };
  try {
    const parameters = { sid: USER_ID, oid: "offer-3" };
    const res = createResponse();
    await handler({ query: { ...parameters, hmac: sign(parameters) } }, res);
    assert.equal(res.statusCode, 200);
    assert.equal(res.body, "1");
    assert.equal(res.headers["Cache-Control"], "no-store");
    assert.deepEqual(received, {
      userId: USER_ID,
      provider: "unity",
      providerEventId: "offer-3"
    });
  } finally {
    quotaService.grantRewardedVideoAfterVerification = original;
  }
});

test("Unity callback acknowledges a previously processed offer idempotently", async () => {
  process.env.UNITYADS_S2S_SECRET = SECRET;
  const original = quotaService.grantRewardedVideoAfterVerification;
  quotaService.grantRewardedVideoAfterVerification = async () => ({
    granted: false,
    messages_added: 0,
    reason: "duplicate"
  });
  try {
    const parameters = { sid: USER_ID, oid: "offer-4" };
    const res = createResponse();
    await handler({ query: { ...parameters, hmac: sign(parameters) } }, res);
    assert.equal(res.statusCode, 200);
    assert.equal(res.body, "1");
  } finally {
    quotaService.grantRewardedVideoAfterVerification = original;
  }
});

test("Unity callback rejects unexpected parameters before reward processing", async () => {
  process.env.UNITYADS_S2S_SECRET = SECRET;
  const original = quotaService.grantRewardedVideoAfterVerification;
  let called = false;
  quotaService.grantRewardedVideoAfterVerification = async () => { called = true; };
  try {
    const parameters = { sid: USER_ID, oid: "offer-5", productid: "unexpected" };
    const res = createResponse();
    await handler({ query: { ...parameters, hmac: sign(parameters) } }, res);
    assert.equal(res.statusCode, 400);
    assert.equal(called, false);
  } finally {
    quotaService.grantRewardedVideoAfterVerification = original;
  }
});

test("Unity callback rejects duplicated query parameters parsed as arrays", async () => {
  process.env.UNITYADS_S2S_SECRET = SECRET;
  const res = createResponse();
  await handler({
    query: { sid: USER_ID, oid: ["offer-6", "offer-7"], hmac: "0".repeat(32) }
  }, res);
  assert.equal(res.statusCode, 400);
});
