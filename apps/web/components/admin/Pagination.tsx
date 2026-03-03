"use client";

import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useCallback } from "react";

interface PaginationProps {
  page: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
}

export function Pagination({ page, totalPages, totalItems, pageSize }: PaginationProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const navigate = useCallback(
    (newPage: number) => {
      const sp = new URLSearchParams(searchParams.toString());
      if (newPage > 1) {
        sp.set("page", String(newPage));
      } else {
        sp.delete("page");
      }
      const qs = sp.toString();
      router.push(qs ? `${pathname}?${qs}` : pathname);
    },
    [router, pathname, searchParams]
  );

  if (totalPages <= 1) {
    return (
      <div className="admin-pagination">
        <span className="admin-pagination__info">
          {totalItems} {totalItems === 1 ? "item" : "items"}
        </span>
      </div>
    );
  }

  const start = (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, totalItems);

  return (
    <div className="admin-pagination">
      <span className="admin-pagination__info">
        {start}-{end} of {totalItems}
      </span>
      <div className="admin-pagination__controls">
        <button
          className="admin-pagination__btn"
          disabled={page <= 1}
          onClick={() => navigate(page - 1)}
        >
          Previous
        </button>
        <span className="admin-pagination__current">
          Page {page} of {totalPages}
        </span>
        <button
          className="admin-pagination__btn"
          disabled={page >= totalPages}
          onClick={() => navigate(page + 1)}
        >
          Next
        </button>
      </div>
    </div>
  );
}
