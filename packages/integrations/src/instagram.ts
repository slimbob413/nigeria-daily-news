import { getEnv } from "@newsroom/config";
import type { InstagramPublisher } from "@newsroom/core";

/**
 * Instagram Graph API publisher.
 *
 * Workflow (per Meta docs):
 *   1. POST /{ig-user-id}/media  → create media container with image_url + caption
 *   2. GET /{container-id}?fields=status_code → poll until FINISHED
 *   3. POST /{ig-user-id}/media_publish → publish the container
 *
 * Requires:
 *   - INSTAGRAM_ACCESS_TOKEN  (long-lived user token, 60-day validity)
 *   - INSTAGRAM_BUSINESS_ACCOUNT_ID  (numeric IG business account ID)
 */

const GRAPH_API = "https://graph.facebook.com/v21.0";

async function graphPost(
  endpoint: string,
  body: Record<string, string>,
  token: string
): Promise<Record<string, unknown>> {
  const res = await fetch(`${GRAPH_API}${endpoint}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...body, access_token: token }),
    signal: AbortSignal.timeout(30_000),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Instagram Graph API error ${res.status}: ${errText}`);
  }

  return res.json() as Promise<Record<string, unknown>>;
}

async function graphGet(
  endpoint: string,
  token: string
): Promise<Record<string, unknown>> {
  const url = `${GRAPH_API}${endpoint}${endpoint.includes("?") ? "&" : "?"}access_token=${token}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(15_000) });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Instagram Graph API error ${res.status}: ${errText}`);
  }

  return res.json() as Promise<Record<string, unknown>>;
}

async function waitForContainer(
  containerId: string,
  token: string,
  maxAttempts = 30
): Promise<void> {
  for (let i = 0; i < maxAttempts; i++) {
    const status = await graphGet(
      `/${containerId}?fields=status_code`,
      token
    );
    if (status.status_code === "FINISHED") return;
    if (status.status_code === "ERROR") {
      throw new Error(`Container ${containerId} errored: ${JSON.stringify(status)}`);
    }
    await new Promise((r) => setTimeout(r, 2000));
  }
  throw new Error(`Container ${containerId} did not finish in time`);
}

export function createInstagramPublisher(): InstagramPublisher {
  const env = getEnv();

  return {
    publishPost: async (imageUrl, caption, articleUrl) => {
      const token = env.INSTAGRAM_ACCESS_TOKEN;
      const accountId = env.INSTAGRAM_BUSINESS_ACCOUNT_ID;

      if (!token || !accountId) {
        console.warn("[instagram] Credentials not configured, using dry-run mode.");
        return {
          externalId: `dry_run_${Date.now()}`,
          payload: { caption, imageUrl, articleUrl, mode: "dry_run" },
        };
      }

      const isDryRun = env.DRY_RUN === "true";
      if (isDryRun) {
        console.log("[instagram] DRY_RUN=true, skipping API call.");
        return {
          externalId: `dry_run_${Date.now()}`,
          payload: { caption, imageUrl, articleUrl, mode: "dry_run" },
        };
      }

      try {
        const fullCaption = `${caption}\n\n${articleUrl}`;

        // Step 1: Create container
        const container = await graphPost(`/${accountId}/media`, {
          image_url: imageUrl,
          caption: fullCaption,
        }, token);
        const containerId = container.id as string;
        console.log(`[instagram] Container created: ${containerId}`);

        // Step 2: Wait for processing
        await waitForContainer(containerId, token);

        // Step 3: Publish
        const published = await graphPost(`/${accountId}/media_publish`, {
          creation_id: containerId,
        }, token);
        const mediaId = published.id as string;

        console.log(`[instagram] Post published: ${mediaId}`);
        return {
          externalId: mediaId,
          payload: { containerId, mediaId, caption: fullCaption },
        };
      } catch (err) {
        console.error("[instagram] Publish failed:", err);
        return {
          externalId: `error_${Date.now()}`,
          payload: { error: String(err), caption, imageUrl },
        };
      }
    },
  };
}
