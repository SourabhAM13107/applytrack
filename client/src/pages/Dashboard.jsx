import { useState, useEffect } from "react";

const API_URL = "http://localhost:5001";

// Colour for each status bar
const COLORS = {
  Applied: "#3b82f6",
  Interview: "#f59e0b",
  Offer: "#22c55e",
  Rejected: "#ef4444",
};

function Dashboard() {
  const user = JSON.parse(localStorage.getItem("user"));

  const [stats, setStats] = useState(null);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadData() {
      try {
        const statsResponse = await fetch(
          `${API_URL}/api/applications/stats?userId=${user._id}`
        );
        const statsData = await statsResponse.json();

        const appsResponse = await fetch(
          `${API_URL}/api/applications?userId=${user._id}`
        );
        const appsData = await appsResponse.json();

        if (!statsResponse.ok || !appsResponse.ok) {
          setError("Could not load dashboard data");
        } else {
          setStats(statsData);
          setApplications(appsData);
        }
      } catch (err) {
        setError("Cannot reach the server. Is it running?");
      }
      setLoading(false);
    }

    loadData();
  }, []);

  if (loading) return <p>Loading dashboard...</p>;
  if (error) return <p style={{ color: "red" }}>{error}</p>;

  // Next 3 deadlines that have not passed yet
  const today = new Date();
  const upcoming = applications
    .filter((app) => new Date(app.drive.lastDate) >= today)
    .sort((a, b) => new Date(a.drive.lastDate) - new Date(b.drive.lastDate))
    .slice(0, 3);

  const cards = [
    { label: "Total", value: stats.total },
    { label: "Applied", value: stats.applied },
    { label: "Interview", value: stats.interview },
    { label: "Offer", value: stats.offer },
    { label: "Rejected", value: stats.rejected },
  ];

  const bars = [
    { label: "Applied", value: stats.applied },
    { label: "Interview", value: stats.interview },
    { label: "Offer", value: stats.offer },
    { label: "Rejected", value: stats.rejected },
  ];

  return (
    <div>
      <h1>Dashboard</h1>
      <p>Welcome, {user.name}</p>

      {/* Count cards */}
      <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
        {cards.map((card) => (
          <div
            key={card.label}
            style={{
              border: "1px solid #ccc",
              padding: "15px",
              minWidth: "100px",
              textAlign: "center",
            }}
          >
            <h2 style={{ margin: 0 }}>{card.value}</h2>
            <p style={{ margin: 0 }}>{card.label}</p>
          </div>
        ))}
      </div>

      {/* Status bars */}
      <h2>Status overview</h2>
      {stats.total === 0 && <p>No applications yet. Go to Drives and apply.</p>}
      {stats.total > 0 &&
        bars.map((bar) => (
          <div key={bar.label} style={{ margin: "8px 0" }}>
            <span>
              {bar.label} ({bar.value})
            </span>
            <div style={{ background: "#eee", width: "300px", height: "16px" }}>
              <div
                style={{
                  background: COLORS[bar.label],
                  width: `${(bar.value / stats.total) * 100}%`,
                  height: "16px",
                }}
              ></div>
            </div>
          </div>
        ))}

      {/* Upcoming deadlines */}
      <h2>Upcoming deadlines</h2>
      {upcoming.length === 0 && <p>No upcoming deadlines.</p>}
      {upcoming.map((app) => {
        const daysLeft = Math.ceil(
          (new Date(app.drive.lastDate) - today) / (1000 * 60 * 60 * 24)
        );
        return (
          <p key={app._id}>
            {app.drive.companyName} - {app.drive.role}:{" "}
            {new Date(app.drive.lastDate).toLocaleDateString()} ({daysLeft} days
            left)
          </p>
        );
      })}
    </div>
  );
}

export default Dashboard;