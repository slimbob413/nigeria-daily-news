"use client";

import { AdminEntityList, type ColumnDef } from "../../../../components/admin/AdminEntityList";
import { formatAdminDate } from "../../../../lib/admin-utils";

interface TrendCluster {
  id: string;
  label: string;
  keywords: string[];
  score: number;
  reasons: string[];
  observedAt: string;
  [key: string]: unknown;
}

const columns: ColumnDef<TrendCluster>[] = [
  {
    key: "observedAt",
    label: "Observed",
    render: (item) => (
      <span className="admin-table__date">{formatAdminDate(item.observedAt)}</span>
    ),
    className: "admin-table__col--date",
  },
  {
    key: "label",
    label: "Label",
    render: (item) => <span className="admin-table__title">{item.label}</span>,
    className: "admin-table__col--wide",
  },
  {
    key: "score",
    label: "Score",
    render: (item) => <span className="admin-table__score">{item.score}</span>,
  },
  {
    key: "keywords",
    label: "Keywords",
    render: (item) => (
      <span className="admin-table__keywords">
        {item.keywords?.slice(0, 5).map((kw, i) => (
          <span key={i} className="admin-table__keyword-tag">{kw}</span>
        ))}
      </span>
    ),
  },
  {
    key: "reasons",
    label: "Reasons",
    render: (item) => (
      <span className="admin-table__detail">
        {item.reasons?.join("; ") || "-"}
      </span>
    ),
  },
];

export default function TrendsPage() {
  return (
    <AdminEntityList<TrendCluster>
      apiUrl="/api/admin/trends/today"
      columns={columns}
      searchFields={["label", "keywords"]}
      sortDateField="observedAt"
      title="Trend Clusters"
      searchPlaceholder="Search trends..."
      emptyMessage="No trend clusters. Use Refresh Trends from the dashboard."
    />
  );
}
