import { NextResponse } from "next/server";

import { getPlatformRuntime } from "../../../../lib/server";
import { getSession } from "../../../../server/middleware/auth";

interface IntegrationStatus {
  name: string;
  key: string;
  configured: boolean;
  category: "ai" | "source" | "social" | "media" | "infra";
}

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { env } = getPlatformRuntime();

  const integrations: IntegrationStatus[] = [
    // AI Providers
    {
      name: "DeepSeek AI",
      key: "DEEPSEEK_API_KEY",
      configured: Boolean(env.DEEPSEEK_API_KEY),
      category: "ai",
    },
    {
      name: "OpenAI",
      key: "OPENAI_API_KEY",
      configured: Boolean(env.OPENAI_API_KEY),
      category: "ai",
    },
    {
      name: "Anthropic",
      key: "ANTHROPIC_API_KEY",
      configured: Boolean(env.ANTHROPIC_API_KEY),
      category: "ai",
    },

    // News Sources
    {
      name: "World News API",
      key: "WORLD_NEWS_API_KEY",
      configured: Boolean(env.WORLD_NEWS_API_KEY),
      category: "source",
    },

    // Social Publishing
    {
      name: "X / Twitter",
      key: "X_API_KEY",
      configured: Boolean(env.X_API_KEY && env.X_API_SECRET && env.X_ACCESS_TOKEN && env.X_ACCESS_TOKEN_SECRET),
      category: "social",
    },
    {
      name: "Instagram",
      key: "INSTAGRAM_ACCESS_TOKEN",
      configured: Boolean(env.INSTAGRAM_ACCESS_TOKEN && env.INSTAGRAM_BUSINESS_ACCOUNT_ID),
      category: "social",
    },
    {
      name: "TikTok Publishing",
      key: "TIKTOK_ACCESS_TOKEN",
      configured: Boolean(env.TIKTOK_ACCESS_TOKEN && env.TIKTOK_CLIENT_KEY),
      category: "social",
    },

    // Media Generation
    {
      name: "Nanobananana (Video)",
      key: "NANOBANANANA_API_KEY",
      configured: Boolean(env.NANOBANANANA_API_KEY),
      category: "media",
    },
    {
      name: "ElevenLabs (TTS)",
      key: "ELEVENLABS_API_KEY",
      configured: Boolean(env.ELEVENLABS_API_KEY),
      category: "media",
    },
  ];

  const dryRun = env.DRY_RUN === "true";
  const aiProvider = env.AI_PROVIDER;
  const totalConfigured = integrations.filter((i) => i.configured).length;

  return NextResponse.json({
    integrations,
    dryRun,
    aiProvider,
    totalConfigured,
    totalIntegrations: integrations.length,
  });
}
