import { useState, useEffect } from "react";
import { Link } from "react-router-dom";

const API_URL = "http://localhost:5001";

function AdminHome() {
  const user = JSON.parse(localStorage.getItem("user"));

  const [drives, setDrives] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function loadDrives() {
    try {
      const response = await fetch(
        `${API_URL}/api/drives/admin/all?userId=${user._id}`
      );
      const data = await response.json();
      if (!response.ok) {
        setError(data.message || "Could not load drives");
      } else {
        setDrives(data);
      }
    } catch (err) {
      setError("Cannot reach the server. Is it running?");
    }
    setLoading(false);
  }

  useEffect(() => {
    loadDrives();
  }, []);

  async function handleDelete(drive) {
    const ok = window.confirm(
      `Delete ${drive.companyName} - ${drive.role}? Its applications will be deleted too.`
    );
    if (!ok) return;

    setError("");
    setMessage("");
    try {
      const response = await fetch(
        `${API_URL}/api/drives/${drive._id}?userId=${user._id}`,
        { method: "DELETE" }
      );
      const data = await response.json();
      if (!response.ok) {
        setError(data.message || "Could not delete");
        return;
      }
      setMessage("Drive deleted");
      loadDrives();
    } catch (err) {
      setError("Cannot reach the server. Is it running?");
    }
  }

  if (loading) return <p>Loading...</p>;

  const today = new Date();
  const open = drives.filter((d) => new Date(d.lastDate) >= today).length;
  const totalApplicants = drives.reduce((sum, d) => sum + d.applicants, 0);

  const cards = [
    { label: "Drives posted", value: drives.length },
    { label: "Open now", value: open },
    { label: "Closed", value: drives.length - open },
    { label: "Total applicants", value: totalApplicants },
  ];

  return (
    <div>
      <h1>Overview</h1>
      <p>Welcome, {user.name}. Here are the drives you manage.</p>

      {message && <div className="alert alert-success">{message}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      <div className="stat-grid">
        {cards.map((c) => (
          <div key={c.label} className="stat-card">
            <div className="stat-value">{c.value}</div>
            <div className="stat-label">{c.label}</div>
          </div>
        ))}
      </div>

      <div className="admin-head">
        <h2>All drives</h2>
        <Link to="/post-drive" className="link-pill">+ Post a drive</Link>
      </div>

      {drives.length === 0 && <p>No drives yet. Post your first one.</p>}

      {drives.map((drive) => {
        const isOpen = new Date(drive.lastDate) >= today;
        return (
          <div key={drive._id} className="card">
            <div className="card-header">
              <div>
                <h3>{drive.companyName}</h3>
                <p className="card-sub">{drive.role}</p>
              </div>
              <span className={isOpen ? "badge badge-Offer" : "badge badge-Rejected"}>
                {isOpen ? "Open" : "Closed"}
              </span>
            </div>

            <div className="details">
              <div><span>Applicants</span>{drive.applicants}</div>
              <div><span>Eligible</span>{drive.eligibleDepartments.join(", ")}</div>
              <div><span>Last date</span>{new Date(drive.lastDate).toLocaleDateString()}</div>
              {drive.packageLPA !== undefined && (
                <div><span>Package</span>{drive.packageLPA} LPA</div>
              )}
            </div>

            <div className="card-footer">
              <button className="danger-btn" onClick={() => handleDelete(drive)}>
                Delete
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default AdminHome;