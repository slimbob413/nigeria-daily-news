import type { PublicArticleSummary } from "@newsroom/core";
import Image from "next/image";
import Link from "next/link";

interface HeroArticleProps {
  article: PublicArticleSummary;
}

const CATEGORY_GRADIENTS: Record<string, string> = {
  politics: "linear-gradient(135deg, #1a3a5c 0%, #2d5a87 100%)",
  business: "linear-gradient(135deg, #2d4a1a 0%, #4a7a2d 100%)",
  technology: "linear-gradient(135deg, #3a1a5c 0%, #5a2d87 100%)",
  sports: "linear-gradient(135deg, #5c1a1a 0%, #873a2d 100%)",
  entertainment: "linear-gradient(135deg, #5c4a1a 0%, #87702d 100%)",
  general: "linear-gradient(135deg, #333 0%, #555 100%)",
};

export function HeroArticle({ article }: HeroArticleProps) {
  const cat = article.category || "general";

  return (
    <Link href={`/articles/${article.slug}`} className="hero-article">
      <div className="hero-article__image-wrap">
        {article.imageUrl ? (
          <Image
            src={article.imageUrl}
            alt={article.headline}
            fill
            sizes="(max-width: 900px) 100vw, 66vw"
            className="hero-article__image"
            priority
          />
        ) : (
          <div
            className="hero-article__placeholder"
            style={{ background: CATEGORY_GRADIENTS[cat] || CATEGORY_GRADIENTS.general }}
          />
        )}
        <span className="hero-article__badge">Top Story</span>
      </div>
      <h1 className="hero-article__title">{article.headline}</h1>
      <p className="hero-article__dek">{article.dek || article.excerpt}</p>
    </Link>
  );
}
