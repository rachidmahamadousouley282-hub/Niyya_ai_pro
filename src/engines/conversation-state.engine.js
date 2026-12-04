"use strict";

const STOP_WORDS = new Set([
  "the", "and", "for", "with", "that", "this", "from", "have", "what", "when", "where",
  "your", "you", "are", "was", "were", "can", "could", "would", "should", "about",
  "les", "des", "une", "dans", "pour", "avec", "que", "qui", "quoi", "comment",
  "est", "sont", "mais", "donc", "mon", "ma", "mes", "ton", "ta", "tes", "nous",
  "vous", "sur", "par", "pas", "plus", "bien", "faire", "fait"
]);

function redactStateText(value, maxLength = 180) {
  if (typeof value !== "string") return "";
  return value
    .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, "[contact]")
    .replace(/\b(?:password|passcode|mot de passe|api key|secret|token)\s*[:=]\s*\S+/gi, "[credential]")
    .replace(/\b\+?\d[\d\s().-]{7,}\d\b/g, "[phone]")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLength);
}

function normalizeConversationState(value = {}) {
  const state = value && typeof value === "object" && !Array.isArray(value) ? value : {};
  const cleanList = key => Array.isArray(state[key])
    ? state[key].filter(item => typeof item === "string").slice(-6).map(item => redactStateText(item, 180)).filter(Boolean)
    : [];

  const cursor = state.summary_cursor && typeof state.summary_cursor === "object"
    ? {
        message_id: typeof state.summary_cursor.message_id === "string" ? state.summary_cursor.message_id.slice(0, 64) : null,
        covered_at: typeof state.summary_cursor.covered_at === "string" ? state.summary_cursor.covered_at.slice(0, 40) : null
      }
    : { message_id: null, covered_at: null };

  return {
    version: 1,
    active_topic: redactStateText(state.active_topic, 100),
    open_threads: cleanList("open_threads"),
    closed_threads: cleanList("closed_threads"),
    active_challenges: cleanList("active_challenges"),
    register: state.register === "casual" ? "casual" : "neutral",
    recent_openings: cleanList("recent_openings").slice(-5),
    summary_cursor: cursor
  };
}

function inferTopic(message) {
  const words = redactStateText(message, 260)
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(word => word.length > 2 && !STOP_WORDS.has(word));
  return [...new Set(words)].slice(0, 5).join(" ");
}

function updateConversationState(currentState, {
  userMessage = "",
  assistantReply = "",
  turnType = "sharing",
  summary = null
} = {}) {
  const state = normalizeConversationState(currentState);
  const userText = redactStateText(userMessage, 260);
  const assistantText = redactStateText(assistantReply, 220);
  const normalizedUser = userText.toLowerCase();

  const closesTopic = /\b(thanks,? that'?s all|that'?s all|never mind|forget it|done for now|merci|c'est bon|ça suffit|on change de sujet|passons à autre chose)\b/i.test(normalizedUser);
  const changesTopic = turnType === "topic_change" || /\b(new topic|something else|autre sujet|changeons de sujet)\b/i.test(normalizedUser);

  if (closesTopic || changesTopic) {
    if (state.active_topic) {
      state.closed_threads = [...state.closed_threads, state.active_topic].slice(-6);
    }
    state.active_topic = "";
    state.open_threads = [];
  } else {
    const topic = inferTopic(userText);
    if (topic) state.active_topic = topic;
    const isOpenThread = /[?]|\b(can you|could you|help me|i want|how do i|what should|peux-tu|peux tu|aide-moi|comment faire|je veux)\b/i.test(userText);
    if (isOpenThread && userText) {
      state.open_threads = [...state.open_threads.filter(item => item.toLowerCase() !== userText.toLowerCase()), userText].slice(-6);
    }
  }

  if (/\b(done|finished|j'ai fini|c'est terminé|défi réussi)\b/i.test(normalizedUser)) {
    state.active_challenges = [];
  } else if (/\b(challenge|défi)\b/i.test(assistantText)) {
    state.active_challenges = [...state.active_challenges, assistantText].slice(-4);
  }

  state.register = /\b(hey|yo|lol|lmao|wesh|mdr|ptdr|bro)\b/i.test(normalizedUser) ? "casual" : state.register;

  if (assistantText) {
    const opening = assistantText.split(/[.!?]/)[0].trim().slice(0, 100);
    if (opening) {
      state.recent_openings = [
        ...state.recent_openings.filter(item => item.toLowerCase() !== opening.toLowerCase()),
        opening
      ].slice(-5);
    }
  }

  if (summary && typeof summary === "object") {
    state.summary_cursor = {
      message_id: typeof summary.summary_covered_message_id === "string" ? summary.summary_covered_message_id : null,
      covered_at: summary.summary_covered_at
        ? new Date(summary.summary_covered_at).toISOString()
        : null
    };
  }

  return normalizeConversationState(state);
}

function buildConversationStateContext(state) {
  const normalized = normalizeConversationState(state);
  return JSON.stringify({
    active_topic: normalized.active_topic,
    open_threads: normalized.open_threads,
    closed_threads: normalized.closed_threads,
    active_challenges: normalized.active_challenges,
    register: normalized.register,
    recent_openings: normalized.recent_openings
  }).slice(0, 1400);
}

module.exports = {
  normalizeConversationState,
  updateConversationState,
  buildConversationStateContext,
  inferTopic,
  redactStateText
};
