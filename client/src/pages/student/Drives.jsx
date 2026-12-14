
import { useState, useEffect } from "react";
import { request, sendJson } from "../../api/api";
import { getUser } from "../../utils/user";
import { DRIVE_TYPES } from "../../utils/constants";

function Drives() {
  const user = getUser();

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
      const data = await request(`/api/drives?userId=${user._id}`);
      setDrives(data);
    } catch (err) {
      setError(err.message);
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
      await sendJson("/api/applications", "POST", {
        userId: user._id,
        driveId,
      });
      setMessage("Applied successfully!");
      loadDrives(); // refresh the list so the badge updates
    } catch (err) {
      setError(err.message);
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
        {DRIVE_TYPES.map((t) => (
          <option key={t} value={t}>
            {t}
          </option>
        ))}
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

      <div className="card-grid">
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
    </div>
  );
}

export default Drives;
