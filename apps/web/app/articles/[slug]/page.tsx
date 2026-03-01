import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ArticleBody } from "../../../components/ArticleBody";
import { ArticleCard } from "../../../components/ArticleCard";
import { ShareButtons } from "../../../components/ShareButtons";
import { ensureSeedData, getPlatformRuntime } from "../../../lib/server";

interface ArticlePageProps {
  params: { slug: string };
}

export async function generateMetadata({ params }: ArticlePageProps): Promise<Metadata> {
  await ensureSeedData();
  const baseUrl = process.env.APP_BASE_URL || "http://localhost:3000";
  const { store } = getPlatformRuntime();
  const article = await store.getPublishedBySlug(params.slug);
  if (!article) return { title: "Article Not Found" };

  const url = `${baseUrl}/articles/${article.slug}`;
  const ogImages = article.draft.imageUrl ? [{ url: article.draft.imageUrl }] : [];

  return {
    title: article.draft.seoTitle || article.draft.headline,
    description: article.draft.seoDescription || article.draft.dek || article.draft.excerpt,
    openGraph: {
      type: "article",
      title: article.draft.headline,
      description: article.draft.dek || article.draft.excerpt,
      url,
      images: ogImages,
      publishedTime: article.publishedAt,
      section: article.draft.category ?? "general",
      siteName: "Nigeria Daily Newsroom",
    },
    twitter: {
      card: article.draft.imageUrl ? "summary_large_image" : "summary",
      title: article.draft.headline,
      description: article.draft.dek || article.draft.excerpt,
      images: ogImages,
    },
    alternates: {
      canonical: url,
    },
  };
}

export default async function ArticlePage({ params }: ArticlePageProps) {
  await ensureSeedData();
  const baseUrl = process.env.APP_BASE_URL || "http://localhost:3000";
  const { slug } = params;
  const { store } = getPlatformRuntime();
  const article = await store.getPublishedBySlug(slug);

  if (!article) {
    notFound();
  }

  const { draft } = article;
  const publishDate = new Date(article.publishedAt);

  // Get related articles (same category first, then any)
  const allArticles = await store.listPublishedArticles();
  const otherArticles = allArticles.filter((a) => a.articleId !== article.articleId);
  const sameCategory = otherArticles.filter((a) => a.category === draft.category);
  const related = sameCategory.length >= 3
    ? sameCategory.slice(0, 3)
    : [...sameCategory, ...otherArticles.filter((a) => a.category !== draft.category)].slice(0, 3);

  // JSON-LD structured data (Google/Bing NewsArticle)
  const jsonLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: draft.headline,
    description: draft.dek || draft.excerpt,
    datePublished: article.publishedAt,
    dateModified: draft.updatedAt || article.publishedAt,
    author: {
      "@type": "Organization",
      name: "Nigeria Daily Newsroom",
      url: baseUrl,
    },
    publisher: {
      "@type": "Organization",
      name: "Nigeria Daily Newsroom",
      url: baseUrl,
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": `${baseUrl}/articles/${slug}`,
    },
    articleSection: draft.category ?? "general",
    inLanguage: "en",
    isAccessibleForFree: true,
  };
  if (draft.imageUrl) {
    jsonLd.image = {
      "@type": "ImageObject",
      url: draft.imageUrl,
      width: 1200,
      height: 630,
    };
  }

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: baseUrl },
      ...(draft.category && draft.category !== "general"
        ? [{
            "@type": "ListItem",
            position: 2,
            name: draft.category.charAt(0).toUpperCase() + draft.category.slice(1),
            item: `${baseUrl}/category/${draft.category}`,
          }]
        : []),
      {
        "@type": "ListItem",
        position: draft.category && draft.category !== "general" ? 3 : 2,
        name: draft.headline,
      },
    ],
  };

  return (
    <main className="page-container">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <article className="article-detail">
        <header className="article-detail__header">
          <Link href="/" className="article-detail__back">
            &larr; Back to Front Page
          </Link>
          {draft.category && draft.category !== "general" && (
            <Link href={`/category/${draft.category}`} className={`badge badge--category badge--${draft.category}`}>
              {draft.category.charAt(0).toUpperCase() + draft.category.slice(1)}
            </Link>
          )}
          <h1 className="article-detail__title">{draft.headline}</h1>
          <p className="article-detail__dek">{draft.dek}</p>
          <div className="article-detail__meta">
            <time dateTime={publishDate.toISOString()}>
              {publishDate.toLocaleDateString("en-NG", {
                weekday: "long",
                year: "numeric",
                month: "long",
                day: "numeric",
              })}
            </time>
            {draft.readingLevel && <span className="article-detail__reading-level">{draft.readingLevel}</span>}
            {draft.factualityScore > 0 && (
              <span className="article-detail__fact-score">
                Fact score: {Math.round(draft.factualityScore * 100)}%
              </span>
            )}
          </div>
          <ShareButtons url={article.canonicalUrl} title={draft.headline} />
        </header>

        {draft.imageUrl && (
          <div className="article-detail__hero-image">
            <Image
              src={draft.imageUrl}
              alt={draft.headline}
              width={1200}
              height={630}
              priority
              sizes="(max-width: 900px) 100vw, 800px"
              style={{ width: "100%", height: "auto" }}
            />
          </div>
        )}

        <ArticleBody body={draft.body} />

        {draft.xThread.length > 0 && (
          <aside className="article-detail__thread">
            <h3>X Thread Summary</h3>
            <ol className="thread-list">
              {draft.xThread.map((tweet, i) => (
                <li key={i} className="thread-list__item">
                  {tweet}
                </li>
              ))}
            </ol>
          </aside>
        )}
      </article>

      {related.length > 0 && (
        <section className="related-articles">
          <h2 className="related-articles__title">More Stories</h2>
          <div className="related-articles__grid">
            {related.map((r) => (
              <ArticleCard
                key={r.id}
                slug={r.slug}
                headline={r.headline}
                excerpt={r.excerpt}
                dek={r.dek}
                category={r.category}
                imageUrl={r.imageUrl}
                publishedAt={r.publishedAt}
                variant="compact"
              />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
