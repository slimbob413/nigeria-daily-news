import type { Metadata } from "next";
import Link from "next/link";

import { ensureSeedData, getPlatformRuntime } from "../../lib/server";

const baseUrl = process.env.APP_BASE_URL || "http://localhost:3000";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Trending in Nigeria",
  description: "What Nigerians are talking about right now — trending topics from X and Google Trends.",
  openGraph: {
    type: "website",
    title: "Trending in Nigeria | Nigeria Daily",
    description: "What Nigerians are talking about right now — trending topics from X and Google Trends.",
    url: `${baseUrl}/trending`,
    siteName: "Nigeria Daily Newsroom",
  },
  twitter: {
    card: "summary",
    title: "Trending in Nigeria | Nigeria Daily",
    description: "What Nigerians are talking about right now.",
  },
  alternates: {
    canonical: `${baseUrl}/trending`,
  },
};

export default async function TrendingPage() {
  await ensureSeedData();
  const { store } = getPlatformRuntime();
  const clusters = await store.listTrendClusters();

  return (
    <main className="page-container">
      <section className="trending-header">
        <h1 className="trending-header__title">Trending in Nigeria</h1>
        <p className="trending-header__desc">
          What Nigerians are talking about right now. Updated every hour from X and Google Trends.
        </p>
      </section>

      {clusters.length === 0 ? (
        <div className="empty-state">
          <h3>No trends yet</h3>
          <p>Trend data will appear once the pipeline collects signals from X and Google Trends.</p>
        </div>
      ) : (
        <div className="trends-grid">
          {clusters.map((cluster, i) => (
            <div key={cluster.id} className="trend-card">
              <div className="trend-card__rank">{i + 1}</div>
              <div className="trend-card__content">
                <h2 className="trend-card__label">{cluster.label}</h2>
                <div className="trend-card__keywords">
                  {cluster.keywords.map((kw) => (
                    <Link
                      key={kw}
                      href={`/?q=${encodeURIComponent(kw)}`}
                      className="keyword-tag"
                    >
                      {kw}
                    </Link>
                  ))}
                </div>
                {cluster.reasons.length > 0 && (
                  <p className="trend-card__reasons">{cluster.reasons.join(". ")}</p>
                )}
                <div className="trend-card__score">
                  <div
                    className="trend-card__score-bar"
                    style={{ width: `${Math.min(cluster.score * 100, 100)}%` }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
