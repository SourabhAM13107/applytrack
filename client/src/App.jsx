import { Routes, Route } from "react-router-dom";
import SignIn from "./pages/shared/SignIn";
import About from "./pages/shared/About";
import Account from "./pages/shared/Account";
import Dashboard from "./pages/student/Dashboard";
import Drives from "./pages/student/Drives";
import MyApplications from "./pages/student/MyApplications";
import Deadlines from "./pages/student/Deadlines";
import AdminHome from "./pages/admin/AdminHome";
import PostDrive from "./pages/admin/PostDrive";
import ProtectedPage from "./components/ProtectedPage";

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
      <Route
        path="/account"
        element={
          <ProtectedPage>
            <Account />
          </ProtectedPage>
        }
      />
    </Routes>
  );
}

export default App;