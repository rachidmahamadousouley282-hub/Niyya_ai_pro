"use strict";

const TURN_TYPES = Object.freeze([
  "ack",
  "surprise",
  "question",
  "sharing",
  "challenge_response",
  "topic_change",
  "closure",
  "memory_command"
]);

const TOKEN_BUDGETS = Object.freeze({
  ack: 96,
  surprise: 128,
  question: 260,
  sharing: 220,
  challenge_response: 220,
  topic_change: 180,
  closure: 72,
  memory_command: 128
});

const GUIDANCE = Object.freeze({
  ack: "Type de tour : acquiescement. Réponds naturellement et brièvement, sans ajouter une question artificielle.",
  surprise: "Type de tour : réaction de surprise. Réagis à l'émotion ou à l'étonnement, sans réciter une explication non demandée.",
  question: "Type de tour : question. Réponds directement à la question avant d'ajouter du contexte utile.",
  sharing: "Type de tour : partage. Accueille les détails donnés et réponds à ce qui compte pour l'utilisateur.",
  challenge_response: "Type de tour : réponse à un défi ou une proposition récente. Tiens compte du défi réellement présent dans l'historique.",
  topic_change: "Type de tour : changement de sujet. Suis le nouveau sujet sans ramener de force la conversation précédente.",
  closure: "Type de tour : clôture. Termine chaleureusement et ne pousse pas l'utilisateur à continuer.",
  memory_command: "Type de tour : demande concernant la mémoire. Respecte précisément la demande, sans inventer de souvenir."
});

function analyzeTurn({ message, history = [] } = {}) {
  const text = typeof message === "string" ? message.trim() : "";
  const normalized = text.toLocaleLowerCase("fr");
  const words = normalized.match(/[\p{L}\p{N}']+/gu) || [];
  const recent = Array.isArray(history)
    ? history.filter(item => item && item.role === "assistant" && typeof item.content === "string").slice(-2)
    : [];
  const previousAssistant = recent.map(item => item.content.toLocaleLowerCase("fr")).join(" ");

  let act = "sharing";

  if (/\b(souviens[- ]toi|rappelle[- ]toi|n'oublie pas|garde en mémoire|remember this|don't forget|save this)\b/u.test(normalized)) {
    act = "memory_command";
  } else if (/\b(au revoir|à bientôt|a bientot|bonne nuit|à plus|a plus|bye|see you|je dois y aller)\b/u.test(normalized)) {
    act = "closure";
  } else if (
    /\b(défi|challenge|à toi de jouer|essaie|essaye|prouve[- ]le)\b/u.test(previousAssistant) &&
    words.length <= 18
  ) {
    act = "challenge_response";
  } else if (/\b(sinon|au fait|autre sujet|changeons de sujet|rien à voir|by the way|new topic)\b/u.test(normalized)) {
    act = "topic_change";
  } else if (
    words.length <= 6 &&
    /^(ok(ay)?|oui|non|d'accord|dac|merci|thanks|thx|bien sûr|bien sur|exactement|je vois|compris|haha+|mdr|lol|👍|👌)[.!? ]*$/u.test(normalized)
  ) {
    act = "ack";
  } else if (/\b(wow|waouh|hein|quoi|sérieux|serieux|vraiment|incroyable|no way|really)\b/u.test(normalized)) {
    act = "surprise";
  } else if (/[?？]/u.test(text) || /^(pourquoi|comment|quand|où|ou|qui|quoi|est-ce que|can you|what|why|how|when|where)\b/u.test(normalized)) {
    act = "question";
  }

  return {
    act,
    guidance: GUIDANCE[act],
    maxCompletionTokens: TOKEN_BUDGETS[act]
  };
}

function getCompletionTokenBudget(turnType) {
  return TOKEN_BUDGETS[TURN_TYPES.includes(turnType) ? turnType : "sharing"];
}

module.exports = {
  TURN_TYPES,
  TOKEN_BUDGETS,
  analyzeTurn,
  getCompletionTokenBudget
};
