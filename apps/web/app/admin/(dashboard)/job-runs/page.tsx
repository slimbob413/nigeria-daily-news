"use client";

import { AdminEntityList, type ColumnDef } from "../../../../components/admin/AdminEntityList";
import { formatAdminDate } from "../../../../lib/admin-utils";

interface JobRun {
  id: string;
  jobType: string;
  status: string;
  detail: string;
  createdAt: string;
  [key: string]: unknown;
}

const columns: ColumnDef<JobRun>[] = [
  {
    key: "createdAt",
    label: "Time",
    render: (item) => (
      <span className="admin-table__date">{formatAdminDate(item.createdAt)}</span>
    ),
    className: "admin-table__col--date",
  },
  {
    key: "jobType",
    label: "Type",
    render: (item) => (
      <span className="admin-table__badge">{item.jobType}</span>
    ),
  },
  {
    key: "status",
    label: "Status",
    render: (item) => (
      <span className={`status-badge status-badge--${item.status}`}>{item.status}</span>
    ),
  },
  {
    key: "detail",
    label: "Detail",
    render: (item) => (
      <span className="admin-table__detail">{item.detail || "-"}</span>
    ),
    className: "admin-table__col--wide",
  },
];

export default function JobRunsPage() {
  return (
    <AdminEntityList<JobRun>
      apiUrl="/api/admin/job-runs"
      columns={columns}
      searchFields={["jobType", "status", "detail"]}
      sortDateField="createdAt"
      title="Job Runs"
      searchPlaceholder="Search by type, status, or detail..."
      emptyMessage="No job runs recorded yet."
    />
  );
}
