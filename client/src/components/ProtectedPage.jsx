
import { useState, useEffect } from "react";
import { Navigate } from "react-router-dom";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";
import { getUser } from "../utils/user";

// Shows the sidebar and top bar plus a page, but only for signed-in users.
function ProtectedPage({ children, role }) {
  const user = getUser();

  // Remember the selected theme across pages and sessions.
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem("applytrack-theme") || "light";
  });

  // Apply theme to the entire application.
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("applytrack-theme", theme);
  }, [theme]);

  function toggleTheme() {
    setTheme((current) =>
      current === "light" ? "dark" : "light"
    );
  }

  // true = full menu, false = slim icon bar (hidden on phones).
  const [open, setOpen] = useState(() => {
    if (window.innerWidth <= 800) return false;
    return localStorage.getItem("sidebarOpen") !== "false";
  });

  function change(next) {
    setOpen(next);
    if (window.innerWidth > 800) {
      localStorage.setItem("sidebarOpen", String(next));
    }
  }

  // Cmd + B opens or closes the menu.
  useEffect(() => {
    function onKey(e) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "b") {
        e.preventDefault();
        change(!open);
      }

      if (e.key === "Escape" && window.innerWidth <= 800) {
        change(false);
      }
    }

    window.addEventListener("keydown", onKey);

    return () => {
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // On phones, close the menu after choosing a page.
  function closeOnMobile() {
    if (window.innerWidth <= 800) {
      change(false);
    }
  }

  if (!user) {
    return <Navigate to="/" />;
  }

  if (role && user.role !== role) {
    return (
      <Navigate to={user.role === "admin" ? "/admin" : "/dashboard"} />
    );
  }

  return (
    <div className="app-layout">
      <Sidebar
        open={open}
        onToggle={() => change(!open)}
        onNavigate={closeOnMobile}
      />

      {open && (
        <div
          className="side-backdrop"
          onClick={() => change(false)}
        />
      )}

      <div className="content">
        <Topbar
          sidebarOpen={open}
          onToggle={() => change(!open)}
          theme={theme}
          onThemeToggle={toggleTheme}
        />

        <main className="main">{children}</main>
      </div>
    </div>
  );
}

export default ProtectedPage;
