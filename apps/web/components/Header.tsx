"use client";

import Link from "next/link";
import { useState } from "react";

const CATEGORIES = ["Politics", "Business", "Technology", "Sports", "Entertainment"];

export function Header() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="site-header">
      <div className="header-inner">
        <div className="header-top">
          <Link href="/" className="site-logo" onClick={() => setMenuOpen(false)}>
            <span className="logo-mark">ND</span>
            <span className="logo-text">Nigeria Daily</span>
          </Link>

          <button
            className="menu-toggle"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
          >
            <span className={`menu-toggle__bar ${menuOpen ? "menu-toggle__bar--open" : ""}`} />
          </button>
        </div>

        <nav className={`site-nav ${menuOpen ? "site-nav--open" : ""}`}>
          {CATEGORIES.map((cat) => (
            <Link
              key={cat}
              href={`/category/${cat.toLowerCase()}`}
              className="nav-link"
              onClick={() => setMenuOpen(false)}
            >
              {cat}
            </Link>
          ))}
          <Link
            href="/trending"
            className="nav-link nav-link--accent"
            onClick={() => setMenuOpen(false)}
          >
            Trending
          </Link>
        </nav>
      </div>
    </header>
  );
}
