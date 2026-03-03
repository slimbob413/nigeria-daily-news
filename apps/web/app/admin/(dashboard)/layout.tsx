import type { ReactNode } from "react";
import Link from "next/link";

import { AdminLayoutGuard } from "./admin-layout-guard";
import { AdminSidebarNav, AdminHeaderTitle } from "./admin-sidebar-nav";

export default function AdminDashboardLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <AdminLayoutGuard />

      <div className="admin-sidebar">
        <div className="admin-sidebar__brand">
          <span className="admin-sidebar__logo">ND</span>
          Newsroom <span className="admin-sidebar__os">OS</span>
        </div>

        <AdminSidebarNav />

        <div className="admin-sidebar__bottom">
          <Link href="/" className="admin-sidebar__back-btn">
            Back to Public Site
          </Link>
        </div>
      </div>

      <div className="admin-main">
        <header className="admin-main__header">
          <AdminHeaderTitle />
          <div className="admin-main__status">
            <span className="admin-main__online">
              <span className="admin-main__online-dot" />
              SYSTEM ONLINE
            </span>
            <div className="admin-main__avatar" />
          </div>
        </header>

        <div className="admin-main__content">
          {children}
        </div>
      </div>
    </>
  );
}
