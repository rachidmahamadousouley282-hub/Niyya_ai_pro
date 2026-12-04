"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");

process.env.DATABASE_URL ||= "postgres://niyya_test:niyya_test@127.0.0.1:5432/niyya_test";

const database = require("../src/config/database");
const memoryEngine = require("../src/engines/memory.engine");
const aiService = require("../src/services/ai.service");

let queryQueue = [];
let savedSummary = null;

database.query = async () => queryQueue.shift() || { rows: [] };
memoryEngine.getConversationSummary = async () => ({
  summary: "Existing short summary.",
  messages_count: 4,
  summary_covered_at: null,
  summary_covered_message_id: null
});
memoryEngine.saveConversationSummary = async args => {
  savedSummary = args;
  return args;
};
aiService.generateConversationSummary = async ({ previousSummary, messages, language }) => ({
  summary: `${previousSummary} Updated with ${messages.length} older messages in ${language}.`,
  provider: "cloudflare",
  model: "test-model",
  usage: { total_tokens: 90 }
});

const summaryEngine = require("../src/engines/conversation-summary.engine");

const USER_ID = "123e4567-e89b-42d3-a456-426614174000";
const CHARACTER_ID = "123e4567-e89b-42d3-a456-426614174001";
const CONVERSATION_ID = "123e4567-e89b-42d3-a456-426614174002";

function makeRecentRows() {
  return Array.from({ length: 18 }, (_, index) => ({
    id: `123e4567-e89b-42d3-a456-42661417${String(index + 1000).slice(-4)}`,
    created_at: new Date(Date.UTC(2026, 0, 30 - index))
  }));
}

function makeOlderRows(count = 12) {
  return Array.from({ length: count }, (_, index) => ({
    id: `223e4567-e89b-42d3-a456-42661417${String(index + 1000).slice(-4)}`,
    role: index % 2 === 0 ? "user" : "assistant",
    content: index % 2 === 0 ? `User shared a stable preference ${index}.` : `Character acknowledged preference ${index}.`,
    created_at: new Date(Date.UTC(2026, 0, 1 + index))
  }));
}

test("redacts contact details and credentials before summarization", () => {
  const result = summaryEngine.redactSensitiveText(
    "Email: rachid@example.com. password: secret-value. Phone +227 90 00 00 00."
  );
  assert.doesNotMatch(result, /rachid@example\.com/);
  assert.doesNotMatch(result, /secret-value/);
  assert.doesNotMatch(result, /\+227 90 00 00 00/);
  assert.match(result, /redacted/);
});

test("summarizes only older messages outside the active history window", async () => {
  queryQueue = [
    { rows: makeRecentRows() },
    { rows: makeOlderRows(12) }
  ];
  savedSummary = null;

  const result = await summaryEngine.maybeSummarizeConversation({
    userId: USER_ID,
    characterId: CHARACTER_ID,
    conversationId: CONVERSATION_ID,
    language: "en"
  });

  assert.equal(result.status, "saved");
  assert.equal(result.messagesSummarized, 12);
  assert.equal(savedSummary.messagesCount, 16);
  assert.equal(savedSummary.summarySchemaVersion, 1);
  assert.equal(savedSummary.summaryCoveredMessageId, makeOlderRows(12)[11].id);
  assert.match(savedSummary.summary, /12 older messages in en/);
});

test("waits until at least twelve older messages are ready", async () => {
  queryQueue = [
    { rows: makeRecentRows() },
    { rows: makeOlderRows(8) }
  ];
  savedSummary = null;

  const result = await summaryEngine.maybeSummarizeConversation({
    userId: USER_ID,
    characterId: CHARACTER_ID,
    conversationId: CONVERSATION_ID,
    language: "en"
  });

  assert.equal(result.status, "waiting_for_more_messages");
  assert.equal(result.pending, 8);
  assert.equal(savedSummary, null);
});
