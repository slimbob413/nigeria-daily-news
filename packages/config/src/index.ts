import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z.string().default("postgresql://postgres:postgres@localhost:5432/newsroom"),
  REDIS_URL: z.string().default("redis://localhost:6379"),

  // AI providers
  OPENAI_API_KEY: z.string().optional(),
  OPENAI_MODEL: z.string().default("gpt-4.1-mini"),
  DEEPSEEK_API_KEY: z.string().optional(),
  DEEPSEEK_MODEL: z.string().default("deepseek-chat"),
  DEEPSEEK_BASE_URL: z.string().default("https://api.deepseek.com"),
  ANTHROPIC_API_KEY: z.string().optional(),
  ANTHROPIC_MODEL: z.string().default("claude-sonnet-4-20250514"),
  AI_PROVIDER: z.enum(["deepseek", "openai", "anthropic"]).default("deepseek"),

  // News sources
  WORLD_NEWS_API_KEY: z.string().optional(),

  // X / Twitter
  X_API_KEY: z.string().optional(),
  X_API_SECRET: z.string().optional(),
  X_ACCESS_TOKEN: z.string().optional(),
  X_ACCESS_TOKEN_SECRET: z.string().optional(),

  // TikTok / video
  NANOBANANANA_API_KEY: z.string().optional(),
  NANOBANANANA_STYLE_PRESET: z.string().default("editorial-realism"),
  NANOBANANANA_CLIP_SECONDS: z.coerce.number().default(8),

  // Audio
  ELEVENLABS_API_KEY: z.string().optional(),
  ELEVENLABS_VOICE_ID: z.string().default("Rachel"),

  // Instagram (Meta Graph API)
  INSTAGRAM_ACCESS_TOKEN: z.string().optional(),
  INSTAGRAM_BUSINESS_ACCOUNT_ID: z.string().optional(),

  // TikTok Content Posting API
  TIKTOK_CLIENT_KEY: z.string().optional(),
  TIKTOK_CLIENT_SECRET: z.string().optional(),
  TIKTOK_ACCESS_TOKEN: z.string().optional(),

  // Storage & app
  OBJECT_STORAGE_BASE_URL: z.string().default("https://assets.example.com/generated"),
  APP_BASE_URL: z.string().default("http://localhost:3000"),
  ADMIN_EMAIL: z.string().default("editor@example.com"),
  ADMIN_PASSWORD: z.string().default("change-me"),

  // Feature flags
  DRY_RUN: z.string().default("false"),
});

export type AppEnv = z.infer<typeof envSchema>;

let cachedEnv: AppEnv | undefined;

export function getEnv(): AppEnv {
  if (!cachedEnv) {
    cachedEnv = envSchema.parse(process.env);
  }
  return cachedEnv;
}
