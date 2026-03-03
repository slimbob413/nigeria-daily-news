import fs from "node:fs";
import path from "node:path";
import { getEnv } from "@newsroom/config";
import { createId } from "@newsroom/core";
import type { TikTokMediaAdapter, TikTokSceneAsset, VoiceoverAsset } from "@newsroom/core";

const MEDIA_DIR = path.resolve("media");

// Circuit breaker: skip Nanobananana if it failed with a DNS/network error
let nanobanananaDisabled = false;

function ensureMediaDir(subdir: string): string {
  const dir = path.join(MEDIA_DIR, subdir);
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

async function generateElevenLabsVoiceover(
  articleId: string,
  script: string,
  voiceId: string,
  apiKey: string
): Promise<{ audioPath: string; durationMs: number }> {
  const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "xi-api-key": apiKey,
    },
    body: JSON.stringify({
      text: script,
      model_id: "eleven_monolingual_v1",
      voice_settings: {
        stability: 0.6,
        similarity_boost: 0.75,
        style: 0.3,
        use_speaker_boost: true,
      },
    }),
    signal: AbortSignal.timeout(120_000),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`ElevenLabs API error ${res.status}: ${errText}`);
  }

  const audioBuffer = Buffer.from(await res.arrayBuffer());
  const dir = ensureMediaDir(`audio/${articleId}`);
  const audioPath = path.join(dir, "voiceover.mp3");
  fs.writeFileSync(audioPath, audioBuffer);

  // Estimate duration: ~150 words per minute for narration
  const wordCount = script.split(/\s+/).length;
  const durationMs = Math.round((wordCount / 150) * 60 * 1000);

  return { audioPath, durationMs };
}

async function generateNanobanananaScene(
  articleId: string,
  sceneIndex: number,
  prompt: string,
  stylePreset: string,
  clipSeconds: number,
  apiKey: string
): Promise<{ assetPath: string; durationMs: number }> {
  const res = await fetch("https://api.nanobananana.com/v1/generate", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      prompt,
      style_preset: stylePreset,
      duration_seconds: clipSeconds,
      aspect_ratio: "9:16",
      output_format: "mp4",
    }),
    signal: AbortSignal.timeout(300_000),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Nanobananana API error ${res.status}: ${errText}`);
  }

  const videoBuffer = Buffer.from(await res.arrayBuffer());
  const dir = ensureMediaDir(`video/${articleId}`);
  const assetPath = path.join(dir, `scene-${sceneIndex + 1}.mp4`);
  fs.writeFileSync(assetPath, videoBuffer);

  return { assetPath, durationMs: clipSeconds * 1000 };
}

/**
 * Generate a hero image for an article using Nanobananana when no source image exists.
 * Returns the image URL or undefined if generation fails or API key is missing.
 */
export async function generateArticleImage(
  headline: string,
  category: string,
  objectStorageBaseUrl: string
): Promise<string | undefined> {
  const env = getEnv();
  const apiKey = env.NANOBANANANA_API_KEY;

  if (!apiKey || nanobanananaDisabled) {
    return undefined;
  }

  if (env.DRY_RUN === "true") {
    console.log("[article-image] DRY_RUN=true, skipping image generation.");
    return undefined;
  }

  const prompt = `Editorial news photograph: ${headline}. Category: ${category}. Style: photojournalism, high quality, professional news media, Nigerian context. No text overlays.`;

  try {
    const res = await fetch("https://api.nanobananana.com/v1/generate", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        prompt,
        style_preset: env.NANOBANANANA_STYLE_PRESET,
        duration_seconds: 0,
        aspect_ratio: "16:9",
        output_format: "png",
      }),
      signal: AbortSignal.timeout(120_000),
    });

    if (!res.ok) {
      const errText = await res.text();
      console.error(`[article-image] Nanobananana API error ${res.status}: ${errText}`);
      return undefined;
    }

    const data = await res.json() as { url?: string };
    if (data.url) {
      console.log(`[article-image] Generated image for: ${headline.slice(0, 50)}`);
      return data.url;
    }

    return undefined;
  } catch (err) {
    const msg = String(err);
    if (msg.includes("ENOTFOUND") || msg.includes("getaddrinfo")) {
      console.warn("[article-image] Nanobananana API unreachable — disabling for this session.");
      nanobanananaDisabled = true;
    } else {
      console.error("[article-image] Generation failed:", err);
    }
    return undefined;
  }
}

export function createTikTokMediaAdapter(): TikTokMediaAdapter {
  const env = getEnv();

  return {
    generateScenes: async (articleId, scenePrompts): Promise<TikTokSceneAsset[]> => {
      const nanobanananaKey = env.NANOBANANANA_API_KEY;

      if (!nanobanananaKey || nanobanananaDisabled) {
        if (nanobanananaDisabled) console.warn("[tiktok-scenes] Nanobananana disabled (unreachable), returning placeholders.");
        else console.warn("[tiktok-scenes] NANOBANANANA_API_KEY not set, returning placeholders.");
        return scenePrompts.map((prompt, sceneIndex) => ({
          id: createId("scene"),
          articleId,
          sceneIndex,
          prompt,
          provider: "nanobananana",
          assetUrl: `${env.OBJECT_STORAGE_BASE_URL}/${articleId}/scene-${sceneIndex + 1}.mp4`,
          durationMs: env.NANOBANANANA_CLIP_SECONDS * 1000,
          status: "pending" as const,
        }));
      }

      const isDryRun = env.DRY_RUN === "true";
      if (isDryRun) {
        console.log("[tiktok-scenes] DRY_RUN=true, returning placeholders.");
        return scenePrompts.map((prompt, sceneIndex) => ({
          id: createId("scene"),
          articleId,
          sceneIndex,
          prompt,
          provider: "nanobananana",
          durationMs: env.NANOBANANANA_CLIP_SECONDS * 1000,
          status: "pending" as const,
        }));
      }

      const scenes: TikTokSceneAsset[] = [];
      for (let i = 0; i < scenePrompts.length; i++) {
        try {
          const result = await generateNanobanananaScene(
            articleId,
            i,
            scenePrompts[i],
            env.NANOBANANANA_STYLE_PRESET,
            env.NANOBANANANA_CLIP_SECONDS,
            nanobanananaKey
          );
          scenes.push({
            id: createId("scene"),
            articleId,
            sceneIndex: i,
            prompt: scenePrompts[i],
            provider: "nanobananana",
            assetUrl: result.assetPath,
            durationMs: result.durationMs,
            status: "ready",
          });
        } catch (err) {
          console.error(`[tiktok-scenes] Scene ${i} generation failed:`, err);
          scenes.push({
            id: createId("scene"),
            articleId,
            sceneIndex: i,
            prompt: scenePrompts[i],
            provider: "nanobananana",
            status: "failed",
            error: String(err),
          });
        }
      }

      const readyCount = scenes.filter((s) => s.status === "ready").length;
      console.log(`[tiktok-scenes] Generated ${readyCount}/${scenes.length} scenes.`);
      return scenes;
    },

    generateVoiceover: async (articleId, script): Promise<VoiceoverAsset> => {
      const elevenLabsKey = env.ELEVENLABS_API_KEY;
      const wordCount = script.split(/\s+/).length;
      const estimatedDurationMs = Math.round((wordCount / 150) * 60 * 1000);

      if (!elevenLabsKey) {
        console.warn("[voiceover] ELEVENLABS_API_KEY not set, returning placeholder.");
        return {
          id: createId("voice"),
          articleId,
          provider: "elevenlabs",
          script,
          voiceId: env.ELEVENLABS_VOICE_ID,
          durationMs: estimatedDurationMs,
          status: "pending",
        };
      }

      const isDryRun = env.DRY_RUN === "true";
      if (isDryRun) {
        console.log("[voiceover] DRY_RUN=true, returning placeholder.");
        return {
          id: createId("voice"),
          articleId,
          provider: "elevenlabs",
          script,
          voiceId: env.ELEVENLABS_VOICE_ID,
          durationMs: estimatedDurationMs,
          status: "pending",
        };
      }

      try {
        const result = await generateElevenLabsVoiceover(
          articleId,
          script,
          env.ELEVENLABS_VOICE_ID,
          elevenLabsKey
        );
        console.log(`[voiceover] Generated: ${result.audioPath}`);
        return {
          id: createId("voice"),
          articleId,
          provider: "elevenlabs",
          script,
          voiceId: env.ELEVENLABS_VOICE_ID,
          audioUrl: result.audioPath,
          durationMs: result.durationMs,
          status: "ready",
        };
      } catch (err) {
        console.error("[voiceover] Generation failed:", err);
        return {
          id: createId("voice"),
          articleId,
          provider: "elevenlabs",
          script,
          voiceId: env.ELEVENLABS_VOICE_ID,
          status: "failed",
          error: String(err),
        };
      }
    },
  };
}
