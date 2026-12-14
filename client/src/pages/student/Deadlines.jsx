
import { useState, useEffect } from "react";
import { request, sendJson } from "../../api/api";
import { getUser } from "../../utils/user";

function getDaysLeft(deadline) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const last = new Date(deadline);

  if (Number.isNaN(last.getTime())) return null;

  last.setHours(0, 0, 0, 0);

  return Math.round((last - today) / (1000 * 60 * 60 * 24));
}

function urgency(days) {
  if (days === null) return { cls: "u-over", text: "Date unavailable" };
  if (days < 0) return { cls: "u-over", text: `${Math.abs(days)}d overdue` };
  if (days === 0) return { cls: "u-hot", text: "Due today" };
  if (days <= 2) return { cls: "u-hot", text: `${days}d left` };
  if (days <= 7) return { cls: "u-soon", text: `${days}d left` };

  return { cls: "u-ok", text: `${days}d left` };
}

function windowUsed(start, end) {
  if (!start || !end) return 0;

  const startDate = new Date(start);
  const endDate = new Date(end);

  if (
    Number.isNaN(startDate.getTime()) ||
    Number.isNaN(endDate.getTime())
  ) {
    return 0;
  }

  const total = endDate - startDate;
  if (total <= 0) return 100;

  const used = ((Date.now() - startDate.getTime()) / total) * 100;

  return Math.max(0, Math.min(100, Math.round(used)));
}

function formatDate(value) {
  if (!value) return "Not specified";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Not specified";

  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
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
  const [leaving, setLeaving] = useState([]);
  const [gone, setGone] = useState([]);
  const [applyingId, setApplyingId] = useState(null);

  useEffect(() => {
    let cancelled = false;

    async function loadAll() {
      setLoading(true);
      setError("");

      try {
        const userId = user?._id;

        if (!userId) {
          throw new Error("Please sign in to view your deadlines.");
        }

        const [appsData, drivesData] = await Promise.all([
          request(`/api/applications?userId=${encodeURIComponent(userId)}`),
          request(`/api/drives?userId=${encodeURIComponent(userId)}`),
        ]);

        const apps = Array.isArray(appsData) ? appsData : [];
        const drives = Array.isArray(drivesData) ? drivesData : [];

        const fromApps = apps
          .filter((app) => app.drive && app.drive.lastDate)
          .map((app) => ({
            id: app._id,
            drive: app.drive,
            applied: true,
            status: app.status || "Applied",
            start: app.appliedDate,
          }));

        const fromDrives = drives
          .filter((drive) => !drive.applied && drive.lastDate)
          .map((drive) => ({
            id: drive._id,
            drive,
            applied: false,
            status: null,
            start: drive.createdAt,
          }));

        if (!cancelled) {
          setItems([...fromApps, ...fromDrives]);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Unable to load deadlines.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadAll();

    return () => {
      cancelled = true;
    };
  }, [user?._id]);

  async function handleApply(driveId) {
    if (applyingId !== null) return;

    setError("");
    setMessage("");
    setApplyingId(driveId);

    try {
      await sendJson("/api/applications", "POST", {
        userId: user._id,
        driveId,
      });

      setMessage("Applied successfully! Track your application in My Applications.");

      setLeaving((previous) => [...previous, driveId]);

      window.setTimeout(() => {
        setGone((previous) => [...previous, driveId]);
        setLeaving((previous) =>
          previous.filter((id) => id !== driveId)
        );
      }, 1600);
    } catch (err) {
      setError(err.message || "Unable to submit your application.");
    } finally {
      setApplyingId(null);
    }
  }

  function payText(drive) {
    if (drive.packageLPA !== undefined) {
      return `${drive.packageLPA} LPA`;
    }

    if (drive.stipend !== undefined) {
      return `₹${drive.stipend}/month`;
    }

    return "Not disclosed";
  }

  if (loading) {
    return (
      <div className="deadlines-loading">
        <div className="deadlines-spinner" />
        <p>Organising your placement deadlines...</p>
      </div>
    );
  }

  const all = items
    .filter((item) => !gone.includes(item.drive._id))
    .map((item) => ({
      ...item,
      days: getDaysLeft(item.drive.lastDate),
    }))
    .sort((a, b) => {
      if (a.days === null) return 1;
      if (b.days === null) return -1;

      return (
        new Date(a.drive.lastDate) - new Date(b.drive.lastDate)
      );
    });

  const dueToday = all.filter((item) => item.days === 0).length;

  const thisWeek = all.filter(
    (item) => item.days !== null && item.days >= 0 && item.days <= 7
  ).length;

  const notApplied = all.filter(
    (item) =>
      !item.applied &&
      !leaving.includes(item.drive._id) &&
      item.days !== null &&
      item.days >= 0
  ).length;

  const overdue = all.filter(
    (item) => item.days !== null && item.days < 0
  ).length;

  const next = all.find(
    (item) => item.days !== null && item.days >= 0
  );

  const visible = all.filter((item) => {
    const scopeOk =
      scope === "all" ||
      (scope === "applied" ? item.applied : !item.applied);

    let rangeOk = true;

    if (range === "week") {
      rangeOk = item.days !== null && item.days >= 0 && item.days <= 7;
    }

    if (range === "month") {
      rangeOk = item.days !== null && item.days >= 0 && item.days <= 30;
    }

    if (range === "overdue") {
      rangeOk = item.days !== null && item.days < 0;
    }

    return scopeOk && rangeOk;
  });

  const groups = [
    {
      title: "Overdue",
      cls: "g-over",
      rows: visible.filter((item) => item.days !== null && item.days < 0),
    },
    {
      title: "Due today",
      cls: "g-hot",
      rows: visible.filter((item) => item.days === 0),
    },
    {
      title: "This week",
      cls: "g-soon",
      rows: visible.filter(
        (item) => item.days !== null && item.days >= 1 && item.days <= 7
      ),
    },
    {
      title: "Later",
      cls: "g-ok",
      rows: visible.filter(
        (item) => item.days !== null && item.days > 7
      ),
    },
    {
      title: "Date unavailable",
      cls: "g-over",
      rows: visible.filter((item) => item.days === null),
    },
  ];

  const summary = [
    { label: "Due today", value: dueToday, cls: "s-hot" },
    { label: "Next 7 days", value: thisWeek, cls: "s-soon" },
    { label: "Not applied yet", value: notApplied, cls: "s-open" },
    { label: "Overdue", value: overdue, cls: "s-over" },
  ];

  function renderRow(item) {
    const drive = item.drive;
    const status = urgency(item.days);
    const date = new Date(drive.lastDate);
    const used = windowUsed(item.start, drive.lastDate);
    const isLeaving = leaving.includes(drive._id);
    const companyName = drive.companyName || "Company";

    return (
      <article
        key={item.id}
        className={isLeaving ? "dl-row dl-leaving" : "dl-row"}
      >
        <div className="dl-date">
          <span>
            {item.days === null
              ? "—"
              : date.toLocaleString("en", { month: "short" })}
          </span>
          <strong>
            {item.days === null ? "—" : date.getDate()}
          </strong>
        </div>

        <div className="dl-avatar">
          {companyName.charAt(0).toUpperCase()}
        </div>

        <div className="dl-main">
          <div className="dl-title">
            {companyName}
            <span> · {drive.role || "Role not specified"}</span>
          </div>

          <div className="dl-meta">
            {payText(drive)} · {drive.driveType || "Opportunity"} ·
            {" "}Min CGPA {drive.minCGPA ?? "Not specified"}
          </div>

          <div
            className="dl-progress"
            title={`${used}% of the application window used`}
          >
            <div
              className={`dl-progress-fill ${status.cls}`}
              style={{ width: `${used}%` }}
            />
          </div>
        </div>

        <div className="dl-side">
          <span className={`urg ${status.cls}`}>
            {status.text}
          </span>

          {isLeaving ? (
            <span className="badge badge-Offer">Applied ✓</span>
          ) : item.applied ? (
            <span className={`badge badge-${item.status}`}>
              {item.status}
            </span>
          ) : item.days !== null && item.days >= 0 ? (
            <button
              className="dl-apply"
              onClick={() => handleApply(drive._id)}
              disabled={applyingId !== null}
            >
              {applyingId === drive._id ? "Applying..." : "Apply"}
            </button>
          ) : (
            <span className="badge badge-Rejected">Missed</span>
          )}
        </div>
      </article>
    );
  }

  return (
    <div className="deadlines-page">
      <header className="deadlines-heading">
        <div>
          <span className="admin-eyebrow">STAY AHEAD</span>
          <h1>Placement Deadlines</h1>
          <p>
            Every important deadline, from your applications and the
            placement drives open to you.
          </p>
        </div>

        <div className="deadlines-total">
          <strong>{all.length}</strong>
          <span>Tracked deadlines</span>
        </div>
      </header>

      {message && (
        <div className="alert alert-success" role="status">
          {message}
        </div>
      )}

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      {next && (
        <section className="dl-hero">
          <div className="dl-hero-content">
            <div className="dl-hero-label">Next deadline</div>

            <div className="dl-hero-title">
              {next.drive.companyName || "Company"} ·{" "}
              {next.drive.role || "Role not specified"}
            </div>

            <div className="dl-hero-sub">
              Closes {formatDate(next.drive.lastDate)} ·{" "}
              {payText(next.drive)} ·{" "}
              {next.applied
                ? `Status: ${next.status}`
                : "You have not applied yet"}
            </div>

            {!next.applied && (
              <button
                className="dl-hero-btn"
                disabled={
                  applyingId !== null ||
                  leaving.includes(next.drive._id)
                }
                onClick={() => handleApply(next.drive._id)}
              >
                {applyingId === next.drive._id
                  ? "Applying..."
                  : leaving.includes(next.drive._id)
                    ? "Applied ✓"
                    : "Apply now →"}
              </button>
            )}
          </div>

          <div className="dl-hero-count">
            <strong>{next.days}</strong>
            <span>{next.days === 1 ? "day left" : "days left"}</span>
          </div>
        </section>
      )}

      <section className="dl-summary">
        {summary.map((stat) => (
          <div key={stat.label} className={`dl-stat ${stat.cls}`}>
            <strong>{stat.value}</strong>
            <span>{stat.label}</span>
          </div>
        ))}
      </section>

      <section className="dl-filters">
        <div className="dl-filter-block">
          <span className="dl-filter-label">Deadline</span>
          <div className="pill-group">
            {RANGES.map((item) => (
              <button
                key={item.key}
                className={range === item.key ? "pill pill-on" : "pill"}
                onClick={() => setRange(item.key)}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="dl-filter-block">
          <span className="dl-filter-label">Application status</span>
          <div className="pill-group">
            {SCOPES.map((item) => (
              <button
                key={item.key}
                className={scope === item.key ? "pill pill-on" : "pill"}
                onClick={() => setScope(item.key)}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {all.length === 0 && (
        <div className="deadlines-empty">
          <span>◇</span>
          <h3>No deadlines to track</h3>
          <p>
            Drives open to your academic profile will appear here.
            Check back when new opportunities are published.
          </p>
        </div>
      )}

      {all.length > 0 && visible.length === 0 && (
        <div className="deadlines-empty compact">
          <h3>Nothing matches these filters</h3>
          <p>Try selecting a different deadline range or application status.</p>
          <button
            onClick={() => {
              setRange("all");
              setScope("all");
            }}
          >
            Clear filters
          </button>
        </div>
      )}

      {groups.map(
        (group) =>
          group.rows.length > 0 && (
            <section key={group.title} className="dl-group">
              <div className={`dl-group-head ${group.cls}`}>
                <span className="dot" />
                {group.title}
                <em>{group.rows.length}</em>
              </div>

              {group.rows.map(renderRow)}
            </section>
          )
      )}
    </div>
  );
}

export default Deadlines;
