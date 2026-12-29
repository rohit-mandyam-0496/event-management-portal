import { Navigate, Route, Routes } from "react-router";
import Layout from "./components/Layout.jsx";
import { useAuth } from "./context/auth.js";
import AdminCategories from "./pages/AdminCategories.jsx";
import AdminEvents from "./pages/AdminEvents.jsx";
import Events from "./pages/Events.jsx";
import Login from "./pages/Login.jsx";
import MyEvents from "./pages/MyEvents.jsx";

export default function App() {
  const { user, loading, error } = useAuth();

  if (loading) return <p className="center muted">Loading…</p>;
  if (error && !user)
    return <p className="center alert error">{error} Reload to try again.</p>;
  if (!user) return <Login />;

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Events />} />
        <Route path="mine" element={<MyEvents />} />
        {user.role === "admin" && (
          <>
            <Route path="admin/events" element={<AdminEvents />} />
            <Route path="admin/categories" element={<AdminCategories />} />
          </>
        )}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
