import type { Metadata } from "next";

import { CategoryTabs } from "../../../components/CategoryTabs";
import { LoadMoreGrid } from "../../../components/LoadMoreGrid";
import { ensureSeedData, getPlatformRuntime } from "../../../lib/server";

interface CategoryPageProps {
  params: { cat: string };
}

export async function generateMetadata({ params }: CategoryPageProps): Promise<Metadata> {
  const label = params.cat.charAt(0).toUpperCase() + params.cat.slice(1);
  const baseUrl = process.env.APP_BASE_URL || "http://localhost:3000";
  const url = `${baseUrl}/category/${params.cat}`;
  const description = `Latest Nigerian ${label.toLowerCase()} news and stories — curated and rewritten for clarity.`;

  return {
    title: `${label} News`,
    description,
    openGraph: {
      type: "website",
      title: `${label} News | Nigeria Daily`,
      description,
      url,
      siteName: "Nigeria Daily Newsroom",
    },
    twitter: {
      card: "summary",
      title: `${label} News | Nigeria Daily`,
      description,
    },
    alternates: {
      canonical: url,
    },
  };
}

export default async function CategoryPage({ params }: CategoryPageProps) {
  await ensureSeedData();
  const { store } = getPlatformRuntime();
  const category = params.cat.toLowerCase();
  const label = category.charAt(0).toUpperCase() + category.slice(1);

  const allArticles = await store.listPublishedArticles();
  const articles = allArticles.filter((a) => a.category === category);

  return (
    <main className="page-container">
      <section className="category-header">
        <h1 className="category-header__title">{label}</h1>
        <p className="category-header__desc">
          Latest Nigerian {label.toLowerCase()} news and stories.
        </p>
      </section>

      <CategoryTabs active={category} />

      {articles.length === 0 ? (
        <div className="empty-state">
          <p className="empty-state__text">No {label.toLowerCase()} articles yet. Check back soon.</p>
        </div>
      ) : (
        <div style={{ marginTop: "1.5rem" }}>
          <LoadMoreGrid articles={articles} pageSize={9} />
        </div>
      )}
    </main>
  );
}
