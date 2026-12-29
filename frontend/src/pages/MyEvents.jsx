import { useState } from "react";
import { api } from "../api/client.js";
import ConfirmDialog from "../components/ConfirmDialog.jsx";
import EventCard from "../components/EventCard.jsx";
import EventForm from "../components/EventForm.jsx";
import EventList from "../components/EventList.jsx";
import { useFetch } from "../hooks.js";

export default function MyEvents() {
  const [page, setPage] = useState(1);
  const [creating, setCreating] = useState(false);
  const [target, setTarget] = useState(null);
  const events = useFetch(`/events/mine?page=${page}`, { refreshMs: 30000 });

  const remove = async () => {
    await api(`/events/${target.id}`, { method: "DELETE" });
    setTarget(null);
    events.reload();
  };

  return (
    <>
      <div className="page-head">
        <h1>My events</h1>
        {!creating && (
          <button type="button" onClick={() => setCreating(true)}>
            New event
          </button>
        )}
      </div>
      {creating && (
        <EventForm
          onCancel={() => setCreating(false)}
          onCreated={() => {
            setCreating(false);
            setPage(1);
            events.reload();
          }}
        />
      )}
      <EventList
        query={events}
        page={page}
        onPage={setPage}
        emptyText="You have not created any events."
        renderEvent={(event) => (
          <EventCard key={event.id} event={event} showStatus>
            <button
              type="button"
              className="danger"
              onClick={() => setTarget(event)}
            >
              Delete
            </button>
          </EventCard>
        )}
      />
      {target && (
        <ConfirmDialog
          title="Delete event?"
          confirmLabel="Delete"
          onConfirm={remove}
          onCancel={() => setTarget(null)}
        >
          <p>
            “{target.title}” will be removed from the portal. An admin can
            restore it.
          </p>
        </ConfirmDialog>
      )}
    </>
  );
}
