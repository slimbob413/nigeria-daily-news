"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

import { AdminEntityList, type ColumnDef } from "../../../../components/admin/AdminEntityList";
import { ActionButton } from "../../../../components/admin/ActionButton";
import { formatAdminDate } from "../../../../lib/admin-utils";

interface Draft {
  id: string;
  rawItemId: string;
  headline: string;
  status: string;
  category: string;
  factualityScore: number;
  humanityScore: number;
  updatedAt: string;
  createdAt: string;
  [key: string]: unknown;
}

const columns: ColumnDef<Draft>[] = [
  {
    key: "updatedAt",
    label: "Updated",
    render: (item) => (
      <span className="admin-table__date">{formatAdminDate(item.updatedAt)}</span>
    ),
    className: "admin-table__col--date",
  },
  {
    key: "headline",
    label: "Headline",
    render: (item) => (
      <Link href={`/admin/drafts/${item.id}`} className="admin-table__title admin-table__link">
        {item.headline}
      </Link>
    ),
    className: "admin-table__col--wide",
  },
  {
    key: "status",
    label: "Status",
    render: (item) => (
      <span className={`status-badge status-badge--${item.status}`}>{item.status}</span>
    ),
  },
  {
    key: "category",
    label: "Category",
    render: (item) => (
      <span className={`badge badge--category badge--${item.category}`}>{item.category}</span>
    ),
  },
  {
    key: "factualityScore",
    label: "Fact Score",
    render: (item) => (
      <span className="admin-table__score">
        {item.factualityScore != null ? `${(item.factualityScore * 100).toFixed(0)}%` : "-"}
      </span>
    ),
  },
];

function RowActions({ item, refresh }: { item: Draft; refresh: () => void }) {
  const router = useRouter();

  return (
    <span className="admin-table__action-group">
      <Link href={`/admin/drafts/${item.id}`} className="admin-action-btn admin-action-btn--secondary admin-action-btn--sm">
        View
      </Link>
      {item.status !== "approved" && item.status !== "published" && (
        <ActionButton
          label="Approve"
          loadingLabel="Approving..."
          variant="primary"
          size="sm"
          onClick={async () => {
            const res = await fetch(`/api/articles/${item.id}/approve`, { method: "POST" });
            const data = await res.json();
            if (!res.ok) return { ok: false, error: data.error ?? "Approve failed" };
            return { ok: true };
          }}
          onSuccess={() => {
            refresh();
            router.refresh();
          }}
        />
      )}
      {(item.status === "approved" || item.status === "draft" || item.status === "needs_review") && (
        <ActionButton
          label="Publish"
          loadingLabel="Publishing..."
          variant="primary"
          size="sm"
          onClick={async () => {
            const res = await fetch(`/api/articles/${item.id}/publish`, { method: "POST" });
            const data = await res.json();
            if (!res.ok) return { ok: false, error: data.error ?? "Publish failed" };
            return { ok: true };
          }}
          onSuccess={() => {
            refresh();
            router.refresh();
          }}
        />
      )}
    </span>
  );
}

export default function DraftsPage() {
  return (
    <AdminEntityList<Draft>
      apiUrl="/api/admin/articles"
      columns={columns}
      searchFields={["headline", "category", "status"]}
      sortDateField="updatedAt"
      filterFn={(items) => items.filter((d) => d.status !== "published")}
      title="Draft Queue"
      searchPlaceholder="Search by headline, category, or status..."
      emptyMessage="No drafts in queue. Trigger ingestion to create drafts."
      rowActions={(item, refresh) => <RowActions item={item} refresh={refresh} />}
    />
  );
}
