import type { ArticleInput, SocialPost } from "./types";

const MAX_LINKEDIN = 3000;

export function formatForLinkedIn(article: ArticleInput): SocialPost {
  const hashtags = generateLinkedInHashtags(article.headline);
  const hashtagStr = hashtags.map((t) => `#${t}`).join(" ");

  const intro = article.dek || article.excerpt;
  const body = truncate(intro, MAX_LINKEDIN - hashtagStr.length - article.url.length - 60);

  const content = [
    article.headline,
    "",
    body,
    "",
    `Read the full story: ${article.url}`,
    "",
    hashtagStr,
  ].join("\n");

  return {
    platform: "linkedin",
    content,
    hashtags,
    characterCount: content.length,
  };
}

function truncate(text: string, max: number): string {
  if (text.length <= max) return text;
  return text.slice(0, max - 1) + "\u2026";
}

function generateLinkedInHashtags(headline: string): string[] {
  const tags: string[] = ["Nigeria", "AfricanNews"];
  const lower = headline.toLowerCase();
  if (lower.includes("economy") || lower.includes("business") || lower.includes("naira")) tags.push("NigerianEconomy", "BusinessInAfrica");
  if (lower.includes("tech") || lower.includes("startup")) tags.push("AfricanTech", "NigeriaTech");
  if (lower.includes("politics") || lower.includes("governance")) tags.push("Governance", "Leadership");
  if (lower.includes("oil") || lower.includes("energy")) tags.push("Energy", "OilAndGas");
  return tags.slice(0, 5);
}
