import { getEnv } from "@newsroom/config";
import { splitIntoScenes } from "@newsroom/core";
import type { ArticleCategory, EditorialAdapter, EditorialOutput, SourcePacket } from "@newsroom/core";

const REWRITE_SYSTEM = `You are a senior Nigerian newsroom editor writing concise, punchy articles for everyday Nigerians.

Rules:
- Use plain, simple English. Short sentences. No jargon.
- Never invent facts, names, dates, or quotes.
- Explain why the story matters to Nigerians — the real-world impact.
- Write like you are telling the story to a friend over drinks.
- Sound human, warm, and direct. Not robotic or formal.
- Keep articles between 300-500 words. Be tight, no filler.
- 4-6 paragraphs max. Get to the point fast.
- Each paragraph should be 2-3 sentences.
- Add one line of Nigerian context: how does this affect daily life?
- End with one sentence on what to watch next.`;

function buildUserPrompt(packet: SourcePacket): string {
  const normalized = normalizeSourcePacket(packet);
  return `Rewrite this news article for a Nigerian audience.

SOURCE:
Title: ${normalized.title}
Summary: ${normalized.summary}
Body: ${normalized.bodyText}
Published: ${normalized.publishedAt}
Source: ${normalized.source}
URL: ${normalized.canonicalUrl}

${normalized.editorialFeedback ? `EDITORIAL FEEDBACK TO FIX:
${normalized.editorialFeedback}

` : ""}Return a JSON object with these exact keys:
{
  "headline": "short catchy headline (max 100 chars)",
  "dek": "one sentence explaining why this matters to Nigerians",
  "excerpt": "2-3 sentence summary for previews (max 200 chars)",
  "body": "concise rewritten article, 4-6 paragraphs (300-500 words), use \\n\\n between paragraphs, no subheadings needed, include Nigerian context",
  "category": "one of: politics, business, technology, sports, entertainment, general",
  "seoTitle": "SEO-optimized title with | Nigeria Daily Newsroom suffix",
  "seoDescription": "155-char meta description for search engines",
  "xThread": ["tweet 1 (hook)", "tweet 2 (detail)", "tweet 3 (why it matters)", "tweet 4 (call to action with link placeholder)"],
  "tiktokScript": "60-second narration script for TikTok video",
  "tiktokCaption": "engaging TikTok caption with relevant hashtags",
  "tiktokScenePrompts": ["scene 1 visual description", "scene 2", "scene 3", "scene 4"]
}

Return ONLY valid JSON. No markdown code blocks. No explanations.`;
}

interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

async function callDeepSeek(
  messages: ChatMessage[],
  model: string,
  baseUrl: string,
  apiKey: string
): Promise<string> {
  // Retry once on socket/network errors (DeepSeek sometimes drops connections)
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(`${baseUrl}/v1/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({ model, messages, temperature: 0.7, max_tokens: 8000 }),
        signal: AbortSignal.timeout(90_000),
      });
      if (!res.ok) throw new Error(`DeepSeek API error: ${res.status} ${await res.text()}`);
      const data = (await res.json()) as { choices: Array<{ message: { content: string } }> };
      return data.choices[0]?.message?.content ?? "";
    } catch (err) {
      const msg = String(err);
      if (attempt === 0 && (msg.includes("terminated") || msg.includes("socket") || msg.includes("ECONNRESET"))) {
        console.warn("[deepseek] Socket error, retrying in 2s...");
        await new Promise((r) => setTimeout(r, 2000));
        continue;
      }
      throw err;
    }
  }
  throw new Error("DeepSeek: exhausted retries");
}

async function callOpenAI(
  messages: ChatMessage[],
  model: string,
  apiKey: string
): Promise<string> {
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({ model, messages, temperature: 0.7, max_tokens: 8000 }),
    signal: AbortSignal.timeout(90_000),
  });
  if (!res.ok) throw new Error(`OpenAI API error: ${res.status} ${await res.text()}`);
  const data = (await res.json()) as { choices: Array<{ message: { content: string } }> };
  return data.choices[0]?.message?.content ?? "";
}

async function callAnthropic(
  messages: ChatMessage[],
  model: string,
  apiKey: string
): Promise<string> {
  const systemMsg = messages.find((m) => m.role === "system")?.content ?? "";
  const userMsgs = messages.filter((m) => m.role !== "system");
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model,
      max_tokens: 8000,
      system: systemMsg,
      messages: userMsgs.map((m) => ({ role: m.role, content: m.content })),
    }),
    signal: AbortSignal.timeout(90_000),
  });
  if (!res.ok) throw new Error(`Anthropic API error: ${res.status} ${await res.text()}`);
  const data = (await res.json()) as { content: Array<{ text: string }> };
  return data.content[0]?.text ?? "";
}

async function chatCompletion(messages: ChatMessage[]): Promise<string> {
  const env = getEnv();
  const provider = env.AI_PROVIDER;

  if (provider === "deepseek" && env.DEEPSEEK_API_KEY) {
    return callDeepSeek(messages, env.DEEPSEEK_MODEL, env.DEEPSEEK_BASE_URL, env.DEEPSEEK_API_KEY);
  }
  if (provider === "openai" && env.OPENAI_API_KEY) {
    return callOpenAI(messages, env.OPENAI_MODEL, env.OPENAI_API_KEY);
  }
  if (provider === "anthropic" && env.ANTHROPIC_API_KEY) {
    return callAnthropic(messages, env.ANTHROPIC_MODEL, env.ANTHROPIC_API_KEY);
  }

  // Fallback: try any available provider
  if (env.DEEPSEEK_API_KEY) {
    return callDeepSeek(messages, env.DEEPSEEK_MODEL, env.DEEPSEEK_BASE_URL, env.DEEPSEEK_API_KEY);
  }
  if (env.OPENAI_API_KEY) {
    return callOpenAI(messages, env.OPENAI_MODEL, env.OPENAI_API_KEY);
  }
  if (env.ANTHROPIC_API_KEY) {
    return callAnthropic(messages, env.ANTHROPIC_MODEL, env.ANTHROPIC_API_KEY);
  }

  throw new Error(
    "No AI provider API key configured. Set DEEPSEEK_API_KEY, OPENAI_API_KEY, or ANTHROPIC_API_KEY."
  );
}

function parseEditorialJSON(raw: string): EditorialOutput | null {
  const cleaned = extractLikelyJson(raw);
  try {
    const parsed = JSON.parse(cleaned);
    if (parsed.headline && parsed.body) {
      return normalizeEditorialOutput({
        headline: String(parsed.headline),
        dek: String(parsed.dek ?? ""),
        excerpt: String(parsed.excerpt ?? ""),
        body: String(parsed.body),
        category: parseCategory(parsed.category),
        seoTitle: String(parsed.seoTitle ?? parsed.headline),
        seoDescription: String(parsed.seoDescription ?? ""),
        xThread: Array.isArray(parsed.xThread) ? parsed.xThread.map(String) : [parsed.headline],
        tiktokScript: String(parsed.tiktokScript ?? ""),
        tiktokCaption: String(parsed.tiktokCaption ?? ""),
        tiktokScenePrompts: Array.isArray(parsed.tiktokScenePrompts)
          ? parsed.tiktokScenePrompts.map(String)
          : splitIntoScenes(parsed.tiktokScript ?? parsed.body),
      });
    }
  } catch {
    // JSON parse failed
  }
  return null;
}

const VALID_CATEGORIES: ArticleCategory[] = ["politics", "business", "technology", "sports", "entertainment", "general"];

function parseCategory(raw: unknown): ArticleCategory {
  const value = String(raw ?? "").toLowerCase().trim();
  if (VALID_CATEGORIES.includes(value as ArticleCategory)) {
    return value as ArticleCategory;
  }
  return "general";
}

function fallbackOutput(packet: SourcePacket): EditorialOutput {
  const normalized = normalizeSourcePacket(packet);
  const body = [
    `${normalized.title} is getting attention in Nigeria because it affects daily life directly.`,
    normalized.summary,
    normalized.bodyText,
    "For many Nigerians, the key question is what happens next.",
  ].join(" ");

  return {
    headline: normalized.title,
    dek: `Here is why ${normalized.title} matters to Nigerians right now.`,
    excerpt: normalized.summary.slice(0, 200),
    body,
    category: "general",
    seoTitle: `${normalized.title} | Nigeria Daily Newsroom`,
    seoDescription: normalized.summary.slice(0, 155),
    xThread: [
      normalized.title,
      normalized.summary.slice(0, 250),
      "This story matters to Nigerians.",
      "Read more on the blog.",
    ],
    tiktokScript: `${normalized.title}. ${normalized.summary}. Here is why it matters in Nigeria right now.`,
    tiktokCaption: `${normalized.title} #Nigeria #News`,
    tiktokScenePrompts: splitIntoScenes(body),
  };
}

function normalizeSourcePacket(packet: SourcePacket): SourcePacket & { editorialFeedback: string } {
  const extract = (value: string): { clean: string; feedback: string } => {
    const marker = "Editorial feedback:";
    const index = value.indexOf(marker);
    if (index === -1) {
      return { clean: value.trim(), feedback: "" };
    }
    return {
      clean: value.slice(0, index).trim(),
      feedback: value.slice(index + marker.length).trim()
    };
  };

  const summaryParts = extract(packet.summary);
  const bodyParts = extract(packet.bodyText);
  return {
    ...packet,
    summary: summaryParts.clean,
    bodyText: bodyParts.clean,
    editorialFeedback: [summaryParts.feedback, bodyParts.feedback].filter(Boolean).join(" ")
  };
}

function extractLikelyJson(raw: string): string {
  let cleaned = raw.trim();
  if (cleaned.startsWith("```")) {
    cleaned = cleaned.replace(/^```(?:json)?\n?/, "").replace(/\n?```$/, "");
  }
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start >= 0 && end > start) {
    return cleaned.slice(start, end + 1);
  }
  return cleaned;
}

function normalizeEditorialOutput(output: EditorialOutput): EditorialOutput {
  const headline = output.headline.trim().slice(0, 100);
  const body = output.body
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean)
    .slice(0, 8)
    .join("\n\n");
  const xThread = output.xThread
    .map((tweet) => tweet.trim())
    .filter(Boolean)
    .slice(0, 4);
  const tiktokScript = output.tiktokScript.trim() || `${headline}. ${output.dek}`.trim();
  const tiktokScenePrompts = (output.tiktokScenePrompts.length > 0
    ? output.tiktokScenePrompts
    : splitIntoScenes(tiktokScript))
    .map((prompt) => prompt.trim())
    .filter(Boolean)
    .slice(0, 8);

  return {
    headline,
    dek: output.dek.trim(),
    excerpt: output.excerpt.trim().slice(0, 200),
    body,
    category: output.category ?? "general",
    seoTitle: output.seoTitle.trim() || `${headline} | Nigeria Daily Newsroom`,
    seoDescription: output.seoDescription.trim().slice(0, 155),
    xThread: xThread.length > 0 ? xThread : [headline],
    tiktokScript,
    tiktokCaption: output.tiktokCaption.trim(),
    tiktokScenePrompts,
  };
}

export function createEditorialAdapter(): EditorialAdapter {
  return {
    rewrite: async (packet: SourcePacket): Promise<EditorialOutput> => {
      try {
        const messages: ChatMessage[] = [
          { role: "system", content: REWRITE_SYSTEM },
          { role: "user", content: buildUserPrompt(packet) },
        ];

        const raw = await chatCompletion(messages);
        const parsed = parseEditorialJSON(raw);

        if (parsed) {
          console.log(`[editorial] AI rewrite successful for: ${packet.title.slice(0, 60)}`);
          return parsed;
        }

        console.warn("[editorial] AI returned unparseable JSON, using fallback.");
        return fallbackOutput(packet);
      } catch (err) {
        console.error("[editorial] AI rewrite failed:", err);
        return fallbackOutput(packet);
      }
    },
  };
}
