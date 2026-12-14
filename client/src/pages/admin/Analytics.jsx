
import { useEffect, useState } from "react";
import { request } from "../../api/api";
import { getUser } from "../../utils/user";

const STATUS_CONFIG = [
  { name: "Applied", color: "#5796f5", icon: "◷" },
  { name: "Interview", color: "#a78bfa", icon: "◎" },
  { name: "Offer", color: "#20b981", icon: "✦" },
  { name: "Rejected", color: "#f07883", icon: "×" },
];

function formatNumber(value) {
  return Number(value || 0).toLocaleString("en-IN");
}

function getDeadlineInfo(dateValue) {
  const deadline = new Date(dateValue);
  const today = new Date();

  deadline.setHours(0, 0, 0, 0);
  today.setHours(0, 0, 0, 0);

  const days = Math.ceil(
    (deadline.getTime() - today.getTime()) /
      (1000 * 60 * 60 * 24)
  );

  if (days === 0) return { label: "Due today", urgent: true };
  if (days === 1) return { label: "1 day left", urgent: true };
  if (days <= 3) return { label: `${days} days left`, urgent: true };

  return { label: `${days} days left`, urgent: false };
}

function Analytics() {
  const user = getUser();

  const [overview, setOverview] = useState(null);
  const [applicationStats, setApplicationStats] = useState(null);
  const [drives, setDrives] = useState([]);

  const [academicOptions, setAcademicOptions] = useState({
    academicUnits: [],
    degreeTypes: [],
    programmes: [],
  });

  const [academicView, setAcademicView] = useState("degrees");
  const [academicSearch, setAcademicSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const [selectedMetric, setSelectedMetric] = useState(null);

  // =====================================
  // LOAD ANALYTICS DATA
  // =====================================

  async function loadAnalytics(isRefresh = false) {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError("");

    try {
      const [
        overviewData,
        applicationsData,
        drivesData,
        academicData,
      ] = await Promise.all([
        request(`/api/drives/admin/overview?userId=${user._id}`),

        request(
          `/api/applications/admin/all?userId=${user._id}&page=1`
        ),

        request(`/api/drives/admin/all?userId=${user._id}`),

        request("/api/users/academic-options"),
      ]);

      setOverview(overviewData);
      setApplicationStats(applicationsData);

      setDrives(
        Array.isArray(drivesData) ? drivesData : []
      );

      setAcademicOptions({
        academicUnits: academicData.academicUnits || [],
        degreeTypes: academicData.degreeTypes || [],
        programmes: academicData.programmes || [],
      });

    } catch (err) {
      setError(
        err.message || "Unable to load analytics."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    loadAnalytics();
  }, []);

  // =====================================
  // MODAL ESCAPE AND SCROLL HANDLING
  // =====================================

  useEffect(() => {
    if (!selectedMetric) return;

    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";

    function handleEscape(event) {
      if (event.key === "Escape") {
        setSelectedMetric(null);
      }
    }

    window.addEventListener("keydown", handleEscape);

    return () => {
      document.body.style.overflow = previousOverflow;

      window.removeEventListener(
        "keydown",
        handleEscape
      );
    };
  }, [selectedMetric]);

  // =====================================
  // LOADING AND ERROR STATES
  // =====================================

  if (loading) {
    return (
      <div className="analytics-loading">
        <div className="analytics-loading-spinner" />
        <span>Preparing placement insights...</span>
      </div>
    );
  }

  if (!overview || !applicationStats) {
    return (
      <div className="analytics-error">
        <div className="analytics-error-icon">!</div>

        <h2>Analytics unavailable</h2>

        <p>
          {error || "We couldn't retrieve placement data."}
        </p>

        <button onClick={() => loadAnalytics()}>
          Try again
        </button>
      </div>
    );
  }

  // =====================================
  // EXTRACT BACKEND DATA
  // =====================================

  const departments = overview.departments || [];
  const recruiters = overview.topRecruiters || [];
  const deadlines = overview.upcomingDeadlines || [];

  const statusCounts =
    applicationStats.statusCounts || {};

  const academicBreakdown =
    overview.academicBreakdown || {};

  const degreeData =
    academicBreakdown.degrees || [];

  const programmeData =
    academicBreakdown.programmes || [];

  const batchData =
    academicBreakdown.batches || [];

  const academicDatasets = {
    degrees: degreeData,
    programmes: programmeData,
    batches: batchData,
  };

  const currentAcademicData =
    academicDatasets[academicView] || [];

  const totalApplications = Number(
    overview.totalApplications ??
      applicationStats.totalMatching ??
      0
  );

  const totalStudents = Number(
    overview.totalStudents || 0
  );

  const placedStudents = Number(
    overview.placedStudents || 0
  );

  const placementRate = Number(
    overview.placementRate || 0
  );

  const activeDrives = Number(
    overview.activeDrives || 0
  );

  // =====================================
  // ACADEMIC LABEL HELPERS
  // =====================================

  function getAcademicLabel(item) {
    if (academicView === "programmes") {
      const programme =
        academicOptions.programmes.find(
          (program) => program.id === item.name
        );

      return (
        programme?.name ||
        programme?.programmeName ||
        programme?.title ||
        programme?.label ||
        item.name
      );
    }

    if (academicView === "degrees") {
      const degree =
        academicOptions.degreeTypes.find(
          (degreeItem) =>
            degreeItem.value === item.name
        );

      return (
        degree?.label ||
        degree?.name ||
        item.name
      );
    }

    return item.name === "Unspecified"
      ? "Batch not specified"
      : `Class of ${item.name}`;
  }

  const filteredAcademicData = currentAcademicData.filter(
    (item) =>
      getAcademicLabel(item)
        .toLowerCase()
        .includes(academicSearch.trim().toLowerCase())
  );

  // =====================================
  // ACTIVE DRIVES
  // =====================================

  const activeDriveList = drives
    .filter(
      (drive) =>
        drive.lastDate &&
        new Date(drive.lastDate) >= new Date()
    )
    .sort(
      (a, b) =>
        new Date(a.lastDate) -
        new Date(b.lastDate)
    );

  // =====================================
  // APPLICATION STATUS STATISTICS
  // =====================================

  const statusData = STATUS_CONFIG.map((status) => ({
    ...status,

    count: Number(
      statusCounts[status.name] || 0
    ),

    percentage: totalApplications
      ? (
          (Number(statusCounts[status.name] || 0) /
            totalApplications) *
          100
        )
      : 0,
  }));

  // =====================================
  // DONUT CHART
  // =====================================

  let donutPosition = 0;

  const donutSegments = statusData.map((status) => {
    const start = donutPosition;

    donutPosition += status.percentage;

    return `${status.color} ${start}% ${donutPosition}%`;
  });

  const donutBackground = totalApplications
    ? `conic-gradient(${donutSegments.join(", ")})`
    : "conic-gradient(var(--analytics-track) 0% 100%)";

  // =====================================
  // KPI CARDS
  // =====================================

  const metrics = [
    {
      label: "Total Applications",
      value: formatNumber(totalApplications),
      description: "Recorded across all drives",
      icon: "▤",
      color: "blue",
    },
    {
      label: "Students Placed",
      value: formatNumber(placedStudents),
      description: `Out of ${formatNumber(totalStudents)} students`,
      icon: "✦",
      color: "green",
    },
    {
      label: "Placement Rate",
      value: `${placementRate}%`,
      description: "Students with at least one offer",
      icon: "↗",
      color: "violet",
    },
    {
      label: "Active Drives",
      value: formatNumber(activeDrives),
      description: "Open placement opportunities",
      icon: "⌑",
      color: "orange",
    },
  ];

  // =====================================
  // ACADEMIC VIEW CONFIGURATION
  // =====================================

  const academicTabs = [
    {
      id: "degrees",
      label: "Degree-wise",
    },
    {
      id: "programmes",
      label: "Programme-wise",
    },
    {
      id: "batches",
      label: "Batch-wise",
    },
  ];

  const academicViewDescriptions = {
    degrees:
      "Compare placement outcomes across different degree types.",

    programmes:
      "Analyse placement performance across individual academic programmes.",

    batches:
      "Compare placement outcomes across graduation cohorts.",
  };

  // =====================================
  // MAIN UI
  // =====================================

  return (
    <main className="analytics-page">

      {/* PAGE HEADER */}
      <header className="analytics-header">

        <div className="analytics-heading-content">

          <div className="analytics-breadcrumb">
            <span>PLACEMENT CELL</span>

            <span className="analytics-breadcrumb-dot">
              /
            </span>

            <span>INSIGHTS & REPORTS</span>
          </div>

          <h1>Placement Analytics</h1>

          <p>
            A comprehensive view of campus recruitment,
            student outcomes and placement performance.
          </p>

        </div>

        <button
          className="analytics-refresh"
          onClick={() => loadAnalytics(true)}
          disabled={refreshing}
        >
          <span
            className={
              refreshing ? "analytics-spin" : ""
            }
          >
            ↻
          </span>

          {refreshing ? "Refreshing" : "Refresh data"}
        </button>

      </header>

      {error && (
        <div className="analytics-inline-error">
          {error}
        </div>
      )}

      {/* =================================
          OVERVIEW METRICS
          ================================= */}

      <section className="analytics-metrics">

        {metrics.map((metric, index) => (
          <button
            type="button"
            className={`analytics-metric-card ${metric.color}`}
            key={metric.label}
            onClick={() =>
              setSelectedMetric(metric.label)
            }
            aria-label={`View details for ${metric.label}`}
          >

            <div className="analytics-metric-top">

              <span className="analytics-metric-label">
                {metric.label}
              </span>

              <span className="analytics-metric-icon">
                {metric.icon}
              </span>

            </div>

            <div className="analytics-metric-value">
              {metric.value}
            </div>

            <div className="analytics-metric-bottom">

              <span className="analytics-metric-indicator">
                {String(index + 1).padStart(2, "0")}
              </span>

              <span>{metric.description}</span>

            </div>

            <span className="analytics-card-action">
              View details <span aria-hidden="true">→</span>
            </span>

          </button>
        ))}

      </section>

      {/* =================================
          MAIN ANALYTICS
          ================================= */}

      <section className="analytics-primary-grid">

        {/* APPLICATION STATUS DONUT */}
        <article className="analytics-panel analytics-status-panel">

          <div className="analytics-panel-heading">

            <div>
              <span className="analytics-overline">
                APPLICATION OVERVIEW
              </span>

              <h2>Application Breakdown</h2>

              <p>
                Distribution by current application status
              </p>
            </div>

            <span className="analytics-panel-icon">
              ◉
            </span>

          </div>

          <div className="analytics-status-content">

            <div className="analytics-donut-area">

              <div
                className="analytics-donut"
                style={{
                  background: donutBackground,
                }}
              >

                <div className="analytics-donut-center">

                  <strong>
                    {formatNumber(totalApplications)}
                  </strong>

                  <span>Applications</span>

                </div>

              </div>

            </div>

            <div className="analytics-status-legend">

              {statusData.map((status) => (
                <div
                  className="analytics-legend-item"
                  key={status.name}
                >

                  <div className="analytics-legend-label">

                    <span
                      className="analytics-legend-dot"
                      style={{
                        background: status.color,
                      }}
                    />

                    <span>{status.name}</span>

                  </div>

                  <div className="analytics-legend-values">

                    <strong>
                      {formatNumber(status.count)}
                    </strong>

                    <span>
                      {status.percentage.toFixed(1)}%
                    </span>

                  </div>

                </div>
              ))}

              {totalApplications === 0 && (
                <p className="analytics-no-data">
                  Application statistics will appear here once
                  students apply.
                </p>
              )}

            </div>

          </div>

        </article>

        {/* PLACEMENT SNAPSHOT */}
        <article className="analytics-panel analytics-placement-panel">

          <div className="analytics-panel-heading">

            <div>
              <span className="analytics-overline">
                CAMPUS PERFORMANCE
              </span>

              <h2>Placement Snapshot</h2>

              <p>
                Overall student placement progress
              </p>
            </div>

            <span className="analytics-panel-icon green-icon">
              ✦
            </span>

          </div>

          <div className="analytics-placement-highlight">

            <div>

              <span className="analytics-placement-caption">
                Overall placement rate
              </span>

              <div className="analytics-placement-number">
                {placementRate}
                <span>%</span>
              </div>

            </div>

            <div
              className="analytics-placement-ring"
              style={{
                "--placement-rate": `${Math.min(
                  100,
                  Math.max(0, placementRate)
                )}%`,
              }}
            >

              <div className="analytics-placement-ring-inner">
                <strong>{placementRate}%</strong>
                <span>Placed</span>
              </div>

            </div>

          </div>

          <div className="analytics-placement-track">

            <div
              className="analytics-placement-fill"
              style={{
                width: `${Math.max(
                  0,
                  Math.min(placementRate, 100)
                )}%`,
              }}
            />

          </div>

          <div className="analytics-placement-footer">

            <div>
              <strong>
                {formatNumber(placedStudents)}
              </strong>

              <span>Placed students</span>
            </div>

            <div>
              <strong>
                {formatNumber(
                  Math.max(
                    0,
                    totalStudents - placedStudents
                  )
                )}
              </strong>

              <span>Not yet placed</span>
            </div>

          </div>

          <div className="analytics-placement-note">
            Based on students with at least one recorded offer.
          </div>

        </article>

      </section>

      {/* =================================
          DEPARTMENT PERFORMANCE
          ================================= */}

      <section className="analytics-panel analytics-department-panel">

        <div className="analytics-panel-heading">

          <div>
            <span className="analytics-overline">
              ACADEMIC PERFORMANCE
            </span>

            <h2>Department-wise Placements</h2>

            <p>
              Compare placement outcomes across NIT Warangal departments
            </p>
          </div>

          <span className="analytics-panel-icon">
            ▥
          </span>

        </div>

        {departments.length === 0 ? (
          <div className="analytics-empty">
            No department data is available yet.
          </div>
        ) : (

          <div className="analytics-department-table">

            <div className="analytics-department-table-head">
              <span>DEPARTMENT</span>
              <span>STUDENTS PLACED</span>
              <span>PLACEMENT PROGRESS</span>
              <span>PLACEMENT RATE</span>
            </div>

            {departments.map((department, index) => {
              const rate = Math.max(
                0,
                Math.min(
                  Number(department.placementRate || 0),
                  100
                )
              );

              return (
                <div
                  className="analytics-department-row"
                  key={department.name}
                >

                  <div className="analytics-department-name">

                    <span className="analytics-department-rank">
                      {String(index + 1).padStart(2, "0")}
                    </span>

                    <strong>{department.name}</strong>

                  </div>

                  <div className="analytics-department-count">

                    <strong>
                      {formatNumber(department.placed)}
                    </strong>

                    <span>
                      {" / "}
                      {formatNumber(department.students)}
                    </span>

                  </div>

                  <div className="analytics-department-bar">

                    <div className="analytics-mini-track">

                      <div
                        className="analytics-mini-fill"
                        style={{
                          width: `${rate}%`,
                        }}
                      />

                    </div>

                  </div>

                  <div className="analytics-department-rate">
                    {rate.toFixed(1)}%
                  </div>

                </div>
              );
            })}

          </div>
        )}

      </section>

      {/* =================================
          NEW: ACADEMIC PERFORMANCE
          ================================= */}

      <section className="analytics-panel analytics-academic-panel">

        <div className="analytics-panel-heading">

          <div>
            <span className="analytics-overline">
              ACADEMIC INTELLIGENCE
            </span>

            <h2>Academic Performance</h2>

            <p>
              Analyse placement outcomes by degree, programme
              and graduation cohort.
            </p>
          </div>

          <span className="analytics-panel-icon">
            ◈
          </span>

        </div>

        {/* Academic tabs */}
        <div className="analytics-academic-toolbar">

          <div className="analytics-academic-tabs">

            {academicTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={
                  academicView === tab.id
                    ? "active"
                    : ""
                }
                onClick={() => {
                  setAcademicView(tab.id);
                  setAcademicSearch("");
                }}
              >
                {tab.label}
              </button>
            ))}

          </div>

          <input
            type="search"
            className="analytics-academic-search"
            placeholder={
              academicView === "degrees"
                ? "Search degree..."
                : academicView === "programmes"
                  ? "Search programme..."
                  : "Search graduation batch..."
            }
            value={academicSearch}
            onChange={(event) =>
              setAcademicSearch(event.target.value)
            }
          />

        </div>

        <p className="analytics-academic-description">
          {academicViewDescriptions[academicView]}
        </p>

        {/* Academic KPI summary */}
        <div className="analytics-academic-summary">

          <div>
            <span>Students in view</span>

            <strong>
              {formatNumber(
                currentAcademicData.reduce(
                  (sum, item) => sum + Number(item.students || 0),
                  0
                )
              )}
            </strong>
          </div>

          <div>
            <span>Applications</span>

            <strong>
              {formatNumber(
                currentAcademicData.reduce(
                  (sum, item) =>
                    sum + Number(item.applications || 0),
                  0
                )
              )}
            </strong>
          </div>

          <div>
            <span>Placed students</span>

            <strong>
              {formatNumber(
                currentAcademicData.reduce(
                  (sum, item) =>
                    sum + Number(item.placedStudents || 0),
                  0
                )
              )}
            </strong>
          </div>

          <div>
            <span>Offers</span>

            <strong>
              {formatNumber(
                currentAcademicData.reduce(
                  (sum, item) => sum + Number(item.offers || 0),
                  0
                )
              )}
            </strong>
          </div>

        </div>

        {/* Academic data table */}
        {filteredAcademicData.length === 0 ? (

          <div className="analytics-empty">
            {currentAcademicData.length === 0
              ? "No academic breakdown is available yet."
              : "No matching academic records found."}
          </div>

        ) : (

          <div className="analytics-academic-table-wrap">

            <table className="analytics-academic-table">

              <thead>
                <tr>
                  <th>
                    {academicView === "degrees"
                      ? "DEGREE"
                      : academicView === "programmes"
                        ? "PROGRAMME"
                        : "GRADUATION BATCH"}
                  </th>

                  <th>STUDENTS</th>
                  <th>APPLICATIONS</th>
                  <th>OFFERS</th>
                  <th>PLACED</th>
                  <th>PLACEMENT RATE</th>
                </tr>
              </thead>

              <tbody>

                {filteredAcademicData.map((item) => {
                  const rate = Math.max(
                    0,
                    Math.min(
                      Number(item.placementRate || 0),
                      100
                    )
                  );

                  return (
                    <tr key={item.name}>

                      <td>
                        <strong>
                          {getAcademicLabel(item)}
                        </strong>
                      </td>

                      <td>
                        {formatNumber(item.students)}
                      </td>

                      <td>
                        {formatNumber(item.applications)}
                      </td>

                      <td>
                        <span className="analytics-academic-offers">
                          {formatNumber(item.offers)}
                        </span>
                      </td>

                      <td>
                        <strong>
                          {formatNumber(item.placedStudents)}
                        </strong>
                      </td>

                      <td>

                        <div className="analytics-academic-rate">

                          <div className="analytics-mini-track">

                            <div
                              className="analytics-academic-rate-fill"
                              style={{
                                width: `${rate}%`,
                              }}
                            />

                          </div>

                          <strong>
                            {rate.toFixed(1)}%
                          </strong>

                        </div>

                      </td>

                    </tr>
                  );
                })}

              </tbody>

            </table>

          </div>

        )}

        <div className="analytics-academic-footer">
          <span>
            {filteredAcademicData.length} categories displayed
          </span>

          <span>
            Unique placed students are counted once per category.
          </span>
        </div>

      </section>

      {/* =================================
          RECRUITERS AND DEADLINES
          ================================= */}

      <section className="analytics-secondary-grid">

        {/* TOP RECRUITERS */}
        <article className="analytics-panel analytics-recruiters-panel">

          <div className="analytics-panel-heading">

            <div>
              <span className="analytics-overline">
                HIRING PARTNERS
              </span>

              <h2>Top Recruiters</h2>

              <p>
                Leading companies by recorded offers
              </p>
            </div>

            <span className="analytics-panel-icon">
              ♛
            </span>

          </div>

          {recruiters.length === 0 ? (

            <div className="analytics-empty">
              No recorded offers yet. Recruiter rankings will appear here.
            </div>

          ) : (

            <div className="analytics-recruiter-list">

              {recruiters.map((company, index) => {
                const maxOffers = Math.max(
                  1,
                  ...recruiters.map((item) =>
                    Number(item.offers || 0)
                  )
                );

                const percentage =
                  (Number(company.offers || 0) / maxOffers) *
                  100;

                return (
                  <div
                    className="analytics-recruiter-item"
                    key={company.company}
                  >

                    <span
                      className={`analytics-recruiter-rank rank-${index + 1}`}
                    >
                      {String(index + 1).padStart(2, "0")}
                    </span>

                    <div className="analytics-recruiter-details">

                      <div className="analytics-recruiter-name">

                        <strong>{company.company}</strong>

                        <span>
                          {formatNumber(company.offers)} offers
                        </span>

                      </div>

                      <div className="analytics-mini-track">

                        <div
                          className="analytics-recruiter-fill"
                          style={{
                            width: `${percentage}%`,
                          }}
                        />

                      </div>

                      <small>
                        {(company.roles || []).join(" · ")}
                      </small>

                    </div>

                  </div>
                );
              })}

            </div>

          )}

        </article>

        {/* UPCOMING DEADLINES */}
        <article className="analytics-panel analytics-deadlines-panel">

          <div className="analytics-panel-heading">

            <div>
              <span className="analytics-overline">
                ACTION REQUIRED
              </span>

              <h2>Upcoming Deadlines</h2>

              <p>
                Keep track of approaching drive closing dates
              </p>
            </div>

            <span className="analytics-panel-icon deadline-icon">
              ◷
            </span>

          </div>

          {deadlines.length === 0 ? (

            <div className="analytics-empty">
              No upcoming placement deadlines.
            </div>

          ) : (

            <div className="analytics-deadline-list">

              {deadlines.map((drive) => {
                const deadline = getDeadlineInfo(
                  drive.lastDate
                );

                return (
                  <div
                    className="analytics-deadline-item"
                    key={drive._id}
                  >

                    <div className="analytics-deadline-datebox">

                      <strong>
                        {new Date(drive.lastDate).toLocaleDateString(
                          "en-IN",
                          { day: "2-digit" }
                        )}
                      </strong>

                      <span>
                        {new Date(drive.lastDate)
                          .toLocaleDateString("en-IN", {
                            month: "short",
                          })
                          .toUpperCase()}
                      </span>

                    </div>

                    <div className="analytics-deadline-details">

                      <strong>{drive.companyName}</strong>

                      <span>{drive.role}</span>

                    </div>

                    <span
                      className={`analytics-deadline-badge ${
                        deadline.urgent ? "urgent" : ""
                      }`}
                    >
                      {deadline.label}
                    </span>

                  </div>
                );
              })}

            </div>

          )}

        </article>

      </section>

      {/* =================================
          KPI DETAIL MODAL
          ================================= */}

      {selectedMetric && (

        <div
          className="analytics-modal-backdrop"
          onClick={() => setSelectedMetric(null)}
        >

          <section
            className="analytics-detail-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="analytics-modal-title"
            onClick={(event) => event.stopPropagation()}
          >

            <div className="analytics-modal-header">

              <div>
                <span className="analytics-overline">
                  PLACEMENT INSIGHTS
                </span>

                <h2 id="analytics-modal-title">
                  {selectedMetric}
                </h2>

                <p>
                  Detailed breakdown from your ApplyTrack placement data.
                </p>
              </div>

              <button
                type="button"
                className="analytics-modal-close"
                onClick={() => setSelectedMetric(null)}
                aria-label="Close details"
              >
                ×
              </button>

            </div>

            {/* TOTAL APPLICATIONS */}
            {selectedMetric === "Total Applications" && (

              <div className="analytics-modal-section">

                <div className="analytics-detail-total">

                  <span>Total recorded applications</span>

                  <strong>
                    {formatNumber(totalApplications)}
                  </strong>

                </div>

                <h3>Status breakdown</h3>

                {statusData.map((status) => (

                  <div
                    className="analytics-detail-row"
                    key={status.name}
                  >

                    <div className="analytics-detail-row-top">

                      <span>
                        <i
                          style={{
                            background: status.color,
                          }}
                        />

                        {status.name}
                      </span>

                      <strong>
                        {formatNumber(status.count)} ·{" "}
                        {status.percentage.toFixed(1)}%
                      </strong>

                    </div>

                    <div className="analytics-mini-track">

                      <div
                        className="analytics-detail-bar"
                        style={{
                          width: `${status.percentage}%`,
                          background: status.color,
                        }}
                      />

                    </div>

                  </div>

                ))}

              </div>

            )}

            {/* STUDENTS PLACED */}
            {selectedMetric === "Students Placed" && (

              <div className="analytics-modal-section">

                <div className="analytics-detail-summary">

                  <div>
                    <span>Students placed</span>

                    <strong>
                      {formatNumber(placedStudents)}
                    </strong>
                  </div>

                  <div>
                    <span>Students not yet placed</span>

                    <strong>
                      {formatNumber(
                        Math.max(
                          0,
                          totalStudents - placedStudents
                        )
                      )}
                    </strong>
                  </div>

                  <div>
                    <span>Total students</span>

                    <strong>
                      {formatNumber(totalStudents)}
                    </strong>
                  </div>

                </div>

                <h3>Department-wise placement</h3>

                {departments.length === 0 ? (

                  <div className="analytics-empty">
                    No department data available.
                  </div>

                ) : (

                  departments.map((department) => (

                    <div
                      className="analytics-detail-row"
                      key={department.name}
                    >

                      <div className="analytics-detail-row-top">

                        <span>{department.name}</span>

                        <strong>
                          {formatNumber(department.placed)} /{" "}
                          {formatNumber(department.students)}
                        </strong>

                      </div>

                      <div className="analytics-mini-track">

                        <div
                          className="analytics-detail-bar"
                          style={{
                            width: `${Math.min(
                              100,
                              Math.max(
                                0,
                                department.placementRate || 0
                              )
                            )}%`,
                          }}
                        />

                      </div>

                    </div>

                  ))

                )}

              </div>

            )}

            {/* PLACEMENT RATE */}
            {selectedMetric === "Placement Rate" && (

              <div className="analytics-modal-section">

                <div className="analytics-detail-total">

                  <span>Overall campus placement rate</span>

                  <strong>{placementRate}%</strong>

                </div>

                <h3>Department placement rates</h3>

                {departments.length === 0 ? (

                  <div className="analytics-empty">
                    No department data available.
                  </div>

                ) : (

                  [...departments]
                    .sort(
                      (a, b) =>
                        Number(b.placementRate || 0) -
                        Number(a.placementRate || 0)
                    )
                    .map((department) => (

                      <div
                        className="analytics-detail-row"
                        key={department.name}
                      >

                        <div className="analytics-detail-row-top">

                          <span>{department.name}</span>

                          <strong>
                            {department.placementRate}%
                          </strong>

                        </div>

                        <div className="analytics-mini-track">

                          <div
                            className="analytics-detail-bar"
                            style={{
                              width: `${Math.min(
                                100,
                                Math.max(
                                  0,
                                  department.placementRate || 0
                                )
                              )}%`,
                            }}
                          />

                        </div>

                      </div>

                    ))

                )}

              </div>

            )}

            {/* ACTIVE DRIVES */}
            {selectedMetric === "Active Drives" && (

              <div className="analytics-modal-section">

                <div className="analytics-detail-total">

                  <span>
                    Currently active placement drives
                  </span>

                  <strong>
                    {formatNumber(activeDrives)}
                  </strong>

                </div>

                <h3>All active placement drives</h3>

                {activeDriveList.length === 0 ? (

                  <div className="analytics-empty">
                    No active placement drives currently available.
                  </div>

                ) : (

                  activeDriveList.map((drive) => {
                    const deadline = getDeadlineInfo(
                      drive.lastDate
                    );

                    return (
                      <div
                        className="analytics-modal-drive"
                        key={drive._id}
                      >

                        <div>

                          <strong>{drive.companyName}</strong>

                          <span>{drive.role}</span>

                          <small>
                            Deadline:{" "}
                            {new Date(
                              drive.lastDate
                            ).toLocaleDateString("en-IN")}
                          </small>

                          <small>
                            Applicants:{" "}
                            {formatNumber(drive.applicants)}
                          </small>

                        </div>

                        <span
                          className={`analytics-deadline-badge ${
                            deadline.urgent ? "urgent" : ""
                          }`}
                        >
                          {deadline.label}
                        </span>

                      </div>
                    );
                  })

                )}

                <p className="analytics-modal-footnote">
                  Showing all drives whose application deadlines
                  have not passed.
                </p>

              </div>

            )}

          </section>

        </div>

      )}

      {/* =================================
          FOOTER
          ================================= */}

      <footer className="analytics-footer">

        <span className="analytics-footer-dot" />

        <span>
          Placement data is retrieved live from your ApplyTrack database.
        </span>

      </footer>

    </main>
  );
}

export default Analytics;
