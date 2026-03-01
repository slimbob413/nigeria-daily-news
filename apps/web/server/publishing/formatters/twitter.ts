import type { ArticleInput, SocialPost } from "./types";

const MAX_TWEET = 280;

export function formatForTwitter(article: ArticleInput): SocialPost {
  // If we already have an X thread from AI rewrite, use tweet 1
  if (article.xThread && article.xThread.length > 0) {
    const content = `${article.xThread[0]}\n\n${article.url}`;
    return {
      platform: "twitter",
      content,
      hashtags: extractHashtags(article.xThread[0]),
      characterCount: content.length,
    };
  }

  const hashtags = generateNigerianHashtags(article.headline);
  const hashtagStr = hashtags.map((t) => `#${t}`).join(" ");
  const urlLen = 23; // Twitter shortens all URLs to t.co (23 chars)
  const available = MAX_TWEET - urlLen - hashtagStr.length - 4; // 4 for spacing/newlines
  const headline = truncate(article.headline, available);
  const content = `${headline}\n\n${hashtagStr}\n${article.url}`;

  return {
    platform: "twitter",
    content,
    hashtags,
    characterCount: content.length,
  };
}

export function formatTwitterThread(article: ArticleInput): SocialPost[] {
  if (article.xThread && article.xThread.length > 0) {
    return article.xThread.map((tweet, i) => {
      const content = i === 0 ? `${tweet}\n\n${article.url}` : tweet;
      return {
        platform: "twitter",
        content,
        hashtags: extractHashtags(tweet),
        characterCount: content.length,
      };
    });
  }

  // Auto-generate a simple thread from the article
  const posts: SocialPost[] = [];
  const hashtags = generateNigerianHashtags(article.headline);

  posts.push({
    platform: "twitter",
    content: `${truncate(article.headline, 200)}\n\nA thread. ${article.url}`,
    hashtags,
    characterCount: 0,
  });

  const sentences = article.excerpt.split(/(?<=[.!?])\s+/).filter((s) => s.length > 10);
  for (const sentence of sentences.slice(0, 4)) {
    posts.push({
      platform: "twitter",
      content: truncate(sentence, MAX_TWEET),
      hashtags: [],
      characterCount: sentence.length,
    });
  }

  return posts;
}

function truncate(text: string, max: number): string {
  if (text.length <= max) return text;
  return text.slice(0, max - 1) + "\u2026";
}

function extractHashtags(text: string): string[] {
  const matches = text.match(/#\w+/g);
  return matches ? matches.map((m) => m.slice(1)) : [];
}

function generateNigerianHashtags(headline: string): string[] {
  const tags: string[] = ["NigeriaNews"];
  const lower = headline.toLowerCase();
  if (lower.includes("politics") || lower.includes("election") || lower.includes("senate")) tags.push("NigeriaPolitics");
  if (lower.includes("economy") || lower.includes("naira") || lower.includes("business")) tags.push("NaijaEconomy");
  if (lower.includes("tech") || lower.includes("startup")) tags.push("NaijaTech");
  if (lower.includes("sport") || lower.includes("football") || lower.includes("eagles")) tags.push("NaijaSports");
  return tags.slice(0, 3);
}
