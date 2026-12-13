import { NavLink, useNavigate } from "react-router-dom";
import { getUser, clearUser } from "../utils/user";

function Sidebar() {
  const user = getUser();
  const navigate = useNavigate();
  const isAdmin = user.role === "admin";

  function handleSignOut() {
    clearUser();
    navigate("/");
  }

  return (
    <aside className="sidebar">
      <div className="brand wordmark wordmark-small">
        <span className="wm-apply">Apply</span>
        <span className="wm-track">Track</span>
        <span className="wm-dot"></span>
      </div>

      <div className="nav-label">{isAdmin ? "ADMIN" : "MENU"}</div>
      <nav className="nav">
        {isAdmin ? (
          <>
            <NavLink to="/admin">Overview</NavLink>
            <NavLink to="/post-drive">Post Drive</NavLink>
          </>
        ) : (
          <>
            <NavLink to="/dashboard">Dashboard</NavLink>
            <NavLink to="/drives">Drives</NavLink>
            <NavLink to="/my-applications">My Applications</NavLink>
            <NavLink to="/deadlines">Deadlines</NavLink>
          </>
        )}
      </nav>

      <div className="nav-label">GENERAL</div>
      <nav className="nav">
        <NavLink to="/about">About</NavLink>
        <button className="nav-btn" onClick={handleSignOut}>
          Sign out
        </button>
      </nav>
    </aside>
  );
}

export default Sidebar;