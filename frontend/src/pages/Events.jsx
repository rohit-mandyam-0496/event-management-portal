import { useState } from "react";
import CategorySelect from "../components/CategorySelect.jsx";
import EventCard from "../components/EventCard.jsx";
import EventList from "../components/EventList.jsx";
import { useFetch } from "../hooks.js";

export default function Events() {
  const [page, setPage] = useState(1);
  const [categoryId, setCategoryId] = useState("");
  const categories = useFetch("/categories");
  // Polling makes scheduled events appear without a manual refresh.
  const events = useFetch(
    `/events?page=${page}${categoryId && `&categoryId=${categoryId}`}`,
    { refreshMs: 30000 },
  );

  return (
    <>
      <div className="page-head">
        <h1>Events</h1>
        <CategorySelect
          tree={categories.body?.data ?? []}
          placeholder="All categories"
          aria-label="Filter by category"
          value={categoryId}
          onChange={(e) => {
            setCategoryId(e.target.value);
            setPage(1);
          }}
        />
      </div>
      <EventList
        query={events}
        page={page}
        onPage={setPage}
        emptyText="No published events yet."
        renderEvent={(event) => <EventCard key={event.id} event={event} />}
      />
    </>
  );
}
