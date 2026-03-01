import { getEnv } from "@newsroom/config";
import type { RawItemInput, SourceAdapter } from "@newsroom/core";

interface WorldNewsArticle {
  title?: string;
  text?: string;
  url?: string;
  author?: string;
  publish_date?: string;
  image?: string;
}

interface RSSItem {
  title: string;
  contentSnippet: string;
  content: string;
  link: string;
  creator: string;
  isoDate: string;
  pubDate: string;
  categories: string[];
  imageUrl?: string;
}

async function parseRSSFeed(feedUrl: string): Promise<RSSItem[]> {
  const res = await fetch(feedUrl, {
    signal: AbortSignal.timeout(15_000),
    headers: { "User-Agent": "NaijaNewsBot/1.0" },
  });
  if (!res.ok) throw new Error(`RSS fetch failed: ${res.status} ${res.statusText}`);
  const xml = await res.text();

  const items: RSSItem[] = [];
  const itemRegex = /<item>([\s\S]*?)<\/item>/gi;
  let match: RegExpExecArray | null;

  while ((match = itemRegex.exec(xml)) !== null) {
    const block = match[1];
    const tag = (name: string): string => {
      const r = new RegExp(`<${name}[^>]*>(?:<!\\[CDATA\\[)?(.*?)(?:\\]\\]>)?</${name}>`, "is");
      const m = r.exec(block);
      return m ? m[1].trim() : "";
    };

    const categoriesRaw =
      block.match(/<category[^>]*>(?:<!\[CDATA\[)?(.*?)(?:\]\]>)?<\/category>/gis) ?? [];
    const categories = categoriesRaw
      .map((c) => {
        const m = />(.*?)<\/category>/is.exec(c);
        return m ? m[1].replace(/<!\[CDATA\[|\]\]>/g, "").trim() : "";
      })
      .filter(Boolean);

    // Extract image URL from enclosure, media:content, media:thumbnail, or first <img>
    let imageUrl: string | undefined;

    // 1. <enclosure> with image type
    const enclosureMatch = /<enclosure[^>]+url="([^"]+)"[^>]*type="image[^"]*"/i.exec(block);
    if (enclosureMatch) {
      imageUrl = enclosureMatch[1];
    }
    // 1b. <enclosure> without explicit type but URL looks like an image
    if (!imageUrl) {
      const enclosureAny = /<enclosure[^>]+url="([^"]+)"/i.exec(block);
      if (enclosureAny && /\.(jpe?g|png|webp|gif)/i.test(enclosureAny[1])) {
        imageUrl = enclosureAny[1];
      }
    }
    // 2. <media:content> or <media:thumbnail>
    if (!imageUrl) {
      const mediaMatch = /<media:(?:content|thumbnail)[^>]+url="([^"]+)"/i.exec(block);
      if (mediaMatch) imageUrl = mediaMatch[1];
    }
    // 3. First <img> in content (skip YouTube/video embeds)
    if (!imageUrl) {
      const contentHtml = tag("content:encoded") || tag("description");
      const imgRegex = /<img[^>]+src="([^"]+)"/gi;
      let imgMatch: RegExpExecArray | null;
      while ((imgMatch = imgRegex.exec(contentHtml)) !== null) {
        const candidate = imgMatch[1];
        // Skip YouTube embeds, video URLs, and tracking pixels
        if (/youtube\.com|youtu\.be|vimeo\.com|dailymotion/i.test(candidate)) continue;
        if (/1x1|pixel|tracking|beacon/i.test(candidate)) continue;
        imageUrl = candidate;
        break;
      }
    }

    // Upgrade WordPress thumbnail to full-size image (-NNNxNNN suffix removal)
    if (imageUrl) {
      imageUrl = imageUrl.replace(/-\d+x\d+(\.\w+)$/, "$1");
    }

    items.push({
      title: tag("title"),
      contentSnippet: tag("description").replace(/<[^>]*>/g, "").slice(0, 500),
      content: tag("content:encoded") || tag("description"),
      link: tag("link"),
      creator: tag("dc:creator") || tag("author"),
      isoDate: tag("pubDate"),
      pubDate: tag("pubDate"),
      categories,
      imageUrl,
    });
  }

  return items;
}

function stripHtml(html: string): string {
  return html
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function rssItemToRawInput(item: RSSItem, sourceName: string): RawItemInput {
  const bodyText = stripHtml(item.content || item.contentSnippet || "");
  return {
    source: sourceName,
    sourceType: "rss",
    canonicalUrl: item.link || "",
    title: item.title || "Untitled",
    summary: (item.contentSnippet || "").slice(0, 300),
    bodyText,
    publishedAt: item.isoDate || item.pubDate || new Date().toISOString(),
    author: item.creator || undefined,
    language: "en",
    rawPayload: {
      categories: item.categories,
      source: sourceName,
      canonicalUrl: item.link,
      imageUrl: item.imageUrl,
    },
  };
}

function createRSSSourceAdapter(
  id: string,
  label: string,
  feedUrl: string,
  credibility: number
): SourceAdapter {
  return {
    config: { id, label, type: "rss", url: feedUrl, credibilityScore: credibility },
    fetchItems: async (): Promise<RawItemInput[]> => {
      try {
        const items = await parseRSSFeed(feedUrl);
        return items.slice(0, 10).map((item) => rssItemToRawInput(item, id));
      } catch (err) {
        console.error(`[${id}] RSS fetch failed:`, err);
        return [];
      }
    },
  };
}

function createWorldNewsAPIAdapter(): SourceAdapter {
  const env = getEnv();
  return {
    config: {
      id: "world-news-api",
      label: "World News API",
      type: "api",
      url: "https://api.worldnewsapi.com/search-news",
      credibilityScore: 0.72,
    },
    fetchItems: async (): Promise<RawItemInput[]> => {
      const apiKey = env.WORLD_NEWS_API_KEY;
      if (!apiKey) {
        console.warn("[world-news-api] WORLD_NEWS_API_KEY not set, skipping.");
        return [];
      }

      try {
        const params = new URLSearchParams({
          "api-key": apiKey,
          text: "Nigeria",
          language: "en",
          number: "10",
          sort: "publish-time",
        });

        const res = await fetch(`https://api.worldnewsapi.com/search-news?${params}`, {
          signal: AbortSignal.timeout(15_000),
        });

        if (!res.ok) {
          throw new Error(`API returned ${res.status}: ${res.statusText}`);
        }

        const data = (await res.json()) as { news?: WorldNewsArticle[] };
        const articles = data.news ?? [];

        return articles.map(
          (article): RawItemInput => ({
            source: "world-news-api",
            sourceType: "api",
            canonicalUrl: article.url || "",
            title: article.title || "Untitled",
            summary: (article.text || "").slice(0, 300),
            bodyText: article.text || "",
            publishedAt: article.publish_date || new Date().toISOString(),
            author: article.author || undefined,
            language: "en",
            rawPayload: {
              source: "world-news-api",
              canonicalUrl: article.url,
              image: article.image,
              imageUrl: article.image,
            },
          })
        );
      } catch (err) {
        console.error("[world-news-api] Fetch failed:", err);
        return [];
      }
    },
  };
}

export function createSourceAdapters(): SourceAdapter[] {
  return [
    createWorldNewsAPIAdapter(),
    createRSSSourceAdapter("punch-rss", "Punch Nigeria", "https://punchng.com/feed/", 0.84),
    createRSSSourceAdapter(
      "vanguard-rss",
      "Vanguard Nigeria",
      "https://www.vanguardngr.com/feed/",
      0.8
    ),
    createRSSSourceAdapter(
      "premium-times-rss",
      "Premium Times",
      "https://www.premiumtimesng.com/feed",
      0.86
    ),
    createRSSSourceAdapter(
      "channels-rss",
      "Channels TV",
      "https://www.channelstv.com/feed/",
      0.82
    ),
  ];
}
