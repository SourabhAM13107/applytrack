import { Navigate } from "react-router-dom";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";
import { getUser } from "../utils/user";

// Shows the sidebar and top bar plus a page, but only for signed-in users.
// If a role is given, only that kind of account may open the page.
function ProtectedPage({ children, role }) {
  const user = getUser();

  if (!user) {
    return <Navigate to="/" />;
  }

  // Wrong kind of account for this page: send them to their own home
  if (role && user.role !== role) {
    return <Navigate to={user.role === "admin" ? "/admin" : "/dashboard"} />;
  }

  return (
    <div className="app-layout">
      <Sidebar />
      <div className="content">
        <Topbar />
        <main className="main">{children}</main>
      </div>
    </div>
  );
}

export default ProtectedPage;