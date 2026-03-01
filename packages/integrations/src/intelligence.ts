import { getEnv } from "@newsroom/config";
import type {
  ChannelVariants,
  ChannelType,
  EditorialOutput,
  ExtractedClaim,
  IntelligenceAdapter,
  RawItem,
  RiskAssessment,
  StoryPacket,
  TrendCluster,
  TrendInterpretation,
} from "@newsroom/core";

interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

async function aiCall(messages: ChatMessage[]): Promise<string> {
  const env = getEnv();
  const provider = env.AI_PROVIDER;

  const callProvider = async (
    endpoint: string,
    headers: Record<string, string>,
    body: Record<string, unknown>
  ): Promise<unknown> => {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headers },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(90_000),
    });
    if (!res.ok) throw new Error(`AI API error: ${res.status} ${await res.text()}`);
    return res.json();
  };

  if (provider === "deepseek" && env.DEEPSEEK_API_KEY) {
    const data = (await callProvider(
      `${env.DEEPSEEK_BASE_URL}/v1/chat/completions`,
      { Authorization: `Bearer ${env.DEEPSEEK_API_KEY}` },
      { model: env.DEEPSEEK_MODEL, messages, temperature: 0.3, max_tokens: 6000 }
    )) as { choices: Array<{ message: { content: string } }> };
    return data.choices[0]?.message?.content ?? "";
  }

  if (provider === "openai" && env.OPENAI_API_KEY) {
    const data = (await callProvider(
      "https://api.openai.com/v1/chat/completions",
      { Authorization: `Bearer ${env.OPENAI_API_KEY}` },
      { model: env.OPENAI_MODEL, messages, temperature: 0.3, max_tokens: 6000 }
    )) as { choices: Array<{ message: { content: string } }> };
    return data.choices[0]?.message?.content ?? "";
  }

  if (provider === "anthropic" && env.ANTHROPIC_API_KEY) {
    const systemMsg = messages.find((m) => m.role === "system")?.content ?? "";
    const userMsgs = messages.filter((m) => m.role !== "system");
    const data = (await callProvider(
      "https://api.anthropic.com/v1/messages",
      { "x-api-key": env.ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01" },
      { model: env.ANTHROPIC_MODEL, max_tokens: 6000, system: systemMsg, messages: userMsgs }
    )) as { content: Array<{ text: string }> };
    return data.content[0]?.text ?? "";
  }

  // Fallback chain
  if (env.DEEPSEEK_API_KEY) {
    const data = (await callProvider(
      `${env.DEEPSEEK_BASE_URL}/v1/chat/completions`,
      { Authorization: `Bearer ${env.DEEPSEEK_API_KEY}` },
      { model: env.DEEPSEEK_MODEL, messages, temperature: 0.3, max_tokens: 6000 }
    )) as { choices: Array<{ message: { content: string } }> };
    return data.choices[0]?.message?.content ?? "";
  }
  if (env.OPENAI_API_KEY) {
    const data = (await callProvider(
      "https://api.openai.com/v1/chat/completions",
      { Authorization: `Bearer ${env.OPENAI_API_KEY}` },
      { model: env.OPENAI_MODEL, messages, temperature: 0.3, max_tokens: 6000 }
    )) as { choices: Array<{ message: { content: string } }> };
    return data.choices[0]?.message?.content ?? "";
  }
  if (env.ANTHROPIC_API_KEY) {
    const systemMsg = messages.find((m) => m.role === "system")?.content ?? "";
    const userMsgs = messages.filter((m) => m.role !== "system");
    const data = (await callProvider(
      "https://api.anthropic.com/v1/messages",
      { "x-api-key": env.ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01" },
      { model: env.ANTHROPIC_MODEL, max_tokens: 6000, system: systemMsg, messages: userMsgs }
    )) as { content: Array<{ text: string }> };
    return data.content[0]?.text ?? "";
  }

  throw new Error("No AI provider configured for intelligence adapter.");
}

function extractJson(raw: string): unknown {
  let cleaned = raw.trim();
  if (cleaned.startsWith("```")) {
    cleaned = cleaned.replace(/^```(?:json)?\n?/, "").replace(/\n?```$/, "");
  }
  const start = cleaned.indexOf("{");
  const bracketStart = cleaned.indexOf("[");
  const effectiveStart = bracketStart >= 0 && (start < 0 || bracketStart < start) ? bracketStart : start;
  if (effectiveStart < 0) return null;

  // Find matching closing bracket
  const openChar = cleaned[effectiveStart];
  const closeChar = openChar === "{" ? "}" : "]";
  let depth = 0;
  for (let i = effectiveStart; i < cleaned.length; i++) {
    if (cleaned[i] === openChar) depth++;
    if (cleaned[i] === closeChar) depth--;
    if (depth === 0) {
      try {
        return JSON.parse(cleaned.slice(effectiveStart, i + 1));
      } catch {
        return null;
      }
    }
  }
  return null;
}

// ─── Claim Extraction ─────────────────────────────────────────────

const CLAIM_EXTRACTION_SYSTEM = `You are an investigative news analyst specializing in Nigerian news.
Your job is to extract verifiable claims from news articles.
For each claim, identify:
- The exact claim text
- Type: factual, quote, statistic, opinion, or prediction
- Confidence level (0.0 to 1.0)
- Named entities with their types (person, organization, location, date, amount, policy)
Be precise. Only extract claims that are actually stated in the source text.`;

async function extractClaimsFromItems(rawItems: RawItem[]): Promise<ExtractedClaim[]> {
  if (rawItems.length === 0) return [];

  const sourceSummaries = rawItems.map((item, i) =>
    `SOURCE ${i + 1} [${item.source}]:\nTitle: ${item.title}\nBody: ${item.bodyText.slice(0, 1500)}`
  ).join("\n\n---\n\n");

  const raw = await aiCall([
    { role: "system", content: CLAIM_EXTRACTION_SYSTEM },
    {
      role: "user",
      content: `Extract all verifiable claims from these ${rawItems.length} source(s) about the same event.

${sourceSummaries}

Return a JSON array of claims:
[
  {
    "text": "exact claim text",
    "type": "factual|quote|statistic|opinion|prediction",
    "confidence": 0.0-1.0,
    "sourceIndex": 0,
    "entities": [
      { "name": "entity name", "type": "person|organization|location|date|amount|policy", "normalized": "canonical form" }
    ]
  }
]

Return ONLY valid JSON array. No markdown.`,
    },
  ]);

  const parsed = extractJson(raw) as Array<{
    text: string;
    type: string;
    confidence: number;
    sourceIndex: number;
    entities: Array<{ name: string; type: string; normalized: string }>;
  }> | null;

  if (!Array.isArray(parsed)) {
    console.warn("[intelligence] Failed to parse claims, returning empty array");
    return [];
  }

  return parsed.map((claim) => ({
    text: String(claim.text ?? ""),
    type: (["factual", "quote", "statistic", "opinion", "prediction"].includes(claim.type)
      ? claim.type
      : "factual") as ExtractedClaim["type"],
    confidence: Math.max(0, Math.min(1, Number(claim.confidence) || 0.5)),
    sourceId: rawItems[claim.sourceIndex ?? 0]?.id ?? rawItems[0].id,
    entities: (claim.entities ?? []).map((e) => ({
      name: String(e.name ?? ""),
      type: (["person", "organization", "location", "date", "amount", "policy"].includes(e.type)
        ? e.type
        : "person") as "person" | "organization" | "location" | "date" | "amount" | "policy",
      normalized: String(e.normalized ?? e.name ?? ""),
    })),
  }));
}

// ─── Contradiction Detection ──────────────────────────────────────

const CONTRADICTION_SYSTEM = `You are a fact-checking analyst for a Nigerian newsroom.
Your job is to find contradictions between claims from different sources about the same event.
Look for:
- Conflicting numbers or statistics
- Contradictory quotes or attributions
- Different versions of events
- Disagreements on dates, locations, or outcomes
Only flag genuine contradictions, not minor wording differences.`;

async function detectContradictionsFromClaims(
  claims: ExtractedClaim[]
): Promise<StoryPacket["conflictingClaims"]> {
  if (claims.length < 2) return [];

  const claimTexts = claims.map((c, i) => `[${i}] (${c.sourceId}): ${c.text}`).join("\n");

  const raw = await aiCall([
    { role: "system", content: CONTRADICTION_SYSTEM },
    {
      role: "user",
      content: `Review these claims extracted from multiple sources about the same event and identify contradictions.

CLAIMS:
${claimTexts}

Return a JSON array of contradictions:
[
  {
    "claimAIndex": 0,
    "claimBIndex": 1,
    "explanation": "why these claims contradict each other"
  }
]

If no contradictions found, return []. Return ONLY valid JSON array.`,
    },
  ]);

  const parsed = extractJson(raw) as Array<{
    claimAIndex: number;
    claimBIndex: number;
    explanation: string;
  }> | null;

  if (!Array.isArray(parsed)) return [];

  return parsed
    .filter((c) => claims[c.claimAIndex] && claims[c.claimBIndex])
    .map((c) => ({
      claimA: claims[c.claimAIndex],
      claimB: claims[c.claimBIndex],
      explanation: String(c.explanation ?? "Claims appear to conflict"),
    }));
}

// ─── Risk Assessment ──────────────────────────────────────────────

const RISK_SYSTEM = `You are a media law and editorial risk analyst for a Nigerian newsroom.
Assess content for:
1. Legal risk: potential legal liability, contempt of court, sub judice matters
2. Defamation risk: unsubstantiated claims about named individuals/orgs
3. Unverified claims: rumors, single-source allegations, unconfirmed reports
4. Sensitive content: violence, ethnic tension, religious conflict, political incitement
5. Misinformation risk: claims that could spread false information

Score each category from 0.0 (no risk) to 1.0 (extreme risk).
Consider Nigerian media law and the Nigerian Press Council code of ethics.`;

async function assessContentRisk(content: string, headline: string): Promise<RiskAssessment> {
  const raw = await aiCall([
    { role: "system", content: RISK_SYSTEM },
    {
      role: "user",
      content: `Assess the editorial risk of this article for a Nigerian news publication.

HEADLINE: ${headline}

CONTENT:
${content.slice(0, 3000)}

Return a JSON object:
{
  "overallRisk": "low|medium|high|critical",
  "overallScore": 0.0-1.0,
  "categories": {
    "legal": { "level": "low|medium|high|critical", "score": 0.0-1.0, "reasons": ["..."] },
    "defamation": { "level": "low|medium|high|critical", "score": 0.0-1.0, "reasons": ["..."] },
    "unverified": { "level": "low|medium|high|critical", "score": 0.0-1.0, "reasons": ["..."] },
    "sensitive": { "level": "low|medium|high|critical", "score": 0.0-1.0, "reasons": ["..."] },
    "misinformation": { "level": "low|medium|high|critical", "score": 0.0-1.0, "reasons": ["..."] }
  },
  "flags": ["specific concerns"],
  "requiresHumanReview": true/false,
  "suggestedActions": ["what to do"]
}

Return ONLY valid JSON.`,
    },
  ]);

  const parsed = extractJson(raw) as Record<string, unknown> | null;

  const defaultCategory = { level: "low" as const, score: 0.1, reasons: [] };

  if (!parsed) {
    return {
      overallRisk: "medium",
      overallScore: 0.3,
      categories: {
        legal: defaultCategory,
        defamation: defaultCategory,
        unverified: { level: "medium", score: 0.5, reasons: ["Could not assess — defaulting to medium"] },
        sensitive: defaultCategory,
        misinformation: defaultCategory,
      },
      flags: ["Risk assessment failed — manual review recommended"],
      requiresHumanReview: true,
      suggestedActions: ["Review content manually before publication"],
    };
  }

  const parseCategory = (cat: unknown) => {
    const c = cat as Record<string, unknown> | undefined;
    if (!c) return defaultCategory;
    return {
      level: (["low", "medium", "high", "critical"].includes(String(c.level)) ? c.level : "low") as RiskAssessment["categories"]["legal"]["level"],
      score: Math.max(0, Math.min(1, Number(c.score) || 0.1)),
      reasons: Array.isArray(c.reasons) ? c.reasons.map(String) : [],
    };
  };

  const cats = parsed.categories as Record<string, unknown> | undefined;
  return {
    overallRisk: (["low", "medium", "high", "critical"].includes(String(parsed.overallRisk))
      ? parsed.overallRisk
      : "medium") as RiskAssessment["overallRisk"],
    overallScore: Math.max(0, Math.min(1, Number(parsed.overallScore) || 0.3)),
    categories: {
      legal: parseCategory(cats?.legal),
      defamation: parseCategory(cats?.defamation),
      unverified: parseCategory(cats?.unverified),
      sensitive: parseCategory(cats?.sensitive),
      misinformation: parseCategory(cats?.misinformation),
    },
    flags: Array.isArray(parsed.flags) ? parsed.flags.map(String) : [],
    requiresHumanReview: Boolean(parsed.requiresHumanReview),
    suggestedActions: Array.isArray(parsed.suggestedActions) ? parsed.suggestedActions.map(String) : [],
  };
}

// ─── Trend Interpretation ─────────────────────────────────────────

const TREND_SYSTEM = `You are a Nigerian news trend analyst.
Your job is to interpret trending topics and explain:
- WHY the trend matters (not just what it is)
- WHO it affects (which Nigerian audiences)
- WHETHER it is genuinely newsworthy or just noise
- WHAT angles a newsroom should cover
Be specific to Nigeria. Reference Nigerian context, politics, economy, and culture.`;

async function interpretTrendCluster(
  cluster: TrendCluster,
  recentArticles: string[]
): Promise<TrendInterpretation> {
  const raw = await aiCall([
    { role: "system", content: TREND_SYSTEM },
    {
      role: "user",
      content: `Interpret this trending topic for a Nigerian news audience.

TREND: ${cluster.label}
KEYWORDS: ${cluster.keywords.join(", ")}
SCORE: ${cluster.score}
SIGNALS: ${cluster.reasons.join(", ")}

RECENT RELATED HEADLINES:
${recentArticles.slice(0, 5).map((h) => `- ${h}`).join("\n")}

Return a JSON object:
{
  "significance": "breaking|developing|emerging|noise",
  "explanation": "2-3 sentences explaining why this trend matters to Nigerians",
  "affectedAudience": "who this affects most",
  "newsworthy": true/false,
  "newsworthyReason": "why or why not this is worth covering",
  "suggestedAngles": ["angle 1", "angle 2", "angle 3"]
}

Return ONLY valid JSON.`,
    },
  ]);

  const parsed = extractJson(raw) as Record<string, unknown> | null;

  if (!parsed) {
    return {
      clusterId: cluster.id,
      label: cluster.label,
      significance: "emerging",
      explanation: `${cluster.label} is gaining traction across Nigerian social media and news outlets.`,
      affectedAudience: "General Nigerian public",
      newsworthy: cluster.score > 200,
      newsworthyReason: cluster.score > 200 ? "High volume across multiple sources" : "Low signal strength",
      relatedStoryPacketIds: [],
      suggestedAngles: [`What ${cluster.label} means for Nigerians`],
      score: cluster.score,
    };
  }

  return {
    clusterId: cluster.id,
    label: cluster.label,
    significance: (["breaking", "developing", "emerging", "noise"].includes(String(parsed.significance))
      ? parsed.significance
      : "emerging") as TrendInterpretation["significance"],
    explanation: String(parsed.explanation ?? `${cluster.label} is trending in Nigeria.`),
    affectedAudience: String(parsed.affectedAudience ?? "General public"),
    newsworthy: Boolean(parsed.newsworthy),
    newsworthyReason: String(parsed.newsworthyReason ?? ""),
    relatedStoryPacketIds: [],
    suggestedAngles: Array.isArray(parsed.suggestedAngles) ? parsed.suggestedAngles.map(String) : [],
    score: cluster.score,
  };
}

// ─── Channel-Native Optimization ──────────────────────────────────

const CHANNEL_SYSTEM = `You are a multi-platform content strategist for a Nigerian newsroom.
Generate platform-native content variants that respect each platform's behavior:
- X/Twitter: Sharp hooks, thread format, engagement-optimized, 280 char limit per tweet
- TikTok: Spoken script with scene rhythm, visual storytelling, hooks in first 3 seconds
- Blog: Fuller explainer with SEO, structured with subheadings, comprehensive
- Instagram: Visual-first, strong caption, community hashtags
Write for a Nigerian audience. Use colloquial Nigerian English where appropriate for social platforms.`;

async function optimizeChannelContent(
  content: EditorialOutput,
  _channel: ChannelType
): Promise<ChannelVariants> {
  const raw = await aiCall([
    { role: "system", content: CHANNEL_SYSTEM },
    {
      role: "user",
      content: `Create platform-native variants of this article for all channels.

HEADLINE: ${content.headline}
DEK: ${content.dek}
BODY: ${content.body.slice(0, 2000)}
CATEGORY: ${content.category}

Return a JSON object with ALL channel variants:
{
  "x": {
    "hook": "attention-grabbing first tweet (max 250 chars)",
    "thread": ["tweet 1 (hook)", "tweet 2 (detail)", "tweet 3 (why it matters)", "tweet 4 (CTA)"],
    "hashtags": ["relevant", "hashtags"],
    "engagementCta": "question or call to action"
  },
  "tiktok": {
    "hook": "first 3 seconds hook line",
    "script": "60-second narration script with natural pauses",
    "caption": "engaging caption",
    "scenePrompts": ["scene 1 visual", "scene 2 visual", "scene 3 visual", "scene 4 visual"],
    "soundSuggestion": "background music/sound suggestion",
    "hashtags": ["relevant", "hashtags"]
  },
  "blog": {
    "headline": "SEO-optimized headline",
    "dek": "subheadline explaining relevance",
    "body": "full article with paragraphs",
    "seoTitle": "title | Nigeria Daily Newsroom",
    "seoDescription": "155-char meta description",
    "readingTimeMinutes": 3
  },
  "instagram": {
    "caption": "engaging Instagram caption (up to 2200 chars)",
    "imagePrompt": "AI image generation prompt for the post",
    "hashtags": ["relevant", "nigerian", "hashtags"],
    "altText": "accessibility alt text for the image"
  }
}

Return ONLY valid JSON.`,
    },
  ]);

  const parsed = extractJson(raw) as Record<string, unknown> | null;

  // Build fallback variants from existing content
  const fallback: ChannelVariants = {
    x: {
      hook: content.xThread[0] ?? content.headline,
      thread: content.xThread.length > 0 ? content.xThread : [content.headline],
      hashtags: ["Nigeria", "NaijaNews"],
      engagementCta: "What do you think about this?",
    },
    tiktok: {
      hook: content.headline,
      script: content.tiktokScript || content.body.slice(0, 400),
      caption: content.tiktokCaption || content.headline,
      scenePrompts: content.tiktokScenePrompts.length > 0 ? content.tiktokScenePrompts : [],
      soundSuggestion: "Soft news background music",
      hashtags: ["Nigeria", "NaijaNews", "FYP"],
    },
    blog: {
      headline: content.headline,
      dek: content.dek,
      body: content.body,
      seoTitle: content.seoTitle,
      seoDescription: content.seoDescription,
      readingTimeMinutes: Math.ceil(content.body.split(/\s+/).length / 200),
    },
    instagram: {
      caption: `${content.headline}\n\n${content.dek}`,
      imagePrompt: `News illustration: ${content.headline}`,
      hashtags: ["Nigeria", "NaijaNews", "NewsUpdate"],
      altText: content.headline,
    },
  };

  if (!parsed) return fallback;

  const x = parsed.x as Record<string, unknown> | undefined;
  const tiktok = parsed.tiktok as Record<string, unknown> | undefined;
  const blog = parsed.blog as Record<string, unknown> | undefined;
  const instagram = parsed.instagram as Record<string, unknown> | undefined;

  return {
    x: x
      ? {
          hook: String(x.hook ?? fallback.x.hook),
          thread: Array.isArray(x.thread) ? x.thread.map(String) : fallback.x.thread,
          hashtags: Array.isArray(x.hashtags) ? x.hashtags.map(String) : fallback.x.hashtags,
          engagementCta: String(x.engagementCta ?? fallback.x.engagementCta),
        }
      : fallback.x,
    tiktok: tiktok
      ? {
          hook: String(tiktok.hook ?? fallback.tiktok.hook),
          script: String(tiktok.script ?? fallback.tiktok.script),
          caption: String(tiktok.caption ?? fallback.tiktok.caption),
          scenePrompts: Array.isArray(tiktok.scenePrompts) ? tiktok.scenePrompts.map(String) : fallback.tiktok.scenePrompts,
          soundSuggestion: String(tiktok.soundSuggestion ?? fallback.tiktok.soundSuggestion),
          hashtags: Array.isArray(tiktok.hashtags) ? tiktok.hashtags.map(String) : fallback.tiktok.hashtags,
        }
      : fallback.tiktok,
    blog: blog
      ? {
          headline: String(blog.headline ?? fallback.blog.headline),
          dek: String(blog.dek ?? fallback.blog.dek),
          body: String(blog.body ?? fallback.blog.body),
          seoTitle: String(blog.seoTitle ?? fallback.blog.seoTitle),
          seoDescription: String(blog.seoDescription ?? fallback.blog.seoDescription),
          readingTimeMinutes: Number(blog.readingTimeMinutes) || fallback.blog.readingTimeMinutes,
        }
      : fallback.blog,
    instagram: instagram
      ? {
          caption: String(instagram.caption ?? fallback.instagram.caption),
          imagePrompt: String(instagram.imagePrompt ?? fallback.instagram.imagePrompt),
          hashtags: Array.isArray(instagram.hashtags) ? instagram.hashtags.map(String) : fallback.instagram.hashtags,
          altText: String(instagram.altText ?? fallback.instagram.altText),
        }
      : fallback.instagram,
  };
}

// ─── Grounded Rewrite ─────────────────────────────────────────────

const GROUNDED_REWRITE_SYSTEM = `You are a Nigerian newsroom editor writing a fact-grounded article.
You MUST ONLY use information from the verified claims provided.
Do NOT invent any facts, names, dates, quotes, or statistics.
If claims conflict, mention the disagreement explicitly.
Write in plain, human English for everyday Nigerians.
Sound warm and direct, not robotic or formal.`;

async function groundedRewriteFromPacket(packet: StoryPacket): Promise<EditorialOutput> {
  const claimsList = packet.consensusClaims
    .map((c, i) => `${i + 1}. [${c.type}] ${c.text}`)
    .join("\n");

  const conflictsList = packet.conflictingClaims
    .map((c) => `- CONFLICT: "${c.claimA.text}" vs "${c.claimB.text}" — ${c.explanation}`)
    .join("\n");

  const entitiesList = packet.entities
    .map((e) => `- ${e.name} (${e.type})`)
    .join("\n");

  const raw = await aiCall([
    { role: "system", content: GROUNDED_REWRITE_SYSTEM },
    {
      role: "user",
      content: `Write a news article using ONLY these verified claims from ${packet.sourceCount} source(s).

CANONICAL TITLE: ${packet.canonicalTitle}

VERIFIED CLAIMS:
${claimsList || "No specific claims extracted — use the title to write a brief report."}

${conflictsList ? `CONFLICTS TO MENTION:\n${conflictsList}\n` : ""}
KEY ENTITIES:
${entitiesList || "None identified"}

SOURCE COUNT: ${packet.sourceCount}

Return a JSON object:
{
  "headline": "short catchy headline (max 100 chars)",
  "dek": "one sentence explaining why this matters to Nigerians",
  "excerpt": "2-3 sentence summary for previews (max 200 chars)",
  "body": "full article, 3-6 paragraphs, grounded in the claims above",
  "category": "politics|business|technology|sports|entertainment|general",
  "seoTitle": "SEO title | Nigeria Daily Newsroom",
  "seoDescription": "155-char meta description",
  "xThread": ["tweet 1 (hook)", "tweet 2 (detail)", "tweet 3 (why it matters)", "tweet 4 (CTA)"],
  "tiktokScript": "60-second narration script",
  "tiktokCaption": "TikTok caption with hashtags",
  "tiktokScenePrompts": ["scene 1", "scene 2", "scene 3", "scene 4"]
}

Return ONLY valid JSON.`,
    },
  ]);

  const parsed = extractJson(raw) as Record<string, unknown> | null;

  if (!parsed || !parsed.headline || !parsed.body) {
    // Fallback: construct from claims
    const body = packet.consensusClaims.map((c) => c.text).join(". ") || packet.canonicalTitle;
    return {
      headline: packet.canonicalTitle.slice(0, 100),
      dek: `Here is what we know about ${packet.canonicalTitle} from ${packet.sourceCount} sources.`,
      excerpt: body.slice(0, 200),
      body,
      category: "general",
      seoTitle: `${packet.canonicalTitle.slice(0, 60)} | Nigeria Daily Newsroom`,
      seoDescription: body.slice(0, 155),
      xThread: [packet.canonicalTitle],
      tiktokScript: body.slice(0, 400),
      tiktokCaption: packet.canonicalTitle,
      tiktokScenePrompts: [],
    };
  }

  const splitScenes = (s: string) =>
    s
      .split(/[.!?]\s+/)
      .map((x) => x.trim())
      .filter(Boolean)
      .slice(0, 8);

  return {
    headline: String(parsed.headline).slice(0, 100),
    dek: String(parsed.dek ?? ""),
    excerpt: String(parsed.excerpt ?? "").slice(0, 200),
    body: String(parsed.body),
    category: (["politics", "business", "technology", "sports", "entertainment", "general"].includes(
      String(parsed.category)
    )
      ? String(parsed.category)
      : "general") as EditorialOutput["category"],
    seoTitle: String(parsed.seoTitle ?? `${parsed.headline} | Nigeria Daily Newsroom`),
    seoDescription: String(parsed.seoDescription ?? "").slice(0, 155),
    xThread: Array.isArray(parsed.xThread) ? parsed.xThread.map(String).slice(0, 4) : [String(parsed.headline)],
    tiktokScript: String(parsed.tiktokScript ?? ""),
    tiktokCaption: String(parsed.tiktokCaption ?? ""),
    tiktokScenePrompts: Array.isArray(parsed.tiktokScenePrompts)
      ? parsed.tiktokScenePrompts.map(String).slice(0, 8)
      : splitScenes(String(parsed.tiktokScript ?? parsed.body)),
  };
}

// ─── Public Factory ───────────────────────────────────────────────

export function createIntelligenceAdapter(): IntelligenceAdapter {
  return {
    extractClaims: extractClaimsFromItems,
    detectContradictions: detectContradictionsFromClaims,
    assessRisk: assessContentRisk,
    interpretTrend: interpretTrendCluster,
    optimizeForChannel: optimizeChannelContent,
    groundedRewrite: groundedRewriteFromPacket,
  };
}
