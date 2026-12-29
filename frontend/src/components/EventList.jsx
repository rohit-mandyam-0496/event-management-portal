/** Loading, error, empty and pagination states shared by the event pages. */
export default function EventList({
  query,
  page,
  onPage,
  emptyText,
  renderEvent,
}) {
  const { body, error, loading } = query;
  if (!body)
    return error ? (
      <p className="alert error">{error}</p>
    ) : (
      <p className="muted">Loading…</p>
    );

  const { totalPages, total } = body.meta;
  return (
    <>
      {error && (
        <p className="alert error" role="alert">
          {error}
        </p>
      )}
      {body.data.length === 0 && <p className="empty">{emptyText}</p>}
      <div className={loading ? "grid stale" : "grid"}>
        {body.data.map(renderEvent)}
      </div>
      {(totalPages > 1 || page > 1) && (
        <nav className="pagination" aria-label="Pagination">
          <button
            type="button"
            className="secondary"
            disabled={page <= 1}
            onClick={() => onPage(page - 1)}
          >
            Previous
          </button>
          <span>
            Page {page} of {totalPages} · {total} events
          </span>
          <button
            type="button"
            className="secondary"
            disabled={page >= totalPages}
            onClick={() => onPage(page + 1)}
          >
            Next
          </button>
        </nav>
      )}
    </>
  );
}
