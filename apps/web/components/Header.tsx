"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [search, setSearch] = useState("");
  const router = useRouter();

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (search.trim()) {
      router.push(`/?q=${encodeURIComponent(search.trim())}`);
      setSearch("");
    }
  }

  return (
    <header className="site-header">
      <div className="header-inner">
        <div className="header-top">
          <div style={{ display: "flex", alignItems: "center", gap: "2rem" }}>
            <Link href="/" className="site-logo" onClick={() => setMenuOpen(false)}>
              <span className="logo-mark">ND</span>
              <span className="logo-text">
                Nigeria Daily{" "}
                <span style={{ fontStyle: "italic", fontWeight: 400, opacity: 0.5 }}>
                  Newsroom
                </span>
              </span>
            </Link>

            <nav className={`site-nav ${menuOpen ? "site-nav--open" : ""}`}>
              <Link
                href="/"
                className="nav-link"
                onClick={() => setMenuOpen(false)}
              >
                Latest
              </Link>
              <Link
                href="/category/politics"
                className="nav-link"
                onClick={() => setMenuOpen(false)}
              >
                Politics
              </Link>
              <Link
                href="/category/business"
                className="nav-link"
                onClick={() => setMenuOpen(false)}
              >
                Economy
              </Link>
              <Link
                href="/trending"
                className="nav-link nav-link--accent"
                onClick={() => setMenuOpen(false)}
                style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}
              >
                <span className="nav-link--pulse-dot pulse" />
                Daily Pulse
              </Link>
            </nav>
          </div>

          <div className="header-actions">
            <form onSubmit={handleSearch}>
              <input
                type="text"
                className="header-search"
                placeholder="Search news..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </form>
            <Link href="/admin" className="header-login-btn">
              EDITOR LOGIN
            </Link>
          </div>

          <button
            className="menu-toggle"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
          >
            <span className={`menu-toggle__bar ${menuOpen ? "menu-toggle__bar--open" : ""}`} />
          </button>
        </div>
      </div>
    </header>
  );
}
