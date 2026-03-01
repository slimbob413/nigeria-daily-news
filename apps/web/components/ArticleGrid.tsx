import type { PublicArticleSummary } from "@newsroom/core";

import { ArticleCard } from "./ArticleCard";

interface ArticleGridProps {
  articles: PublicArticleSummary[];
  showFeatured?: boolean;
}

export function ArticleGrid({ articles, showFeatured = true }: ArticleGridProps) {
  if (articles.length === 0) {
    return (
      <div className="empty-state">
        <h3>No stories yet</h3>
        <p>Articles will appear here once the pipeline processes and publishes them.</p>
      </div>
    );
  }

  const [featured, ...rest] = showFeatured ? articles : [undefined, ...articles];

  return (
    <div className="article-grid">
      {featured && (
        <ArticleCard
          slug={featured.slug}
          headline={featured.headline}
          excerpt={featured.excerpt}
          dek={featured.dek}
          category={featured.category}
          imageUrl={featured.imageUrl}
          publishedAt={featured.publishedAt}
          featured={featured.featured}
          variant="featured"
        />
      )}
      <div className="article-grid__list">
        {rest.map((article) =>
          article ? (
            <ArticleCard
              key={article.id}
              slug={article.slug}
              headline={article.headline}
              excerpt={article.excerpt}
              dek={article.dek}
              category={article.category}
              imageUrl={article.imageUrl}
              publishedAt={article.publishedAt}
              featured={article.featured}
            />
          ) : null
        )}
      </div>
    </div>
  );
}
