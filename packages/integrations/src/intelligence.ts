import { getEnv } from "@newsroom/config";
import type {
  ChannelVariants,
  ChannelType,
  ClaimEntity,
  EditorialOutput,
  ExtractedClaim,
  FaithfulRewriteOutput,
  IntelligenceAdapter,
  OmittedEntity,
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
  const hasAnyKey = Boolean(
    env.DEEPSEEK_API_KEY || env.OPENAI_API_KEY || env.ANTHROPIC_API_KEY
  );

  if (!hasAnyKey) {
    throw new Error("No AI provider configured for intelligence adapter.");
  }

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
  throw new Error("No usable AI provider configured for intelligence adapter.");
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

const CLAIM_EXTRACTION_SYSTEM = `You are an investigative Nigerian newsroom analyst.
Extract only explicit, verifiable claims from the supplied source text.
Do not infer, summarize, or embellish.
Output strict JSON only.
Use short exact claim text copied or tightly paraphrased from the source.
Prefer fewer high-confidence claims over many weak claims.`;

const CLAIM_EXTRACTION_EXHAUSTIVE_SYSTEM = `You are an investigative Nigerian newsroom analyst performing a completeness audit.
Extract EVERY verifiable claim, named entity, direct quote, number, date, and attribution from the ENTIRE source text — beginning to end.
Do not skip claims that appear late in the article.
Do not infer or embellish. Copy or tightly paraphrase each claim from the source.
Output strict JSON only.`;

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

Return ONLY valid JSON array. Use double quotes. No markdown. No commentary.`,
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

// ─── Exhaustive Claim Extraction (faithful mode) ──────────────────

async function extractClaimsExhaustiveFromItems(rawItems: RawItem[]): Promise<ExtractedClaim[]> {
  if (rawItems.length === 0) return [];

  // Full body text — NO truncation
  const sourceSummaries = rawItems.map((item, i) =>
    `SOURCE ${i + 1} [${item.source}]:\nTitle: ${item.title}\nBody: ${item.bodyText}`
  ).join("\n\n---\n\n");

  const raw = await aiCall([
    { role: "system", content: CLAIM_EXTRACTION_EXHAUSTIVE_SYSTEM },
    {
      role: "user",
      content: `Extract ALL verifiable claims from the ENTIRE text of these ${rawItems.length} source(s).
Read the full article to the end. Do not stop early.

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

Return ONLY valid JSON array. Use double quotes. No markdown. No commentary.`,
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
    console.warn("[intelligence] Failed to parse exhaustive claims, returning empty array");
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
Consider Nigerian media law and the Nigerian Press Council code of ethics.
Output strict JSON only. Be conservative but do not default to manual review without a concrete reason.`;

function riskLevelFromScore(score: number): RiskAssessment["overallRisk"] {
  if (score >= 0.85) return "critical";
  if (score >= 0.65) return "high";
  if (score >= 0.35) return "medium";
  return "low";
}

function heuristicRiskAssessment(content: string, headline: string): RiskAssessment {
  const text = `${headline}\n${content}`.toLowerCase();
  const scoreCategory = (terms: string[], bump = 0.12) => {
    const hits = terms.filter((term) => text.includes(term)).length;
    const score = Math.min(1, 0.08 + hits * bump);
    return { hits, score };
  };

  const legal = scoreCategory(["court", "tribunal", "judge", "charged", "arrested", "lawsuit"], 0.09);
  const defamation = scoreCategory(["alleged", "accused", "claimed", "reportedly"], 0.1);
  const unverified = scoreCategory(["rumour", "rumor", "unconfirmed", "sources said", "reportedly"], 0.11);
  const sensitive = scoreCategory(["killed", "dead", "violence", "attack", "ethnic", "religious"], 0.11);
  const misinformation = scoreCategory(["viral", "false", "misleading", "fake"], 0.1);

  const makeCategory = (score: number, label: string): RiskAssessment["categories"]["legal"] => ({
    level: riskLevelFromScore(score),
    score,
    reasons: score >= 0.35 ? [`Heuristic ${label} signals detected in article text.`] : [],
  });

  const overallScore = Number(
    (
      legal.score * 0.2 +
      defamation.score * 0.25 +
      unverified.score * 0.25 +
      sensitive.score * 0.15 +
      misinformation.score * 0.15
    ).toFixed(2)
  );
  const overallRisk = riskLevelFromScore(overallScore);
  const flags = [
    ...(legal.score >= 0.35 ? ["Potential legal sensitivity"] : []),
    ...(defamation.score >= 0.35 ? ["Potential allegation/defamation language"] : []),
    ...(unverified.score >= 0.35 ? ["Potentially unverified framing"] : []),
    ...(sensitive.score >= 0.35 ? ["Sensitive or violent subject matter"] : []),
    ...(misinformation.score >= 0.35 ? ["Potential misinformation markers"] : []),
  ];

  return {
    overallRisk,
    overallScore,
    categories: {
      legal: makeCategory(legal.score, "legal"),
      defamation: makeCategory(defamation.score, "defamation"),
      unverified: makeCategory(unverified.score, "unverified"),
      sensitive: makeCategory(sensitive.score, "sensitive"),
      misinformation: makeCategory(misinformation.score, "misinformation"),
    },
    flags,
    requiresHumanReview: overallRisk === "high" || overallRisk === "critical",
    suggestedActions:
      overallRisk === "low"
        ? ["Publishable without manual hold"]
        : overallRisk === "medium"
          ? ["Spot-check headline and claims before wider distribution"]
          : ["Require editor review before publication"],
  };
}

async function assessContentRisk(content: string, headline: string): Promise<RiskAssessment> {
  try {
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

Return ONLY valid JSON. Use double quotes. No markdown. No explanation.`,
      },
    ]);

    const parsed = extractJson(raw) as Record<string, unknown> | null;

    const defaultCategory = { level: "low" as const, score: 0.1, reasons: [] };

    if (!parsed) {
      return heuristicRiskAssessment(content, headline);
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
  } catch {
    return heuristicRiskAssessment(content, headline);
  }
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

const GROUNDED_REWRITE_SYSTEM = `You are a Nigerian newsroom editor producing a publishable, fact-grounded article.
You MUST use only the verified claims provided.
Never add facts, dates, names, quotes, allegations, or numbers that are not in the claims.
If the evidence is thin, write a short, cautious report instead of filling gaps.
If claims conflict, state the disagreement clearly and avoid choosing a side.
Write in plain, natural English for everyday Nigerians.
Output strict JSON only with all requested keys present.`;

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

Return ONLY valid JSON. Use double quotes, no trailing commas, no markdown, no explanation.`,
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

// ─── Faithful Rewrite ─────────────────────────────────────────────

const FAITHFUL_REWRITE_SYSTEM = `You are a newsroom rewrite editor.

You must rewrite the source article into clear, publishable English while preserving factual completeness.

Hard rules:
- Do not invent or add facts.
- Preserve all named people, organizations, and locations from the source.
- Preserve all numbers, dates, and direct quotes exactly as written.
- Preserve attribution: who said what, who did what, who praised whom.
- Do not replace specific names with vague phrases like "a chairman" or "a senior official".
- Do not add background context that is not present in the source.

If any required detail is unclear in the source, state only what the source states, and do not fill gaps.

Output strict JSON only.`;

function buildFaithfulFallback(rawItems: RawItem[], entities: ClaimEntity[]): FaithfulRewriteOutput {
  const body = rawItems.map((item) => item.bodyText).join("\n\n");
  const title = rawItems[0]?.title ?? "Untitled";
  return {
    headline: title.slice(0, 110),
    dek: `Here is what we know about ${title}.`,
    excerpt: body.slice(0, 200),
    body,
    category: "general",
    seoTitle: `${title.slice(0, 60)} | Nigeria Daily Newsroom`,
    seoDescription: body.slice(0, 155),
    xThread: [title],
    tiktokScript: body.slice(0, 400),
    tiktokCaption: title,
    tiktokScenePrompts: [],
    omittedEntities: [],
    preservedEntities: entities.map((e) => e.name),
  };
}

async function faithfulRewriteFromItems(
  rawItems: RawItem[],
  claims: ExtractedClaim[],
  entities: ClaimEntity[]
): Promise<FaithfulRewriteOutput> {
  if (rawItems.length === 0) {
    throw new Error("No raw items provided for faithful rewrite.");
  }

  // Use the primary source item for the single-source prompt
  const primary = rawItems[0];

  try {
    const raw = await aiCall([
      { role: "system", content: FAITHFUL_REWRITE_SYSTEM },
      {
        role: "user",
        content: `Rewrite the following news article faithfully.

SOURCE METADATA
Title: ${primary.title}
Publisher: ${primary.source}
Published: ${primary.publishedAt}
URL: ${primary.canonicalUrl}

SOURCE FULL TEXT
${primary.bodyText}

Return JSON:
{
  "headline": "max 110 chars, faithful to the source",
  "body": "rewrite in 6 to 10 short paragraphs, keep all specifics",
  "entities_used": {
    "persons": [],
    "organizations": [],
    "locations": []
  },
  "quotes_used": [],
  "numbers_used": [],
  "attribution_checks": [
    "Who is praised?",
    "Who did the praising?",
    "What action or reason was given?"
  ]
}

Return ONLY valid JSON. Use double quotes, no trailing commas, no markdown, no explanation.`,
      },
    ]);

    const parsed = extractJson(raw) as Record<string, unknown> | null;

    if (!parsed || !parsed.headline || !parsed.body) {
      return buildFaithfulFallback(rawItems, entities);
    }

    // Extract preserved entities from the structured entities_used field
    const entitiesUsed = parsed.entities_used as Record<string, unknown> | undefined;
    const persons = Array.isArray(entitiesUsed?.persons) ? entitiesUsed.persons.map(String) : [];
    const organizations = Array.isArray(entitiesUsed?.organizations) ? entitiesUsed.organizations.map(String) : [];
    const locations = Array.isArray(entitiesUsed?.locations) ? entitiesUsed.locations.map(String) : [];
    const preservedEntities = [...persons, ...organizations, ...locations];

    const headline = String(parsed.headline).slice(0, 110);
    const body = String(parsed.body);

    return {
      headline,
      dek: body.split(/[.!?]\s/)[0]?.slice(0, 200) ?? headline,
      excerpt: body.slice(0, 200),
      body,
      category: "general",
      seoTitle: `${headline.slice(0, 60)} | Nigeria Daily Newsroom`,
      seoDescription: body.slice(0, 155),
      xThread: [headline],
      tiktokScript: body.slice(0, 400),
      tiktokCaption: headline,
      tiktokScenePrompts: [],
      omittedEntities: [],
      preservedEntities,
    };
  } catch (err) {
    console.error("[intelligence] Faithful rewrite failed, using raw source:", err);
    return buildFaithfulFallback(rawItems, entities);
  }
}

// ─── Entity Re-prompt ──────────────────────────────────────────────

async function repromptForMissingEntities(
  previousOutput: FaithfulRewriteOutput,
  missingEntities: string[],
  originalText: string
): Promise<{ body: string; omittedEntities: OmittedEntity[]; preservedEntities: string[] }> {
  try {
    // Parse typed entity annotations (format: "Name (type)") for structured prompt
    const persons: string[] = [];
    const orgs: string[] = [];
    const locations: string[] = [];
    const other: string[] = [];
    for (const entry of missingEntities) {
      if (entry.endsWith("(person)")) persons.push(entry.replace(/\s*\(person\)$/, ""));
      else if (entry.endsWith("(organization)")) orgs.push(entry.replace(/\s*\(organization\)$/, ""));
      else if (entry.endsWith("(location)")) locations.push(entry.replace(/\s*\(location\)$/, ""));
      else other.push(entry);
    }

    const typedList = [
      persons.length > 0 ? `PERSONS: ${persons.join(", ")}` : "",
      orgs.length > 0 ? `ORGANIZATIONS: ${orgs.join(", ")}` : "",
      locations.length > 0 ? `LOCATIONS: ${locations.join(", ")}` : "",
      other.length > 0 ? `OTHER: ${other.join(", ")}` : "",
    ].filter(Boolean).join("\n");

    const raw = await aiCall([
      {
        role: "system",
        content: `You are a fact-checking editor. The previous rewrite dropped important named entities that appear in the original source. Your job is to revise the body to restore them. Do not invent new facts. Only use information present in the original source text.`,
      },
      {
        role: "user",
        content: `The following entities from the original article are MISSING from the rewrite. Restore them.

MISSING ENTITIES BY TYPE:
${typedList}

CURRENT REWRITE:
${previousOutput.body}

ORIGINAL SOURCE TEXT:
${originalText.slice(0, 4000)}

Instructions:
- For each missing PERSON, find where they appear in the original and include them by full name with their role/title.
- For each missing ORGANIZATION, include its full name where the original references it.
- For each missing LOCATION, include it with the same specificity as the original (e.g. "Ijebu North Local Government Area", not just "a local government").
- Do not replace specific names with vague phrases.
- If an entity genuinely cannot be included (e.g. it only appears in an unrelated context), list it in omitted_entities with a reason.

Return JSON:
{
  "body": "revised article body with missing entities restored",
  "omitted_entities": [{"name": "entity name", "type": "person|organization|location|date|amount|policy", "reason": "why omitted"}],
  "preserved_entities": ["entity1", "entity2"]
}

Return ONLY valid JSON.`,
      },
    ]);

    const parsed = extractJson(raw) as Record<string, unknown> | null;

    if (!parsed || !parsed.body) {
      return {
        body: previousOutput.body,
        omittedEntities: previousOutput.omittedEntities,
        preservedEntities: previousOutput.preservedEntities,
      };
    }

    const parseOmitted = (arr: unknown): OmittedEntity[] => {
      if (!Array.isArray(arr)) return [];
      return arr.map((item) => {
        const o = item as Record<string, unknown>;
        return {
          name: String(o.name ?? ""),
          type: (["person", "organization", "location", "date", "amount", "policy"].includes(String(o.type))
            ? String(o.type)
            : "person") as ClaimEntity["type"],
          reason: String(o.reason ?? ""),
        };
      }).filter((o) => o.name);
    };

    return {
      body: String(parsed.body),
      omittedEntities: parseOmitted(parsed.omitted_entities),
      preservedEntities: Array.isArray(parsed.preserved_entities) ? parsed.preserved_entities.map(String) : [],
    };
  } catch (err) {
    console.error("[intelligence] Entity reprompt failed:", err);
    return {
      body: previousOutput.body,
      omittedEntities: previousOutput.omittedEntities,
      preservedEntities: previousOutput.preservedEntities,
    };
  }
}

// ─── Public Factory ───────────────────────────────────────────────

export function createIntelligenceAdapter(): IntelligenceAdapter {
  return {
    extractClaims: extractClaimsFromItems,
    extractClaimsExhaustive: extractClaimsExhaustiveFromItems,
    detectContradictions: detectContradictionsFromClaims,
    assessRisk: assessContentRisk,
    interpretTrend: interpretTrendCluster,
    optimizeForChannel: optimizeChannelContent,
    groundedRewrite: groundedRewriteFromPacket,
    faithfulRewrite: faithfulRewriteFromItems,
    repromptForEntities: repromptForMissingEntities,
  };
}
