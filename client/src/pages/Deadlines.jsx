import { useState, useEffect } from "react";

const API_URL = "http://localhost:5001";

// Whole days from today until the deadline (negative if it has passed)
function getDaysLeft(deadline) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const last = new Date(deadline);
  last.setHours(0, 0, 0, 0);

  return Math.round((last - today) / (1000 * 60 * 60 * 24));
}

function Deadlines() {
  const user = JSON.parse(localStorage.getItem("user"));

  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadApplications() {
      try {
        const response = await fetch(
          `${API_URL}/api/applications?userId=${user._id}`
        );
        const data = await response.json();

        if (!response.ok) {
          setError(data.message || "Could not load deadlines");
        } else {
          setApplications(data);
        }
      } catch (err) {
        setError("Cannot reach the server. Is it running?");
      }
      setLoading(false);
    }

    loadApplications();
  }, []);

  if (loading) return <p>Loading deadlines...</p>;
  if (error) return <p style={{ color: "red" }}>{error}</p>;

  // Only applications whose drive has a last date, soonest first
  const withDeadline = applications
    .filter((app) => app.drive.lastDate)
    .sort((a, b) => new Date(a.drive.lastDate) - new Date(b.drive.lastDate));

  const upcoming = withDeadline.filter((app) => getDaysLeft(app.drive.lastDate) > 0);
  const dueToday = withDeadline.filter((app) => getDaysLeft(app.drive.lastDate) === 0);
  const overdue = withDeadline.filter((app) => getDaysLeft(app.drive.lastDate) < 0);

  // Draws one row for one application
  function renderRow(app) {
    const days = getDaysLeft(app.drive.lastDate);
    let text = `${days} days left`;
    if (days === 1) text = "1 day left";
    if (days === 0) text = "Due today";
    if (days < 0) text = `${Math.abs(days)} days overdue`;

    return (
      <p key={app._id}>
        {app.drive.companyName} - {app.drive.role} |{" "}
        {new Date(app.drive.lastDate).toLocaleDateString()} | {text} | Status:{" "}
        {app.status}
      </p>
    );
  }

  return (
    <div>
      <h1>Deadlines</h1>

      {withDeadline.length === 0 && (
        <p>No deadlines yet. Apply to a drive and it will show up here.</p>
      )}

      <h2>Upcoming ({upcoming.length})</h2>
      {upcoming.length === 0 && <p>Nothing upcoming.</p>}
      {upcoming.map(renderRow)}

      <h2>Due today ({dueToday.length})</h2>
      {dueToday.length === 0 && <p>Nothing due today.</p>}
      {dueToday.map(renderRow)}

      <h2>Overdue ({overdue.length})</h2>
      {overdue.length === 0 && <p>Nothing overdue.</p>}
      {overdue.map(renderRow)}
    </div>
  );
}

export default Deadlines;