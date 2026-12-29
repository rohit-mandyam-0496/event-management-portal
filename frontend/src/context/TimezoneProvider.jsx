import { useCallback, useMemo, useState } from "react";
import { BROWSER_ZONE, TimezoneContext, ZONES } from "./timezone.js";

const KEY = "eventPortal.timezone";

const initialZone = () => {
  const saved = localStorage.getItem(KEY);
  return ZONES.includes(saved) ? saved : BROWSER_ZONE;
};

/** Defaults to the browser's zone; a choice made in the header is remembered. */
export default function TimezoneProvider({ children }) {
  const [timezone, setZone] = useState(initialZone);
  const setTimezone = useCallback((zone) => {
    localStorage.setItem(KEY, zone);
    setZone(zone);
  }, []);
  const value = useMemo(
    () => ({ timezone, setTimezone }),
    [timezone, setTimezone],
  );
  return (
    <TimezoneContext.Provider value={value}>
      {children}
    </TimezoneContext.Provider>
  );
}
