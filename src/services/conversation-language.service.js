"use strict";

const SUPPORTED = new Set(["fr", "en", "es", "ar", "de", "pt"]);

const LANGUAGE_PATTERNS = [
  ["en", /\b(?:speak|talk|chat|reply|respond|answer|write)\s+(?:(?:(?:to\s+)?me|with\s+me)\s+)?(?:in\s+)?english\b|\benglish\s+(?:please|from\s+now\s+on)\b|\blet'?s\s+speak\s+english\b|\bparle(?:z)?(?:[-\s]+moi)?\s+anglais\b/i],
  ["fr", /\b(?:speak|talk|chat|reply|respond|answer|write)\s+(?:(?:(?:to\s+)?me|with\s+me)\s+)?(?:in\s+)?french\b|\bfrench\s+(?:please|from\s+now\s+on)\b|\bparle(?:z)?(?:[-\s]+moi)?\s+français\b/i],
  ["es", /\b(?:speak|talk|chat|reply|respond|answer)\s+(?:(?:(?:to\s+)?me|with\s+me)\s+)?(?:in\s+)?spanish\b|\bspanish\s+please\b|\bhabla(?:me)?\s+en\s+español\b/i],
  ["de", /\b(?:speak|talk|chat|reply|respond|answer)\s+(?:(?:(?:to\s+)?me|with\s+me)\s+)?(?:in\s+)?german\b|\bspeak\s+deutsch\b|\bsprich\s+deutsch\b/i],
  ["pt", /\b(?:speak|talk|chat|reply|respond|answer)\s+(?:(?:(?:to\s+)?me|with\s+me)\s+)?(?:in\s+)?portuguese\b|\bfala(?: comigo)?\s+português\b/i],
  ["ar", /\b(?:speak|talk|chat|reply|respond|answer)\s+(?:(?:(?:to\s+)?me|with\s+me)\s+)?(?:in\s+)?arabic\b|\bتحدث\s+(?:معي\s+)?(?:بالعربية|عربي)\b/i]
];

function explicitLanguage(text) {
  if (typeof text !== "string") return null;
  for (const [language, pattern] of LANGUAGE_PATTERNS) {
    if (pattern.test(text)) return language;
  }
  return null;
}

function resolveConversationLanguage(message, history = [], interfaceLanguage = "fr") {
  let selected = SUPPORTED.has(interfaceLanguage) ? interfaceLanguage : "fr";
  const turns = [
    ...(Array.isArray(history) ? history : []),
    { role: "user", content: typeof message === "string" ? message : "" }
  ];
  for (const turn of turns) {
    if (turn && turn.role === "user") {
      const requested = explicitLanguage(turn.content);
      if (requested) selected = requested;
    }
  }
  return selected;
}

module.exports = { explicitLanguage, resolveConversationLanguage };
