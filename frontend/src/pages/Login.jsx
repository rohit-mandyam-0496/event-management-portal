import { useState } from "react";
import { useAuth } from "../context/auth.js";

export default function Login() {
  const { login, notice } = useAuth();
  const [form, setForm] = useState({ username: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const bind = (name) => ({
    name,
    value: form[name],
    required: true,
    onChange: (e) => setForm((f) => ({ ...f, [name]: e.target.value })),
  });

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await login(form);
    } catch (failure) {
      setError(Object.values(failure.fields ?? {})[0] ?? failure.message);
      setBusy(false);
    }
  };

  return (
    <main className="login">
      <form className="card form" onSubmit={submit}>
        <h1>Event Portal</h1>
        {notice && (
          <p className="alert warning" role="alert">
            {notice}
          </p>
        )}
        {error && (
          <p className="alert error" role="alert">
            {error}
          </p>
        )}
        <label className="field">
          <span>Username</span>
          <input
            {...bind("username")}
            autoComplete="username"
            autoCapitalize="none"
          />
        </label>
        <label className="field">
          <span>Password</span>
          <input
            type="password"
            {...bind("password")}
            autoComplete="current-password"
          />
        </label>
        <button type="submit" disabled={busy}>
          {busy ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </main>
  );
}
