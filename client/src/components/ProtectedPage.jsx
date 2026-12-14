import { useState, useEffect } from "react";
import { Navigate } from "react-router-dom";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";
import { getUser } from "../utils/user";

// Shows the sidebar and top bar plus a page, but only for signed-in users.
// If a role is given, only that kind of account may open the page.
function ProtectedPage({ children, role }) {
  const user = getUser();

  // true = full menu, false = slim icon bar (hidden on phones). Remembered.
  const [open, setOpen] = useState(() => {
    if (window.innerWidth <= 800) return false;
    return localStorage.getItem("sidebarOpen") !== "false";
  });

  function change(next) {
    setOpen(next);
    if (window.innerWidth > 800) localStorage.setItem("sidebarOpen", String(next));
  }

  // Cmd + B (Ctrl + B on Windows) opens or closes the menu, Esc closes it on phones
  useEffect(() => {
    function onKey(e) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "b") {
        e.preventDefault();
        change(!open);
      }
      if (e.key === "Escape" && window.innerWidth <= 800) change(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  // On phones, close the menu after choosing a page
  function closeOnMobile() {
    if (window.innerWidth <= 800) change(false);
  }

  if (!user) {
    return <Navigate to="/" />;
  }
  if (role && user.role !== role) {
    return <Navigate to={user.role === "admin" ? "/admin" : "/dashboard"} />;
  }

  return (
    <div className="app-layout">
      <Sidebar open={open} onToggle={() => change(!open)} onNavigate={closeOnMobile} />
      {open && <div className="side-backdrop" onClick={() => change(false)}></div>}
      <div className="content">
        <Topbar sidebarOpen={open} onToggle={() => change(!open)} />
        <main className="main">{children}</main>
      </div>
    </div>
  );
}

export default ProtectedPage;