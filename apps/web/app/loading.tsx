export default function Loading() {
  return (
    <main className="page-container">
      <div className="loading-skeleton">
        <div className="skeleton skeleton--hero" />
        <div className="skeleton-grid">
          <div className="skeleton skeleton--card" />
          <div className="skeleton skeleton--card" />
          <div className="skeleton skeleton--card" />
          <div className="skeleton skeleton--card" />
          <div className="skeleton skeleton--card" />
          <div className="skeleton skeleton--card" />
        </div>
      </div>
    </main>
  );
}
