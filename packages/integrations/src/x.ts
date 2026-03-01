import crypto from "node:crypto";
import { getEnv } from "@newsroom/config";
import type { ArticleDraft, XPublisher } from "@newsroom/core";

function percentEncode(str: string): string {
  return encodeURIComponent(str).replace(
    /[!'()*]/g,
    (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`
  );
}

function generateOAuthSignature(
  method: string,
  url: string,
  params: Record<string, string>,
  consumerSecret: string,
  tokenSecret: string
): string {
  const sortedKeys = Object.keys(params).sort();
  const paramString = sortedKeys
    .map((k) => `${percentEncode(k)}=${percentEncode(params[k])}`)
    .join("&");
  const baseString = `${method.toUpperCase()}&${percentEncode(url)}&${percentEncode(paramString)}`;
  const signingKey = `${percentEncode(consumerSecret)}&${percentEncode(tokenSecret)}`;
  return crypto.createHmac("sha1", signingKey).update(baseString).digest("base64");
}

function buildOAuthHeader(
  method: string,
  url: string,
  consumerKey: string,
  consumerSecret: string,
  accessToken: string,
  tokenSecret: string
): string {
  const oauthParams: Record<string, string> = {
    oauth_consumer_key: consumerKey,
    oauth_nonce: crypto.randomUUID().replace(/-/g, ""),
    oauth_signature_method: "HMAC-SHA1",
    oauth_timestamp: Math.floor(Date.now() / 1000).toString(),
    oauth_token: accessToken,
    oauth_version: "1.0",
  };

  const signature = generateOAuthSignature(
    method,
    url,
    oauthParams,
    consumerSecret,
    tokenSecret
  );
  oauthParams.oauth_signature = signature;

  const headerParts = Object.keys(oauthParams)
    .sort()
    .map((k) => `${percentEncode(k)}="${percentEncode(oauthParams[k])}"`)
    .join(", ");

  return `OAuth ${headerParts}`;
}

async function postTweet(
  text: string,
  replyToId: string | undefined,
  consumerKey: string,
  consumerSecret: string,
  accessToken: string,
  tokenSecret: string
): Promise<{ id: string; text: string }> {
  const url = "https://api.x.com/2/tweets";
  const authHeader = buildOAuthHeader(
    "POST",
    url,
    consumerKey,
    consumerSecret,
    accessToken,
    tokenSecret
  );

  const body: Record<string, unknown> = { text };
  if (replyToId) {
    body.reply = { in_reply_to_tweet_id: replyToId };
  }

  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: authHeader,
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(30_000),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`X API error ${res.status}: ${errText}`);
  }

  const data = (await res.json()) as { data: { id: string; text: string } };
  return data.data;
}

export function createXPublisher(): XPublisher {
  const env = getEnv();

  return {
    publishThread: async (article: ArticleDraft, articleUrl: string) => {
      const apiKey = env.X_API_KEY;
      const apiSecret = env.X_API_SECRET;
      const accessToken = env.X_ACCESS_TOKEN;
      const tokenSecret = env.X_ACCESS_TOKEN_SECRET;

      if (!apiKey || !apiSecret || !accessToken || !tokenSecret) {
        console.warn("[x-publisher] X API credentials not configured, using dry-run mode.");
        return {
          externalId: `dry_run_${Date.now()}`,
          payload: { thread: [...article.xThread, articleUrl], mode: "dry_run" },
        };
      }

      const isDryRun = env.DRY_RUN === "true";
      if (isDryRun) {
        console.log("[x-publisher] DRY_RUN=true, skipping X API call.");
        return {
          externalId: `dry_run_${Date.now()}`,
          payload: { thread: [...article.xThread, articleUrl], mode: "dry_run" },
        };
      }

      try {
        const tweets = [...article.xThread];
        // Append article URL to last tweet
        if (tweets.length > 0) {
          tweets[tweets.length - 1] = `${tweets[tweets.length - 1]}\n\n${articleUrl}`;
        }

        let previousId: string | undefined;
        const postedTweets: Array<{ id: string; text: string }> = [];

        for (const tweetText of tweets) {
          const trimmed = tweetText.slice(0, 280);
          const posted = await postTweet(
            trimmed,
            previousId,
            apiKey,
            apiSecret,
            accessToken,
            tokenSecret
          );
          postedTweets.push(posted);
          previousId = posted.id;
        }

        const firstTweetId = postedTweets[0]?.id ?? "";
        console.log(
          `[x-publisher] Thread posted: ${postedTweets.length} tweets, first ID: ${firstTweetId}`
        );

        return {
          externalId: firstTweetId,
          payload: { tweets: postedTweets, threadLength: postedTweets.length },
        };
      } catch (err) {
        console.error("[x-publisher] Thread publish failed:", err);
        return {
          externalId: `error_${Date.now()}`,
          payload: { error: String(err), thread: article.xThread },
        };
      }
    },
  };
}
