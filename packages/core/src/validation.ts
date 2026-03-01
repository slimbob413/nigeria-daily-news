import type { ArticleDraft, ValidationResult } from "./types";

const BANNED_PHRASES = [
  "in today's fast-paced world",
  "delve into",
  "game-changer",
  "unprecedented",
  "revolutionary"
];

const HEDGING_PHRASES = [
  "reportedly",
  "it is believed",
  "some say",
  "many believe",
  "rumour has it",
  "rumor has it"
];

export function validateDraft(draft: Pick<ArticleDraft, "body" | "headline" | "tiktokScript">): ValidationResult {
  const body = draft.body.trim();
  const issues: string[] = [];

  if (draft.headline.trim().length < 12) {
    issues.push("Headline is too short to be clear.");
  }
  if (draft.headline.trim().length > 110) {
    issues.push("Headline is too long for web and social display.");
  }
  if (body.length < 280) {
    issues.push("Body is too short for a clear article.");
  }
  if (body.length > 2200) {
    issues.push("Body is too long for the V1 editorial profile.");
  }
  if (!/Nigeria|Nigerian/i.test(body)) {
    issues.push("Body is missing a Nigeria-specific angle.");
  }
  for (const phrase of BANNED_PHRASES) {
    if (body.toLowerCase().includes(phrase)) {
      issues.push(`Contains banned phrase: "${phrase}"`);
    }
  }
  for (const phrase of HEDGING_PHRASES) {
    if (body.toLowerCase().includes(phrase)) {
      issues.push(`Uses vague hedging phrase: "${phrase}"`);
    }
  }

  const averageSentenceLength = getAverageSentenceLength(body);
  if (averageSentenceLength > 20) {
    issues.push("Sentences are too long for the plain-language target.");
  }
  if (averageSentenceLength < 6) {
    issues.push("Sentences are too choppy and may feel robotic.");
  }

  const sentenceCount = body.split(/[.!?]/).map((value) => value.trim()).filter(Boolean).length;
  if (sentenceCount < 4) {
    issues.push("Body does not have enough factual detail yet.");
  }

  const uniqueWordRatio = getUniqueWordRatio(body);
  if (uniqueWordRatio < 0.42) {
    issues.push("Body repeats itself too much and needs a cleaner rewrite.");
  }

  const tiktokWordCount = draft.tiktokScript.trim().split(/\s+/).filter(Boolean).length;
  if (tiktokWordCount < 25 || tiktokWordCount > 120) {
    issues.push("TikTok script length is outside the 30-60 second target.");
  }

  const humanityScore = Math.max(0.2, Math.min(0.98, 1 - issues.length * 0.12));
  const clarityScore = Math.max(
    0.2,
    Math.min(0.98, 1 - Math.abs(averageSentenceLength - 14) * 0.03 - (1 - uniqueWordRatio) * 0.2)
  );
  return {
    ok: issues.length === 0,
    issues,
    humanityScore,
    clarityScore,
    needsHumanReview: issues.length > 0
  };
}

function getAverageSentenceLength(body: string): number {
  const sentences = body.split(/[.!?]/).map((value) => value.trim()).filter(Boolean);
  if (sentences.length === 0) {
    return 0;
  }
  const words = body.split(/\s+/).filter(Boolean);
  return words.length / sentences.length;
}

function getUniqueWordRatio(body: string): number {
  const words = body
    .toLowerCase()
    .split(/\s+/)
    .map((word) => word.replace(/[^a-z0-9]/g, ""))
    .filter(Boolean);
  if (words.length === 0) {
    return 0;
  }
  return new Set(words).size / words.length;
}
