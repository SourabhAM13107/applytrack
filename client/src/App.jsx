
import { Routes, Route } from "react-router-dom";

import SignIn from "./pages/shared/SignIn";
import About from "./pages/shared/About";
import Account from "./pages/shared/Account";

import Dashboard from "./pages/student/Dashboard";
import Drives from "./pages/student/Drives";
import MyApplications from "./pages/student/MyApplications";
import Deadlines from "./pages/student/Deadlines";

import AdminHome from "./pages/admin/AdminHome";
import AdminStudents from "./pages/admin/AdminStudents";
import AdminApplications from "./pages/admin/AdminApplications";
import Analytics from "./pages/admin/Analytics";
import PostDrive from "./pages/admin/PostDrive";

import ProtectedPage from "./components/ProtectedPage";

function App() {
  return (
    <Routes>
      {/* Public page */}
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
        path="/admin/students"
        element={
          <ProtectedPage role="admin">
            <AdminStudents />
          </ProtectedPage>
        }
      />

      <Route
        path="/admin/applications"
        element={
          <ProtectedPage role="admin">
            <AdminApplications />
          </ProtectedPage>
        }
      />

      <Route
        path="/admin/analytics"
        element={
          <ProtectedPage role="admin">
            <Analytics />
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

      {/* Pages accessible to both roles */}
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
