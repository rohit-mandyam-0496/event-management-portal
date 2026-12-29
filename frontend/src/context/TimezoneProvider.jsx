import { useMemo, useState } from "react";
import { BROWSER_ZONE, TimezoneContext } from "./timezone.js";

/** Defaults to the browser's zone; the header lets the viewer override it for this visit. */
export default function TimezoneProvider({ children }) {
  const [timezone, setTimezone] = useState(BROWSER_ZONE);
  const value = useMemo(() => ({ timezone, setTimezone }), [timezone]);
  return (
    <TimezoneContext.Provider value={value}>
      {children}
    </TimezoneContext.Provider>
  );
}
