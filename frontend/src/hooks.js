import { useCallback, useEffect, useState } from "react";
import { api } from "./api/client.js";
import { useTimezone } from "./context/timezone.js";

/**
 * GET with cancellation, reload and optional polling.
 * Previous data stays on screen while the next request is in flight.
 */
export function useFetch(path, { refreshMs } = {}) {
  const { timezone } = useTimezone();
  const [version, setVersion] = useState(0);
  const [state, setState] = useState({ key: null, body: null, error: "" });
  const key = `${path}|${timezone}|${version}`;

  useEffect(() => {
    const controller = new AbortController();
    const load = () =>
      api(path, { timezone, signal: controller.signal })
        .then((body) => setState({ key, body, error: "" }))
        .catch((error) => {
          if (error.name !== "AbortError")
            setState((s) => ({ ...s, key, error: error.message }));
        });
    load();
    const timer = refreshMs ? setInterval(load, refreshMs) : null;
    return () => {
      controller.abort();
      clearInterval(timer);
    };
  }, [path, timezone, key, refreshMs]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  return {
    body: state.body,
    error: state.error,
    loading: state.key !== key,
    reload,
  };
}

/** Flattens the category tree for <select> options. */
export const flattenTree = (nodes, depth = 0) =>
  nodes.flatMap((node) => [
    { ...node, depth },
    ...flattenTree(node.children, depth + 1),
  ]);
