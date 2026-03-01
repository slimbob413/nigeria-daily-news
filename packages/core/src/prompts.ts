import type { ArticleDraft, SourcePacket } from "./types";

export function buildRewritePrompt(packet: SourcePacket): string {
  return [
    "You are a Nigerian newsroom editor.",
    "Rewrite the source packet in plain, human English.",
    "Use short sentences and simple words.",
    "Do not invent facts, names, dates, or quotes.",
    "Explain why the story matters to Nigerians.",
    `Source title: ${packet.title}`,
    `Source summary: ${packet.summary}`,
    `Source body: ${packet.bodyText}`
  ].join("\n");
}

export function buildAggregationPrompt(clusterLabel: string, keywords: string[]): string {
  return [
    "Create a daily trend explainer for Nigerians.",
    `Main trend: ${clusterLabel}`,
    `Related keywords: ${keywords.join(", ")}`
  ].join("\n");
}

export function buildArticleUrl(baseUrl: string, slug: string): string {
  return `${baseUrl.replace(/\/$/, "")}/articles/${slug}`;
}

export function buildVoiceoverScript(article: ArticleDraft): string {
  return `${article.headline}. ${article.tiktokScript}`;
}
