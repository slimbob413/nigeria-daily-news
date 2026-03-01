import type { ArticleInput, SocialPost } from "./types";

const MAX_CAPTION = 2200;

export function formatForInstagram(article: ArticleInput): SocialPost {
  const hashtags = generateInstagramHashtags(article.headline);
  const hashtagStr = hashtags.map((t) => `#${t}`).join(" ");

  const intro = article.dek || article.excerpt;
  const cta = "\n\nLink in bio for the full story.";

  const body = truncate(intro, MAX_CAPTION - hashtagStr.length - cta.length - 10);
  const content = `${article.headline}\n\n${body}${cta}\n\n.\n.\n.\n${hashtagStr}`;

  return {
    platform: "instagram",
    content,
    hashtags,
    characterCount: content.length,
  };
}

function truncate(text: string, max: number): string {
  if (text.length <= max) return text;
  return text.slice(0, max - 1) + "\u2026";
}

function generateInstagramHashtags(headline: string): string[] {
  const tags: string[] = [
    "NigeriaNews",
    "NaijaUpdate",
    "AfricanNews",
    "Nigeria",
  ];

  const lower = headline.toLowerCase();
  if (lower.includes("politics") || lower.includes("election")) tags.push("NigeriaPolitics", "Governance");
  if (lower.includes("economy") || lower.includes("naira") || lower.includes("business")) tags.push("NigerianBusiness", "AfricanEconomy");
  if (lower.includes("tech") || lower.includes("startup")) tags.push("NaijaTech", "AfricanStartups");
  if (lower.includes("sport") || lower.includes("football")) tags.push("NaijaSports", "AfricanFootball");
  if (lower.includes("entertainment") || lower.includes("nollywood") || lower.includes("music")) tags.push("Nollywood", "NaijaEntertainment");
  if (lower.includes("lagos")) tags.push("Lagos", "LagosLife");
  if (lower.includes("abuja")) tags.push("Abuja", "FCT");

  return tags.slice(0, 15);
}
