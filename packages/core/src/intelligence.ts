import { createId } from "./content";
import type {
  ClaimEntity,
  ClassifiedEntity,
  EditorialOutput,
  EditorialPipelineResult,
  EditorialStageResult,
  EntityValidationResult,
  ExtractedClaim,
  FaithfulRewriteOutput,
  IntelligenceAdapter,
  OmittedEntity,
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

// ─── Entity Extraction (Typed Heuristic NER) ────────────────────

const ENTITY_STOP = new Set([
  "THE", "AND", "FOR", "ARE", "BUT", "NOT", "YOU", "ALL", "CAN", "HAS",
  "WAS", "ONE", "OUR", "OUT", "HIS", "HOW", "ITS", "MAY", "NEW", "NOW",
  "OLD", "SEE", "WAY", "WHO", "DID", "GET", "LET", "SAY", "SHE", "TOO",
  "USE", "JSON", "API", "URL", "HTML", "CSS", "HTTP", "HTTPS", "NULL",
  "TRUE", "FALSE", "SAID", "ALSO", "BEEN", "WILL", "HAVE", "THIS", "THAT",
  "FROM", "THEY", "WITH", "WHAT", "JUST", "ABOUT", "WOULD", "THERE",
  "THEIR", "WHICH", "COULD", "OTHER", "AFTER", "FIRST", "THESE",
  "RETURN", "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY",
  "SATURDAY", "SUNDAY", "JANUARY", "FEBRUARY", "MARCH", "APRIL",
  "JUNE", "JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER",
]);

// Nigerian titles that indicate a PERSON follows
const PERSON_TITLE_RE =
  /(?:Chairman|Chairperson|Senator|Governor|President|Minister|Commissioner|Director|General|Chief|Alhaji|Alhaja|Dr|Prof|Engr|Barrister|Justice|Hon|Honourable|Rt\.?\s*Hon|Secretary|Comptroller|Inspector|Commandant|Ambassador|Prince|Princess|Oba|Emir|Sultan|Obi)\s+/;

// Words that indicate an ORG when found after the org name
const ORG_SUFFIX_RE =
  /(?:Commission|Committee|Council|Authority|Bureau|Board|Agency|Corporation|Institute|University|Foundation|Association|Federation|Union|Party|Group|Bank|Ministry|Secretariat|Office|Department|Centre|Center|Organisation|Organization|PLC|Ltd|Limited|Inc)\b/i;

// Patterns that indicate LOCATION
const LOCATION_SUFFIX_RE =
  /(?:State|Province|Local\s+Government\s+Area|LGA|Senatorial\s+District|Ward|Town|City|Village)\b/i;

function classifyEntityType(name: string, leftContext: string): ClassifiedEntity["type"] {
  // Title prefix → PERSON
  if (PERSON_TITLE_RE.test(leftContext + " " + name.split(/\s+/)[0])) return "person";

  // Org suffixes
  if (ORG_SUFFIX_RE.test(name)) return "organization";

  // Location suffixes
  if (LOCATION_SUFFIX_RE.test(name)) return "location";

  // All-caps acronyms ≥ 3 chars are usually ORGs (EFCC, INEC, CBN)
  if (/^[A-Z]{3,}$/.test(name)) return "organization";

  // Fallback heuristic: 2-3 capitalized words without org/loc suffix → likely person
  const words = name.split(/\s+/);
  if (words.length >= 2 && words.length <= 4 && words.every((w) => /^[A-Z]/.test(w))) {
    return "person";
  }

  return "other";
}

export function extractEntitiesFromText(text: string): ClassifiedEntity[] {
  const seen = new Map<string, ClassifiedEntity>();

  function add(name: string, type: ClassifiedEntity["type"]) {
    const key = name.toLowerCase();
    if (!seen.has(key)) {
      seen.set(key, { name, type });
    }
  }

  // 1. Title-prefixed persons  (e.g. "Chairman Adebayo Ogunlesi", "Senator Bola Tinubu")
  const titlePattern = new RegExp(
    PERSON_TITLE_RE.source + "([A-Z][a-z]+(?:\\s+[A-Z][a-z]+){0,3})",
    "g"
  );
  for (const m of text.matchAll(titlePattern)) {
    add(m[1].trim(), "person");
  }

  // 2. Nigerian institutional ORGs  (e.g. "Federal Ministry of Finance")
  const institutionPattern =
    /(?:Federal|State|National|Central|Nigerian)\s+(?:Ministry|Government|Bank|Agency|Commission|Council|Authority|Bureau|Board|Court|Police|Army|University|Institute)\s+(?:of\s+)?[A-Z][a-zA-Z\s]*/g;
  for (const m of text.matchAll(institutionPattern)) {
    add(m[0].trim(), "organization");
  }

  // 3. LGA / location patterns  (e.g. "Ijebu North Local Government Area")
  const lgaPattern =
    /[A-Z][a-z]+(?:\s+[A-Z][a-z]+)*\s+(?:Local\s+Government\s+Area|LGA|State|Senatorial\s+District)/g;
  for (const m of text.matchAll(lgaPattern)) {
    add(m[0].trim(), "location");
  }

  // 4. Capitalized multi-word sequences (2+ words) — classify by context
  const capitalizedPattern =
    /(?:[A-Z][a-z]+(?:\s+(?:of|the|and|for|in|on|at)\s+)?){2,}[A-Z][a-z]*/g;
  for (const m of text.matchAll(capitalizedPattern)) {
    const candidate = m[0].trim();
    if (candidate.length < 4) continue;
    const key = candidate.toLowerCase();
    if (seen.has(key)) continue; // already captured by a more specific rule
    // grab ~40 chars before match for context
    const leftCtx = text.slice(Math.max(0, m.index! - 40), m.index!);
    const type = classifyEntityType(candidate, leftCtx);
    if (type !== "other") add(candidate, type);
  }

  // 5. Acronyms ≥ 3 chars
  const acronymPattern = /\b[A-Z]{3,}\b/g;
  for (const m of text.matchAll(acronymPattern)) {
    if (!ENTITY_STOP.has(m[0]) && !seen.has(m[0].toLowerCase())) {
      add(m[0], "organization");
    }
  }

  return [...seen.values()];
}

// ─── Entity Validation ───────────────────────────────────────────

export function validateEntities(
  originalText: string,
  rewrittenText: string,
  knownEntities: ClaimEntity[],
  declaredOmissions: OmittedEntity[]
): EntityValidationResult {
  // Merge regex-extracted (typed) entities with AI-extracted entities
  const regexEntities = extractEntitiesFromText(originalText);

  // Convert AI-extracted ClaimEntities to ClassifiedEntity
  const aiClassified: ClassifiedEntity[] = knownEntities
    .filter((e) => ["person", "organization", "location"].includes(e.type))
    .map((e) => ({
      name: e.name,
      type: e.type as ClassifiedEntity["type"],
    }));

  // Deduplicate by lowercase name, preferring typed matches
  const entityMap = new Map<string, ClassifiedEntity>();
  for (const e of [...regexEntities, ...aiClassified]) {
    const key = e.name.toLowerCase();
    const existing = entityMap.get(key);
    // Prefer non-"other" type
    if (!existing || (existing.type === "other" && e.type !== "other")) {
      entityMap.set(key, e);
    }
  }
  const allOriginal = [...entityMap.values()];

  // Check which entities appear in rewritten text
  const rewrittenLower = rewrittenText.toLowerCase();
  const rewrittenEntities: string[] = [];
  const missingEntities: ClassifiedEntity[] = [];
  const declaredOmissionNames = new Set(declaredOmissions.map((o) => o.name.toLowerCase()));

  for (const entity of allOriginal) {
    const entityLower = entity.name.toLowerCase();

    // Partial-name matching: "Tinubu" matches "Bola Ahmed Tinubu"
    const parts = entity.name.split(/\s+/).filter((p) => p.length > 2);
    const found = rewrittenLower.includes(entityLower) ||
      parts.some((part) => part.length >= 4 && rewrittenLower.includes(part.toLowerCase()));

    if (found) {
      rewrittenEntities.push(entity.name);
    } else if (declaredOmissionNames.has(entityLower)) {
      continue;
    } else {
      missingEntities.push(entity);
    }
  }

  const missingPersons = missingEntities.filter((e) => e.type === "person").map((e) => e.name);
  const missingOrgs = missingEntities.filter((e) => e.type === "organization").map((e) => e.name);
  const missingLocations = missingEntities.filter((e) => e.type === "location").map((e) => e.name);

  const passedValidation = missingPersons.length === 0 && missingOrgs.length === 0 && missingLocations.length === 0;
  const repromptNeeded = !passedValidation && missingEntities.length <= 10;

  return {
    originalEntities: allOriginal,
    rewrittenEntities,
    missingEntities,
    missingPersons,
    missingOrgs,
    missingLocations,
    omittedEntities: declaredOmissions,
    passedValidation,
    repromptNeeded,
  };
}

// ─── Fabricated Uncertainty Detection ─────────────────────────────

/**
 * Each pattern defines an uncertainty phrase the AI might fabricate,
 * plus regex equivalents that — if found in the source — prove the
 * uncertainty is genuine rather than invented.
 */
interface UncertaintyPattern {
  /** Matches the phrase in the rewritten text */
  pattern: RegExp;
  /** Human-readable label for reporting */
  label: string;
  /** If ANY of these match the source, the phrase is considered genuine */
  sourceEquivalents: RegExp[];
}

const UNCERTAINTY_PATTERNS: UncertaintyPattern[] = [
  {
    pattern: /no\s+(?:further\s+)?details\s+(?:were|have\s+been)\s+(?:provided|given|released|disclosed|made\s+available)/i,
    label: "no further details were provided",
    sourceEquivalents: [
      /no\s+(?:further\s+)?details/i,
      /details\s+(?:were|have)\s+not\s+(?:been\s+)?(?:provided|given|released|disclosed)/i,
      /could\s+not\s+be\s+(?:reached|confirmed|obtained)/i,
    ],
  },
  {
    pattern: /it\s+(?:is|was|remains)\s+(?:unclear|unknown|uncertain|unconfirmed)/i,
    label: "it is unclear",
    sourceEquivalents: [
      /unclear/i,
      /unknown/i,
      /uncertain/i,
      /unconfirmed/i,
      /not\s+(?:yet\s+)?(?:clear|known|confirmed)/i,
    ],
  },
  {
    pattern: /(?:verified|confirmed|available)\s+information\s+suggests/i,
    label: "verified information suggests",
    sourceEquivalents: [
      /(?:verified|confirmed|available)\s+information/i,
      /information\s+(?:available|gathered)\s+suggests/i,
    ],
  },
  {
    pattern: /(?:the\s+)?(?:exact|full|specific)\s+(?:details|figures|numbers|extent|scope)\s+(?:are|were|remain)\s+(?:not\s+)?(?:yet\s+)?(?:known|available|clear|confirmed)/i,
    label: "exact details are not yet known",
    sourceEquivalents: [
      /(?:exact|full|specific)\s+(?:details|figures|numbers).{0,20}?(?:not|yet|unknown|unavailable)/i,
      /details\s+(?:are|were)\s+(?:still\s+)?(?:emerging|unfolding)/i,
    ],
  },
  {
    pattern: /(?:as\s+of|at)\s+(?:the\s+time\s+of|this\s+)?(?:writing|reporting|publication),?\s+(?:no|there\s+(?:is|was)\s+no)/i,
    label: "as of this writing, no...",
    sourceEquivalents: [
      /as\s+(?:of|at)\s+(?:the\s+time|this)/i,
      /at\s+(?:press|publication)\s+time/i,
    ],
  },
  {
    pattern: /could\s+not\s+be\s+(?:independently\s+)?(?:verified|confirmed|corroborated)/i,
    label: "could not be verified",
    sourceEquivalents: [
      /could\s+not\s+(?:be\s+)?(?:verified|confirmed|corroborated)/i,
      /not\s+(?:yet\s+)?(?:been\s+)?(?:verified|confirmed|corroborated)/i,
      /unverified/i,
      /unconfirmed/i,
      /unable\s+to\s+(?:verify|confirm|corroborate)/i,
    ],
  },
  {
    pattern: /(?:details|information)\s+(?:about|on|regarding)\s+.{0,40}?\s+(?:are|were|remain)\s+(?:scarce|limited|sparse|sketchy)/i,
    label: "details are scarce",
    sourceEquivalents: [
      /(?:scarce|limited|sparse|sketchy)\s+(?:details|information)/i,
      /(?:details|information)\s+.{0,20}?(?:scarce|limited|sparse|sketchy)/i,
    ],
  },
];

/**
 * Scans the rewrite for uncertainty/hedging phrases and checks whether
 * the source contains equivalent language. Returns only the fabricated
 * phrases — those the AI invented without source support.
 */
export function detectFabricatedUncertainty(
  sourceText: string,
  rewrittenText: string
): string[] {
  const fabricated: string[] = [];

  for (const { pattern, label, sourceEquivalents } of UNCERTAINTY_PATTERNS) {
    const match = rewrittenText.match(pattern);
    if (!match) continue;

    const sourceHasEquivalent = sourceEquivalents.some((eq) => eq.test(sourceText));
    if (!sourceHasEquivalent) {
      fabricated.push(match[0]);
    }
  }

  return fabricated;
}

// ─── Faithful Pipeline ───────────────────────────────────────────

export async function runFaithfulPipeline(
  rawItems: RawItem[],
  intelligence: IntelligenceAdapter
): Promise<EditorialPipelineResult> {
  const stages: EditorialStageResult[] = [];
  let storyPacket: StoryPacket | undefined;
  let faithfulOutput: FaithfulRewriteOutput | undefined;
  let riskAssessment: RiskAssessment | undefined;
  let channelVariants: ChannelVariants | undefined;
  let entityValidation: EntityValidationResult | undefined;

  // Stage 1: Exhaustive Claim Extraction (full text, no truncation — validation only)
  // Uses extractClaimsExhaustive when available; falls back to standard extractClaims.
  // Does NOT go through buildStoryPacket, which would truncate bodyText to 1500 chars.
  const claimStart = Date.now();
  const extractFn = intelligence.extractClaimsExhaustive ?? intelligence.extractClaims;
  let claims: ExtractedClaim[] = [];
  let conflictingClaims: StoryPacket["conflictingClaims"] = [];
  try {
    claims = await extractFn(rawItems);

    // Detect contradictions
    conflictingClaims = claims.length >= 2
      ? await intelligence.detectContradictions(claims)
      : [];

    // Collect unique entities from exhaustive extraction
    const entityMap = new Map<string, ExtractedClaim["entities"][0]>();
    for (const claim of claims) {
      for (const entity of claim.entities) {
        entityMap.set(entity.normalized.toLowerCase(), entity);
      }
    }

    // Identify consensus claims (not contradicted)
    const contradictedTexts = new Set<string>();
    for (const conflict of conflictingClaims) {
      contradictedTexts.add(conflict.claimA.text);
      contradictedTexts.add(conflict.claimB.text);
    }
    const consensusClaims = claims.filter((c) => !contradictedTexts.has(c.text));

    const sourceIds = new Set(rawItems.map((r) => r.id));
    const sourcesWithClaims = new Set(claims.map((c) => c.sourceId));
    const coverageScore = sourceIds.size > 0 ? sourcesWithClaims.size / sourceIds.size : 0;

    storyPacket = {
      id: createId("packet"),
      canonicalTitle: rawItems[0]?.title ?? "Untitled Story",
      rawItemIds: rawItems.map((r) => r.id),
      claims,
      entities: [...entityMap.values()],
      sourceCount: rawItems.length,
      consensusClaims,
      conflictingClaims,
      coverageScore,
      createdAt: new Date().toISOString(),
    };

    stages.push({
      stage: "claim_extraction",
      status: claims.length > 0 ? "passed" : "flagged",
      confidence: coverageScore,
      notes: [
        `Exhaustive extraction: ${claims.length} claims from ${rawItems.length} source(s) (full text, validation only)`,
        `${storyPacket.entities.length} entities identified`,
      ],
      durationMs: Date.now() - claimStart,
    });
  } catch (err) {
    stages.push({
      stage: "claim_extraction",
      status: "failed",
      confidence: 0,
      notes: [`Exhaustive claim extraction failed: ${err instanceof Error ? err.message : String(err)}`],
      durationMs: Date.now() - claimStart,
    });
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

  // Stage 2: Contradiction Detection (already computed above)
  stages.push({
    stage: "contradiction_detection",
    status: storyPacket.conflictingClaims.length === 0 ? "passed" : "flagged",
    confidence: storyPacket.conflictingClaims.length === 0 ? 0.95 : 0.6,
    notes: storyPacket.conflictingClaims.length > 0
      ? storyPacket.conflictingClaims.map((c) => `Conflict: ${c.explanation}`)
      : ["No contradictions detected across sources"],
    durationMs: 0,
  });

  // Stage 3: Faithful Rewrite (from FULL text, claims as reference only)
  const rewriteStart = Date.now();
  try {
    faithfulOutput = await intelligence.faithfulRewrite(
      rawItems,
      storyPacket.claims,
      storyPacket.entities
    );
    stages.push({
      stage: "faithful_rewrite",
      status: "passed",
      confidence: 0.9,
      notes: [
        `Generated faithful article: "${faithfulOutput.headline}"`,
        `Declared ${faithfulOutput.preservedEntities.length} preserved, ${faithfulOutput.omittedEntities.length} omitted entities`,
      ],
      durationMs: Date.now() - rewriteStart,
    });
  } catch (err) {
    // Fallback: use raw source text
    const body = rawItems.map((item) => item.bodyText).join("\n\n");
    faithfulOutput = {
      headline: rawItems[0]?.title?.slice(0, 100) ?? "Untitled",
      dek: `Latest on ${rawItems[0]?.title ?? "this story"}`,
      excerpt: body.slice(0, 200),
      body,
      category: "general",
      seoTitle: `${(rawItems[0]?.title ?? "News").slice(0, 60)} | Nigeria Daily Newsroom`,
      seoDescription: body.slice(0, 155),
      xThread: [rawItems[0]?.title ?? "Breaking news"],
      tiktokScript: body.slice(0, 400),
      tiktokCaption: rawItems[0]?.title ?? "",
      tiktokScenePrompts: [],
      omittedEntities: [],
      preservedEntities: storyPacket.entities.map((e) => e.name),
    };
    stages.push({
      stage: "faithful_rewrite",
      status: "failed",
      confidence: 0.3,
      notes: [`Faithful rewrite failed, using raw source: ${err instanceof Error ? err.message : String(err)}`],
      durationMs: Date.now() - rewriteStart,
    });
  }

  // Stage 4: Entity Validation + auto-reprompt
  const validationStart = Date.now();
  const originalText = rawItems.map((item) => item.bodyText).join("\n\n");
  entityValidation = validateEntities(
    originalText,
    faithfulOutput.body,
    storyPacket.entities,
    faithfulOutput.omittedEntities
  );

  if (entityValidation.repromptNeeded && intelligence.repromptForEntities) {
    try {
      // Format missing entities with type annotations for the repair prompt
      const missingByType = [
        ...entityValidation.missingPersons.map((n) => `${n} (person)`),
        ...entityValidation.missingOrgs.map((n) => `${n} (organization)`),
        ...entityValidation.missingLocations.map((n) => `${n} (location)`),
      ];
      const repromptResult = await intelligence.repromptForEntities(
        faithfulOutput,
        missingByType,
        originalText
      );
      faithfulOutput = {
        ...faithfulOutput,
        body: repromptResult.body,
        omittedEntities: repromptResult.omittedEntities,
        preservedEntities: repromptResult.preservedEntities,
      };

      // Re-validate after reprompt
      entityValidation = validateEntities(
        originalText,
        faithfulOutput.body,
        storyPacket.entities,
        faithfulOutput.omittedEntities
      );
    } catch (err) {
      console.error("[faithful-pipeline] Entity reprompt failed:", err);
    }
  }

  const missingNotes: string[] = [];
  if (entityValidation.missingPersons.length > 0) {
    missingNotes.push(`Persons: ${entityValidation.missingPersons.join(", ")}`);
  }
  if (entityValidation.missingOrgs.length > 0) {
    missingNotes.push(`Orgs: ${entityValidation.missingOrgs.join(", ")}`);
  }
  if (entityValidation.missingLocations.length > 0) {
    missingNotes.push(`Locations: ${entityValidation.missingLocations.join(", ")}`);
  }

  stages.push({
    stage: "entity_validation",
    status: entityValidation.passedValidation ? "passed" : "flagged",
    confidence: entityValidation.passedValidation ? 0.95 : 0.6,
    notes: [
      `${entityValidation.rewrittenEntities.length}/${entityValidation.originalEntities.length} entities preserved`,
      ...(missingNotes.length > 0
        ? [`Missing — ${missingNotes.join("; ")}`]
        : []),
      ...(entityValidation.omittedEntities.length > 0
        ? [`Deliberately omitted: ${entityValidation.omittedEntities.map((o) => o.name).join(", ")}`]
        : []),
      ...(entityValidation.repromptNeeded ? ["Auto-reprompt was triggered"] : []),
    ],
    durationMs: Date.now() - validationStart,
  });

  // Stage 5: Fact-Check (Jaccard grounding + fabricated uncertainty detection)
  const factCheckStart = Date.now();
  const outputClaims = faithfulOutput.body.split(/[.!?]/).map((s) => s.trim()).filter((s) => s.length > 20);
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

  // Detect uncertainty phrases the AI fabricated (not present in source)
  const fabricatedPhrases = detectFabricatedUncertainty(originalText, faithfulOutput.body);
  const factCheckPassed = groundingScore > 0.5 && fabricatedPhrases.length === 0;

  stages.push({
    stage: "fact_check",
    status: factCheckPassed ? "passed" : "flagged",
    confidence: fabricatedPhrases.length > 0 ? Math.min(groundingScore, 0.4) : groundingScore,
    notes: [
      `${groundedSentences}/${outputClaims.length} output sentences grounded in source claims`,
      `Grounding score: ${(groundingScore * 100).toFixed(0)}%`,
      ...(fabricatedPhrases.length > 0
        ? [`Fabricated uncertainty (${fabricatedPhrases.length}): ${fabricatedPhrases.map((p) => `"${p}"`).join(", ")}`]
        : []),
    ],
    durationMs: Date.now() - factCheckStart,
  });

  // Stage 6: Risk Assessment
  const riskStart = Date.now();
  try {
    riskAssessment = await intelligence.assessRisk(faithfulOutput.body, faithfulOutput.headline);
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

  // Stage 7: Channel Optimization (social variants only — body is NOT overridden)
  const channelStart = Date.now();
  try {
    channelVariants = await intelligence.optimizeForChannel(faithfulOutput, "blog");
    stages.push({
      stage: "channel_optimization",
      status: "passed",
      confidence: 0.9,
      notes: ["Generated channel-native variants for X, TikTok, Blog, Instagram (faithful body preserved)"],
      durationMs: Date.now() - channelStart,
    });
  } catch (err) {
    channelVariants = {
      x: {
        hook: faithfulOutput.xThread[0] ?? faithfulOutput.headline,
        thread: faithfulOutput.xThread,
        hashtags: ["Nigeria"],
        engagementCta: "Share your thoughts.",
      },
      tiktok: {
        hook: faithfulOutput.headline,
        script: faithfulOutput.tiktokScript,
        caption: faithfulOutput.tiktokCaption,
        scenePrompts: faithfulOutput.tiktokScenePrompts,
        soundSuggestion: "News background",
        hashtags: ["Nigeria", "FYP"],
      },
      blog: {
        headline: faithfulOutput.headline,
        dek: faithfulOutput.dek,
        body: faithfulOutput.body,
        seoTitle: faithfulOutput.seoTitle,
        seoDescription: faithfulOutput.seoDescription,
        readingTimeMinutes: Math.ceil(faithfulOutput.body.split(/\s+/).length / 200),
      },
      instagram: {
        caption: `${faithfulOutput.headline}\n\n${faithfulOutput.dek}`,
        imagePrompt: faithfulOutput.headline,
        hashtags: ["Nigeria"],
        altText: faithfulOutput.headline,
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

  const totalConfidence =
    stages.reduce((sum, s) => sum + s.confidence, 0) / Math.max(stages.length, 1);

  return {
    storyPacketId: storyPacket.id,
    stages,
    finalOutput: faithfulOutput,
    riskAssessment,
    channelVariants,
    overallConfidence: Number(totalConfidence.toFixed(2)),
    rewriteMode: "faithful",
    entityValidation,
    fabricatedUncertainty: fabricatedPhrases.length > 0 ? fabricatedPhrases : undefined,
  };
}
