import type { ArticleInput, SocialPost } from "./types";

const MAX_FB = 500; // Practical limit for engagement

export function formatForFacebook(article: ArticleInput): SocialPost {
  const hashtags = generateHashtags(article.headline);
  const hashtagStr = hashtags.map((t) => `#${t}`).join(" ");

  const intro = article.dek || article.excerpt;
  const body = truncate(intro, MAX_FB - hashtagStr.length - article.url.length - 10);

  const content = `${body}\n\n${hashtagStr}\n\nRead more: ${article.url}`;

  return {
    platform: "facebook",
    content,
    hashtags,
    characterCount: content.length,
  };
}

function truncate(text: string, max: number): string {
  if (text.length <= max) return text;
  return text.slice(0, max - 1) + "\u2026";
}

function generateHashtags(headline: string): string[] {
  const tags: string[] = ["NigeriaNews"];
  const lower = headline.toLowerCase();
  if (lower.includes("lagos")) tags.push("Lagos");
  if (lower.includes("abuja")) tags.push("Abuja");
  if (lower.includes("economy") || lower.includes("naira")) tags.push("NigerianEconomy");
  if (lower.includes("politics") || lower.includes("election")) tags.push("NigeriaPolitics");
  if (lower.includes("sport") || lower.includes("football")) tags.push("NigeriaSports");
  return tags.slice(0, 4);
}
