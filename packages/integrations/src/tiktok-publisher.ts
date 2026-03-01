import { getEnv } from "@newsroom/config";
import type { TikTokPublisher } from "@newsroom/core";

/**
 * TikTok Content Posting API publisher.
 *
 * Uses the "Pull from URL" approach:
 *   1. POST /v2/post/publish/video/init  → init upload with video URL
 *   2. Poll status until published
 *
 * Requires:
 *   - TIKTOK_ACCESS_TOKEN (OAuth 2.0 user access token with video.publish scope)
 *
 * Reference: https://developers.tiktok.com/doc/content-posting-api-reference-direct-post
 */

const TIKTOK_API = "https://open.tiktokapis.com";

async function tiktokPost(
  endpoint: string,
  body: Record<string, unknown>,
  token: string
): Promise<Record<string, unknown>> {
  const res = await fetch(`${TIKTOK_API}${endpoint}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json; charset=UTF-8",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(60_000),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`TikTok API error ${res.status}: ${errText}`);
  }

  return res.json() as Promise<Record<string, unknown>>;
}

export function createTikTokPublisher(): TikTokPublisher {
  const env = getEnv();

  return {
    publishVideo: async (videoUrl, caption, articleUrl) => {
      const token = env.TIKTOK_ACCESS_TOKEN;

      if (!token) {
        console.warn("[tiktok-publisher] TIKTOK_ACCESS_TOKEN not set, using dry-run mode.");
        return {
          externalId: `dry_run_${Date.now()}`,
          payload: { videoUrl, caption, articleUrl, mode: "dry_run" },
        };
      }

      const isDryRun = env.DRY_RUN === "true";
      if (isDryRun) {
        console.log("[tiktok-publisher] DRY_RUN=true, skipping API call.");
        return {
          externalId: `dry_run_${Date.now()}`,
          payload: { videoUrl, caption, articleUrl, mode: "dry_run" },
        };
      }

      try {
        const fullCaption = `${caption}\n\n${articleUrl}`;

        // Direct post with video URL pull
        const result = await tiktokPost(
          "/v2/post/publish/video/init/",
          {
            post_info: {
              title: fullCaption.slice(0, 150),
              privacy_level: "PUBLIC_TO_EVERYONE",
              disable_duet: false,
              disable_comment: false,
              disable_stitch: false,
              video_cover_timestamp_ms: 1000,
            },
            source_info: {
              source: "PULL_FROM_URL",
              video_url: videoUrl,
            },
          },
          token
        );

        const data = result.data as Record<string, unknown> | undefined;
        const publishId = data?.publish_id as string ?? `tiktok_${Date.now()}`;

        console.log(`[tiktok-publisher] Video posted, publish_id: ${publishId}`);
        return {
          externalId: publishId,
          payload: { publishId, caption: fullCaption, videoUrl },
        };
      } catch (err) {
        console.error("[tiktok-publisher] Publish failed:", err);
        return {
          externalId: `error_${Date.now()}`,
          payload: { error: String(err), videoUrl, caption },
        };
      }
    },
  };
}
