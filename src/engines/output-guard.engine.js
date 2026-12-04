"use strict";

function normalizeSentence(sentence) {
  return sentence
    .normalize("NFKC")
    .toLocaleLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function inspectGeneratedOutput(output) {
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

  const reasons = repeated.size ? ["repeated_sentence"] : [];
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
  combineUsage
};
