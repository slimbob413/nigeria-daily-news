"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState, type ReactNode } from "react";

import { Pagination } from "./Pagination";
import { SearchBar } from "./SearchBar";
import { ErrorBanner } from "./ErrorBanner";
import {
  filterByQuery,
  sortByDateDesc,
  paginate,
  parsePaginationParams,
  type PaginatedResult,
} from "../../lib/admin-utils";

export interface ColumnDef<T> {
  key: string;
  label: string;
  render: (item: T) => ReactNode;
  className?: string;
}

interface AdminEntityListProps<T> {
  apiUrl: string;
  columns: ColumnDef<T>[];
  searchFields: string[];
  sortDateField?: string;
  filterFn?: (items: T[]) => T[];
  rowActions?: (item: T, refresh: () => void) => ReactNode;
  title: string;
  searchPlaceholder?: string;
  emptyMessage?: string;
}

export function AdminEntityList<T extends Record<string, unknown>>({
  apiUrl,
  columns,
  searchFields,
  sortDateField,
  filterFn,
  rowActions,
  title,
  searchPlaceholder,
  emptyMessage = "No items found.",
}: AdminEntityListProps<T>) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [allData, setAllData] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(apiUrl);
      if (!res.ok) throw new Error(`Failed to load (${res.status})`);
      const data = await res.json();
      const items = Array.isArray(data) ? data : [];
      setAllData(items);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load data");
    } finally {
      setLoading(false);
    }
  }, [apiUrl]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Parse pagination from URL
  const params = parsePaginationParams(
    Object.fromEntries(searchParams.entries())
  );

  // Filter, sort, paginate
  let processed = filterFn ? filterFn(allData) : allData;
  processed = filterByQuery(processed, params.query, searchFields as (keyof T)[]);
  if (sortDateField) {
    processed = sortByDateDesc(processed, sortDateField as keyof T);
  }
  const result: PaginatedResult<T> = paginate(processed, params.page, params.pageSize);

  if (error) {
    return (
      <div>
        <h2 className="admin-page-title">{title}</h2>
        <ErrorBanner message={error} onRetry={fetchData} />
      </div>
    );
  }

  return (
    <div>
      <div className="admin-page-header">
        <h2 className="admin-page-title">{title}</h2>
        <SearchBar placeholder={searchPlaceholder} />
      </div>

      {loading ? (
        <div className="admin-section">
          <p className="admin-empty">Loading...</p>
        </div>
      ) : result.totalItems === 0 ? (
        <div className="admin-section">
          <p className="admin-empty">
            {params.query ? `No results for "${params.query}".` : emptyMessage}
          </p>
        </div>
      ) : (
        <>
          <div className="admin-section admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  {columns.map((col) => (
                    <th key={col.key} className={col.className}>
                      {col.label}
                    </th>
                  ))}
                  {rowActions && <th className="admin-table__actions-col">Actions</th>}
                </tr>
              </thead>
              <tbody>
                {result.items.map((item, idx) => (
                  <tr key={(item.id as string) ?? idx}>
                    {columns.map((col) => (
                      <td key={col.key} className={col.className}>
                        {col.render(item)}
                      </td>
                    ))}
                    {rowActions && (
                      <td className="admin-table__actions-col">
                        {rowActions(item, fetchData)}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination
            page={result.page}
            totalPages={result.totalPages}
            totalItems={result.totalItems}
            pageSize={result.pageSize}
          />
        </>
      )}
    </div>
  );
}
