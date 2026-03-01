"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useState } from "react";

export function SearchBar() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [query, setQuery] = useState(searchParams.get("q") ?? "");

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      const trimmed = query.trim();
      if (trimmed) {
        router.push(`/?q=${encodeURIComponent(trimmed)}`);
      } else {
        router.push("/");
      }
    },
    [query, router]
  );

  return (
    <form className="search-bar" onSubmit={handleSubmit} role="search">
      <input
        type="search"
        className="search-bar__input"
        placeholder="Search Nigerian news..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        aria-label="Search articles"
      />
      <button type="submit" className="search-bar__btn" aria-label="Search">
        Search
      </button>
    </form>
  );
}
