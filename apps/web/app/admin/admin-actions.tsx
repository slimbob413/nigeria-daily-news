"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type ActionState = {
  loading: string | null;
  result: { ok: boolean; message: string } | null;
};

export function AdminActions() {
  const router = useRouter();
  const [state, setState] = useState<ActionState>({ loading: null, result: null });

  async function runAction(action: string, label: string) {
    setState({ loading: label, result: null });
    try {
      const res = await fetch("/api/admin/actions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = await res.json();
      if (!res.ok) {
        setState({ loading: null, result: { ok: false, message: data.error || "Request failed" } });
      } else {
        setState({ loading: null, result: { ok: true, message: data.message } });
        router.refresh();
      }
    } catch (err) {
      setState({
        loading: null,
        result: { ok: false, message: err instanceof Error ? err.message : "Network error" },
      });
    }
  }

  return (
    <div className="admin-actions">
      <h2>Quick Actions</h2>
      <div className="actions">
        <button
          className="button"
          disabled={state.loading !== null}
          onClick={() => runAction("ingest-and-publish", "Ingesting & Publishing")}
        >
          {state.loading === "Ingesting & Publishing" ? "Running..." : "Ingest & Publish"}
        </button>
        <button
          className="button secondary"
          disabled={state.loading !== null}
          onClick={() => runAction("refresh-trends", "Refreshing Trends")}
        >
          {state.loading === "Refreshing Trends" ? "Running..." : "Refresh Trends"}
        </button>
        <button
          className="button secondary"
          disabled={state.loading !== null}
          onClick={() => runAction("publish-batch", "Publishing Batch")}
        >
          {state.loading === "Publishing Batch" ? "Running..." : "Publish Batch (5)"}
        </button>
      </div>
      {state.loading && (
        <p className="admin-actions__status admin-actions__status--loading">
          {state.loading}... This may take a minute.
        </p>
      )}
      {state.result && (
        <p className={`admin-actions__status admin-actions__status--${state.result.ok ? "success" : "error"}`}>
          {state.result.message}
        </p>
      )}
    </div>
  );
}
