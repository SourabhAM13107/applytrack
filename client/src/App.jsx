import { Routes, Route, Navigate } from "react-router-dom";
import SignIn from "./pages/SignIn";
import Dashboard from "./pages/Dashboard";
import Drives from "./pages/Drives";
import PostDrive from "./pages/PostDrive";
import MyApplications from "./pages/MyApplications";
import Deadlines from "./pages/Deadlines";
import About from "./pages/About";
import Sidebar from "./components/Sidebar";

// Shows the sidebar plus a page, but only if someone is signed in
function ProtectedPage({ children }) {
  const user = localStorage.getItem("user");
  if (!user) {
    return <Navigate to="/" />;
  }
  return (
    <div>
      <Sidebar />
      <div style={{ padding: "10px" }}>{children}</div>
    </div>
  );
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<SignIn />} />
      <Route
        path="/dashboard"
        element={
          <ProtectedPage>
            <Dashboard />
          </ProtectedPage>
        }
      />
      <Route
        path="/drives"
        element={
          <ProtectedPage>
            <Drives />
          </ProtectedPage>
        }
      />
      <Route
        path="/my-applications"
        element={
          <ProtectedPage>
            <MyApplications />
          </ProtectedPage>
        }
      />
      <Route
        path="/post-drive"
        element={
          <ProtectedPage>
            <PostDrive />
          </ProtectedPage>
        }
      />
            <Route
        path="/deadlines"
        element={
          <ProtectedPage>
            <Deadlines />
          </ProtectedPage>
        }
      />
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