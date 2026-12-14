
import { useState, useEffect, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { getUser, clearUser } from "../utils/user";
import ConfirmDialog from "./ConfirmDialog";

const TITLES = {
  "/dashboard": "Dashboard",
  "/drives": "Drives",
  "/my-applications": "My Applications",
  "/deadlines": "Deadlines",
  "/admin": "Overview",
  "/admin/students": "Students",
  "/admin/applications": "Applications",
  "/admin/analytics": "Analytics",
  "/post-drive": "Post Drive",
  "/account": "Settings",
  "/about": "About",
};

function Topbar() {
  const user = getUser();
  const navigate = useNavigate();
  const location = useLocation();
  const isAdmin = user.role === "admin";

  const [open, setOpen] = useState(false);
  const [askSignOut, setAskSignOut] = useState(false);

  // Persistent theme state
  const [theme, setTheme] = useState(
    () => localStorage.getItem("applytrack-theme") || "light"
  );

  const boxRef = useRef(null);

  const title = TITLES[location.pathname] || "ApplyTrack";

  const today = new Date().toLocaleDateString("en", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });

  // Dark / Light mode toggle
  function toggleTheme() {
    const nextTheme = theme === "light" ? "dark" : "light";

    setTheme(nextTheme);
    localStorage.setItem("applytrack-theme", nextTheme);
    document.documentElement.setAttribute("data-theme", nextTheme);
  }

  // Close profile dropdown when clicking outside
  useEffect(() => {
    function onClick(event) {
      if (
        boxRef.current &&
        !boxRef.current.contains(event.target)
      ) {
        setOpen(false);
      }
    }

    function onKey(event) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);

    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  function go(path) {
    setOpen(false);
    navigate(path);
  }

  function handleSignOut() {
    clearUser();
    navigate("/");
  }

  // Profile dropdown navigation
  const items = [
    {
      icon: "👤",
      label: "My profile",
      hint: "View and edit your details",
      path: "/account?tab=profile",
    },
    {
      icon: "🗂️",
      label: "My data",
      hint: "See and download what we store",
      path: "/account?tab=data",
    },
    {
      icon: "🔒",
      label: "Security",
      hint: "Change your password",
      path: "/account?tab=security",
    },
    isAdmin
      ? {
          icon: "📊",
          label: "Overview",
          hint: "Placement dashboard",
          path: "/admin",
        }
      : {
          icon: "📝",
          label: "My applications",
          hint: "Track your progress",
          path: "/my-applications",
        },
    {
      icon: "⚙️",
      label: "Settings",
      hint: "All account options",
      path: "/account",
    },
  ];

  return (
    <header className="topbar">

      {/* Left side: Page title */}
      <div className="topbar-left">
        <div>
          <div className="topbar-hello">{title}</div>

          <div className="topbar-sub">
            {today} · NIT Warangal placement tracker
          </div>
        </div>
      </div>

      {/* Right side actions */}
      <div className="topbar-actions">

        {/* Sun / Moon theme switch */}
        <button
          type="button"
          className={`theme-toggle ${
            theme === "dark" ? "active" : ""
          }`}
          onClick={toggleTheme}
          aria-label="Toggle dark and light mode"
          title={theme === "dark" ? "Light mode" : "Dark mode"}
        >
          <span className="theme-switch-icon sun-icon">☀</span>
          <span className="theme-switch-icon moon-icon">☾</span>
          <span className="theme-switch-knob"></span>
        </button>

        {/* Profile dropdown */}
        <div className="profile-wrap" ref={boxRef}>

          <button
            className="profile profile-btn"
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            aria-label="Open profile menu"
          >
            <div className="avatar">
              {user.name.charAt(0).toUpperCase()}
            </div>

            <div className="profile-text">
              <div className="profile-name">
                {user.name}
              </div>

              <div className="profile-mail">
                {user.department
                  ? `${user.department} · `
                  : ""}
                {user.role}
              </div>
            </div>

            <span className={open ? "chev chev-up" : "chev"}>
              ▾
            </span>
          </button>

          {/* Dropdown menu */}
          {open && (
            <div className="menu">

              <div className="menu-head">
                <div className="avatar big">
                  {user.name.charAt(0).toUpperCase()}
                </div>

                <div>
                  <div className="menu-name">
                    {user.name}
                  </div>

                  <div className="menu-mail">
                    {user.email}
                  </div>

                  <span className="tag">
                    {isAdmin ? "Admin" : "Student"}
                  </span>
                </div>
              </div>

              <div className="menu-list">
                {items.map((item) => (
                  <button
                    key={item.label}
                    className="menu-item"
                    onClick={() => go(item.path)}
                  >
                    <span className="menu-icon">
                      {item.icon}
                    </span>

                    <span>
                      <strong>{item.label}</strong>
                      <small>{item.hint}</small>
                    </span>
                  </button>
                ))}
              </div>

              {/* Sign out */}
              <button
                className="menu-item menu-out"
                onClick={() => {
                  setOpen(false);
                  setAskSignOut(true);
                }}
              >
                <span className="menu-icon">🚪</span>

                <span>
                  <strong>Sign out</strong>
                </span>
              </button>

            </div>
          )}
        </div>
      </div>

      {/* Sign out confirmation */}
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

    </header>
  );
}

export default Topbar;
