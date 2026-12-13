import { Routes, Route, Navigate } from "react-router-dom";
import SignIn from "./pages/SignIn";
import Dashboard from "./pages/Dashboard";
import Drives from "./pages/Drives";
import PostDrive from "./pages/PostDrive";
import MyApplications from "./pages/MyApplications";
import Deadlines from "./pages/Deadlines";
import About from "./pages/About";
import AdminHome from "./pages/AdminHome";
import Sidebar from "./components/Sidebar";
import Topbar from "./components/Topbar";

// Shows the sidebar and top bar plus a page, but only for signed-in users.
// If a role is given, only that kind of account may open the page.
function ProtectedPage({ children, role }) {
  const stored = localStorage.getItem("user");
  if (!stored) {
    return <Navigate to="/" />;
  }
  const user = JSON.parse(stored);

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

function App() {
  return (
    <Routes>
      <Route path="/" element={<SignIn />} />

      {/* Student pages */}
      <Route
        path="/dashboard"
        element={
          <ProtectedPage role="student">
            <Dashboard />
          </ProtectedPage>
        }
      />
      <Route
        path="/drives"
        element={
          <ProtectedPage role="student">
            <Drives />
          </ProtectedPage>
        }
      />
      <Route
        path="/my-applications"
        element={
          <ProtectedPage role="student">
            <MyApplications />
          </ProtectedPage>
        }
      />
      <Route
        path="/deadlines"
        element={
          <ProtectedPage role="student">
            <Deadlines />
          </ProtectedPage>
        }
      />

      {/* Admin pages */}
      <Route
        path="/admin"
        element={
          <ProtectedPage role="admin">
            <AdminHome />
          </ProtectedPage>
        }
      />
      <Route
        path="/post-drive"
        element={
          <ProtectedPage role="admin">
            <PostDrive />
          </ProtectedPage>
        }
      />

      {/* Both roles */}
      <Route
        path="/about"
        element={
          <ProtectedPage>
            <About />
          </ProtectedPage>
        }
      />
    </Routes>
  );
}

export default App;