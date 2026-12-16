
import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { getUser, clearUser } from "../utils/user";
import ConfirmDialog from "./ConfirmDialog";
import "./sidebar.css";

const STUDENT_LINKS = [
  { to: "/dashboard", icon: "⌂", label: "Dashboard" },
  { to: "/drives", icon: "▣", label: "Explore Drives" },
  { to: "/my-applications", icon: "▤", label: "My Applications" },
  { to: "/deadlines", icon: "◷", label: "Deadlines" },
];

const ADMIN_LINKS = [
  { to: "/admin", icon: "▦", label: "Overview" },
  { to: "/admin/students", icon: "♙", label: "Students" },
  { to: "/admin/applications", icon: "▤", label: "Applications" },
  { to: "/admin/analytics", icon: "▥", label: "Analytics" },
  { to: "/post-drive", icon: "+", label: "Post Drive" },
];

const GENERAL_LINKS = [
  { to: "/account", icon: "⚙", label: "Settings" },
  { to: "/about", icon: "ⓘ", label: "About ApplyTrack" },
];

function Sidebar({ open, onToggle, onNavigate }) {
  const user = getUser();
  const navigate = useNavigate();
  const isAdmin = user?.role === "admin";

  const [askSignOut, setAskSignOut] = useState(false);

  function handleSignOut() {
    clearUser();
    navigate("/");
  }

  function renderLinks(links) {
    return links.map((link) => (
      <NavLink
        key={link.to}
        to={link.to}
        onClick={onNavigate}
        title={open ? undefined : link.label}
        end={link.to === "/admin"}
        className={({ isActive }) =>
          `sidebar-link${isActive ? " active" : ""}`
        }
      >
        <span className="nav-icon">{link.icon}</span>
        <span className="nav-text">{link.label}</span>
        <span className="sidebar-link-indicator" />
      </NavLink>
    ));
  }

  return (
    <>
      <aside className={open ? "sidebar" : "sidebar mini"}>
        <div className="sidebar-sticky-header">
          <div className="side-top">
            <div className="brand wordmark wordmark-small">
              <span className="wm-apply">Apply</span>
              <span className="wm-track">Track</span>
              <span className="wm-dot" />
            </div>

            <button
              className="side-toggle"
              onClick={onToggle}
              title={open ? "Collapse menu" : "Expand menu"}
              aria-label={open ? "Collapse sidebar" : "Expand sidebar"}
            >
              {open ? "«" : "»"}
            </button>
          </div>

          <div className="sidebar-context">
            <span className="sidebar-context-dot" />
            <span className="nav-text">
              {isAdmin ? "PLACEMENT ADMIN" : "STUDENT WORKSPACE"}
            </span>
          </div>
        </div>

        <div className="sidebar-navigation">
          <div className="nav-label">
            {isAdmin ? "MANAGEMENT" : "WORKSPACE"}
          </div>

          <nav className="nav">
            {renderLinks(isAdmin ? ADMIN_LINKS : STUDENT_LINKS)}
          </nav>

          <div className="sidebar-divider" />

          <div className="nav-label">PREFERENCES</div>

          <nav className="nav">
            {renderLinks(GENERAL_LINKS)}
          </nav>

          {/* PROFILE — immediately below About ApplyTrack */}
          <div className="sidebar-bottom">
            <div className="side-user">
              <div className="avatar">
                {user?.name?.charAt(0).toUpperCase() || "U"}
              </div>

              <div className="side-user-text">
                <div className="side-user-name">
                  {user?.name || "User"}
                </div>

                <div className="side-user-role">
                  {user?.department
                    ? `${user.department} · `
                    : ""}
                  {user?.role || "student"}
                </div>
              </div>

              <button
                className="side-out"
                title="Sign out"
                aria-label="Sign out"
                onClick={() => setAskSignOut(true)}
              >
                ↗
              </button>
            </div>

            <div className="sidebar-version">
              <span>ApplyTrack</span>
              <span>Campus Placement Portal</span>
            </div>
          </div>
        </div>
      </aside>

      <ConfirmDialog
        open={askSignOut}
        icon="👋"
        title={`Leaving so soon, ${
          user?.name?.split(" ")[0] || "there"
        }?`}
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
