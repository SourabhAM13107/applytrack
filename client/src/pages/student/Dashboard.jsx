
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { request } from "../../api/api";
import { getUser } from "../../utils/user";

const QUICK_ACTIONS = [
  {
    icon: "⌕",
    title: "Explore drives",
    description: "Discover eligible opportunities",
    to: "/drives",
    tone: "violet",
  },
  {
    icon: "▤",
    title: "My applications",
    description: "Track your recruitment journey",
    to: "/my-applications",
    tone: "blue",
  },
  {
    icon: "▦",
    title: "Deadlines",
    description: "Stay ahead of closing dates",
    to: "/deadlines",
    tone: "amber",
  },
  {
    icon: "♙",
    title: "My profile",
    description: "Keep your academic details updated",
    to: "/account?tab=profile",
    tone: "green",
  },
];

const STATUS_STEPS = [
  { key: "applied", label: "Applied", color: "#8B7CF6" },
  { key: "interview", label: "Interview", color: "#4F9CF9" },
  { key: "offer", label: "Offer", color: "#20A779" },
  { key: "rejected", label: "Rejected", color: "#E58A8A" },
];

function formatDate(date) {
  if (!date) return "Date unavailable";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
  });
}

function getDaysLeft(date) {
  const deadline = new Date(date);
  deadline.setHours(23, 59, 59, 999);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return Math.ceil((deadline - today) / 86400000);
}

function Dashboard() {
  const user = getUser();

  const [stats, setStats] = useState(null);
  const [applications, setApplications] = useState([]);
  const [drives, setDrives] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [calendarDate, setCalendarDate] = useState(new Date());

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      try {
        const [statsData, appsData, drivesData] = await Promise.all([
          request(`/api/applications/stats?userId=${user._id}`),
          request(`/api/applications?userId=${user._id}`),
          request(`/api/drives?userId=${user._id}`),
        ]);

        if (!active) return;

        setStats(statsData);
        setApplications(Array.isArray(appsData) ? appsData : []);
        setDrives(Array.isArray(drivesData) ? drivesData : []);
      } catch (err) {
        if (active) setError(err.message || "Unable to load dashboard.");
      } finally {
        if (active) setLoading(false);
      }
    }

    loadDashboard();

    return () => {
      active = false;
    };
  }, [user?._id]);

  const today = new Date();

  const upcomingDeadlines = useMemo(() => {
    return applications
      .filter((app) => {
        if (!app.drive?.lastDate) return false;
        return getDaysLeft(app.drive.lastDate) >= 0;
      })
      .sort(
        (a, b) =>
          new Date(a.drive.lastDate) - new Date(b.drive.lastDate)
      )
      .slice(0, 4);
  }, [applications]);

  const calendarEvents = useMemo(() => {
    return applications
      .filter((app) => app.drive?.lastDate)
      .map((app) => ({
        date: new Date(app.drive.lastDate),
        company: app.drive.companyName,
      }));
  }, [applications]);

  const calendarDays = useMemo(() => {
    const year = calendarDate.getFullYear();
    const month = calendarDate.getMonth();

    const firstDay = new Date(year, month, 1);
    const totalDays = new Date(year, month + 1, 0).getDate();

    // Monday-first calendar
    const offset = (firstDay.getDay() + 6) % 7;

    return [
      ...Array(offset).fill(null),
      ...Array.from({ length: totalDays }, (_, i) => i + 1),
    ];
  }, [calendarDate]);

  const monthLabel = calendarDate.toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });

  const hasCalendarEvent = (day) => {
    if (!day) return false;

    return calendarEvents.some(
      (event) =>
        event.date.getDate() === day &&
        event.date.getMonth() === calendarDate.getMonth() &&
        event.date.getFullYear() === calendarDate.getFullYear()
    );
  };

  const isToday = (day) =>
    day === today.getDate() &&
    calendarDate.getMonth() === today.getMonth() &&
    calendarDate.getFullYear() === today.getFullYear();

  const cards = [
    {
      label: "Applications",
      value: stats?.total ?? 0,
      icon: "▤",
      tone: "violet",
      note: "Total submitted",
    },
    {
  label: "Applied",
  value: stats?.applied ?? 0,
  icon: "▤",
  tone: "blue",
  note: "Awaiting further progress",
},
    {
      label: "Interviews",
      value: stats?.interview ?? 0,
      icon: "◷",
      tone: "amber",
      note: "Interview stage",
    },
    {
      label: "Offers",
      value: stats?.offer ?? 0,
      icon: "✓",
      tone: "green",
      note: "Offers received",
    },
  ];

  const profileComplete = Boolean(
    user?.programmeId && user?.expectedGraduationYear
  );

  const total = stats?.total || 0;

  if (loading) {
    return (
      <div className="new-dashboard-loading">
        <div className="dashboard-loader"></div>
        <p>Preparing your placement workspace...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="new-dashboard-error">
        <h2>We couldn't load your dashboard</h2>
        <p>{error}</p>
        <button onClick={() => window.location.reload()}>
          Try again
        </button>
      </div>
    );
  }

  return (
    <div className="new-dashboard">
      {/* Welcome header */}
      <section className="dashboard-welcome">
        <div>
          <div className="dashboard-eyebrow">
            YOUR CAREER WORKSPACE
          </div>

          <h1>
            Welcome back, {user?.name?.split(" ")[0] || "Student"}
            <span className="welcome-wave"> ✦</span>
          </h1>

          <p>
            Your placement journey, opportunities and progress —
            all in one place.
          </p>

          <div className="dashboard-academic-tags">
            <span>{user?.department || "Department not set"}</span>
            <span>
              {user?.programmeId || "Programme not set"}
            </span>
            <span>
              Class of {user?.expectedGraduationYear || "—"}
            </span>
          </div>
        </div>

        <Link to="/drives" className="dashboard-primary-action">
          Explore opportunities <span>↗</span>
        </Link>
      </section>

      {/* Profile reminder */}
      {!profileComplete && (
        <Link to="/account?tab=profile" className="dashboard-profile-alert">
          <span className="profile-alert-icon">!</span>
          <span>
            <strong>Complete your academic profile</strong>
            <small>
              Update your programme and graduation year to get
              accurate placement eligibility.
            </small>
          </span>
          <span className="profile-alert-arrow">→</span>
        </Link>
      )}

      {/* Placement statistics */}
      <section className="dashboard-section">
        <div className="dashboard-section-heading">
          <div>
            <span className="dashboard-eyebrow">AT A GLANCE</span>
            <h2>Your placement overview</h2>
          </div>
          <Link to="/my-applications">View all applications ↗</Link>
        </div>

        <div className="dashboard-stat-grid">
          {cards.map((card) => (
            <article
              className={`dashboard-stat-card tone-${card.tone}`}
              key={card.label}
            >
              <div className="dashboard-stat-top">
                <span>{card.label}</span>
                <span className="dashboard-stat-icon">{card.icon}</span>
              </div>

              <strong className="dashboard-stat-value">
                {card.value}
              </strong>

              <small>{card.note}</small>
            </article>
          ))}
        </div>
      </section>

      {/* Main workspace */}
      <div className="dashboard-main-grid">
        <div className="dashboard-main-column">
          {/* Application progress */}
          <section className="dashboard-panel dashboard-progress-panel">
            <div className="dashboard-panel-heading">
              <div>
                <span className="dashboard-eyebrow">YOUR JOURNEY</span>
                <h2>Application progress</h2>
              </div>
              <span className="dashboard-panel-count">
                {total} total
              </span>
            </div>

            {total === 0 ? (
              <div className="dashboard-empty-state">
                <span>✦</span>
                <h3>Your journey starts here</h3>
                <p>
                  Explore eligible drives and submit your first
                  application to start tracking your progress.
                </p>
                <Link to="/drives">Explore drives →</Link>
              </div>
            ) : (
              <div className="dashboard-progress-content">
                <div className="dashboard-progress-total">
                  <strong>{total}</strong>
                  <span>Applications submitted</span>
                </div>

                <div className="dashboard-progress-bar">
                  {STATUS_STEPS.map((step) => {
                    const value =
                      stats?.[step.key] ||
                      (step.key === "shortlisted"
                        ? stats?.shortlisted || 0
                        : 0);

                    const width = total
                      ? (value / total) * 100
                      : 0;

                    return (
                      <div
                        key={step.key}
                        style={{
                          width: `${width}%`,
                          background: step.color,
                        }}
                        title={`${step.label}: ${value}`}
                      />
                    );
                  })}
                </div>

                <div className="dashboard-progress-legend">
                  {STATUS_STEPS.map((step) => {
                    const value =
                      stats?.[step.key] ||
                      (step.key === "shortlisted"
                        ? stats?.shortlisted || 0
                        : 0);

                    return (
                      <div key={step.key}>
                        <span
                          className="dashboard-legend-dot"
                          style={{ background: step.color }}
                        />
                        <span>{step.label}</span>
                        <strong>{value}</strong>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </section>

          {/* Quick actions */}
          <section className="dashboard-section dashboard-quick-section">
            <div className="dashboard-section-heading">
              <div>
                <span className="dashboard-eyebrow">GET THINGS DONE</span>
                <h2>Quick access</h2>
              </div>
            </div>

            <div className="dashboard-quick-grid">
              {QUICK_ACTIONS.map((action) => (
                <Link
                  to={action.to}
                  className="dashboard-quick-card"
                  key={action.title}
                >
                  <span className={`dashboard-quick-icon tone-${action.tone}`}>
                    {action.icon}
                  </span>
                  <span className="dashboard-quick-copy">
                    <strong>{action.title}</strong>
                    <small>{action.description}</small>
                  </span>
                  <span className="dashboard-quick-arrow">↗</span>
                </Link>
              ))}
            </div>
          </section>

          {/* Recommended drives */}
          <section className="dashboard-panel dashboard-recommendations">
            <div className="dashboard-panel-heading">
              <div>
                <span className="dashboard-eyebrow">OPPORTUNITIES</span>
                <h2>Explore eligible drives</h2>
              </div>
              <Link to="/drives">View all ↗</Link>
            </div>

            {drives.length === 0 ? (
              <div className="dashboard-inline-empty">
                No eligible drives are available right now.
              </div>
            ) : (
              drives.slice(0, 3).map((drive) => (
                <div className="dashboard-drive-row" key={drive._id}>
                  <div className="dashboard-company-mark">
                    {drive.companyName?.charAt(0)?.toUpperCase() || "C"}
                  </div>

                  <div className="dashboard-drive-info">
                    <strong>{drive.companyName}</strong>
                    <span>{drive.role}</span>
                    <small>
                      {drive.location || "Location not specified"}
                      {drive.packageLPA
                        ? ` · ${drive.packageLPA} LPA`
                        : ""}
                    </small>
                  </div>

                  <span className="dashboard-eligible-tag">
                    Eligible
                  </span>
                </div>
              ))
            )}
          </section>
        </div>

        {/* Right column */}
        <aside className="dashboard-side-column">
          {/* Calendar */}
          <section className="dashboard-panel dashboard-calendar-panel">
            <div className="dashboard-panel-heading">
              <div>
                <span className="dashboard-eyebrow">YOUR SCHEDULE</span>
                <h2>Calendar</h2>
              </div>
            </div>

            <div className="dashboard-calendar-nav">
              <strong>{monthLabel}</strong>
              <div>
                <button
                  aria-label="Previous month"
                  onClick={() =>
                    setCalendarDate(
                      new Date(
                        calendarDate.getFullYear(),
                        calendarDate.getMonth() - 1,
                        1
                      )
                    )
                  }
                >
                  ‹
                </button>
                <button
                  aria-label="Next month"
                  onClick={() =>
                    setCalendarDate(
                      new Date(
                        calendarDate.getFullYear(),
                        calendarDate.getMonth() + 1,
                        1
                      )
                    )
                  }
                >
                  ›
                </button>
              </div>
            </div>

            <div className="dashboard-calendar-grid">
              {["M", "T", "W", "T", "F", "S", "S"].map(
                (day, index) => (
                  <span className="calendar-weekday" key={index}>
                    {day}
                  </span>
                )
              )}

              {calendarDays.map((day, index) => (
                <span
                  key={`${calendarDate.getMonth()}-${index}`}
                  className={[
                    "calendar-day",
                    !day ? "calendar-blank" : "",
                    isToday(day) ? "calendar-today" : "",
                    hasCalendarEvent(day) ? "calendar-has-event" : "",
                  ].join(" ")}
                  title={
                    hasCalendarEvent(day)
                      ? "Application deadline"
                      : undefined
                  }
                >
                  {day || ""}
                  {hasCalendarEvent(day) && (
                    <i />
                  )}
                </span>
              ))}
            </div>

            <div className="dashboard-calendar-legend">
              <span><i /> Application deadline</span>
              <span><b /> Today</span>
            </div>

            <Link to="/deadlines" className="dashboard-calendar-link">
              View all deadlines →
            </Link>
          </section>

          {/* Upcoming deadlines */}
          <section className="dashboard-panel dashboard-deadlines-panel">
            <div className="dashboard-panel-heading">
              <div>
                <span className="dashboard-eyebrow">DON'T MISS OUT</span>
                <h2>Upcoming deadlines</h2>
              </div>
              <Link to="/deadlines">All ↗</Link>
            </div>

            {upcomingDeadlines.length === 0 ? (
              <div className="dashboard-inline-empty">
                No upcoming deadlines. You're all caught up!
              </div>
            ) : (
              upcomingDeadlines.map((app) => {
                const days = getDaysLeft(app.drive.lastDate);

                return (
                  <div className="dashboard-deadline-row" key={app._id}>
                    <div className="dashboard-deadline-date">
                      <strong>{new Date(app.drive.lastDate).getDate()}</strong>
                      <span>
                        {new Date(app.drive.lastDate).toLocaleDateString(
                          "en-IN",
                          { month: "short" }
                        )}
                      </span>
                    </div>

                    <div className="dashboard-deadline-copy">
                      <strong>{app.drive.companyName}</strong>
                      <small>{app.drive.role}</small>
                      <span className={days <= 3 ? "deadline-urgent" : ""}>
                        {days === 0 ? "Closes today" : `${days} days left`}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </section>

          {/* Preparation checklist */}
          <section className="dashboard-panel dashboard-preparation">
            <span className="dashboard-eyebrow">STAY PREPARED</span>
            <h2>Placement checklist</h2>
            <p>Small steps that keep you placement-ready.</p>

            <div className="dashboard-checklist-item">
              <span className="checklist-indicator">✓</span>
              <span>Academic profile</span>
              <strong>{profileComplete ? "Done" : "Pending"}</strong>
            </div>

            <div className="dashboard-checklist-item">
              <span className="checklist-indicator pending">2</span>
              <span>Review your applications</span>
              <Link to="/my-applications">Open</Link>
            </div>

            <div className="dashboard-checklist-item">
              <span className="checklist-indicator pending">3</span>
              <span>Explore new opportunities</span>
              <Link to="/drives">Explore</Link>
            </div>
          </section>
        </aside>
      </div>

      <footer className="dashboard-footer">
        <span>ApplyTrack</span>
        <span>Built for your next opportunity.</span>
      </footer>
    </div>
  );
}

export default Dashboard;
