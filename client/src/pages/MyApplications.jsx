import { useState, useEffect } from "react";

const API_URL = "http://localhost:5001";
const STATUSES = ["Applied", "Interview", "Offer", "Rejected"];

function MyApplications() {
  const user = JSON.parse(localStorage.getItem("user"));

  const [applications, setApplications] = useState([]);
  const [edits, setEdits] = useState({}); // { applicationId: { status, notes } }
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // Load this student's applications
  async function loadApplications() {
    try {
      const response = await fetch(
        `${API_URL}/api/applications?userId=${user._id}`
      );
      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "Could not load applications");
        setLoading(false);
        return;
      }

      setApplications(data);

      // Start each row's edit values from what is saved
      const startingEdits = {};
      data.forEach((app) => {
        startingEdits[app._id] = { status: app.status, notes: app.notes || "" };
      });
      setEdits(startingEdits);
    } catch (err) {
      setError("Cannot reach the server. Is it running?");
    }
    setLoading(false);
  }

  useEffect(() => {
    loadApplications();
  }, []);

  // Update one field (status or notes) of one row
  function handleChange(appId, field, value) {
    setEdits({
      ...edits,
      [appId]: { ...edits[appId], [field]: value },
    });
  }

  // Save one row to the server
  async function handleSave(appId) {
    setMessage("");
    setError("");

    try {
      const response = await fetch(`${API_URL}/api/applications/${appId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: user._id,
          status: edits[appId].status,
          notes: edits[appId].notes,
        }),
      });
      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "Could not save");
        return;
      }

      setMessage("Saved!");
      loadApplications();
    } catch (err) {
      setError("Cannot reach the server. Is it running?");
    }
  }

  if (loading) return <p>Loading applications...</p>;

  return (
    <div>
      <h1>My Applications</h1>

      {message && <p style={{ color: "green" }}>{message}</p>}
      {error && <p style={{ color: "red" }}>{error}</p>}

      {applications.length === 0 && (
        <p>You have not applied to any drives yet. Go to Drives and apply.</p>
      )}

            {applications.map((app) => (
        <div key={app._id} className="card">
          <div className="card-header">
            <div>
              <h3>{app.drive.companyName}</h3>
              <p className="card-sub">{app.drive.role}</p>
            </div>
            <span className={`badge badge-${app.status}`}>{app.status}</span>
          </div>

          <div className="details">
            {app.drive.packageLPA !== undefined && (
              <div><span>Package</span>{app.drive.packageLPA} LPA</div>
            )}
            <div><span>Applied on</span>{new Date(app.appliedDate).toLocaleDateString()}</div>
            <div><span>Last date</span>{new Date(app.drive.lastDate).toLocaleDateString()}</div>
          </div>

          <div className="edit-row">
            <label>Status</label>
            <select
              value={edits[app._id].status}
              onChange={(e) => handleChange(app._id, "status", e.target.value)}
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div className="edit-row">
            <label>Notes</label>
            <textarea
              value={edits[app._id].notes}
              onChange={(e) => handleChange(app._id, "notes", e.target.value)}
            />
          </div>

          <div className="card-footer">
            <button onClick={() => handleSave(app._id)}>Save</button>
          </div>
        </div>
      ))}
    </div>
  );
}

export default MyApplications;