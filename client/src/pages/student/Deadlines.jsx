import { useState, useEffect } from "react";
import { request, sendJson } from "../../api/api";
import { getUser } from "../../utils/user";

const AVATAR_COLORS = ["#7c3aed", "#0d9488", "#db2777", "#d97706", "#2563eb", "#16a34a"];

function colorFor(name) {
  let sum = 0;
  for (const ch of name) sum += ch.charCodeAt(0);
  return AVATAR_COLORS[sum % AVATAR_COLORS.length];
}

// Whole days from today until the deadline (negative if it has passed)
function getDaysLeft(deadline) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const last = new Date(deadline);
  last.setHours(0, 0, 0, 0);
  return Math.round((last - today) / (1000 * 60 * 60 * 24));
}

// Text and colour class for how urgent a deadline is
function urgency(days) {
  if (days < 0) return { cls: "u-over", text: `${Math.abs(days)}d overdue` };
  if (days === 0) return { cls: "u-hot", text: "Due today" };
  if (days <= 2) return { cls: "u-hot", text: `${days}d left` };
  if (days <= 7) return { cls: "u-soon", text: `${days}d left` };
  return { cls: "u-ok", text: `${days}d left` };
}

// How much of the application window has already passed (0 to 100)
function windowUsed(start, end) {
  const total = new Date(end) - new Date(start);
  if (total <= 0) return 100;
  const used = ((new Date() - new Date(start)) / total) * 100;
  return Math.max(0, Math.min(100, Math.round(used)));
}

const RANGES = [
  { key: "all", label: "All" },
  { key: "week", label: "Next 7 days" },
  { key: "month", label: "Next 30 days" },
  { key: "overdue", label: "Overdue" },
];

const SCOPES = [
  { key: "all", label: "Everything" },
  { key: "applied", label: "Applied" },
  { key: "open", label: "Not applied" },
];

function Deadlines() {
  const user = getUser();

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [range, setRange] = useState("all");
  const [scope, setScope] = useState("all");
  const [leaving, setLeaving] = useState([]); // drive ids showing "Applied" and fading out
  const [gone, setGone] = useState([]); // drive ids already removed from the view

  // Combine my applications with the eligible drives I have not applied to
  async function loadAll() {
    try {
      const apps = await request(`/api/applications?userId=${user._id}`);
      const drives = await request(`/api/drives?userId=${user._id}`);

      const fromApps = apps
        .filter((a) => a.drive && a.drive.lastDate)
        .map((a) => ({
          id: a._id,
          drive: a.drive,
          applied: true,
          status: a.status,
          start: a.appliedDate,
        }));

      const fromDrives = drives
        .filter((d) => !d.applied && d.lastDate)
        .map((d) => ({
          id: d._id,
          drive: d,
          applied: false,
          status: null,
          start: d.createdAt,
        }));

      setItems([...fromApps, ...fromDrives]);
    } catch (err) {
      setError(err.message);
    }
    setLoading(false);
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function handleApply(driveId) {
    setError("");
    setMessage("");
    try {
      // 1. Save to the database (shows up in My Applications and the Dashboard)
      await sendJson("/api/applications", "POST", { userId: user._id, driveId });
      setMessage("Applied! You can track it in My Applications.");

      // 2. Show "Applied" on the row and start the fade-out
      setLeaving((prev) => [...prev, driveId]);

      // 3. After the animation, remove the row from this page
      setTimeout(() => {
        setGone((prev) => [...prev, driveId]);
        setLeaving((prev) => prev.filter((id) => id !== driveId));
      }, 1600);
    } catch (err) {
      setError(err.message);
    }
  }

  if (loading) return <p>Loading deadlines...</p>;

  // Add the number of days to every item, hide removed rows, sort by date
  const all = items
    .filter((it) => !gone.includes(it.drive._id))
    .map((it) => ({ ...it, days: getDaysLeft(it.drive.lastDate) }))
    .sort((a, b) => new Date(a.drive.lastDate) - new Date(b.drive.lastDate));

  // Summary numbers (always based on everything still shown)
  const dueToday = all.filter((i) => i.days === 0).length;
  const thisWeek = all.filter((i) => i.days >= 0 && i.days <= 7).length;
  const notApplied = all.filter(
    (i) => !i.applied && !leaving.includes(i.drive._id) && i.days >= 0
  ).length;
  const overdue = all.filter((i) => i.days < 0).length;

  // The nearest deadline that has not passed
  const next = all.find((i) => i.days >= 0);

  // Apply the two filters
  const visible = all.filter((i) => {
    const scopeOk =
      scope === "all" || (scope === "applied" ? i.applied : !i.applied);
    let rangeOk = true;
    if (range === "week") rangeOk = i.days >= 0 && i.days <= 7;
    if (range === "month") rangeOk = i.days >= 0 && i.days <= 30;
    if (range === "overdue") rangeOk = i.days < 0;
    return scopeOk && rangeOk;
  });

  const groups = [
    { title: "Overdue", cls: "g-over", rows: visible.filter((i) => i.days < 0) },
    { title: "Due today", cls: "g-hot", rows: visible.filter((i) => i.days === 0) },
    { title: "This week", cls: "g-soon", rows: visible.filter((i) => i.days >= 1 && i.days <= 7) },
    { title: "Later", cls: "g-ok", rows: visible.filter((i) => i.days > 7) },
  ];

  const summary = [
    { label: "Due today", value: dueToday, cls: "s-hot" },
    { label: "Next 7 days", value: thisWeek, cls: "s-soon" },
    { label: "Not applied yet", value: notApplied, cls: "s-open" },
    { label: "Overdue", value: overdue, cls: "s-over" },
  ];

  function payText(drive) {
    if (drive.packageLPA !== undefined) return `${drive.packageLPA} LPA`;
    if (drive.stipend !== undefined) return `Rs ${drive.stipend}/mo`;
    return "Not disclosed";
  }

  function renderRow(it) {
    const d = it.drive;
    const u = urgency(it.days);
    const date = new Date(d.lastDate);
    const used = windowUsed(it.start, d.lastDate);
    const isLeaving = leaving.includes(d._id);

    return (
      <div key={it.id} className={isLeaving ? "dl-row dl-leaving" : "dl-row"}>
        <div className="dl-date">
          <span>{date.toLocaleString("en", { month: "short" })}</span>
          <strong>{date.getDate()}</strong>
        </div>

        <div className="dl-avatar" style={{ background: colorFor(d.companyName) }}>
          {d.companyName.charAt(0).toUpperCase()}
        </div>

        <div className="dl-main">
          <div className="dl-title">
            {d.companyName} <span>· {d.role}</span>
          </div>
          <div className="dl-meta">
            {payText(d)} · {d.driveType} · Min CGPA {d.minCGPA}
          </div>
          <div className="dl-progress" title={`${used}% of the application window used`}>
            <div className={`dl-progress-fill ${u.cls}`} style={{ width: `${used}%` }}></div>
          </div>
        </div>

        <div className="dl-side">
          <span className={`urg ${u.cls}`}>{u.text}</span>
          {isLeaving ? (
            <span className="badge badge-Offer">Applied ✓</span>
          ) : it.applied ? (
            <span className={`badge badge-${it.status}`}>{it.status}</span>
          ) : it.days >= 0 ? (
            <button className="dl-apply" onClick={() => handleApply(d._id)}>
              Apply
            </button>
          ) : (
            <span className="badge badge-Rejected">Missed</span>
          )}
        </div>
      </div>
    );
  }

  return (
    <div>
      <h1>Deadlines</h1>
      <p>Every deadline that matters, from your applications and the drives open to you.</p>

      {message && <div className="alert alert-success">{message}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      {/* Next deadline hero */}
      {next && (
        <div className="dl-hero">
          <div>
            <div className="dl-hero-label">Next deadline</div>
            <div className="dl-hero-title">
              {next.drive.companyName} · {next.drive.role}
            </div>
            <div className="dl-hero-sub">
              Closes {new Date(next.drive.lastDate).toLocaleDateString()} ·{" "}
              {payText(next.drive)} ·{" "}
              {next.applied ? `Status: ${next.status}` : "You have not applied yet"}
            </div>
            {!next.applied && (
              <button
                className="dl-hero-btn"
                disabled={leaving.includes(next.drive._id)}
                onClick={() => handleApply(next.drive._id)}
              >
                {leaving.includes(next.drive._id) ? "Applied ✓" : "Apply now"}
              </button>
            )}
          </div>
          <div className="dl-hero-count">
            <strong>{next.days}</strong>
            <span>{next.days === 1 ? "day left" : "days left"}</span>
          </div>
        </div>
      )}

      {/* Summary numbers */}
      <div className="dl-summary">
        {summary.map((s) => (
          <div key={s.label} className={`dl-stat ${s.cls}`}>
            <strong>{s.value}</strong>
            <span>{s.label}</span>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="dl-filters">
        <div className="pill-group">
          {RANGES.map((r) => (
            <button
              key={r.key}
              className={range === r.key ? "pill pill-on" : "pill"}
              onClick={() => setRange(r.key)}
            >
              {r.label}
            </button>
          ))}
        </div>
        <div className="pill-group">
          {SCOPES.map((s) => (
            <button
              key={s.key}
              className={scope === s.key ? "pill pill-on" : "pill"}
              onClick={() => setScope(s.key)}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {all.length === 0 && (
        <p>No deadlines left. Drives open to your department will appear here.</p>
      )}
      {all.length > 0 && visible.length === 0 && <p>Nothing matches these filters.</p>}

      {/* Timeline groups */}
      {groups.map(
        (g) =>
          g.rows.length > 0 && (
            <div key={g.title} className="dl-group">
              <div className={`dl-group-head ${g.cls}`}>
                <span className="dot"></span>
                {g.title} <em>{g.rows.length}</em>
              </div>
              {g.rows.map(renderRow)}
            </div>
          )
      )}
    </div>
  );
}

export default Deadlines;