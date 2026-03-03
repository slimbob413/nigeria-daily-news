"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { ActionButton } from "../../../../../components/admin/ActionButton";
import { ErrorBanner } from "../../../../../components/admin/ErrorBanner";
import { formatAdminDate } from "../../../../../lib/admin-utils";

interface DraftDetail {
  id: string;
  rawItemId: string;
  headline: string;
  dek: string;
  excerpt: string;
  body: string;
  category: string;
  imageUrl?: string;
  tone: string;
  readingLevel: string;
  factualityScore: number;
  humanityScore: number;
  status: string;
  seoTitle: string;
  seoDescription: string;
  xThread: string[];
  tiktokScript: string;
  tiktokCaption: string;
  tiktokScenePrompts: string[];
  createdAt: string;
  updatedAt: string;
}

export default function DraftDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [draft, setDraft] = useState<DraftDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pipelineResult, setPipelineResult] = useState<Record<string, unknown> | null>(null);

  const fetchDraft = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/articles");
      if (!res.ok) throw new Error(`Failed to load articles (${res.status})`);
      const articles: DraftDetail[] = await res.json();
      const found = articles.find((a) => a.id === id);
      if (!found) throw new Error("Draft not found");
      setDraft(found);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchDraft();
  }, [fetchDraft]);

  if (loading) {
    return (
      <div>
        <p className="admin-empty">Loading draft...</p>
      </div>
    );
  }

  if (error || !draft) {
    return (
      <div>
        <Link href="/admin/drafts" className="admin-back-link">Back to Drafts</Link>
        <ErrorBanner message={error ?? "Draft not found"} onRetry={fetchDraft} />
      </div>
    );
  }

  return (
    <div className="admin-detail">
      <div className="admin-detail__nav">
        <Link href="/admin/drafts" className="admin-back-link">Back to Drafts</Link>
      </div>

      {/* Header */}
      <div className="admin-detail__header">
        <div className="admin-detail__header-main">
          <h1 className="admin-detail__headline">{draft.headline}</h1>
          <span className={`status-badge status-badge--${draft.status}`}>{draft.status}</span>
        </div>
        {draft.dek && <p className="admin-detail__dek">{draft.dek}</p>}
        <div className="admin-detail__meta">
          <span>Category: {draft.category}</span>
          <span>Updated: {formatAdminDate(draft.updatedAt)}</span>
          <span>Created: {formatAdminDate(draft.createdAt)}</span>
          {draft.rawItemId && <span>Raw Item: {draft.rawItemId}</span>}
        </div>
      </div>

      {/* Score Cards */}
      <div className="admin-detail__scores">
        <div className="admin-detail__score-card">
          <span className="admin-detail__score-label">Factuality</span>
          <span className="admin-detail__score-value">
            {draft.factualityScore != null ? `${(draft.factualityScore * 100).toFixed(0)}%` : "-"}
          </span>
        </div>
        <div className="admin-detail__score-card">
          <span className="admin-detail__score-label">Humanity</span>
          <span className="admin-detail__score-value">
            {draft.humanityScore != null ? `${(draft.humanityScore * 100).toFixed(0)}%` : "-"}
          </span>
        </div>
        <div className="admin-detail__score-card">
          <span className="admin-detail__score-label">Tone</span>
          <span className="admin-detail__score-value">{draft.tone || "-"}</span>
        </div>
        <div className="admin-detail__score-card">
          <span className="admin-detail__score-label">Reading Level</span>
          <span className="admin-detail__score-value">{draft.readingLevel || "-"}</span>
        </div>
      </div>

      {/* Actions */}
      <div className="admin-detail__actions">
        {draft.status !== "approved" && draft.status !== "published" && (
          <ActionButton
            label="Approve"
            loadingLabel="Approving..."
            variant="primary"
            size="md"
            onClick={async () => {
              const res = await fetch(`/api/articles/${draft.id}/approve`, { method: "POST" });
              const data = await res.json();
              if (!res.ok) return { ok: false, error: data.error ?? "Approve failed" };
              return { ok: true };
            }}
            onSuccess={() => fetchDraft()}
          />
        )}
        {draft.status !== "published" && (
          <ActionButton
            label="Publish"
            loadingLabel="Publishing..."
            variant="primary"
            size="md"
            onClick={async () => {
              const res = await fetch(`/api/articles/${draft.id}/publish`, { method: "POST" });
              const data = await res.json();
              if (!res.ok) return { ok: false, error: data.error ?? "Publish failed" };
              return { ok: true };
            }}
            onSuccess={() => fetchDraft()}
          />
        )}
        {draft.rawItemId && (
          <>
            <ActionButton
              label="Re-run Pipeline"
              loadingLabel="Running pipeline..."
              variant="secondary"
              size="md"
              onClick={async () => {
                const res = await fetch(`/api/pipeline/${draft.rawItemId}`, { method: "POST" });
                const data = await res.json();
                if (!res.ok) return { ok: false, error: data.error ?? "Pipeline failed" };
                setPipelineResult(data);
                return { ok: true, message: "Pipeline complete" };
              }}
              onSuccess={() => fetchDraft()}
            />
            <ActionButton
              label="Re-run Pipeline (Faithful)"
              loadingLabel="Running faithful pipeline..."
              variant="secondary"
              size="md"
              onClick={async () => {
                const res = await fetch(`/api/pipeline/${draft.rawItemId}?mode=faithful`, {
                  method: "POST",
                });
                const data = await res.json();
                if (!res.ok) return { ok: false, error: data.error ?? "Pipeline failed" };
                setPipelineResult(data);
                return { ok: true, message: "Faithful pipeline complete" };
              }}
              onSuccess={() => fetchDraft()}
            />
            <ActionButton
              label="Legacy Rewrite"
              loadingLabel="Rewriting..."
              variant="secondary"
              size="md"
              onClick={async () => {
                const res = await fetch(`/api/rewrite/${draft.rawItemId}`, { method: "POST" });
                const data = await res.json();
                if (!res.ok) return { ok: false, error: data.error ?? "Rewrite failed" };
                return { ok: true, message: "Rewrite complete" };
              }}
              onSuccess={() => fetchDraft()}
            />
          </>
        )}
      </div>

      {/* Pipeline Result (if just ran) */}
      {pipelineResult && (
        <div className="admin-section admin-detail__pipeline-result">
          <h3>Pipeline Result</h3>
          {typeof pipelineResult.rewriteMode === "string" ? (
            <p>Mode: <strong>{pipelineResult.rewriteMode}</strong></p>
          ) : null}
          {pipelineResult.entityValidation != null ? (
            <div className="admin-detail__validation">
              <h4>Entity Validation</h4>
              <EntityValidationDisplay data={pipelineResult.entityValidation as Record<string, unknown>} />
            </div>
          ) : null}
          {Array.isArray(pipelineResult.fabricatedUncertainty) && pipelineResult.fabricatedUncertainty.length > 0 ? (
            <div className="admin-detail__validation admin-detail__validation--warning">
              <h4>Fabricated Uncertainty Detected</h4>
              <ul>
                {(pipelineResult.fabricatedUncertainty as string[]).map((phrase, i) => (
                  <li key={i}>"{phrase}"</li>
                ))}
              </ul>
            </div>
          ) : null}
          {pipelineResult.pipeline != null ? (
            <div>
              <h4>Pipeline Stages</h4>
              <StagesDisplay stages={(pipelineResult.pipeline as Record<string, unknown>).stages as StageInfo[]} />
            </div>
          ) : null}
          <button className="admin-action-btn admin-action-btn--secondary admin-action-btn--sm" onClick={() => setPipelineResult(null)}>
            Dismiss
          </button>
        </div>
      )}

      {/* Body */}
      <div className="admin-section">
        <h3>Article Body</h3>
        <div className="admin-detail__body">{draft.body}</div>
      </div>

      {/* SEO */}
      <div className="admin-section">
        <h3>SEO</h3>
        <div className="admin-detail__field">
          <span className="admin-detail__field-label">Title</span>
          <span>{draft.seoTitle || "-"}</span>
        </div>
        <div className="admin-detail__field">
          <span className="admin-detail__field-label">Description</span>
          <span>{draft.seoDescription || "-"}</span>
        </div>
      </div>

      {/* Social Variants */}
      {draft.xThread && draft.xThread.length > 0 && (
        <div className="admin-section">
          <h3>X Thread ({draft.xThread.length} tweets)</h3>
          <ol className="admin-detail__thread">
            {draft.xThread.map((tweet, i) => (
              <li key={i}>{tweet}</li>
            ))}
          </ol>
        </div>
      )}

      {draft.tiktokScript && (
        <div className="admin-section">
          <h3>TikTok</h3>
          <div className="admin-detail__field">
            <span className="admin-detail__field-label">Script</span>
            <span>{draft.tiktokScript}</span>
          </div>
          <div className="admin-detail__field">
            <span className="admin-detail__field-label">Caption</span>
            <span>{draft.tiktokCaption || "-"}</span>
          </div>
          {draft.tiktokScenePrompts && draft.tiktokScenePrompts.length > 0 && (
            <div className="admin-detail__field">
              <span className="admin-detail__field-label">Scene Prompts</span>
              <ol>
                {draft.tiktokScenePrompts.map((p, i) => (
                  <li key={i}>{p}</li>
                ))}
              </ol>
            </div>
          )}
        </div>
      )}

      {/* Excerpt */}
      {draft.excerpt && (
        <div className="admin-section">
          <h3>Excerpt</h3>
          <p>{draft.excerpt}</p>
        </div>
      )}
    </div>
  );
}

/* ---------- Sub-components ---------- */

interface StageInfo {
  stage: string;
  status: string;
  confidence: number;
  notes: string[];
  durationMs: number;
}

function StagesDisplay({ stages }: { stages: StageInfo[] }) {
  if (!stages || !Array.isArray(stages)) return null;
  return (
    <table className="admin-table admin-table--compact">
      <thead>
        <tr>
          <th>Stage</th>
          <th>Status</th>
          <th>Confidence</th>
          <th>Duration</th>
          <th>Notes</th>
        </tr>
      </thead>
      <tbody>
        {stages.map((s, i) => (
          <tr key={i}>
            <td>{s.stage}</td>
            <td>
              <span className={`status-badge status-badge--${s.status}`}>{s.status}</span>
            </td>
            <td>{(s.confidence * 100).toFixed(0)}%</td>
            <td>{s.durationMs}ms</td>
            <td className="admin-table__notes">{s.notes?.join("; ") ?? "-"}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function EntityValidationDisplay({ data }: { data: Record<string, unknown> }) {
  const passed = Boolean(data.passedValidation);
  const missingPersons = Array.isArray(data.missingPersons) ? (data.missingPersons as string[]) : [];
  const missingOrgs = Array.isArray(data.missingOrgs) ? (data.missingOrgs as string[]) : [];
  const missingLocations = Array.isArray(data.missingLocations) ? (data.missingLocations as string[]) : [];

  return (
    <div>
      <p>
        Passed: <span className={`status-badge status-badge--${passed ? "completed" : "failed"}`}>
          {passed ? "Yes" : "No"}
        </span>
      </p>
      {missingPersons.length > 0 ? (
        <p>Missing persons: {missingPersons.join(", ")}</p>
      ) : null}
      {missingOrgs.length > 0 ? (
        <p>Missing organizations: {missingOrgs.join(", ")}</p>
      ) : null}
      {missingLocations.length > 0 ? (
        <p>Missing locations: {missingLocations.join(", ")}</p>
      ) : null}
      {data.repromptNeeded === true ? <p className="admin-detail__warning">Reprompt was needed</p> : null}
    </div>
  );
}
