import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { getUser, clearUser } from "../utils/user";
import ConfirmDialog from "./ConfirmDialog";
import "./sidebar.css";

const STUDENT_LINKS = [
  { to: "/dashboard", icon: "🏠", label: "Dashboard" },
  { to: "/drives", icon: "💼", label: "Drives" },
  { to: "/my-applications", icon: "📝", label: "My Applications" },
  { to: "/deadlines", icon: "⏰", label: "Deadlines" },
];

const ADMIN_LINKS = [
  { to: "/admin", icon: "📊", label: "Overview" },
  { to: "/post-drive", icon: "➕", label: "Post Drive" },
];

const GENERAL_LINKS = [
  { to: "/account", icon: "⚙️", label: "Settings" },
  { to: "/about", icon: "ℹ️", label: "About" },
];

function Sidebar({ open, onToggle, onNavigate }) {
  const user = getUser();
  const navigate = useNavigate();
  const isAdmin = user.role === "admin";
  const [askSignOut, setAskSignOut] = useState(false);

  function handleSignOut() {
    clearUser();
    navigate("/");
  }

  function renderLinks(links) {
    return links.map((l) => (
      <NavLink key={l.to} to={l.to} onClick={onNavigate} title={open ? undefined : l.label}>
        <span className="nav-icon">{l.icon}</span>
        <span className="nav-text">{l.label}</span>
      </NavLink>
    ));
  }

  return (
    <>
      <aside className={open ? "sidebar" : "sidebar mini"}>
        <div className="side-top">
          <div className="brand wordmark wordmark-small">
            <span className="wm-apply">Apply</span>
            <span className="wm-track">Track</span>
            <span className="wm-dot"></span>
          </div>
          <button
            className="side-toggle"
            onClick={onToggle}
            title={open ? "Shrink menu (Cmd + B)" : "Expand menu (Cmd + B)"}
          >
            {open ? "«" : "»"}
          </button>
        </div>

        <div className="nav-label">{isAdmin ? "ADMIN" : "MENU"}</div>
        <nav className="nav">{renderLinks(isAdmin ? ADMIN_LINKS : STUDENT_LINKS)}</nav>

        <div className="nav-label">GENERAL</div>
        <nav className="nav">{renderLinks(GENERAL_LINKS)}</nav>

        <div className="side-user">
          <div className="avatar">{user.name.charAt(0).toUpperCase()}</div>
          <div className="side-user-text">
            <div className="side-user-name">{user.name}</div>
            <div className="side-user-role">
              {user.department ? `${user.department} · ` : ""}
              {user.role}
            </div>
          </div>
          <button className="side-out" title="Sign out" onClick={() => setAskSignOut(true)}>
            ⎋
          </button>
        </div>
      </aside>

      <ConfirmDialog
        open={askSignOut}
        icon="👋"
        title={`Leaving so soon, ${user.name.split(" ")[0]}?`}
        message={
          isAdmin
            ? "You will need your email and password to get back into the admin area."
            : "Your applications and deadlines stay safe. You just need to sign in again to see them."
        }
        cancelText="Stay signed in"
        confirmText="Sign out"
        danger
        onCancel={() => setAskSignOut(false)}
        onConfirm={handleSignOut}
      />
    </>
  );
}

export default Sidebar;