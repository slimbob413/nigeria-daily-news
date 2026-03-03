import type { PublicArticleSummary, TrendCluster } from "@newsroom/core";
import Link from "next/link";

interface DailyPulseProps {
  articles: PublicArticleSummary[];
  clusters: TrendCluster[];
  max?: number;
}

export function DailyPulse({ articles, clusters, max = 5 }: DailyPulseProps) {
  const topArticles = articles.slice(0, max);
  const topClusters = clusters.slice(0, 3);

  return (
    <aside className="daily-pulse">
      <div className="daily-pulse__header">
        <h3 className="daily-pulse__title">The Daily Pulse</h3>
        <span className="daily-pulse__live">LIVE</span>
      </div>

      {topArticles.length > 0 ? (
        <ol className="daily-pulse__list">
          {topArticles.map((article, i) => (
            <li key={article.id} className="daily-pulse__item">
              <Link href={`/articles/${article.slug}`} className="daily-pulse__link">
                <div className="daily-pulse__meta">
                  <span className="daily-pulse__rank">#{i + 1}</span>
                  <span className="daily-pulse__category">{article.category}</span>
                </div>
                <p className="daily-pulse__headline">{article.headline}</p>
              </Link>
            </li>
          ))}
        </ol>
      ) : topClusters.length > 0 ? (
        <ol className="daily-pulse__list">
          {topClusters.map((cluster, i) => (
            <li key={cluster.id} className="daily-pulse__item">
              <div className="daily-pulse__meta">
                <span className="daily-pulse__rank">#{i + 1}</span>
                <span className="daily-pulse__category">trending</span>
              </div>
              <p className="daily-pulse__headline">{cluster.label}</p>
              <span className="daily-pulse__keywords">
                {cluster.keywords.slice(0, 3).join(", ")}
              </span>
            </li>
          ))}
        </ol>
      ) : (
        <p className="daily-pulse__empty">No pulse data yet.</p>
      )}

      <div className="daily-pulse__channels">
        <p className="daily-pulse__channels-label">Verified Channels</p>
        <div className="daily-pulse__badges">
          <span className="daily-pulse__badge">TikTok</span>
          <span className="daily-pulse__badge">X / Twitter</span>
          <span className="daily-pulse__badge">Instagram</span>
        </div>
      </div>
    </aside>
  );
}
