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
        <div
          key={app._id}
          style={{ border: "1px solid #ccc", padding: "10px", margin: "10px 0" }}
        >
          <h3>
            {app.drive.companyName} - {app.drive.role}
          </h3>
          {app.drive.packageLPA !== undefined && (
            <p>Package: {app.drive.packageLPA} LPA</p>
          )}
          <p>Applied on: {new Date(app.appliedDate).toLocaleDateString()}</p>
          <p>Last date: {new Date(app.drive.lastDate).toLocaleDateString()}</p>

          <div>
            <label>Status </label>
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

          <div>
            <label>Notes </label>
            <textarea
              value={edits[app._id].notes}
              onChange={(e) => handleChange(app._id, "notes", e.target.value)}
            />
          </div>

          <button onClick={() => handleSave(app._id)}>Save</button>
        </div>
      ))}
    </div>
  );
}

export default MyApplications;