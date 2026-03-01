import { getEnv } from "@newsroom/config";
import { createId } from "@newsroom/core";
import type { TrendAdapter, TrendSignalInput } from "@newsroom/core";

async function fetchGoogleTrendsNG(): Promise<TrendSignalInput[]> {
  try {
    const res = await fetch("https://trends.google.com/trending/rss?geo=NG", {
      signal: AbortSignal.timeout(15_000),
      headers: { "User-Agent": "NaijaNewsBot/1.0" },
    });
    if (!res.ok) throw new Error(`Google Trends RSS failed: ${res.status}`);
    const xml = await res.text();

    const items: TrendSignalInput[] = [];
    const itemRegex = /<item>([\s\S]*?)<\/item>/gi;
    let match: RegExpExecArray | null;

    while ((match = itemRegex.exec(xml)) !== null) {
      const block = match[1];
      const tag = (name: string): string => {
        const r = new RegExp(
          `<${name}[^>]*>(?:<!\\[CDATA\\[)?(.*?)(?:\\]\\]>)?</${name}>`,
          "is"
        );
        const m = r.exec(block);
        return m ? m[1].trim() : "";
      };

      const title = tag("title");
      const traffic = tag("ht:approx_traffic");
      const volume = parseInt(traffic.replace(/[^0-9]/g, ""), 10) || 1000;

      if (title) {
        items.push({
          source: "google-trends",
          keyword: title,
          volume,
          region: "NG",
          observedAt: new Date().toISOString(),
        });
      }
    }

    console.log(`[google-trends] Fetched ${items.length} trending topics for Nigeria.`);
    return items.slice(0, 20);
  } catch (err) {
    console.error("[google-trends] Fetch failed:", err);
    return [];
  }
}

async function fetchXTrendsNG(): Promise<TrendSignalInput[]> {
  const env = getEnv();
  const apiKey = env.X_API_KEY;
  const apiSecret = env.X_API_SECRET;

  if (!apiKey || !apiSecret) {
    console.warn("[x-trends] X API credentials not set, skipping.");
    return [];
  }

  try {
    // Get bearer token via OAuth2 client credentials
    const credentials = Buffer.from(`${apiKey}:${apiSecret}`).toString("base64");
    const tokenRes = await fetch("https://api.x.com/oauth2/token", {
      method: "POST",
      headers: {
        Authorization: `Basic ${credentials}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: "grant_type=client_credentials",
      signal: AbortSignal.timeout(15_000),
    });

    if (!tokenRes.ok) throw new Error(`X bearer token failed: ${tokenRes.status}`);
    const tokenData = (await tokenRes.json()) as { access_token: string };
    const bearerToken = tokenData.access_token;

    // Nigeria WOEID = 23424908
    const trendsRes = await fetch(
      "https://api.x.com/1.1/trends/place.json?id=23424908",
      {
        headers: { Authorization: `Bearer ${bearerToken}` },
        signal: AbortSignal.timeout(15_000),
      }
    );

    if (!trendsRes.ok) throw new Error(`X trends API failed: ${trendsRes.status}`);
    const trendsData = (await trendsRes.json()) as Array<{
      trends: Array<{ name: string; tweet_volume: number | null }>;
    }>;

    const trends = trendsData[0]?.trends ?? [];
    const items: TrendSignalInput[] = trends
      .filter((t) => t.name)
      .map((t) => ({
        source: "x",
        keyword: t.name.replace(/^#/, ""),
        volume: t.tweet_volume ?? 500,
        region: "NG",
        observedAt: new Date().toISOString(),
      }));

    console.log(`[x-trends] Fetched ${items.length} trending topics for Nigeria.`);
    return items.slice(0, 20);
  } catch (err) {
    console.error("[x-trends] Fetch failed:", err);
    return [];
  }
}

async function fetchNaijaNewsSignals(): Promise<TrendSignalInput[]> {
  try {
    const res = await fetch("https://punchng.com/feed/", {
      signal: AbortSignal.timeout(15_000),
      headers: { "User-Agent": "NaijaNewsBot/1.0" },
    });
    if (!res.ok) return [];
    const xml = await res.text();

    const titles: string[] = [];
    const titleRegex =
      /<item>[\s\S]*?<title>(?:<!\[CDATA\[)?(.*?)(?:\]\]>)?<\/title>/gi;
    let match: RegExpExecArray | null;
    while ((match = titleRegex.exec(xml)) !== null) {
      titles.push(match[1].trim());
    }

    // Extract recurring keywords from headlines
    const wordFreq = new Map<string, number>();
    const stopWords = new Set([
      "the", "a", "an", "in", "on", "at", "to", "for", "of", "and", "is",
      "are", "was", "were", "has", "have", "had", "be", "been", "with", "by",
      "from", "as", "or", "not", "but", "will", "would", "could", "should",
      "may", "can", "this", "that", "it", "its", "no", "do", "did", "does",
      "over", "after", "says", "said", "new", "how", "why", "what", "who",
      "when", "where", "more", "than", "into", "about", "just", "been",
    ]);

    for (const title of titles) {
      const words = title
        .toLowerCase()
        .split(/\s+/)
        .filter((w) => w.length > 3 && !stopWords.has(w));
      for (const word of words) {
        wordFreq.set(word, (wordFreq.get(word) ?? 0) + 1);
      }
    }

    const signals = [...wordFreq.entries()]
      .filter(([, count]) => count >= 2)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(
        ([keyword, count]): TrendSignalInput => ({
          source: "naija-headlines",
          keyword,
          volume: count * 500,
          region: "NG",
          observedAt: new Date().toISOString(),
        })
      );

    console.log(
      `[naija-headlines] Extracted ${signals.length} keyword signals from headlines.`
    );
    return signals;
  } catch (err) {
    console.error("[naija-headlines] Fetch failed:", err);
    return [];
  }
}

export function createTrendAdapters(): TrendAdapter[] {
  return [
    {
      id: createId("adapter"),
      fetchTrends: fetchGoogleTrendsNG,
    },
    {
      id: createId("adapter"),
      fetchTrends: fetchXTrendsNG,
    },
    {
      id: createId("adapter"),
      fetchTrends: fetchNaijaNewsSignals,
    },
  ];
}
