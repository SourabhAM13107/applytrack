
import { useState, useEffect } from "react";
import { request, sendJson } from "../../api/api";
import { getUser } from "../../utils/user";
import { STATUSES } from "../../utils/constants";

function MyApplications() {
  const user = getUser();

  const [applications, setApplications] = useState([]);
  const [edits, setEdits] = useState({}); // { applicationId: { status, notes } }
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // Load this student's applications
  async function loadApplications() {
    try {
      const data = await request(`/api/applications?userId=${user._id}`);
      setApplications(data);

      // Start each row's edit values from what is saved
      const startingEdits = {};
      data.forEach((app) => {
        startingEdits[app._id] = { status: app.status, notes: app.notes || "" };
      });
      setEdits(startingEdits);
    } catch (err) {
      setError(err.message);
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
      await sendJson(`/api/applications/${appId}`, "PUT", {
        userId: user._id,
        status: edits[appId].status,
        notes: edits[appId].notes,
      });
      setMessage("Saved!");
      loadApplications();
    } catch (err) {
      setError(err.message);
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

      <div className="card-grid">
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
    </div>
  );
}

export default MyApplications;
