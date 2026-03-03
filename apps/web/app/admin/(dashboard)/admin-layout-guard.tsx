"use client";

import { useEffect } from "react";

/**
 * Hides the public site header/footer when admin layout is active.
 * In development, asserts the sidebar/main layout invariants.
 */
export function AdminLayoutGuard() {
  useEffect(() => {
    document.body.classList.add("admin-active");

    if (process.env.NODE_ENV === "development") {
      const sidebar = document.querySelector<HTMLElement>(".admin-sidebar");
      const main = document.querySelector<HTMLElement>(".admin-main");

      if (sidebar) {
        const w = sidebar.getBoundingClientRect().width;
        if (Math.round(w) !== 260) {
          console.error(
            `[admin-layout-invariant] sidebar width is ${w}px, expected 260px`
          );
        }
      }

      if (main) {
        const ml = parseInt(getComputedStyle(main).marginLeft, 10);
        if (ml !== 260) {
          console.error(
            `[admin-layout-invariant] admin-main margin-left is ${ml}px, expected 260px`
          );
        }
      }
    }

    return () => {
      document.body.classList.remove("admin-active");
    };
  }, []);

  return null;
}
