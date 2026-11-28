/** Skeleton in the shape of the entry block, so the page does not jump when content lands. */
export default function Loading() {
  return (
    <main className="loading-page" aria-busy="true">
      <div className="content-shell">
        <div className="loading-running shimmer" />
        <div className="loading-title shimmer" />
        <div className="loading-line shimmer" />
        <div className="loading-grid">
          {Array.from({ length: 6 }).map((_, index) => <div className="loading-card shimmer" key={index} />)}
        </div>
      </div>
    </main>
  );
}
