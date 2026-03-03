import { Suspense } from "react";

import { CategoryTabs } from "../components/CategoryTabs";
import { DailyPulse } from "../components/DailyPulse";
import { HeroArticle } from "../components/HeroArticle";
import { LoadMoreGrid } from "../components/LoadMoreGrid";
import { SearchBar } from "../components/SearchBar";
import { ensureSeedData, getPlatformRuntime } from "../lib/server";

interface HomePageProps {
  searchParams: { q?: string };
}

export const dynamic = "force-dynamic";

export default async function HomePage({ searchParams }: HomePageProps) {
  await ensureSeedData();
  const { store } = getPlatformRuntime();

  let articles = await store.listPublishedArticles();
  const trends = await store.listTrendClusters();

  // Server-side search filtering
  const query = searchParams.q?.trim();
  if (query) {
    const q = query.toLowerCase();
    articles = articles.filter(
      (a) =>
        a.headline.toLowerCase().includes(q) ||
        a.excerpt.toLowerCase().includes(q) ||
        a.dek.toLowerCase().includes(q)
    );
  }

  const featuredArticle = !query && articles.length > 0 ? articles[0] : null;
  const gridArticles = featuredArticle ? articles.slice(1) : articles;

  return (
    <main className="page-container">
      {/* Hero: Featured article like proto.html */}
      {featuredArticle && (
        <section className="home-hero">
          <div className="home-hero__main">
            <HeroArticle article={featuredArticle} />
          </div>
          <div className="home-hero__sidebar">
            <DailyPulse articles={articles} clusters={trends} max={5} />
          </div>
        </section>
      )}

      {/* Feed section with category pills and search */}
      <section className="home-feed">
        <div className="home-feed__header">
          <h2 className="home-feed__title">
            {query ? `Results for "${query}"` : "Latest Stories"}
          </h2>
          <div className="home-toolbar">
            <Suspense>
              <CategoryTabs />
            </Suspense>
            <Suspense>
              <SearchBar />
            </Suspense>
          </div>
        </div>

        {query && (
          <p className="search-results-label">
            {articles.length} result{articles.length !== 1 ? "s" : ""} for &ldquo;{query}&rdquo;
          </p>
        )}

        {gridArticles.length === 0 ? (
          <div className="empty-state">
            <h3>No stories yet</h3>
            <p>Articles will appear here once the pipeline processes and publishes them.</p>
          </div>
        ) : (
          <LoadMoreGrid articles={gridArticles} pageSize={9} />
        )}
      </section>
    </main>
  );
}
