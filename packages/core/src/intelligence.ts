import { createId } from "./content";
import type {
  EditorialOutput,
  EditorialPipelineResult,
  EditorialStageResult,
  ExtractedClaim,
  IntelligenceAdapter,
  RawItem,
  RiskAssessment,
  SemanticGroup,
  StoryPacket,
  ChannelVariants,
} from "./types";

// ─── Semantic Similarity (Keyword-based, no external deps) ───────

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2);
}

const STOP_WORDS = new Set([
  "the", "and", "for", "are", "but", "not", "you", "all", "can", "has", "her",
  "was", "one", "our", "out", "his", "how", "its", "may", "new", "now", "old",
  "see", "way", "who", "did", "get", "let", "say", "she", "too", "use", "with",
  "this", "that", "from", "they", "been", "have", "said", "each", "will",
  "been", "more", "when", "over", "such", "than", "into", "some", "very",
  "what", "just", "also", "about", "would", "there", "their", "which",
  "could", "other", "after", "first", "these", "those", "where", "being",
  "nigeria", "nigerian", "news", "report", "reports", "according",
]);

function extractKeywords(text: string): Set<string> {
  const tokens = tokenize(text);
  return new Set(tokens.filter((t) => !STOP_WORDS.has(t)));
}

function jaccardSimilarity(setA: Set<string>, setB: Set<string>): number {
  let intersection = 0;
  for (const item of setA) {
    if (setB.has(item)) intersection++;
  }
  const union = setA.size + setB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

export function computeSimilarity(titleA: string, titleB: string, bodyA: string, bodyB: string): number {
  const titleKeywordsA = extractKeywords(titleA);
  const titleKeywordsB = extractKeywords(titleB);
  const bodyKeywordsA = extractKeywords(bodyA.slice(0, 500));
  const bodyKeywordsB = extractKeywords(bodyB.slice(0, 500));

  const titleSim = jaccardSimilarity(titleKeywordsA, titleKeywordsB);
  const bodySim = jaccardSimilarity(bodyKeywordsA, bodyKeywordsB);

  // Title similarity weighted more heavily
  return titleSim * 0.6 + bodySim * 0.4;
}

// ─── Semantic Grouping ────────────────────────────────────────────

export function groupRawItemsBySimilarity(
  items: RawItem[],
  threshold = 0.25
): SemanticGroup[] {
  if (items.length === 0) return [];

  const assigned = new Set<string>();
  const groups: SemanticGroup[] = [];

  // Sort by recency — newest first
  const sorted = [...items].sort(
    (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
  );

  for (const item of sorted) {
    if (assigned.has(item.id)) continue;

    const group: SemanticGroup = {
      key: createId("semgroup"),
      rawItemIds: [item.id],
      similarity: 1.0,
      representativeTitle: item.title,
    };

    for (const candidate of sorted) {
      if (candidate.id === item.id || assigned.has(candidate.id)) continue;

      const sim = computeSimilarity(item.title, candidate.title, item.bodyText, candidate.bodyText);
      if (sim >= threshold) {
        group.rawItemIds.push(candidate.id);
        group.similarity = Math.min(group.similarity, sim);
        assigned.add(candidate.id);
      }
    }

    assigned.add(item.id);
    groups.push(group);
  }

  return groups.sort((a, b) => b.rawItemIds.length - a.rawItemIds.length);
}

// ─── Story Packet Builder ─────────────────────────────────────────

export async function buildStoryPacket(
  rawItems: RawItem[],
  intelligence: IntelligenceAdapter
): Promise<StoryPacket> {
  const now = new Date().toISOString();

  // Extract claims from all sources
  const claims = await intelligence.extractClaims(rawItems);

  // Detect contradictions
  const conflictingClaims = claims.length >= 2
    ? await intelligence.detectContradictions(claims)
    : [];

  // Identify consensus claims (not contradicted)
  const contradictedTexts = new Set<string>();
  for (const conflict of conflictingClaims) {
    contradictedTexts.add(conflict.claimA.text);
    contradictedTexts.add(conflict.claimB.text);
  }
  const consensusClaims = claims.filter((c) => !contradictedTexts.has(c.text));

  // Collect all unique entities
  const entityMap = new Map<string, ExtractedClaim["entities"][0]>();
  for (const claim of claims) {
    for (const entity of claim.entities) {
      entityMap.set(entity.normalized.toLowerCase(), entity);
    }
  }

  // Coverage score: how well are sources corroborated
  const sourceIds = new Set(rawItems.map((r) => r.id));
  const sourcesWithClaims = new Set(claims.map((c) => c.sourceId));
  const coverageScore = sourceIds.size > 0 ? sourcesWithClaims.size / sourceIds.size : 0;

  return {
    id: createId("packet"),
    canonicalTitle: rawItems[0]?.title ?? "Untitled Story",
    rawItemIds: rawItems.map((r) => r.id),
    claims,
    entities: [...entityMap.values()],
    sourceCount: rawItems.length,
    consensusClaims,
    conflictingClaims,
    coverageScore,
    createdAt: now,
  };
}

// ─── Editorial Pipeline ───────────────────────────────────────────

export async function runEditorialPipeline(
  rawItems: RawItem[],
  intelligence: IntelligenceAdapter
): Promise<EditorialPipelineResult> {
  const stages: EditorialStageResult[] = [];
  let storyPacket: StoryPacket | undefined;
  let editorialOutput: EditorialOutput | undefined;
  let riskAssessment: RiskAssessment | undefined;
  let channelVariants: ChannelVariants | undefined;

  // Stage 1: Claim Extraction & Story Packet Building
  const claimStart = Date.now();
  try {
    storyPacket = await buildStoryPacket(rawItems, intelligence);
    stages.push({
      stage: "claim_extraction",
      status: storyPacket.claims.length > 0 ? "passed" : "flagged",
      confidence: storyPacket.coverageScore,
      notes: [
        `Extracted ${storyPacket.claims.length} claims from ${storyPacket.sourceCount} source(s)`,
        `${storyPacket.entities.length} entities identified`,
      ],
      durationMs: Date.now() - claimStart,
    });
  } catch (err) {
    stages.push({
      stage: "claim_extraction",
      status: "failed",
      confidence: 0,
      notes: [`Claim extraction failed: ${err instanceof Error ? err.message : String(err)}`],
      durationMs: Date.now() - claimStart,
    });
    // Build minimal packet
    storyPacket = {
      id: createId("packet"),
      canonicalTitle: rawItems[0]?.title ?? "Untitled",
      rawItemIds: rawItems.map((r) => r.id),
      claims: [],
      entities: [],
      sourceCount: rawItems.length,
      consensusClaims: [],
      conflictingClaims: [],
      coverageScore: 0,
      createdAt: new Date().toISOString(),
    };
  }

  // Stage 2: Contradiction Detection (already done in buildStoryPacket)
  stages.push({
    stage: "contradiction_detection",
    status: storyPacket.conflictingClaims.length === 0 ? "passed" : "flagged",
    confidence: storyPacket.conflictingClaims.length === 0 ? 0.95 : 0.6,
    notes: storyPacket.conflictingClaims.length > 0
      ? storyPacket.conflictingClaims.map((c) => `Conflict: ${c.explanation}`)
      : ["No contradictions detected across sources"],
    durationMs: 0, // Already measured in claim extraction
  });

  // Stage 3: Grounded Rewrite
  const rewriteStart = Date.now();
  try {
    editorialOutput = await intelligence.groundedRewrite(storyPacket);
    stages.push({
      stage: "grounded_rewrite",
      status: "passed",
      confidence: 0.85,
      notes: [`Generated article: "${editorialOutput.headline}"`],
      durationMs: Date.now() - rewriteStart,
    });
  } catch (err) {
    // Fallback rewrite
    editorialOutput = {
      headline: storyPacket.canonicalTitle.slice(0, 100),
      dek: `Latest on ${storyPacket.canonicalTitle}`,
      excerpt: storyPacket.consensusClaims.map((c) => c.text).join(". ").slice(0, 200),
      body: storyPacket.consensusClaims.map((c) => c.text).join(". ") || storyPacket.canonicalTitle,
      category: "general",
      seoTitle: `${storyPacket.canonicalTitle.slice(0, 60)} | Nigeria Daily Newsroom`,
      seoDescription: storyPacket.canonicalTitle.slice(0, 155),
      xThread: [storyPacket.canonicalTitle],
      tiktokScript: storyPacket.canonicalTitle,
      tiktokCaption: storyPacket.canonicalTitle,
      tiktokScenePrompts: [],
    };
    stages.push({
      stage: "grounded_rewrite",
      status: "failed",
      confidence: 0.3,
      notes: [`Grounded rewrite failed, using fallback: ${err instanceof Error ? err.message : String(err)}`],
      durationMs: Date.now() - rewriteStart,
    });
  }

  // Stage 4: Fact-Check (verify output claims against source packet)
  const factCheckStart = Date.now();
  const outputClaims = editorialOutput.body.split(/[.!?]/).map((s) => s.trim()).filter((s) => s.length > 20);
  const sourceClaims = new Set(storyPacket.claims.map((c) => c.text.toLowerCase().slice(0, 50)));
  // Simple grounding check: how many output sentences have keyword overlap with source claims
  let groundedSentences = 0;
  for (const sentence of outputClaims) {
    const sentenceWords = new Set(tokenize(sentence));
    for (const claim of storyPacket.claims) {
      const claimWords = new Set(tokenize(claim.text));
      const overlap = jaccardSimilarity(sentenceWords, claimWords);
      if (overlap > 0.15) {
        groundedSentences++;
        break;
      }
    }
  }
  const groundingScore = outputClaims.length > 0 ? groundedSentences / outputClaims.length : 0;
  stages.push({
    stage: "fact_check",
    status: groundingScore > 0.5 ? "passed" : "flagged",
    confidence: groundingScore,
    notes: [
      `${groundedSentences}/${outputClaims.length} output sentences grounded in source claims`,
      `Grounding score: ${(groundingScore * 100).toFixed(0)}%`,
    ],
    durationMs: Date.now() - factCheckStart,
  });

  // Stage 5: Risk Assessment
  const riskStart = Date.now();
  try {
    riskAssessment = await intelligence.assessRisk(editorialOutput.body, editorialOutput.headline);
    stages.push({
      stage: "risk_assessment",
      status: riskAssessment.overallRisk === "low" ? "passed" : riskAssessment.overallRisk === "critical" ? "failed" : "flagged",
      confidence: 1 - riskAssessment.overallScore,
      notes: [
        `Overall risk: ${riskAssessment.overallRisk} (${(riskAssessment.overallScore * 100).toFixed(0)}%)`,
        ...riskAssessment.flags,
      ],
      durationMs: Date.now() - riskStart,
    });
  } catch (err) {
    riskAssessment = {
      overallRisk: "medium",
      overallScore: 0.5,
      categories: {
        legal: { level: "low", score: 0.1, reasons: [] },
        defamation: { level: "low", score: 0.1, reasons: [] },
        unverified: { level: "medium", score: 0.5, reasons: ["Assessment failed"] },
        sensitive: { level: "low", score: 0.1, reasons: [] },
        misinformation: { level: "low", score: 0.1, reasons: [] },
      },
      flags: ["Risk assessment failed — manual review recommended"],
      requiresHumanReview: true,
      suggestedActions: ["Review manually"],
    };
    stages.push({
      stage: "risk_assessment",
      status: "flagged",
      confidence: 0.3,
      notes: [`Risk assessment failed: ${err instanceof Error ? err.message : String(err)}`],
      durationMs: Date.now() - riskStart,
    });
  }

  // Stage 6: Channel Optimization
  const channelStart = Date.now();
  try {
    channelVariants = await intelligence.optimizeForChannel(editorialOutput, "blog");
    stages.push({
      stage: "channel_optimization",
      status: "passed",
      confidence: 0.9,
      notes: ["Generated channel-native variants for X, TikTok, Blog, Instagram"],
      durationMs: Date.now() - channelStart,
    });
  } catch (err) {
    channelVariants = {
      x: {
        hook: editorialOutput.xThread[0] ?? editorialOutput.headline,
        thread: editorialOutput.xThread,
        hashtags: ["Nigeria"],
        engagementCta: "Share your thoughts.",
      },
      tiktok: {
        hook: editorialOutput.headline,
        script: editorialOutput.tiktokScript,
        caption: editorialOutput.tiktokCaption,
        scenePrompts: editorialOutput.tiktokScenePrompts,
        soundSuggestion: "News background",
        hashtags: ["Nigeria", "FYP"],
      },
      blog: {
        headline: editorialOutput.headline,
        dek: editorialOutput.dek,
        body: editorialOutput.body,
        seoTitle: editorialOutput.seoTitle,
        seoDescription: editorialOutput.seoDescription,
        readingTimeMinutes: Math.ceil(editorialOutput.body.split(/\s+/).length / 200),
      },
      instagram: {
        caption: `${editorialOutput.headline}\n\n${editorialOutput.dek}`,
        imagePrompt: editorialOutput.headline,
        hashtags: ["Nigeria"],
        altText: editorialOutput.headline,
      },
    };
    stages.push({
      stage: "channel_optimization",
      status: "flagged",
      confidence: 0.4,
      notes: [`Channel optimization failed, using fallback: ${err instanceof Error ? err.message : String(err)}`],
      durationMs: Date.now() - channelStart,
    });
  }

  // Overall confidence: weighted average of all stages
  const totalConfidence =
    stages.reduce((sum, s) => sum + s.confidence, 0) / Math.max(stages.length, 1);

  return {
    storyPacketId: storyPacket.id,
    stages,
    finalOutput: editorialOutput,
    riskAssessment,
    channelVariants,
    overallConfidence: Number(totalConfidence.toFixed(2)),
  };
}
