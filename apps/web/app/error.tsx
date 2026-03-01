"use client";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="page-container">
      <div className="error-page">
        <h1 className="error-page__title">Something went wrong</h1>
        <p className="error-page__message">
          We had trouble loading this page. This might be temporary.
        </p>
        <button className="button" onClick={reset}>
          Try again
        </button>
      </div>
    </main>
  );
}
