import crypto from "node:crypto";

import type { NormalizedTrend, RawItemInput, TrendCluster } from "./types";

export function normalizeUrl(url: string): string {
  try {
    const parsed = new URL(url);
    parsed.hash = "";
    parsed.searchParams.sort();
    return parsed.toString();
  } catch {
    return url.trim();
  }
}

export function createContentHash(input: Pick<RawItemInput, "title" | "canonicalUrl" | "source">): string {
  return crypto
    .createHash("sha256")
    .update(`${input.source}|${normalizeUrl(input.canonicalUrl)}|${input.title.trim().toLowerCase()}`)
    .digest("hex");
}

export function createId(prefix: string): string {
  return `${prefix}_${crypto.randomUUID().replace(/-/g, "").slice(0, 12)}`;
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 96);
}

export function splitIntoScenes(script: string, min = 4, max = 8): string[] {
  const sentences = script
    .split(/[.!?]\s+/)
    .map((sentence) => sentence.trim())
    .filter(Boolean);
  const bounded = sentences.slice(0, max);
  if (bounded.length >= min) {
    return bounded;
  }
  const fallback = [...bounded];
  while (fallback.length < min) {
    fallback.push(`Visual beat ${fallback.length + 1} showing the impact of the story in Nigeria.`);
  }
  return fallback;
}

const NIGERIA_KEYWORDS = new Set([
  "nigeria", "nigerian", "naira", "lagos", "abuja", "tinubu", "buhari", "aso rock",
  "nollywood", "super eagles", "npfl", "efcc", "inec", "nafdac", "cbn", "nnpc",
  "dangote", "obi", "atiku", "pdp", "apc", "nass", "senate", "reps", "governor",
  "ibadan", "kano", "port harcourt", "enugu", "kaduna", "calabar", "benin city",
  "afcon", "nff", "boko haram", "banditry", "subsidy", "fuel", "petrol", "japa",
  "asuu", "nepa", "phcn", "wahala", "naija", "yoruba", "igbo", "hausa", "niger delta",
]);

function nigeriaRelevanceScore(keyword: string): number {
  const lower = keyword.toLowerCase();
  for (const nk of NIGERIA_KEYWORDS) {
    if (lower.includes(nk)) return 1.5;
  }
  return 1.0;
}

export function clusterTrendSignals(signals: NormalizedTrend[], observedAt: string): TrendCluster[] {
  const buckets = new Map<string, NormalizedTrend[]>();
  for (const signal of signals) {
    const key = signal.keyword.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    const existing = buckets.get(key) ?? [];
    existing.push(signal);
    buckets.set(key, existing);
  }

  return [...buckets.entries()]
    .map(([key, items]) => {
      const volume = items.reduce((sum, item) => sum + item.volume, 0);
      const crossSourceBonus = new Set(items.map((item) => item.source)).size * 100;
      const nigeriaBoost = nigeriaRelevanceScore(key);
      const hasNaijaSource = items.some((item) => item.source === "naija-headlines");
      const reasons = [
        `${items.length} supporting signals`,
        `${new Set(items.map((item) => item.source)).size} sources`,
      ];
      if (nigeriaBoost > 1) reasons.push("Nigeria-relevant");
      if (hasNaijaSource) reasons.push("From Nigerian headlines");

      return {
        id: createId("cluster"),
        label: key,
        keywords: items.map((item) => item.keyword),
        score: Math.round((volume + crossSourceBonus) * nigeriaBoost * (hasNaijaSource ? 1.3 : 1)),
        reasons,
        observedAt
      };
    })
    .sort((left, right) => right.score - left.score);
}

export function buildTimingMap(
  sceneAssetIds: string[],
  durations: number[]
): Array<{ sceneAssetId: string; startsAtMs: number; durationMs: number }> {
  let startsAtMs = 0;
  return sceneAssetIds.map((sceneAssetId, index) => {
    const durationMs = durations[index] ?? 8000;
    const entry = { sceneAssetId, startsAtMs, durationMs };
    startsAtMs += durationMs;
    return entry;
  });
}
