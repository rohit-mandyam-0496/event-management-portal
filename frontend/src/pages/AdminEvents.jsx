import { useState } from "react";
import { api } from "../api/client.js";
import ConfirmDialog from "../components/ConfirmDialog.jsx";
import EventCard from "../components/EventCard.jsx";
import EventList from "../components/EventList.jsx";
import { useFetch } from "../hooks.js";

const FILTERS = [
  ["all", "All"],
  ["published", "Published"],
  ["unpublished", "Not published"],
  ["deleted", "Temporarily deleted"],
];

export default function AdminEvents() {
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [target, setTarget] = useState(null);
  const [mode, setMode] = useState("soft");
  const [error, setError] = useState("");
  const events = useFetch(`/admin/events?status=${status}&page=${page}`, {
    refreshMs: 30000,
  });

  const openDelete = (event) => {
    setMode(event.deletedAt ? "permanent" : "soft");
    setTarget(event);
  };

  const remove = async () => {
    await api(`/admin/events/${target.id}?mode=${mode}`, { method: "DELETE" });
    setTarget(null);
    events.reload();
  };

  const restore = async (id) => {
    setError("");
    try {
      await api(`/admin/events/${id}/restore`, { method: "POST" });
      events.reload();
    } catch (failure) {
      setError(failure.message);
    }
  };

  return (
    <>
      <div className="page-head">
        <h1>Manage events</h1>
        <div className="tabs" role="group" aria-label="Filter by status">
          {FILTERS.map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={status === value}
              onClick={() => {
                setStatus(value);
                setPage(1);
              }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      {error && (
        <p className="alert error" role="alert">
          {error}
        </p>
      )}
      <EventList
        query={events}
        page={page}
        onPage={setPage}
        emptyText="No events match this filter."
        renderEvent={(event) => (
          <EventCard key={event.id} event={event} showStatus admin>
            {event.deletedAt && (
              <button
                type="button"
                className="secondary"
                onClick={() => restore(event.id)}
              >
                Restore
              </button>
            )}
            <button
              type="button"
              className="danger"
              onClick={() => openDelete(event)}
            >
              {event.deletedAt ? "Delete permanently" : "Delete"}
            </button>
          </EventCard>
        )}
      />
      {target && (
        <ConfirmDialog
          title="Delete event?"
          confirmLabel={
            mode === "permanent" ? "Delete permanently" : "Delete temporarily"
          }
          onConfirm={remove}
          onCancel={() => setTarget(null)}
        >
          <p>“{target.title}”</p>
          {!target.deletedAt && (
            <label className="choice">
              <input
                type="radio"
                name="mode"
                checked={mode === "soft"}
                onChange={() => setMode("soft")}
              />
              <span>
                <strong>Temporary</strong> — hidden from everyone, can be
                restored
              </span>
            </label>
          )}
          <label className="choice">
            <input
              type="radio"
              name="mode"
              checked={mode === "permanent"}
              onChange={() => setMode("permanent")}
            />
            <span>
              <strong>Permanent</strong> — event and photos are erased, this
              cannot be undone
            </span>
          </label>
        </ConfirmDialog>
      )}
    </>
  );
}
