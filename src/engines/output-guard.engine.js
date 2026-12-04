"use strict";

function normalizeSentence(sentence) {
  return sentence
    .normalize("NFKC")
    .toLocaleLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function detectLanguageDrift(output, language) {
  const expected = String(language || "en").toLowerCase().split("-")[0];
  if (!["en", "fr"].includes(expected)) return false;

  const words = normalizeSentence(output).split(" ").filter(Boolean);
  if (words.length < 8) return false;

  const englishCues = new Set([
    "the", "and", "you", "your", "with", "because", "what", "this", "that",
    "can", "will", "from", "have", "are", "for", "not", "just", "but", "about"
  ]);
  const frenchCues = new Set([
    "je", "tu", "vous", "nous", "avec", "mais", "parce", "quoi", "comment",
    "pourquoi", "une", "des", "les", "dans", "est", "sont", "pas", "mon",
    "ton", "que", "qui", "pour", "sur"
  ]);

  const englishCount = words.filter(word => englishCues.has(word)).length;
  const frenchCount = words.filter(word => frenchCues.has(word)).length;

  if (expected === "en") {
    return frenchCount >= 3 && frenchCount >= englishCount + 2 && frenchCount / words.length >= 0.18;
  }
  return englishCount >= 3 && englishCount >= frenchCount + 2 && englishCount / words.length >= 0.18;
}

function detectTruncatedEnding(output, language = "en") {
  if (typeof output !== "string" || output.trim().length < 80) return false;
  const trimmed = output.trim();
  if (/[,:;]$/.test(trimmed) || /[([{]$/.test(trimmed)) return true;

  const locale = String(language || "en").toLowerCase().split("-")[0];
  if (locale !== "en" && locale !== "fr") return false;
  const lastWord = normalizeSentence(trimmed).split(" ").filter(Boolean).at(-1);
  const danglingWords = locale === "fr"
    ? new Set(["et", "mais", "parce", "avec", "pour", "de", "des", "du", "le", "la", "un", "une", "ou", "que", "qui", "dont"])
    : new Set(["and", "but", "because", "with", "to", "from", "of", "for", "the", "a", "an", "or", "that", "which", "who", "when", "if"]);
  return danglingWords.has(lastWord);
}

function inspectGeneratedOutput(output, options = {}) {
  if (typeof output !== "string" || !output.trim()) {
    return {
      valid: false,
      shouldRetry: true,
      reasons: ["empty_output"]
    };
  }

  const sentences = output
    .split(/(?<=[.!?。！？])\s+/u)
    .map(normalizeSentence)
    .filter(sentence => sentence.length >= 24);

  const seen = new Set();
  const repeated = new Set();

  for (const sentence of sentences) {
    if (seen.has(sentence)) repeated.add(sentence);
    seen.add(sentence);
  }

  const reasons = [];
  if (repeated.size) reasons.push("repeated_sentence");
  const normalizedReply = normalizeSentence(output);
  const recentReplies = Array.isArray(options.recentReplies) ? options.recentReplies : [];
  if (normalizedReply.length >= 60 && recentReplies.some(previous => {
    const normalizedPrevious = normalizeSentence(previous || "");
    return normalizedPrevious.length >= 60 && normalizedPrevious === normalizedReply;
  })) reasons.push("repeated_reply");

  if (/\b(as an ai(?: language model)?|i am an ai|i'm just an ai|en tant qu'?ia|je suis une ia)\b/i.test(output)) {
    reasons.push("generic_ai_phrase");
  }

  if (detectLanguageDrift(output, options.language)) {
    reasons.push("language_drift");
  }

  if (detectTruncatedEnding(output, options.language)) {
    reasons.push("truncated_output");
  }

  const opening = normalizeSentence(output.split(/[.!?。！？]/u)[0] || "");
  const recentOpenings = Array.isArray(options.recentOpenings) ? options.recentOpenings : [];
  if (
    opening.length >= 24 &&
    recentOpenings.some(item => {
      const previous = normalizeSentence(item || "");
      return previous.length >= 24 && (previous === opening || previous.startsWith(opening) || opening.startsWith(previous));
    })
  ) {
    reasons.push("repeated_opening");
  }

  return {
    valid: true,
    shouldRetry: reasons.length > 0,
    reasons
  };
}

function combineUsage(first, second) {
  if (!first && !second) return null;
  if (!first) return second;
  if (!second) return first;

  const combined = { ...first, ...second };
  for (const key of ["prompt_tokens", "completion_tokens", "total_tokens"]) {
    if (Number.isFinite(first[key]) && Number.isFinite(second[key])) {
      combined[key] = first[key] + second[key];
    }
  }
  return combined;
}

module.exports = {
  inspectGeneratedOutput,
  detectLanguageDrift,
  combineUsage
};
