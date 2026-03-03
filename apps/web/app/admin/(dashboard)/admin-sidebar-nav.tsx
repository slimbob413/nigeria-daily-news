"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

interface NavItem {
  href: string;
  label: string;
  badge?: "raw" | "draft";
}

const NAV_ITEMS: NavItem[] = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/raw-items", label: "Raw Items", badge: "raw" },
  { href: "/admin/drafts", label: "Draft Queue", badge: "draft" },
  { href: "/admin/published", label: "Published" },
  { href: "/admin/trends", label: "Trends" },
  { href: "/admin/job-runs", label: "Job Runs" },
];

const TITLE_MAP: Record<string, string> = {
  "/admin": "Dashboard / Overview",
  "/admin/raw-items": "Content / Ingestion Queue",
  "/admin/drafts": "Editorial / Draft Queue",
  "/admin/published": "Live Feed / Published",
  "/admin/trends": "Intelligence / Trends",
  "/admin/job-runs": "System / Job Runs",
};

function isActive(pathname: string, href: string): boolean {
  if (href === "/admin") return pathname === "/admin";
  return pathname.startsWith(href);
}

export function AdminSidebarNav() {
  const pathname = usePathname();

  return (
    <nav className="admin-sidebar__nav">
      {NAV_ITEMS.map((item) => {
        const active = isActive(pathname, item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`admin-nav-btn ${active ? "admin-nav-btn--active" : ""}`}
          >
            {item.label}
            {item.badge && (
              <span className={`admin-nav-badge admin-nav-badge--${item.badge}`}>
                &bull;
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}

export function AdminHeaderTitle() {
  const pathname = usePathname();

  // Find the best matching title
  let title = "Dashboard / Overview";
  if (pathname.startsWith("/admin/drafts/") && pathname !== "/admin/drafts") {
    title = "Editorial / Draft Detail";
  } else {
    for (const [path, t] of Object.entries(TITLE_MAP)) {
      if (isActive(pathname, path)) {
        title = t;
        break;
      }
    }
  }

  return <h2 className="admin-main__title">{title}</h2>;
}
