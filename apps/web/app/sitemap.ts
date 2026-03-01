import type { MetadataRoute } from "next";

import { ensureSeedData, getPlatformRuntime } from "../lib/server";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await ensureSeedData();
  const { env, store } = getPlatformRuntime();
  const baseUrl = env.APP_BASE_URL;
  const articles = await store.listPublishedArticles();

  const articleEntries: MetadataRoute.Sitemap = articles.map((article) => ({
    url: `${baseUrl}/articles/${article.slug}`,
    lastModified: new Date(article.publishedAt),
    changeFrequency: "weekly" as const,
    priority: 0.8,
  }));

  const categories = ["politics", "business", "technology", "sports", "entertainment"];
  const categoryEntries = categories.map((cat) => ({
    url: `${baseUrl}/category/${cat}`,
    changeFrequency: "daily" as const,
    priority: 0.6,
  }));

  return [
    { url: baseUrl, changeFrequency: "hourly", priority: 1.0 },
    { url: `${baseUrl}/trending`, changeFrequency: "hourly", priority: 0.7 },
    ...categoryEntries,
    ...articleEntries,
  ];
}
