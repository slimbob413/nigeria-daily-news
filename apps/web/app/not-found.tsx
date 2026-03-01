import Link from "next/link";

export default function NotFound() {
  return (
    <main className="page-container">
      <div className="empty-state" style={{ textAlign: "center", padding: "4rem 1rem" }}>
        <h1>404</h1>
        <h3>Page not found</h3>
        <p>The page you are looking for does not exist or has been moved.</p>
        <Link href="/" className="button">
          Back to Front Page
        </Link>
      </div>
    </main>
  );
}
