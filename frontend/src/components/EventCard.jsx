const size = (bytes) =>
  bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

export default function EventCard({ event, showStatus, admin, children }) {
  const deleted = Boolean(event.deletedAt);
  const badge = deleted ? "deleted" : event.status;
  const labels = {
    published: "Published",
    unpublished: "Not published",
    deleted: "Deleted",
  };

  return (
    <article className="card event">
      <div className="photos">
        {event.images.map((image) => (
          <a key={image.id} href={image.url} target="_blank" rel="noreferrer">
            <img src={image.url} alt={image.originalName} loading="lazy" />
          </a>
        ))}
      </div>
      <div className="body">
        <div className="meta-row">
          <span className="chip">{event.category.path}</span>
          {showStatus && (
            <span className={`badge ${badge}`}>{labels[badge]}</span>
          )}
        </div>
        <h3>{event.title}</h3>
        <p className="description">{event.description}</p>
        <p className="time">
          <time dateTime={event.publishAt}>{event.publishAtLocal}</time>
        </p>
        {showStatus && event.status === "unpublished" && !deleted && (
          <p className="muted">Waiting for the publish time</p>
        )}
        <p className="muted">
          By {event.createdBy.fullName} · scheduled as {event.publishAtCreator}{" "}
          {event.publishTimezone}
        </p>

        {admin && (
          <details>
            <summary>User and media info</summary>
            <p>
              <strong>{event.createdBy.fullName}</strong> (@
              {event.createdBy.username})<br />
              {event.createdBy.email} · {event.createdBy.role}
            </p>
            <ul>
              {event.images.map((image) => (
                <li key={image.id}>
                  <a href={image.url} target="_blank" rel="noreferrer">
                    {image.originalName}
                  </a>{" "}
                  — {image.mimeType}, {size(image.sizeBytes)}
                </li>
              ))}
            </ul>
          </details>
        )}
        {children && <div className="actions">{children}</div>}
      </div>
    </article>
  );
}
