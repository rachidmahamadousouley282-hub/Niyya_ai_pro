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
  en: Object.freeze({
    ack: "Turn type: acknowledgment. Respond naturally and briefly. Do not add an artificial follow-up question.",
    surprise: "Turn type: surprise or reaction. Acknowledge the user's reaction without giving an unrequested lecture.",
    question: "Turn type: question. Answer the question directly before adding useful context.",
    sharing: "Turn type: sharing. Acknowledge the details the user provided and respond to what matters.",
    challenge_response: "Turn type: challenge response. Continue the specific challenge present in the recent conversation.",
    topic_change: "Turn type: topic change. Follow the new subject without forcing the previous topic back into the conversation.",
    closure: "Turn type: closure. End naturally and warmly; do not pressure the user to continue.",
    memory_command: "Turn type: memory request. Follow the user's memory instruction precisely and never invent a saved memory."
  }),
  fr: Object.freeze({
    ack: "Type de tour : acquiescement. Réponds naturellement et brièvement, sans ajouter une question artificielle.",
    surprise: "Type de tour : réaction de surprise. Réagis à l'émotion ou à l'étonnement, sans réciter une explication non demandée.",
    question: "Type de tour : question. Réponds directement à la question avant d'ajouter du contexte utile.",
    sharing: "Type de tour : partage. Accueille les détails donnés et réponds à ce qui compte pour l'utilisateur.",
    challenge_response: "Type de tour : réponse à un défi ou une proposition récente. Tiens compte du défi réellement présent dans l'historique.",
    topic_change: "Type de tour : changement de sujet. Suis le nouveau sujet sans ramener de force la conversation précédente.",
    closure: "Type de tour : clôture. Termine naturellement et chaleureusement, sans pousser l'utilisateur à continuer.",
    memory_command: "Type de tour : demande concernant la mémoire. Respecte précisément la demande, sans inventer de souvenir."
  })
});

function analyzeTurn({ message, history = [], language = "en" } = {}) {
  const text = typeof message === "string" ? message.trim() : "";
  const normalized = text.toLocaleLowerCase("en");
  const words = normalized.match(/[\p{L}\p{N}']+/gu) || [];
  const recent = Array.isArray(history)
    ? history.filter(item => item && item.role === "assistant" && typeof item.content === "string").slice(-2)
    : [];
  const previousAssistant = recent.map(item => item.content.toLocaleLowerCase("en")).join(" ");

  let act = "sharing";

  if (/\b(remember this|don't forget|do not forget|save this|keep this in memory|souviens[- ]toi|rappelle[- ]toi|n'oublie pas|garde en mémoire)\b/u.test(normalized)) {
    act = "memory_command";
  } else if (/\b(goodbye|bye|see you|good night|i have to go|gotta go|that's all|that is all|i'm leaving|au revoir|à bientôt|a bientot|bonne nuit|à plus|a plus|je dois y aller|c'est tout)\b/u.test(normalized)) {
    act = "closure";
  } else if (
    /\b(challenge|your turn|give it a try|prove it|défi|à toi de jouer|essaie|essaye|prouve[- ]le)\b/u.test(previousAssistant) &&
    words.length <= 18
  ) {
    act = "challenge_response";
  } else if (/\b(by the way|new topic|different subject|changing the subject|anyway|au fait|autre sujet|changeons de sujet|rien à voir)\b/u.test(normalized)) {
    act = "topic_change";
  } else if (
    words.length <= 6 &&
    /^(ok(ay)?|yes|no|yeah|yep|nope|sure|thanks|thank you|thx|got it|i see|exactly|understood|haha+|lol|d'accord|oui|non|merci|bien sûr|bien sur|exactement|je vois|compris|mdr|ptdr|👍|👌)[.!? ]*$/u.test(normalized)
  ) {
    act = "ack";
  } else if (/\b(wow|whoa|what|seriously|really|amazing|unbelievable|no way|waouh|hein|quoi|sérieux|serieux|vraiment|incroyable)\b/u.test(normalized)) {
    act = "surprise";
  } else if (/[?？]/u.test(text) || /^(why|how|when|where|who|what|which|can you|could you|would you|is it|do you|pourquoi|comment|quand|où|ou|qui|quoi|est-ce que)\b/u.test(normalized)) {
    act = "question";
  }

  const locale = String(language || "en").toLowerCase().split("-")[0] === "fr" ? "fr" : "en";
  return {
    act,
    guidance: GUIDANCE[locale][act],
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
