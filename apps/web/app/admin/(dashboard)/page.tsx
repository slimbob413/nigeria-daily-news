import Link from "next/link";

import { ensureSeedData, getPlatformRuntime } from "../../../lib/server";
import { requireAuth } from "../../../server/middleware/auth";
import { AdminActions } from "./admin-actions";
import { IntegrationStatus } from "./integration-status";
import { LogoutButton } from "./logout-button";

export default async function AdminPage() {
  const session = await requireAuth();
  await ensureSeedData();
  const { store } = getPlatformRuntime();

  const drafts = await store.listDrafts();
  const rawItems = await store.listRawItems();
  const publishedArticles = await store.listPublishedArticles();
  const trendClusters = await store.listTrendClusters();
  const jobRuns = await store.listJobRuns();

  const tiktokPacks = (
    await Promise.all(
      drafts.map(async (draft) => ({
        articleId: draft.id,
        headline: draft.headline,
        pack: (await store.getTikTokAssetPack(draft.id)).pack,
      }))
    )
  ).filter((entry) => entry.pack);

  return (
    <main>
      <section className="admin-header">
        <div className="admin-header__top">
          <div>
            <h1 className="admin-header__title">Newsroom Admin</h1>
            <p className="admin-header__user">Signed in as {session.email}</p>
          </div>
          <LogoutButton />
        </div>
      </section>

      <div className="admin-stats">
        <div className="stat-card">
          <span className="stat-card__value">{rawItems.length}</span>
          <span className="stat-card__label">Raw Items</span>
        </div>
        <div className="stat-card">
          <span className="stat-card__value">{drafts.length}</span>
          <span className="stat-card__label">Drafts</span>
        </div>
        <div className="stat-card">
          <span className="stat-card__value">{publishedArticles.length}</span>
          <span className="stat-card__label">Published</span>
        </div>
        <div className="stat-card">
          <span className="stat-card__value">{trendClusters.length}</span>
          <span className="stat-card__label">Trend Clusters</span>
        </div>
        <div className="stat-card">
          <span className="stat-card__value">{tiktokPacks.length}</span>
          <span className="stat-card__label">TikTok Packs</span>
        </div>
        <div className="stat-card">
          <span className="stat-card__value">{jobRuns.length}</span>
          <span className="stat-card__label">Job Runs</span>
        </div>
      </div>

      <AdminActions />

      <IntegrationStatus />

      <div className="admin-grid">
        <section className="admin-section">
          <h2>Draft Queue</h2>
          {drafts.length === 0 ? (
            <p className="admin-empty">No drafts yet. Trigger ingestion to get started.</p>
          ) : (
            <ul className="admin-list">
              {drafts.slice(0, 10).map((draft) => (
                <li key={draft.id} className="admin-list__item">
                  <div className="admin-list__content">
                    <span className="admin-list__title">{draft.headline}</span>
                    <span className="admin-list__meta">
                      {draft.status} &middot; {new Date(draft.updatedAt).toLocaleString()}
                    </span>
                  </div>
                  <span className={`status-badge status-badge--${draft.status}`}>
                    {draft.status}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="admin-section">
          <h2>Recent Published</h2>
          {publishedArticles.length === 0 ? (
            <p className="admin-empty">No published articles yet.</p>
          ) : (
            <ul className="admin-list">
              {publishedArticles.slice(0, 10).map((article) => (
                <li key={article.id} className="admin-list__item">
                  <div className="admin-list__content">
                    <Link href={`/articles/${article.slug}`} className="admin-list__title admin-list__link">
                      {article.headline}
                    </Link>
                    <span className="admin-list__meta">
                      {article.category !== "general" && (
                        <span className={`badge badge--category badge--${article.category}`}>
                          {article.category}
                        </span>
                      )}
                      {" "}{new Date(article.publishedAt).toLocaleString()}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="admin-section">
          <h2>Recent Job Runs</h2>
          {jobRuns.length === 0 ? (
            <p className="admin-empty">No job runs recorded.</p>
          ) : (
            <ul className="admin-list">
              {jobRuns.slice(0, 10).map((run) => (
                <li key={run.id} className="admin-list__item">
                  <div className="admin-list__content">
                    <span className="admin-list__title">{run.jobType}</span>
                    <span className="admin-list__meta">
                      {run.status} &middot; {run.detail}
                    </span>
                  </div>
                  <span className={`status-badge status-badge--${run.status}`}>
                    {run.status}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}
