"use client";

import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useCallback, useState, useEffect } from "react";

interface SearchBarProps {
  placeholder?: string;
}

export function SearchBar({ placeholder = "Search..." }: SearchBarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [value, setValue] = useState(searchParams.get("query") ?? "");

  // Sync external changes (e.g. browser back)
  useEffect(() => {
    setValue(searchParams.get("query") ?? "");
  }, [searchParams]);

  const submit = useCallback(
    (query: string) => {
      const sp = new URLSearchParams(searchParams.toString());
      if (query.trim()) {
        sp.set("query", query.trim());
      } else {
        sp.delete("query");
      }
      // Reset to page 1 on new search
      sp.delete("page");
      const qs = sp.toString();
      router.push(qs ? `${pathname}?${qs}` : pathname);
    },
    [router, pathname, searchParams]
  );

  return (
    <div className="admin-search">
      <input
        type="text"
        className="admin-search__input"
        placeholder={placeholder}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") submit(value);
        }}
      />
      {value && (
        <button
          className="admin-search__clear"
          onClick={() => {
            setValue("");
            submit("");
          }}
          aria-label="Clear search"
        >
          x
        </button>
      )}
    </div>
  );
}
