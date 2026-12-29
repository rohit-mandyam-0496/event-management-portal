import { createContext, useContext } from "react";

export const BROWSER_ZONE =
  Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
export const ZONES = [
  ...new Set([
    BROWSER_ZONE,
    "UTC",
    "Asia/Kolkata",
    ...Intl.supportedValuesOf("timeZone"),
  ]),
].sort();

export const TimezoneContext = createContext(null);
export const useTimezone = () => useContext(TimezoneContext);
