import { Link, useNavigate } from "react-router-dom";

function Sidebar() {
  const user = JSON.parse(localStorage.getItem("user"));
  const navigate = useNavigate();

  function handleSignOut() {
    localStorage.removeItem("user");
    navigate("/");
  }

  return (
    <div style={{ padding: "10px", borderBottom: "1px solid #ccc" }}>
      <strong>ApplyTrack</strong>
      {" | "}
      <Link to="/dashboard">Dashboard</Link>
      {" | "}
      <Link to="/drives">Drives</Link>
      {" | "}
      <Link to="/my-applications">My Applications</Link>
      {" | "}
      <Link to="/deadlines">Deadlines</Link>
      {" | "}
      <Link to="/about">About</Link>
      {" | "}
      {user.role === "admin" && (
        <>
          <Link to="/post-drive">Post Drive</Link>
          {" | "}
        </>
      )}
      <span>
        {user.name} ({user.role})
      </span>
      {" | "}
      <button onClick={handleSignOut}>Sign out</button>
    </div>
  );
}

export default Sidebar;