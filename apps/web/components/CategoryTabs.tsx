"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const CATEGORIES = [
  { label: "All", slug: "" },
  { label: "Politics", slug: "politics" },
  { label: "Business", slug: "business" },
  { label: "Technology", slug: "technology" },
  { label: "Sports", slug: "sports" },
  { label: "Entertainment", slug: "entertainment" },
];

interface CategoryTabsProps {
  active?: string;
}

export function CategoryTabs({ active }: CategoryTabsProps) {
  const pathname = usePathname();

  return (
    <nav className="category-tabs">
      {CATEGORIES.map(({ label, slug }) => {
        const href = slug ? `/category/${slug}` : "/";
        const isActive = active ? active === slug : pathname === href;

        return (
          <Link key={slug} href={href} className={`category-tab ${isActive ? "category-tab--active" : ""}`}>
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
