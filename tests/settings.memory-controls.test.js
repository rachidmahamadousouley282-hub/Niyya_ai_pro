"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");

process.env.DATABASE_URL ||= "postgres://niyya_test:niyya_test@127.0.0.1:5432/niyya_test";

const database = require("../src/config/database");
let queryQueue = [];
let recordedQueries = [];
database.query = async (sql, params = []) => {
  recordedQueries.push({ sql, params });
  return queryQueue.length ? queryQueue.shift() : { rows: [], rowCount: 0 };
};

const router = require("../src/routes/settings.routes");

function response() {
  return {
    statusCode: 200,
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; }
  };
}

function handler(method, path) {
  const layer = router.stack.find(item =>
    item.route && item.route.path === path && item.route.methods[method]
  );
  assert.ok(layer, `Route ${method.toUpperCase()} ${path} exists`);
  return layer.route.stack.at(-1).handle;
}

function sameOriginRequest(body = {}) {
  return {
    user: { id: "123e4567-e89b-42d3-a456-426614174000" },
    body,
    get(name) {
      return ({
        origin: "https://charit-ai.example",
        host: "charit-ai.example",
        "sec-fetch-site": "same-origin"
      })[name.toLowerCase()];
    }
  };
}

test("settings default language is English and memory preference is returned", async () => {
  queryQueue = [{ rows: [{
    language_code: null,
    response_length: "normal",
    thinking_pause: true,
    memory_enabled: false
  }] }];
  recordedQueries = [];
  const res = response();
  await handler("get", "/")(sameOriginRequest(), res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.settings.language, "en");
  assert.equal(res.body.settings.memoryEnabled, false);
});

test("memory can be disabled through the settings endpoint", async () => {
  queryQueue = [{ rows: [{ memory_enabled: false }] }];
  recordedQueries = [];
  const res = response();
  await handler("patch", "/memory")(sameOriginRequest({ memoryEnabled: false }), res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.memoryEnabled, false);
  assert.match(recordedQueries[0].sql, /memory_enabled = \$1/);
});

test("memory review endpoint returns only the signed-in user's memory", async () => {
  queryQueue = [
    { rows: [{ memory_enabled: true }] },
    { rows: [{ id: "personal-1", fact_text: "A preference" }] },
    { rows: [{ id: "character-1", character_name: "Clara", content: "A story detail" }] },
    { rows: [{ conversation_id: "summary-1", character_name: "Clara", summary: "A short summary" }] }
  ];
  recordedQueries = [];
  const res = response();
  await handler("get", "/memory")(sameOriginRequest(), res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.memoryEnabled, true);
  assert.equal(res.body.personalMemories.length, 1);
  assert.equal(res.body.characterMemories.length, 1);
  assert.equal(res.body.conversationSummaries.length, 1);
  assert.ok(recordedQueries.every(item => item.params[0] === "123e4567-e89b-42d3-a456-426614174000"));
});

test("clear-all memory disables future memory and removes relationship data", async () => {
  queryQueue = [{ rows: [{
    personal_memories_deleted: 2,
    character_relationships_deleted: 3,
    memory_enabled: false
  }] }];
  recordedQueries = [];
  const res = response();
  await handler("delete", "/memory")(sameOriginRequest(), res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.memoryEnabled, false);
  assert.equal(res.body.personalMemoriesDeleted, 2);
  assert.equal(res.body.characterRelationshipsDeleted, 3);
  assert.match(recordedQueries[0].sql, /DELETE FROM public\.character_relationships/);
  assert.match(recordedQueries[0].sql, /memory_enabled = FALSE/);
});

test("invalid memory preference is rejected", async () => {
  queryQueue = [];
  recordedQueries = [];
  const res = response();
  await handler("patch", "/memory")(sameOriginRequest({ memoryEnabled: "false" }), res);
  assert.equal(res.statusCode, 400);
  assert.equal(recordedQueries.length, 0);
});
