"use client";

import Link from "next/link";

import { AdminEntityList, type ColumnDef } from "../../../../components/admin/AdminEntityList";
import { formatAdminDate } from "../../../../lib/admin-utils";

interface PublishedArticle {
  id: string;
  articleId: string;
  slug: string;
  headline: string;
  excerpt: string;
  dek: string;
  category: string;
  imageUrl?: string;
  publishedAt: string;
  featured: boolean;
  [key: string]: unknown;
}

const columns: ColumnDef<PublishedArticle>[] = [
  {
    key: "publishedAt",
    label: "Published",
    render: (item) => (
      <span className="admin-table__date">{formatAdminDate(item.publishedAt)}</span>
    ),
    className: "admin-table__col--date",
  },
  {
    key: "headline",
    label: "Headline",
    render: (item) => (
      <span className="admin-table__title">{item.headline}</span>
    ),
    className: "admin-table__col--wide",
  },
  {
    key: "category",
    label: "Category",
    render: (item) => (
      <span className={`badge badge--category badge--${item.category}`}>{item.category}</span>
    ),
  },
  {
    key: "slug",
    label: "Slug",
    render: (item) => (
      <span className="admin-table__slug">{item.slug}</span>
    ),
  },
  {
    key: "featured",
    label: "Featured",
    render: (item) => (
      <span>{item.featured ? "Yes" : "-"}</span>
    ),
  },
];

function RowActions({ item }: { item: PublishedArticle }) {
  return (
    <span className="admin-table__action-group">
      <Link
        href={`/articles/${item.slug}`}
        target="_blank"
        className="admin-action-btn admin-action-btn--secondary admin-action-btn--sm"
      >
        View Public
      </Link>
    </span>
  );
}

export default function PublishedPage() {
  return (
    <AdminEntityList<PublishedArticle>
      apiUrl="/api/public/articles"
      columns={columns}
      searchFields={["headline", "slug", "category"]}
      sortDateField="publishedAt"
      title="Published Articles"
      searchPlaceholder="Search by headline or slug..."
      emptyMessage="No published articles yet."
      rowActions={(item) => <RowActions item={item} />}
    />
  );
}
