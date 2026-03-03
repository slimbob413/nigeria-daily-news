/**
 * Client-side pagination, search, and sort utilities for admin pages.
 * All admin list pages share this logic to filter/sort/paginate
 * data fetched from GET endpoints.
 */

export const DEFAULT_PAGE_SIZE = 25;

export interface PaginationState {
  page: number;
  pageSize: number;
  query: string;
}

export interface PaginatedResult<T> {
  items: T[];
  totalItems: number;
  totalPages: number;
  page: number;
  pageSize: number;
}

/**
 * Parse pagination params from URLSearchParams.
 */
export function parsePaginationParams(searchParams: Record<string, string | string[] | undefined>): PaginationState {
  const rawPage = typeof searchParams.page === "string" ? searchParams.page : "1";
  const rawSize = typeof searchParams.pageSize === "string" ? searchParams.pageSize : String(DEFAULT_PAGE_SIZE);
  const rawQuery = typeof searchParams.query === "string" ? searchParams.query : "";

  return {
    page: Math.max(1, parseInt(rawPage, 10) || 1),
    pageSize: Math.max(1, Math.min(100, parseInt(rawSize, 10) || DEFAULT_PAGE_SIZE)),
    query: rawQuery.trim(),
  };
}

/**
 * Apply search filter on an array of items.
 * Searches across specified string fields (case-insensitive).
 */
export function filterByQuery<T>(items: T[], query: string, fields: (keyof T)[]): T[] {
  if (!query) return items;
  const lower = query.toLowerCase();
  return items.filter((item) =>
    fields.some((field) => {
      const val = item[field];
      return typeof val === "string" && val.toLowerCase().includes(lower);
    })
  );
}

/**
 * Sort items by a date field, most recent first.
 */
export function sortByDateDesc<T>(items: T[], dateField: keyof T): T[] {
  return [...items].sort((a, b) => {
    const da = new Date(a[dateField] as string).getTime();
    const db = new Date(b[dateField] as string).getTime();
    return db - da;
  });
}

/**
 * Paginate a sorted/filtered array.
 */
export function paginate<T>(items: T[], page: number, pageSize: number): PaginatedResult<T> {
  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * pageSize;
  const end = start + pageSize;

  return {
    items: items.slice(start, end),
    totalItems,
    totalPages,
    page: safePage,
    pageSize,
  };
}

/**
 * Build a URL search string preserving pagination state.
 */
export function buildAdminUrl(basePath: string, params: Partial<PaginationState>): string {
  const sp = new URLSearchParams();
  if (params.page && params.page > 1) sp.set("page", String(params.page));
  if (params.pageSize && params.pageSize !== DEFAULT_PAGE_SIZE) sp.set("pageSize", String(params.pageSize));
  if (params.query) sp.set("query", params.query);
  const qs = sp.toString();
  return qs ? `${basePath}?${qs}` : basePath;
}

/**
 * Format a date string for display in admin tables.
 */
export function formatAdminDate(dateStr: string | undefined): string {
  if (!dateStr) return "-";
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return "-";
    return d.toLocaleDateString("en-NG", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "-";
  }
}
