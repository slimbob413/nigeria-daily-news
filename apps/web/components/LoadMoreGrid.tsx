"use client";

import { useState } from "react";

import type { PublicArticleSummary } from "@newsroom/core";

import { ArticleCard } from "./ArticleCard";

interface LoadMoreGridProps {
  articles: PublicArticleSummary[];
  pageSize?: number;
}

export function LoadMoreGrid({ articles, pageSize = 9 }: LoadMoreGridProps) {
  const [visible, setVisible] = useState(pageSize);
  const shown = articles.slice(0, visible);
  const hasMore = visible < articles.length;

  return (
    <>
      <div className="article-grid__list">
        {shown.map((article) => (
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
        ))}
      </div>
      {hasMore && (
        <div className="load-more">
          <button
            className="load-more__btn"
            onClick={() => setVisible((v) => v + pageSize)}
          >
            Load More Stories
          </button>
          <span className="load-more__count">
            Showing {shown.length} of {articles.length}
          </span>
        </div>
      )}
    </>
  );
}
