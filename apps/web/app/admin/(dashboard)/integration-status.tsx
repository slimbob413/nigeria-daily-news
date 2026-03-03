"use client";

import { useEffect, useState } from "react";

interface IntegrationInfo {
  name: string;
  key: string;
  configured: boolean;
  category: "ai" | "source" | "social" | "media" | "infra";
}

interface IntegrationsData {
  integrations: IntegrationInfo[];
  dryRun: boolean;
  aiProvider: string;
  totalConfigured: number;
  totalIntegrations: number;
}

const CATEGORY_LABELS: Record<string, string> = {
  ai: "AI Providers",
  source: "News Sources",
  social: "Social Publishing",
  media: "Media Generation",
};

export function IntegrationStatus() {
  const [data, setData] = useState<IntegrationsData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin/integrations")
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load");
        return res.json();
      })
      .then(setData)
      .catch((err) => setError(err.message));
  }, []);

  if (error) {
    return (
      <section className="admin-section">
        <h2>API Integrations</h2>
        <p className="admin-empty">Failed to load integration status.</p>
      </section>
    );
  }

  if (!data) {
    return (
      <section className="admin-section">
        <h2>API Integrations</h2>
        <p className="admin-empty">Loading...</p>
      </section>
    );
  }

  const grouped = Object.entries(CATEGORY_LABELS).map(([key, label]) => ({
    label,
    items: data.integrations.filter((i) => i.category === key),
  }));

  return (
    <section className="admin-section integration-status">
      <div className="integration-status__header">
        <h2>API Integrations</h2>
        <span className="integration-status__summary">
          {data.totalConfigured}/{data.totalIntegrations} configured
        </span>
      </div>

      {data.dryRun && (
        <div className="integration-status__banner integration-status__banner--warning">
          DRY_RUN is enabled — publishing actions will be simulated.
        </div>
      )}

      <div className="integration-status__provider">
        Active AI Provider: <strong>{data.aiProvider}</strong>
      </div>

      {grouped.map((group) => (
        <div key={group.label} className="integration-group">
          <h3 className="integration-group__title">{group.label}</h3>
          <ul className="integration-group__list">
            {group.items.map((item) => (
              <li key={item.key} className="integration-item">
                <span className="integration-item__name">{item.name}</span>
                <span
                  className={`status-badge status-badge--${item.configured ? "completed" : "failed"}`}
                >
                  {item.configured ? "Connected" : "Not configured"}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}
