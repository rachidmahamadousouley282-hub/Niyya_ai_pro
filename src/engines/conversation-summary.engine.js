"use strict";

const { query } = require("../config/database");
const memoryEngine = require("./memory.engine");
const { generateConversationSummary } = require("../services/ai.service");

const SUMMARY_WINDOW_SIZE = 18;
const SUMMARY_BATCH_SIZE = 24;
const SUMMARY_MIN_BATCH_SIZE = 12;
const inFlight = new Set();

function redactSensitiveText(value) {
  if (typeof value !== "string") return "";
  return value
    .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, "[redacted email]")
    .replace(/\b(?:password|passcode|mot de passe|api key|clé api|secret|access token|token)\s*[:=]\s*\S+/gi, "[redacted credential]")
    .replace(/\b\+?\d[\d\s().-]{7,}\d\b/g, "[redacted phone]")
    .slice(0, 1800);
}

function normalizeSummaryMessages(rows = []) {
  return rows
    .filter(row => row && ["user", "assistant"].includes(row.role))
    .map(row => ({
      id: row.id,
      role: row.role,
      content: redactSensitiveText(row.content),
      created_at: row.created_at
    }))
    .filter(row => row.content.trim());
}

/**
 * Summarize only messages that have fallen outside the live history window.
 * The cursor is advanced only after a successful provider response and save.
 * If the process restarts, the same unsummarized window is safely retried.
 */
async function maybeSummarizeConversation({
  userId,
  characterId,
  conversationId,
  language = "en"
}) {
  if (!userId || !characterId || !conversationId) {
    throw new TypeError("Conversation summary identity is incomplete.");
  }

  if (inFlight.has(conversationId)) return { status: "busy" };
  inFlight.add(conversationId);

  try {
    const existing = await memoryEngine.getConversationSummary({
      userId,
      characterId,
      conversationId
    });

    const recentResult = await query(
      `SELECT id, created_at
       FROM public.messages
       WHERE conversation_id = $1
         AND role IN ('user', 'assistant')
       ORDER BY created_at DESC, id DESC
       LIMIT $2`,
      [conversationId, SUMMARY_WINDOW_SIZE]
    );

    if (recentResult.rows.length < SUMMARY_WINDOW_SIZE) {
      return { status: "not_enough_history" };
    }

    const oldestRecent = recentResult.rows[recentResult.rows.length - 1];
    const hasCursor = Boolean(existing?.summary_covered_at && existing?.summary_covered_message_id);
    const cursorAt = hasCursor ? existing.summary_covered_at : null;
    const cursorId = hasCursor ? existing.summary_covered_message_id : null;

    const olderResult = await query(
      `SELECT id, role, content, created_at
       FROM public.messages
       WHERE conversation_id = $1
         AND role IN ('user', 'assistant')
         AND (created_at, id) < ($2::timestamptz, $3::uuid)
         AND (
           $4::timestamptz IS NULL
           OR (created_at, id) > ($4::timestamptz, $5::uuid)
         )
       ORDER BY created_at ASC, id ASC
       LIMIT $6`,
      [
        conversationId,
        oldestRecent.created_at,
        oldestRecent.id,
        cursorAt,
        cursorId,
        SUMMARY_BATCH_SIZE
      ]
    );

    const messages = normalizeSummaryMessages(olderResult.rows);
    if (messages.length < SUMMARY_MIN_BATCH_SIZE) {
      return { status: "waiting_for_more_messages", pending: messages.length };
    }

    const generated = await generateConversationSummary({
      previousSummary: redactSensitiveText(existing?.summary || "").slice(0, 2400),
      messages,
      language
    });

    if (!generated || !generated.summary) {
      return { status: "provider_unavailable" };
    }

    const lastMessage = olderResult.rows[olderResult.rows.length - 1];
    const saved = await memoryEngine.saveConversationSummary({
      userId,
      characterId,
      conversationId,
      summary: generated.summary,
      messagesCount: Number(existing?.messages_count || 0) + olderResult.rows.length,
      summaryCoveredAt: lastMessage.created_at,
      summaryCoveredMessageId: lastMessage.id,
      summarySchemaVersion: 1
    });

    if (!saved) return { status: "stale_worker" };

    return {
      status: "saved",
      messagesSummarized: olderResult.rows.length,
      provider: generated.provider,
      model: generated.model,
      usage: generated.usage
    };
  } finally {
    inFlight.delete(conversationId);
  }
}

module.exports = {
  maybeSummarizeConversation,
  redactSensitiveText,
  normalizeSummaryMessages
};
