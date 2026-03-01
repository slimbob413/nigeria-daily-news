import type { ArticleInput, SocialPost } from "./types";

const MAX_CAPTION = 2200;

export function formatForTikTok(article: ArticleInput): SocialPost {
  // Use AI-generated TikTok caption if available
  if (article.tiktokCaption) {
    const hashtags = generateTikTokHashtags(article.headline);
    const hashtagStr = hashtags.map((t) => `#${t}`).join(" ");
    const content = `${article.tiktokCaption}\n\n${hashtagStr}`;

    return {
      platform: "tiktok",
      content,
      hashtags,
      characterCount: content.length,
    };
  }

  const hashtags = generateTikTokHashtags(article.headline);
  const hashtagStr = hashtags.map((t) => `#${t}`).join(" ");

  const hook = article.headline.length > 80 ? article.headline.slice(0, 77) + "..." : article.headline;
  const body = article.dek || article.excerpt;
  const preview = truncate(body, MAX_CAPTION - hook.length - hashtagStr.length - 20);

  const content = `${hook}\n\n${preview}\n\n${hashtagStr}`;

  return {
    platform: "tiktok",
    content,
    hashtags,
    characterCount: content.length,
  };
}

function truncate(text: string, max: number): string {
  if (text.length <= max) return text;
  return text.slice(0, max - 1) + "\u2026";
}

function generateTikTokHashtags(headline: string): string[] {
  const tags: string[] = [
    "NigeriaNews",
    "naija",
    "fyp",
    "foryou",
    "newstok",
  ];

  const lower = headline.toLowerCase();
  if (lower.includes("politics") || lower.includes("election")) tags.push("nigeriapolitics");
  if (lower.includes("economy") || lower.includes("naira")) tags.push("naijaeconomy");
  if (lower.includes("tech")) tags.push("naijatechie");
  if (lower.includes("sport") || lower.includes("football")) tags.push("naijasports");
  if (lower.includes("entertainment") || lower.includes("nollywood")) tags.push("nollywood");

  return tags.slice(0, 10);
}
