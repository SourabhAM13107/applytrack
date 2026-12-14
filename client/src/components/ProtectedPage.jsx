
import { useState, useEffect } from "react";
import { Navigate } from "react-router-dom";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";
import BrandFooter from "./BrandFooter";
import { getUser } from "../utils/user";

function ProtectedPage({ children, role }) {
  const user = getUser();

  const [theme, setTheme] = useState(() => {
    return localStorage.getItem("applytrack-theme") || "light";
  });

  // Apply theme to the entire application.
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("applytrack-theme", theme);
  }, [theme]);

  // Listen for theme changes made from Account Settings.
  useEffect(() => {
    function handleThemeChange(event) {
      const nextTheme = event.detail;

      if (nextTheme === "light" || nextTheme === "dark") {
        setTheme(nextTheme);
      }
    }

    window.addEventListener(
      "applytrack-theme-change",
      handleThemeChange
    );

    return () => {
      window.removeEventListener(
        "applytrack-theme-change",
        handleThemeChange
      );
    };
  }, []);

  // Sidebar state.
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

  // Keyboard shortcuts.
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
        />

        <main className="main">{children}</main>

        <BrandFooter />
      </div>
    </div>
  );
}

export default ProtectedPage;
