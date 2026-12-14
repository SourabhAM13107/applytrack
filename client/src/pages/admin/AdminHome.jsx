
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { request } from "../../api/api";
import { getUser } from "../../utils/user";

function AdminHome() {
  const user = getUser();

  const [overview, setOverview] = useState(null);
  const [drives, setDrives] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [activeDetail, setActiveDetail] = useState(null);

  async function loadDashboard() {
    setLoading(true);
    setError("");

    try {
      const [statsData, drivesData] = await Promise.all([
        request(`/api/drives/admin/overview?userId=${user._id}`),
        request(`/api/drives/admin/all?userId=${user._id}`),
      ]);

      setOverview(statsData);
      setDrives(drivesData);
    } catch (err) {
      setError(err.message);
    }

    setLoading(false);
  }

  useEffect(() => {
    loadDashboard();
  }, []);

  async function handleDelete(drive) {
    const ok = window.confirm(
      `Delete ${drive.companyName} - ${drive.role}? Its applications will be deleted too.`
    );

    if (!ok) return;

    setError("");
    setMessage("");

    try {
      await request(
        `/api/drives/${drive._id}?userId=${user._id}`,
        { method: "DELETE" }
      );

      setMessage("Drive deleted successfully.");
      setActiveDetail(null);
      await loadDashboard();
    } catch (err) {
      setError(err.message);
    }
  }

  function exportDrives() {
    const headers = [
      "Company",
      "Role",
      "Package (LPA)",
      "Applicants",
      "Eligible Departments",
      "Last Date",
      "Status",
    ];

    const rows = drives.map((drive) => [
      drive.companyName,
      drive.role,
      drive.packageLPA ?? "",
      drive.applicants,
      drive.eligibleDepartments.join(", "),
      new Date(drive.lastDate).toLocaleDateString(),
      new Date(drive.lastDate) >= new Date() ? "Open" : "Closed",
    ]);

    const csv = [headers, ...rows]
      .map((row) =>
        row.map((value) =>
          `"${String(value).replace(/"/g, '""')}"`
        ).join(",")
      )
      .join("\n");

    const blob = new Blob([csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");

    anchor.href = url;
    anchor.download = "applytrack-drives.csv";
    anchor.click();

    URL.revokeObjectURL(url);
  }

  if (loading && !overview) {
    return <div className="admin-loading">Loading your dashboard...</div>;
  }

  if (!overview) {
    return (
      <div className="admin-error">
        <h2>Dashboard unavailable</h2>
        <p>{error || "Unable to load dashboard data."}</p>
        <button onClick={loadDashboard}>Try again</button>
      </div>
    );
  }

  const today = new Date();

  const openDrives = drives.filter(
    (drive) => new Date(drive.lastDate) >= today
  );

  const closedDrives = drives.filter(
    (drive) => new Date(drive.lastDate) < today
  );

  const stats = [
    {
      label: "Total Students",
      value: overview.totalStudents,
      icon: "👥",
      color: "blue",
      description: "Registered student accounts",
      detail: "students",
    },
    {
      label: "Students Placed",
      value: overview.placedStudents,
      icon: "🎯",
      color: "green",
      description: "Students with recorded offers",
      detail: "placed",
    },
    {
      label: "Placement Rate",
      value: `${overview.placementRate}%`,
      icon: "📈",
      color: "orange",
      description: "Offers relative to registered students",
      detail: "departments",
    },
    {
      label: "Active Jobs",
      value: overview.activeDrives,
      icon: "🏢",
      color: "purple",
      description: "Drives with upcoming deadlines",
      detail: "active",
    },
  ];

  function showDetail(type) {
    setActiveDetail(type);
  }

  return (
    <div className="admin-dashboard">

      {/* Page heading */}
      <div className="admin-dashboard-heading">
        <div>
          <span className="admin-eyebrow">PLACEMENT MANAGEMENT</span>
          <h1>Overview</h1>
          <p>
            Welcome back, {user.name}. Here's what's happening
            across campus placements.
          </p>
        </div>

        <button
          className="admin-refresh"
          onClick={loadDashboard}
          disabled={loading}
        >
          ↻ {loading ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}

      {/* KPI cards */}
      <section className="admin-kpi-grid">
        {stats.map((stat) => (
          <button
            key={stat.label}
            className={`admin-kpi-card ${stat.color}`}
            onClick={() => showDetail(stat.detail)}
          >
            <div className="admin-kpi-top">
              <span className="admin-kpi-label">{stat.label}</span>
              <span className="admin-kpi-icon">{stat.icon}</span>
            </div>

            <div className="admin-kpi-value">{stat.value}</div>

            <div className="admin-kpi-description">
              {stat.description}
            </div>

            <span className="admin-kpi-more">
              View details →
            </span>
          </button>
        ))}
      </section>

      {/* Quick actions */}
      <section className="admin-section quick-section">
        <div className="admin-section-heading">
          <div>
            <h2>Quick Actions</h2>
            <p>Common placement management shortcuts</p>
          </div>
        </div>

        <div className="admin-quick-grid">

          <Link to="/post-drive" className="admin-quick-card">
            <span className="quick-icon purple">＋</span>
            <strong>Post a Drive</strong>
            <small>Create a new company opportunity</small>
          </Link>

          <button
            className="admin-quick-card"
            onClick={() =>
              document.getElementById("admin-drives")?.scrollIntoView({
                behavior: "smooth",
              })
            }
          >
            <span className="quick-icon blue">▤</span>
            <strong>Manage Drives</strong>
            <small>View and manage posted drives</small>
          </button>

          <button
            className="admin-quick-card"
            onClick={exportDrives}
          >
            <span className="quick-icon green">↓</span>
            <strong>Export Drive Data</strong>
            <small>Download your drive report</small>
          </button>

          <button
            className="admin-quick-card"
            onClick={loadDashboard}
          >
            <span className="quick-icon orange">↻</span>
            <strong>Refresh Overview</strong>
            <small>Fetch the latest dashboard data</small>
          </button>

        </div>
      </section>

      {/* Three information panels */}
      <section className="admin-insights-grid">

        {/* Upcoming deadlines */}
        <div className="admin-section insight-panel">
          <div className="admin-section-heading">
            <div>
              <h2>Upcoming Deadlines</h2>
              <p>Next company application deadlines</p>
            </div>
            <span className="insight-icon red">◷</span>
          </div>

          {overview.upcomingDeadlines.length === 0 ? (
            <p className="admin-empty">No upcoming deadlines.</p>
          ) : (
            <div className="admin-insight-list">
              {overview.upcomingDeadlines.map((drive) => {
                const daysLeft = Math.ceil(
                  (new Date(drive.lastDate) - today) /
                  (1000 * 60 * 60 * 24)
                );

                return (
                  <div className="admin-deadline-item" key={drive._id}>
                    <div className="admin-insight-main">
                      <strong>{drive.companyName}</strong>
                      <span>{drive.role}</span>
                      <small>
                        {new Date(drive.lastDate).toLocaleDateString()}
                      </small>
                    </div>

                    <span
                      className={
                        daysLeft <= 3
                          ? "admin-deadline-badge urgent"
                          : "admin-deadline-badge"
                      }
                    >
                      {daysLeft === 0
                        ? "Today"
                        : `${daysLeft}d left`}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Top recruiters */}
        <div className="admin-section insight-panel">
          <div className="admin-section-heading">
            <div>
              <h2>Top Recruiters</h2>
              <p>Companies ranked by recorded offers</p>
            </div>
            <span className="insight-icon green">▥</span>
          </div>

          {overview.topRecruiters.length === 0 ? (
            <p className="admin-empty">
              No offers have been recorded yet.
            </p>
          ) : (
            <div className="admin-insight-list">
              {overview.topRecruiters.map((company, index) => (
                <button
                  className="admin-recruiter-item"
                  key={company.company}
                  onClick={() =>
                    setActiveDetail({
                      type: "recruiter",
                      company,
                    })
                  }
                >
                  <span className="recruiter-rank">
                    {index + 1}
                  </span>

                  <span className="admin-insight-main">
                    <strong>{company.company}</strong>
                    <span>
                      {company.roles.join(", ")}
                    </span>
                  </span>

                  <strong className="recruiter-count">
                    {company.offers} offers
                  </strong>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Department placement progress */}
        <div className="admin-section insight-panel">
          <div className="admin-section-heading">
            <div>
              <h2>Department Progress</h2>
              <p>Offer rate by department</p>
            </div>
            <span className="insight-icon orange">◎</span>
          </div>

          {overview.departments.length === 0 ? (
            <p className="admin-empty">
              No student department data available.
            </p>
          ) : (
            <div className="admin-insight-list">
              {overview.departments.map((department) => (
                <div
                  className="admin-department-item"
                  key={department.name}
                >
                  <div className="department-top">
                    <strong>{department.name}</strong>
                    <span>{department.placementRate}%</span>
                  </div>

                  <div className="admin-progress-track">
                    <div
                      className="admin-progress-fill"
                      style={{
                        width: `${Math.min(
                          department.placementRate,
                          100
                        )}%`,
                      }}
                    />
                  </div>

                  <small>
                    {department.placed} offers / {department.students} students
                  </small>
                </div>
              ))}
            </div>
          )}
        </div>

      </section>

      {/* All drives */}
      <section className="admin-section admin-drives-section" id="admin-drives">
        <div className="admin-section-heading">
          <div>
            <h2>Manage Placement Drives</h2>
            <p>
              {drives.length} total drives · {openDrives.length} open ·{" "}
              {closedDrives.length} closed
            </p>
          </div>

          <Link to="/post-drive" className="link-pill">
            + Post a Drive
          </Link>
        </div>

        {drives.length === 0 ? (
          <div className="admin-empty-state">
            <span>🏢</span>
            <h3>No placement drives yet</h3>
            <p>Post your first company drive to get started.</p>
            <Link to="/post-drive" className="link-pill">
              Create a drive
            </Link>
          </div>
        ) : (
          <div className="admin-drive-grid">
            {drives.map((drive) => {
              const isOpen = new Date(drive.lastDate) >= today;

              return (
                <article className="admin-drive-card" key={drive._id}>
                  <div className="admin-drive-card-top">
                    <div className="admin-company-avatar">
                      {drive.companyName.charAt(0).toUpperCase()}
                    </div>

                    <span
                      className={
                        isOpen
                          ? "admin-drive-status open"
                          : "admin-drive-status closed"
                      }
                    >
                      {isOpen ? "Open" : "Closed"}
                    </span>
                  </div>

                  <h3>{drive.companyName}</h3>
                  <p className="admin-drive-role">{drive.role}</p>

                  <div className="admin-drive-details">
                    <div>
                      <span>Applicants</span>
                      <strong>{drive.applicants}</strong>
                    </div>

                    <div>
                      <span>Package</span>
                      <strong>
                        {drive.packageLPA !== undefined
                          ? `${drive.packageLPA} LPA`
                          : "Not specified"}
                      </strong>
                    </div>

                    <div>
                      <span>Last date</span>
                      <strong>
                        {new Date(drive.lastDate).toLocaleDateString()}
                      </strong>
                    </div>
                  </div>

                  <div className="admin-drive-card-footer">
                    <button
                      className="admin-view-btn"
                      onClick={() =>
                        setActiveDetail({
                          type: "drive",
                          drive,
                        })
                      }
                    >
                      View details
                    </button>

                    <button
                      className="admin-delete-btn"
                      onClick={() => handleDelete(drive)}
                    >
                      Delete
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Details dialog */}
      {activeDetail && (
        <div
          className="admin-detail-backdrop"
          onClick={() => setActiveDetail(null)}
        >
          <div
            className="admin-detail-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              className="admin-detail-close"
              onClick={() => setActiveDetail(null)}
              aria-label="Close details"
            >
              ×
            </button>

            {activeDetail === "students" && (
              <>
                <span className="admin-eyebrow">STUDENT OVERVIEW</span>
                <h2>Registered Students</h2>
                <div className="admin-detail-number">
                  {overview.totalStudents}
                </div>
                <p>Students registered across all departments.</p>
                <div className="admin-detail-list">
                  {overview.departments.map((department) => (
                    <div key={department.name}>
                      <span>{department.name}</span>
                      <strong>{department.students}</strong>
                    </div>
                  ))}
                </div>
              </>
            )}

            {activeDetail === "placed" && (
              <>
                <span className="admin-eyebrow">PLACEMENT OVERVIEW</span>
                <h2>Students with Offers</h2>
                <div className="admin-detail-number">
                  {overview.placedStudents}
                </div>
                <p>Unique students with at least one recorded offer.</p>
                <div className="admin-detail-list">
                  {overview.departments.map((department) => (
                    <div key={department.name}>
                      <span>{department.name}</span>
                      <strong>{department.placed} offers</strong>
                    </div>
                  ))}
                </div>
              </>
            )}

            {activeDetail === "departments" && (
              <>
                <span className="admin-eyebrow">PLACEMENT ANALYTICS</span>
                <h2>Department Performance</h2>
                <div className="admin-detail-list">
                  {overview.departments.map((department) => (
                    <div key={department.name}>
                      <span>
                        {department.name} · {department.placed}/
                        {department.students}
                      </span>
                      <strong>{department.placementRate}%</strong>
                    </div>
                  ))}
                </div>
              </>
            )}

            {activeDetail === "active" && (
              <>
                <span className="admin-eyebrow">DRIVE OVERVIEW</span>
                <h2>Active Placement Drives</h2>
                <div className="admin-detail-number">
                  {overview.activeDrives}
                </div>
                <p>Drives whose application deadlines have not passed.</p>
                <div className="admin-detail-list">
                  {openDrives.map((drive) => (
                    <div key={drive._id}>
                      <span>{drive.companyName} · {drive.role}</span>
                      <strong>
                        {new Date(drive.lastDate).toLocaleDateString()}
                      </strong>
                    </div>
                  ))}
                </div>
              </>
            )}

            {activeDetail?.type === "recruiter" && (
              <>
                <span className="admin-eyebrow">RECRUITER DETAILS</span>
                <h2>{activeDetail.company.company}</h2>
                <div className="admin-detail-number">
                  {activeDetail.company.offers}
                </div>
                <p>Recorded offers from this recruiter.</p>
                <h3>Roles</h3>
                <div className="admin-detail-tags">
                  {activeDetail.company.roles.map((role) => (
                    <span key={role}>{role}</span>
                  ))}
                </div>
              </>
            )}

            {activeDetail?.type === "drive" && (
              <>
                <span className="admin-eyebrow">PLACEMENT DRIVE</span>
                <h2>{activeDetail.drive.companyName}</h2>
                <p>{activeDetail.drive.role}</p>

                <div className="admin-detail-list">
                  <div>
                    <span>Applicants</span>
                    <strong>{activeDetail.drive.applicants}</strong>
                  </div>
                  <div>
                    <span>Package</span>
                    <strong>
                      {activeDetail.drive.packageLPA ?? "Not specified"}
                      {activeDetail.drive.packageLPA !== undefined ? " LPA" : ""}
                    </strong>
                  </div>
                  <div>
                    <span>Departments</span>
                    <strong>
                      {activeDetail.drive.eligibleDepartments.join(", ")}
                    </strong>
                  </div>
                  <div>
                    <span>Last date</span>
                    <strong>
                      {new Date(
                        activeDetail.drive.lastDate
                      ).toLocaleDateString()}
                    </strong>
                  </div>
                  <div>
                    <span>Location</span>
                    <strong>
                      {activeDetail.drive.location || "Not specified"}
                    </strong>
                  </div>
                  <div>
                    <span>Work mode</span>
                    <strong>
                      {activeDetail.drive.workMode || "Not specified"}
                    </strong>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}

    </div>
  );
}

export default AdminHome;
