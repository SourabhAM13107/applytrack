
import { useState, useEffect, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { getUser, clearUser } from "../utils/user";
import ConfirmDialog from "./ConfirmDialog";

const TITLES = {
  "/dashboard": "Dashboard",
  "/drives": "Explore Drives",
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

function Topbar({ onToggle }) {
  const user = getUser();
  const navigate = useNavigate();
  const location = useLocation();

  const isAdmin = user?.role === "admin";

  const [open, setOpen] = useState(false);
  const [askSignOut, setAskSignOut] = useState(false);

  const boxRef = useRef(null);

  const title = TITLES[location.pathname] || "ApplyTrack";

  const today = new Date().toLocaleDateString("en", {
    weekday: "long",
    day: "numeric",
    month: "short",
  });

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

  const items = [
    {
      icon: "♙",
      label: "My profile",
      hint: "View and edit your details",
      path: "/account?tab=profile",
    },
    {
      icon: "▤",
      label: "My data",
      hint: "See and download your data",
      path: "/account?tab=data",
    },
    {
      icon: "⌑",
      label: "Security",
      hint: "Manage your password",
      path: "/account?tab=security",
    },
    isAdmin
      ? {
          icon: "▦",
          label: "Overview",
          hint: "Placement dashboard",
          path: "/admin",
        }
      : {
          icon: "▣",
          label: "My applications",
          hint: "Track your progress",
          path: "/my-applications",
        },
    {
      icon: "⚙",
      label: "Settings",
      hint: "Account preferences",
      path: "/account",
    },
  ];

  return (
    <header className="topbar refined-topbar">
      <div className="topbar-left">
        <button
          type="button"
          className="topbar-menu-toggle"
          onClick={onToggle}
          aria-label="Toggle navigation"
        >
          ☰
        </button>

        <div className="topbar-heading">
          <div className="topbar-breadcrumb">
            APPLYTRACK <span>/</span> {title.toUpperCase()}
          </div>

          <div className="topbar-hello">
            {title}
          </div>

          <div className="topbar-sub">
            {today} · NIT Warangal Placement Portal
          </div>
        </div>
      </div>

      <div className="topbar-actions">
        <div className="topbar-status">
          <span className="topbar-status-dot" />
          {isAdmin ? "Admin workspace" : "Student workspace"}
        </div>

        <div className="profile-wrap" ref={boxRef}>
          <button
            type="button"
            className="profile profile-btn refined-profile-btn"
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            aria-label="Open profile menu"
          >
            <div className="avatar">
              {user?.name?.charAt(0).toUpperCase() || "U"}
            </div>

            <div className="profile-text">
              <div className="profile-name">
                {user?.name || "User"}
              </div>

              <div className="profile-mail">
                {user?.department
                  ? `${user.department} · `
                  : ""}
                {isAdmin ? "Administrator" : "Student"}
              </div>
            </div>

            <span className={open ? "chev chev-up" : "chev"}>
              ▾
            </span>
          </button>

          {open && (
            <div className="menu refined-menu">
              <div className="menu-head">
                <div className="avatar big">
                  {user?.name?.charAt(0).toUpperCase() || "U"}
                </div>

                <div>
                  <div className="menu-name">
                    {user?.name}
                  </div>

                  <div className="menu-mail">
                    {user?.email}
                  </div>

                  <span className="tag">
                    {isAdmin ? "Placement Admin" : "NITW Student"}
                  </span>
                </div>
              </div>

              <div className="menu-list">
                {items.map((item) => (
                  <button
                    type="button"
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

              <button
                type="button"
                className="menu-item menu-out"
                onClick={() => {
                  setOpen(false);
                  setAskSignOut(true);
                }}
              >
                <span className="menu-icon">↗</span>

                <span>
                  <strong>Sign out</strong>
                  <small>Sign out of your account</small>
                </span>
              </button>
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={askSignOut}
        icon="👋"
        title={`Leaving so soon, ${user?.name?.split(" ")[0] || "there"}?`}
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
