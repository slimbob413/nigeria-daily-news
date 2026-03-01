import Link from "next/link";

export function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div className="footer-brand">
          <span className="logo-mark">ND</span>
          <p className="footer-tagline">
            Nigerian stories, rewritten for clarity. Powered by AI, grounded in facts.
          </p>
        </div>

        <div className="footer-links">
          <div className="footer-col">
            <h4>Categories</h4>
            <Link href="/category/politics">Politics</Link>
            <Link href="/category/business">Business</Link>
            <Link href="/category/technology">Technology</Link>
            <Link href="/category/sports">Sports</Link>
            <Link href="/category/entertainment">Entertainment</Link>
          </div>
          <div className="footer-col">
            <h4>More</h4>
            <Link href="/trending">Trending</Link>
            <Link href="/admin">Admin</Link>
          </div>
        </div>

        <div className="footer-bottom">
          <p>&copy; {year} Nigeria Daily Newsroom. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}
