import { useState, useEffect } from "react";

const API_URL = "http://localhost:5001";

function Drives() {
  const user = JSON.parse(localStorage.getItem("user"));

  const [drives, setDrives] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // Load the drives this student is eligible for
  async function loadDrives() {
    try {
      const response = await fetch(`${API_URL}/api/drives?userId=${user._id}`);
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

  // Runs once when the page opens
  useEffect(() => {
    loadDrives();
  }, []);

  // Apply to one drive
  async function handleApply(driveId) {
    setMessage("");
    setError("");

    try {
      const response = await fetch(`${API_URL}/api/applications`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user._id, driveId }),
      });
      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "Could not apply");
        return;
      }

      setMessage("Applied successfully!");
      loadDrives(); // refresh the list so the badge updates
    } catch (err) {
      setError("Cannot reach the server. Is it running?");
    }
  }

  if (loading) return <p>Loading drives...</p>;

  return (
    <div>
      <h1>Drives for {user.department}</h1>

      {message && <p style={{ color: "green" }}>{message}</p>}
      {error && <p style={{ color: "red" }}>{error}</p>}

      {drives.length === 0 && <p>No drives available for you yet.</p>}

      {drives.map((drive) => (
        <div
          key={drive._id}
          style={{ border: "1px solid #ccc", padding: "10px", margin: "10px 0" }}
        >
          <h3>
            {drive.companyName} - {drive.role}
          </h3>
          <p>Type: {drive.driveType}</p>
          {drive.packageLPA !== undefined && <p>Package: {drive.packageLPA} LPA</p>}
          {drive.stipend !== undefined && <p>Stipend: Rs {drive.stipend}/month</p>}
          {drive.location && <p>Location: {drive.location}</p>}
          <p>Work mode: {drive.workMode}</p>
          <p>Minimum CGPA: {drive.minCGPA}</p>
          <p>Eligible: {drive.eligibleDepartments.join(", ")}</p>
          <p>Last date: {new Date(drive.lastDate).toLocaleDateString()}</p>
          {drive.description && <p>{drive.description}</p>}

          {drive.applied ? (
            <p><strong>Applied</strong></p>
          ) : (
            <button onClick={() => handleApply(drive._id)}>Apply</button>
          )}
        </div>
      ))}
    </div>
  );
}

export default Drives;