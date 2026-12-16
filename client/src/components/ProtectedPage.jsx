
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

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("applytrack-theme", theme);
  }, [theme]);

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

  useEffect(() => {
    function onKey(event) {
      if (
        (event.metaKey || event.ctrlKey) &&
        event.key.toLowerCase() === "b"
      ) {
        event.preventDefault();
        change(!open);
      }

      if (event.key === "Escape" && window.innerWidth <= 800) {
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

  if (!user) return <Navigate to="/" />;

  if (role && user.role !== role) {
    return (
      <Navigate
        to={user.role === "admin" ? "/admin" : "/dashboard"}
      />
    );
  }

  return (
    <div
      className={`app-layout ${
        open ? "sidebar-expanded" : "sidebar-collapsed"
      }`}
    >
      {/* Full-width topbar */}
      <Topbar />

      {/* Sidebar below the topbar */}
      <Sidebar
        open={open}
        onToggle={() => change(!open)}
        onNavigate={closeOnMobile}
      />

      {open && window.innerWidth <= 800 && (
        <div
          className="side-backdrop"
          onClick={() => change(false)}
        />
      )}

      {/* Main workspace */}
      <div className="content">
        <main className="main">{children}</main>
      </div>

      {/* Footer is now outside content and spans the full screen */}
      <BrandFooter />
    </div>
  );
}

export default ProtectedPage;
