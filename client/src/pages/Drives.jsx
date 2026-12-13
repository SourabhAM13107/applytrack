import { useState, useEffect } from "react";

const API_URL = "http://localhost:5001";

function Drives() {
  const user = JSON.parse(localStorage.getItem("user"));

  const [drives, setDrives] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [sortBy, setSortBy] = useState("lastDate");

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

  // The drives that match the search box and the type dropdown
  const visibleDrives = drives.filter((drive) => {
    const matchesSearch =
      drive.companyName.toLowerCase().includes(search.toLowerCase()) ||
      drive.role.toLowerCase().includes(search.toLowerCase());
    const matchesType = typeFilter === "" || drive.driveType === typeFilter;
    return matchesSearch && matchesType;
  });

    // Sort the visible drives
  visibleDrives.sort((a, b) => {
    if (sortBy === "package") {
      return (b.packageLPA || 0) - (a.packageLPA || 0);
    }
    if (sortBy === "cgpa") {
      return a.minCGPA - b.minCGPA;
    }
    return new Date(a.lastDate) - new Date(b.lastDate); // soonest deadline first
  });

  return (
    <div>
      <h1>Drives for {user.department}</h1>

      {message && <p style={{ color: "green" }}>{message}</p>}
      {error && <p style={{ color: "red" }}>{error}</p>}

      <input
        type="text"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search by company or role"
      />

      <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
        <option value="">All types</option>
        <option value="Full-time">Full-time</option>
        <option value="Internship">Internship</option>
        <option value="Internship + Full-time">Internship + Full-time</option>
      </select>

      <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
        <option value="lastDate">Sort: Last date (soonest)</option>
        <option value="package">Sort: Package (highest)</option>
        <option value="cgpa">Sort: Minimum CGPA (lowest)</option>
      </select>

      {drives.length === 0 && <p>No drives available for you yet.</p>}
      {drives.length > 0 && visibleDrives.length === 0 && (
        <p>No drives match your search.</p>
      )}

            {visibleDrives.map((drive) => (
        <div key={drive._id} className="card">
          <div className="card-header">
            <div>
              <h3>{drive.companyName}</h3>
              <p className="card-sub">{drive.role}</p>
            </div>
            <span className="tag">{drive.driveType}</span>
          </div>

          <div className="details">
            {drive.packageLPA !== undefined && (
              <div><span>Package</span>{drive.packageLPA} LPA</div>
            )}
            {drive.stipend !== undefined && (
              <div><span>Stipend</span>Rs {drive.stipend}/month</div>
            )}
            {drive.location && (
              <div><span>Location</span>{drive.location}</div>
            )}
            <div><span>Work mode</span>{drive.workMode}</div>
            <div><span>Minimum CGPA</span>{drive.minCGPA}</div>
            <div><span>Eligible</span>{drive.eligibleDepartments.join(", ")}</div>
            <div><span>Last date</span>{new Date(drive.lastDate).toLocaleDateString()}</div>
          </div>

          {drive.description && <p>{drive.description}</p>}

          <div className="card-footer">
            {drive.applied ? (
              <span className="badge badge-Applied">Applied</span>
            ) : (
              <button onClick={() => handleApply(drive._id)}>Apply</button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

export default Drives;