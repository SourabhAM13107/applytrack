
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

function BellIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="21"
      height="21"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
      <path d="M10 21h4" />
    </svg>
  );
}

function Topbar() {
  const user = getUser();
  const navigate = useNavigate();
  const location = useLocation();

  const isAdmin = user?.role === "admin";

  const [profileOpen, setProfileOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [askSignOut, setAskSignOut] = useState(false);

  const profileRef = useRef(null);
  const notificationRef = useRef(null);

  const title = TITLES[location.pathname] || "ApplyTrack";

  const today = new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "short",
  });

  useEffect(() => {
    function handleOutsideClick(event) {
      if (
        profileRef.current &&
        !profileRef.current.contains(event.target)
      ) {
        setProfileOpen(false);
      }

      if (
        notificationRef.current &&
        !notificationRef.current.contains(event.target)
      ) {
        setNotificationsOpen(false);
      }
    }

    function handleEscape(event) {
      if (event.key === "Escape") {
        setProfileOpen(false);
        setNotificationsOpen(false);
      }
    }

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  function go(path) {
    setProfileOpen(false);
    setNotificationsOpen(false);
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

      {/* LEFT BRAND SECTION */}
      <div className="topbar-brand-section">
        <div className="topbar-brand wordmark">
          <span className="wm-apply">Apply</span>
          <span className="wm-track">Track</span>
          <span className="wm-dot" />
        </div>
      </div>

      {/* RIGHT CONTENT SECTION */}
      <div className="topbar-content-section">

        {/* PAGE INFORMATION */}
        <div className="topbar-left">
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

        {/* NOTIFICATIONS AND PROFILE */}
        <div className="topbar-actions">

          {/* NOTIFICATION BELL */}
          <div
            className="notification-wrap"
            ref={notificationRef}
          >
            <button
              type="button"
              className={`notification-trigger ${
                notificationsOpen ? "active" : ""
              }`}
              onClick={() => {
                setNotificationsOpen((value) => !value);
                setProfileOpen(false);
              }}
              aria-label="Open notifications"
              aria-expanded={notificationsOpen}
              title="Notifications"
            >
              <BellIcon />
            </button>

            {notificationsOpen && (
              <div className="notification-panel">
                <div className="notification-panel-header">
                  <div>
                    <strong>Notifications</strong>
                    <span>
                      Placement updates and announcements
                    </span>
                  </div>

                  <BellIcon />
                </div>

                <div className="notification-empty">
                  <span className="notification-empty-icon">
                    <BellIcon />
                  </span>

                  <strong>You're all caught up!</strong>

                  <span>
                    New placement drives and important updates
                    will appear here.
                  </span>
                </div>

                <button
                  type="button"
                  className="notification-footer"
                  onClick={() =>
                    go(isAdmin ? "/admin" : "/drives")
                  }
                >
                  {isAdmin
                    ? "Go to admin overview"
                    : "Explore placement opportunities"}
                  <span>→</span>
                </button>
              </div>
            )}
          </div>

          {/* PROFILE DROPDOWN */}
          <div className="profile-wrap" ref={profileRef}>
            <button
              type="button"
              className="profile profile-btn refined-profile-btn"
              onClick={() => {
                setProfileOpen((value) => !value);
                setNotificationsOpen(false);
              }}
              aria-expanded={profileOpen}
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

              <span className={profileOpen ? "chev chev-up" : "chev"}>
                ▾
              </span>
            </button>

            {profileOpen && (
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
                      {isAdmin
                        ? "Placement Admin"
                        : "NITW Student"}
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
                    setProfileOpen(false);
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
      </div>

      {/* SIGN-OUT CONFIRMATION */}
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
    </header>
  );
}

export default Topbar;
