import { useCallback, useEffect, useMemo, useState } from "react";
import { io } from "socket.io-client";
import { api, setSessionLostHandler, TOKEN_KEY } from "../api/client.js";
import { AuthContext } from "./auth.js";

export default function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [session, setSession] = useState({ token: null, user: null });
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const endSession = useCallback((lostToken, message) => {
    const stored = localStorage.getItem(TOKEN_KEY);
    // Another tab of this browser may already hold a newer token: adopt it.
    if (stored && stored !== lostToken) {
      setToken(stored);
      return;
    }
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    if (message) setNotice(message);
  }, []);

  useEffect(() => setSessionLostHandler(endSession), [endSession]);

  // Keep tabs of the same browser in step.
  useEffect(() => {
    const sync = (event) => {
      if (event.key !== TOKEN_KEY && event.key !== null) return;
      const next = localStorage.getItem(TOKEN_KEY);
      setToken(next);
      if (next) setNotice("");
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  useEffect(() => {
    if (!token) return undefined;
    let active = true;
    api("/auth/me")
      .then(({ user }) => active && setSession({ token, user }))
      .catch(
        (failure) =>
          active && failure.status !== 401 && setError(failure.message),
      );

    // Real-time "you logged in elsewhere" notification.
    const socket = io({ auth: { token } });
    socket.on("session:revoked", ({ message }) => endSession(token, message));
    socket.on("connect_error", (failure) => {
      if (failure.data?.code) endSession(token, failure.message);
    });

    // Fallback for a sleeping tab or a dropped socket: verify on return.
    const verify = () => {
      if (document.visibilityState === "visible")
        api("/auth/me").catch(() => {});
    };
    document.addEventListener("visibilitychange", verify);
    window.addEventListener("focus", verify);

    return () => {
      active = false;
      socket.close();
      document.removeEventListener("visibilitychange", verify);
      window.removeEventListener("focus", verify);
    };
  }, [token, endSession]);

  const login = useCallback(async (credentials) => {
    const result = await api("/auth/login", {
      method: "POST",
      body: credentials,
    });
    localStorage.setItem(TOKEN_KEY, result.token);
    setNotice("");
    setError("");
    setSession({ token: result.token, user: result.user });
    setToken(result.token);
  }, []);

  const logout = useCallback(async () => {
    await api("/auth/logout", { method: "POST" }).catch(() => {});
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setNotice("");
  }, []);

  const user = token && session.token === token ? session.user : null;
  const loading = Boolean(token) && !user && !error;

  const value = useMemo(
    () => ({ user, loading, notice, error, login, logout }),
    [user, loading, notice, error, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
