import { Suspense } from "react";

import { ArticleGrid } from "../components/ArticleGrid";
import { CategoryTabs } from "../components/CategoryTabs";
import { SearchBar } from "../components/SearchBar";
import { TrendingSidebar } from "../components/TrendingSidebar";
import { ensureSeedData, getPlatformRuntime } from "../lib/server";

interface HomePageProps {
  searchParams: { q?: string };
}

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

  return (
    <main className="page-container">
      <section className="hero-banner">
        <div className="hero-banner__content">
          <h1 className="hero-banner__title">Nigeria Daily</h1>
          <p className="hero-banner__subtitle">
            Nigerian news, rewritten for clarity. Powered by AI, grounded in facts.
          </p>
        </div>
      </section>

      <div className="home-layout">
        <div className="home-layout__main">
          <div className="home-toolbar">
            <Suspense>
              <CategoryTabs />
            </Suspense>
            <Suspense>
              <SearchBar />
            </Suspense>
          </div>

          {query && (
            <p className="search-results-label">
              {articles.length} result{articles.length !== 1 ? "s" : ""} for &ldquo;{query}&rdquo;
            </p>
          )}

          <ArticleGrid articles={articles} showFeatured={!query} />
        </div>

        <div className="home-layout__sidebar">
          <TrendingSidebar clusters={trends} />
        </div>
      </div>
    </main>
  );
}
