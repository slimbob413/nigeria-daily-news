import Image from "next/image";
import Link from "next/link";

const CATEGORY_GRADIENTS: Record<string, string> = {
  politics: "linear-gradient(135deg, #1a3a5c 0%, #2d5a87 100%)",
  business: "linear-gradient(135deg, #2d4a1a 0%, #4a7a2d 100%)",
  technology: "linear-gradient(135deg, #3a1a5c 0%, #5a2d87 100%)",
  sports: "linear-gradient(135deg, #5c1a1a 0%, #873a2d 100%)",
  entertainment: "linear-gradient(135deg, #5c4a1a 0%, #87702d 100%)",
  general: "linear-gradient(135deg, #333 0%, #555 100%)",
};

const CATEGORY_ICONS: Record<string, string> = {
  politics: "\u{1F3DB}",
  business: "\u{1F4C8}",
  technology: "\u{1F4BB}",
  sports: "\u{26BD}",
  entertainment: "\u{1F3AC}",
  general: "\u{1F4F0}",
};

interface ArticleCardProps {
  slug: string;
  headline: string;
  excerpt: string;
  dek: string;
  category?: string;
  imageUrl?: string;
  publishedAt: string;
  featured?: boolean;
  variant?: "default" | "featured" | "compact";
}

export function ArticleCard({
  slug,
  headline,
  excerpt,
  dek,
  category,
  imageUrl,
  publishedAt,
  featured,
  variant = "default",
}: ArticleCardProps) {
  const date = new Date(publishedAt);
  const timeAgo = getTimeAgo(date);
  const cat = category || "general";

  return (
    <Link href={`/articles/${slug}`} className={`article-card article-card--${variant}`}>
      <div className="article-card__image-wrap">
        {imageUrl ? (
          <Image
            src={imageUrl}
            alt={headline}
            fill
            sizes={variant === "featured" ? "100vw" : "(max-width: 700px) 100vw, 400px"}
            className="article-card__image"
          />
        ) : (
          <div
            className="article-card__placeholder"
            style={{ background: CATEGORY_GRADIENTS[cat] || CATEGORY_GRADIENTS.general }}
          >
            <span className="article-card__placeholder-icon">
              {CATEGORY_ICONS[cat] || CATEGORY_ICONS.general}
            </span>
          </div>
        )}
      </div>
      <div className="article-card__content">
        <div className="article-card__badges">
          {featured && <span className="badge badge--featured">Featured</span>}
          {category && category !== "general" && (
            <span className={`badge badge--category badge--${category}`}>
              {category.charAt(0).toUpperCase() + category.slice(1)}
            </span>
          )}
        </div>
        <h3 className="article-card__title">{headline}</h3>
        {variant !== "compact" && <p className="article-card__dek">{dek || excerpt}</p>}
        <div className="article-card__meta">
          <time dateTime={date.toISOString()}>{timeAgo}</time>
        </div>
      </div>
    </Link>
  );
}

function getTimeAgo(date: Date): string {
  const now = Date.now();
  const diff = now - date.getTime();
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString("en-NG", { month: "short", day: "numeric", year: "numeric" });
}
