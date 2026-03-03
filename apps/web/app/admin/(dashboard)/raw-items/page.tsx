"use client";

import { useRouter } from "next/navigation";

import { AdminEntityList, type ColumnDef } from "../../../../components/admin/AdminEntityList";
import { ActionButton } from "../../../../components/admin/ActionButton";
import { formatAdminDate } from "../../../../lib/admin-utils";

interface RawItem {
  id: string;
  source: string;
  sourceType: string;
  title: string;
  summary: string;
  publishedAt: string;
  createdAt: string;
  canonicalUrl: string;
  [key: string]: unknown;
}

const columns: ColumnDef<RawItem>[] = [
  {
    key: "publishedAt",
    label: "Published",
    render: (item) => (
      <span className="admin-table__date">{formatAdminDate(item.publishedAt)}</span>
    ),
    className: "admin-table__col--date",
  },
  {
    key: "source",
    label: "Source",
    render: (item) => (
      <span className="admin-table__source">
        {item.source}
        <span className="admin-table__badge">{item.sourceType}</span>
      </span>
    ),
  },
  {
    key: "title",
    label: "Title",
    render: (item) => <span className="admin-table__title">{item.title}</span>,
    className: "admin-table__col--wide",
  },
];

function RowActions({ item, refresh }: { item: RawItem; refresh: () => void }) {
  const router = useRouter();

  return (
    <span className="admin-table__action-group">
      <ActionButton
        label="Pipeline"
        loadingLabel="Rewriting..."
        variant="primary"
        size="sm"
        onClick={async () => {
          const res = await fetch(`/api/pipeline/${item.id}`, { method: "POST" });
          const data = await res.json();
          if (!res.ok) return { ok: false, error: data.error ?? "Failed" };
          return { ok: true, message: `Draft created: ${data.draft?.headline ?? "done"}` };
        }}
        onSuccess={() => {
          refresh();
          router.refresh();
        }}
      />
      <ActionButton
        label="Legacy"
        loadingLabel="Rewriting..."
        variant="secondary"
        size="sm"
        onClick={async () => {
          const res = await fetch(`/api/rewrite/${item.id}`, { method: "POST" });
          const data = await res.json();
          if (!res.ok) return { ok: false, error: data.error ?? "Failed" };
          return { ok: true, message: `Draft created: ${data.draft?.headline ?? "done"}` };
        }}
        onSuccess={() => {
          refresh();
          router.refresh();
        }}
      />
    </span>
  );
}

export default function RawItemsPage() {
  return (
    <AdminEntityList<RawItem>
      apiUrl="/api/admin/raw-items"
      columns={columns}
      searchFields={["title", "source", "summary"]}
      sortDateField="publishedAt"
      title="Raw Items"
      searchPlaceholder="Search by title or source..."
      emptyMessage="No raw items ingested yet. Use Ingest & Publish from the dashboard."
      rowActions={(item, refresh) => <RowActions item={item} refresh={refresh} />}
    />
  );
}
