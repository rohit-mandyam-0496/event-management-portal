import { NavLink, Outlet } from "react-router";
import { useAuth } from "../context/auth.js";
import { useTimezone, ZONES } from "../context/timezone.js";

export default function Layout() {
  const { user, logout } = useAuth();
  const { timezone, setTimezone } = useTimezone();

  return (
    <>
      <header>
        <strong className="brand">Event Portal</strong>
        <nav>
          <NavLink to="/" end>
            Events
          </NavLink>
          <NavLink to="/mine">My events</NavLink>
          {user.role === "admin" && (
            <>
              <NavLink to="/admin/events">Manage events</NavLink>
              <NavLink to="/admin/categories">Categories</NavLink>
            </>
          )}
        </nav>
        <div className="header-tools">
          <label>
            <span className="sr-only">Show times in</span>
            <select
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              title="Show times in"
            >
              {ZONES.map((zone) => (
                <option key={zone}>{zone}</option>
              ))}
            </select>
          </label>
          <span>{user.fullName}</span>
          <button type="button" className="secondary" onClick={logout}>
            Log out
          </button>
        </div>
      </header>
      <main>
        <Outlet />
      </main>
    </>
  );
}
