
import { useEffect, useState } from "react";
import { request } from "../../api/api";
import { getUser } from "../../utils/user";

const STATUSES = [
  "Applied",
  "Interview",
  "Offer",
  "Rejected",
];

const DEPARTMENTS = [
  "ALL",
  "CSE",
  "ECE",
  "EEE",
  "MECH",
  "CIVIL",
  "CHEM",
  "MME",
  "BIOTECH",
];

function formatDate(date) {
  if (!date) return "—";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function getStatusClass(status) {
  return status ? status.toLowerCase() : "applied";
}

// Safely format CSV cells and prevent spreadsheet formula injection.
function csvCell(value) {
  let safeValue = String(value ?? "");

  if (/^[=+\-@]/.test(safeValue)) {
    safeValue = `'${safeValue}`;
  }

  return `"${safeValue.replace(/"/g, '""')}"`;
}

function AdminApplications() {
  const user = getUser();

  // =====================================
  // APPLICATION LIST
  // =====================================

  const [applications, setApplications] = useState([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);

  const [statusCounts, setStatusCounts] = useState({
    Applied: 0,
    Interview: 0,
    Offer: 0,
    Rejected: 0,
  });

  // =====================================
  // SEARCH AND FILTERS
  // =====================================

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState("ALL");
  const [status, setStatus] = useState("ALL");
  const [page, setPage] = useState(1);

  // =====================================
  // LOADING AND ERRORS
  // =====================================

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refresh, setRefresh] = useState(0);

  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState("");

  // =====================================
  // APPLICATION DETAIL PANEL
  // =====================================

  const [selectedApplication, setSelectedApplication] =
    useState(null);

  const [detailStatus, setDetailStatus] = useState("Applied");
  const [saving, setSaving] = useState(false);
  const [detailError, setDetailError] = useState("");
  const [detailMessage, setDetailMessage] = useState("");

  // =====================================
  // LOAD APPLICATIONS
  // =====================================

  useEffect(() => {
    let cancelled = false;

    async function loadApplications() {
      setLoading(true);
      setError("");

      try {
        const params = new URLSearchParams({
          userId: user._id,
          search,
          department,
          status,
          page: String(page),
        });

        const result = await request(
          `/api/applications/admin/all?${params.toString()}`
        );

        if (cancelled) return;

        setApplications(result.applications || []);
        setTotal(result.total || 0);
        setPages(Math.max(1, result.pages || 1));

        setStatusCounts(
          result.statusCounts || {
            Applied: 0,
            Interview: 0,
            Offer: 0,
            Rejected: 0,
          }
        );
      } catch (err) {
        if (!cancelled) {
          setError(err.message);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadApplications();

    return () => {
      cancelled = true;
    };
  }, [
    user._id,
    search,
    department,
    status,
    page,
    refresh,
  ]);

  // =====================================
  // EXPORT ALL MATCHING APPLICATIONS
  // =====================================

  async function handleExportCSV() {
    setExporting(true);
    setExportError("");

    try {
      const params = new URLSearchParams({
        userId: user._id,
        search,
        department,
        status,
        page: "1",
      });

      // Fetch first page to determine total pages.
      const firstPage = await request(
        `/api/applications/admin/all?${params.toString()}`
      );

      const allApplications = [
        ...(firstPage.applications || []),
      ];

      const totalPages = firstPage.pages || 1;

      // Fetch every remaining page.
      for (let currentPage = 2; currentPage <= totalPages; currentPage++) {
        params.set("page", String(currentPage));

        const result = await request(
          `/api/applications/admin/all?${params.toString()}`
        );

        allApplications.push(
          ...(result.applications || [])
        );
      }

      if (allApplications.length === 0) {
        setExportError("No applications available to export.");
        return;
      }

      const headers = [
        "Student Name",
        "Student Email",
        "Department",
        "Programme ID",
        "Graduation Year",
        "Company",
        "Role",
        "Package (LPA)",
        "Drive Type",
        "Location",
        "Applied Date",
        "Application Status",
      ];

      const rows = allApplications.map((application) => {
        const student = application.user || {};
        const drive = application.drive || {};

        return [
          student.name,
          student.email,
          student.department,
          student.programmeId,
          student.expectedGraduationYear,
          drive.companyName,
          drive.role,
          drive.packageLPA,
          drive.driveType,
          drive.location,
          application.appliedDate
            ? new Date(application.appliedDate).toLocaleDateString("en-IN")
            : "",
          application.status,
        ];
      });

      const csvContent = [
        headers.map(csvCell).join(","),
        ...rows.map((row) =>
          row.map(csvCell).join(",")
        ),
      ].join("\r\n");

      // UTF-8 BOM for Excel compatibility.
      const blob = new Blob(
        ["\uFEFF", csvContent],
        { type: "text/csv;charset=utf-8;" }
      );

      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");

      anchor.href = url;
      anchor.download = `applytrack-applications-${new Date()
        .toISOString()
        .slice(0, 10)}.csv`;

      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);

      URL.revokeObjectURL(url);
    } catch (err) {
      setExportError(
        err.message || "Unable to export applications."
      );
    } finally {
      setExporting(false);
    }
  }

  // =====================================
  // SEARCH
  // =====================================

  function handleSearch(event) {
    event.preventDefault();

    setPage(1);
    setSearch(searchInput.trim());
  }

  // =====================================
  // SELECT APPLICATION
  // =====================================

  function openDetails(application) {
    setSelectedApplication(application);
    setDetailStatus(application.status);
    setDetailError("");
    setDetailMessage("");
  }

  function closeDetails() {
    setSelectedApplication(null);
    setDetailError("");
    setDetailMessage("");
  }

  // =====================================
  // UPDATE APPLICATION STATUS
  // =====================================

  async function handleStatusUpdate() {
    if (!selectedApplication) return;

    if (detailStatus === selectedApplication.status) {
      return;
    }

    setSaving(true);
    setDetailError("");
    setDetailMessage("");

    try {
      await request(
        `/api/applications/admin/${selectedApplication._id}/status`,
        {
          method: "PUT",
          body: JSON.stringify({
            userId: user._id,
            status: detailStatus,
          }),
        }
      );

      setSelectedApplication((previous) => ({
        ...previous,
        status: detailStatus,
      }));

      setDetailMessage(
        "Application status updated successfully."
      );

      setRefresh((value) => value + 1);
    } catch (err) {
      setDetailError(err.message);
    } finally {
      setSaving(false);
    }
  }

  // =====================================
  // RESET FILTERS
  // =====================================

  function clearFilters() {
    setSearchInput("");
    setSearch("");
    setDepartment("ALL");
    setStatus("ALL");
    setPage(1);
  }

  // =====================================
  // ESCAPE KEY
  // =====================================

  useEffect(() => {
    if (!selectedApplication) return;

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        closeDetails();
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [selectedApplication]);

  // =====================================
  // STATUS SUMMARY CARDS
  // =====================================

  const summaryCards = [
    {
      label: "Applied",
      value: statusCounts.Applied,
      color: "blue",
      icon: "📝",
    },
    {
      label: "Interview",
      value: statusCounts.Interview,
      color: "orange",
      icon: "🎯",
    },
    {
      label: "Offer",
      value: statusCounts.Offer,
      color: "green",
      icon: "🏆",
    },
    {
      label: "Rejected",
      value: statusCounts.Rejected,
      color: "red",
      icon: "↗",
    },
  ];

  // =====================================
  // MAIN UI
  // =====================================

  return (
    <div className="admin-applications-page">

      {/* PAGE HEADING */}
      <div className="applications-heading">

        <div>
          <span className="admin-eyebrow">
            PLACEMENT MANAGEMENT
          </span>

          <h1>Applications</h1>

          <p>
            Monitor and manage student applications across all companies.
          </p>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "10px",
            flexWrap: "wrap",
          }}
        >
          <button
            className="applications-refresh"
            onClick={handleExportCSV}
            disabled={loading || exporting || total === 0}
          >
            {exporting ? "Exporting..." : "↓ Export CSV"}
          </button>

          <button
            className="applications-refresh"
            onClick={() => setRefresh((value) => value + 1)}
            disabled={loading}
          >
            ↻ Refresh
          </button>
        </div>

      </div>

      {/* SUMMARY CARDS */}
      <section className="applications-summary">

        {summaryCards.map((card) => (
          <button
            key={card.label}
            className={`applications-stat-card ${card.color} ${
              status === card.label ? "selected" : ""
            }`}
            onClick={() => {
              setStatus(
                status === card.label ? "ALL" : card.label
              );
              setPage(1);
            }}
          >

            <div className="applications-stat-top">
              <span>{card.label}</span>
              <span className="applications-stat-icon">
                {card.icon}
              </span>
            </div>

            <strong>{card.value}</strong>

            <small>
              {status === card.label
                ? "Click to clear filter"
                : "Click to view applications"}
            </small>

          </button>
        ))}

      </section>

      {/* SEARCH AND FILTERS */}
      <section className="applications-toolbar">

        <form
          className="applications-search"
          onSubmit={handleSearch}
        >
          <span>⌕</span>

          <input
            type="search"
            placeholder="Search student, email, company or role..."
            value={searchInput}
            onChange={(event) =>
              setSearchInput(event.target.value)
            }
          />

          <button type="submit">
            Search
          </button>
        </form>

        <div className="applications-filter">
          <label htmlFor="application-department">
            Department
          </label>

          <select
            id="application-department"
            value={department}
            onChange={(event) => {
              setDepartment(event.target.value);
              setPage(1);
            }}
          >
            {DEPARTMENTS.map((item) => (
              <option key={item} value={item}>
                {item === "ALL" ? "All departments" : item}
              </option>
            ))}
          </select>
        </div>

        <div className="applications-filter">
          <label htmlFor="application-status">
            Application Status
          </label>

          <select
            id="application-status"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
          >
            <option value="ALL">All statuses</option>

            {STATUSES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>

      </section>

      {/* ERROR MESSAGES */}
      {error && (
        <div className="alert alert-error">
          {error}
        </div>
      )}

      {exportError && (
        <div className="alert alert-error">
          {exportError}
        </div>
      )}

      {/* APPLICATION TABLE */}
      <section className="applications-table-section">

        <div className="applications-table-heading">

          <div>
            <h2>All Applications</h2>

            <p>
              Showing {applications.length} of {total} matching applications
            </p>
          </div>

          <span className="applications-page-label">
            Page {page} of {pages}
          </span>

        </div>

        {loading ? (
          <div className="applications-empty">
            Loading applications...
          </div>
        ) : applications.length === 0 ? (
          <div className="applications-empty">

            <span>📂</span>

            <h3>No applications found</h3>

            <p>
              Try changing your search or filters.
            </p>

            <button onClick={clearFilters}>
              Clear filters
            </button>

          </div>
        ) : (

          <div className="applications-table-wrap">

            <table className="applications-table">

              <thead>
                <tr>
                  <th>Student</th>
                  <th>Company & Role</th>
                  <th>Department</th>
                  <th>Applied On</th>
                  <th>Status</th>
                  <th>Details</th>
                </tr>
              </thead>

              <tbody>

                {applications.map((application) => {

                  const student = application.user;
                  const drive = application.drive;

                  return (
                    <tr key={application._id}>

                      {/* Student */}
                      <td>
                        <div className="application-student">

                          <span className="application-avatar">
                            {student?.name
                              ? student.name.charAt(0).toUpperCase()
                              : "?"}
                          </span>

                          <span>
                            <strong>
                              {student?.name || "Student unavailable"}
                            </strong>

                            <small>
                              {student?.email || "—"}
                            </small>
                          </span>

                        </div>
                      </td>

                      {/* Company */}
                      <td>
                        <div className="application-company">
                          <strong>
                            {drive?.companyName || "Drive unavailable"}
                          </strong>

                          <small>
                            {drive?.role || "—"}
                          </small>
                        </div>
                      </td>

                      {/* Department */}
                      <td>
                        <span className="application-department">
                          {student?.department || "—"}
                        </span>
                      </td>

                      {/* Applied date */}
                      <td>
                        {formatDate(application.appliedDate)}
                      </td>

                      {/* Status */}
                      <td>
                        <span
                          className={`application-status ${getStatusClass(
                            application.status
                          )}`}
                        >
                          {application.status}
                        </span>
                      </td>

                      {/* Details */}
                      <td>
                        <button
                          className="application-details-button"
                          onClick={() => openDetails(application)}
                        >
                          View details →
                        </button>
                      </td>

                    </tr>
                  );
                })}

              </tbody>

            </table>

          </div>

        )}

        {/* PAGINATION */}
        {!loading && total > 0 && (
          <div className="applications-pagination">

            <button
              disabled={page <= 1}
              onClick={() => setPage((value) => value - 1)}
            >
              ← Previous
            </button>

            <span>
              Page {page} of {pages}
            </span>

            <button
              disabled={page >= pages}
              onClick={() => setPage((value) => value + 1)}
            >
              Next →
            </button>

          </div>
        )}

      </section>

      {/* =====================================
          APPLICATION DETAIL PANEL
          ===================================== */}

      {selectedApplication && (

        <div
          className="application-detail-backdrop"
          onClick={closeDetails}
        >

          <section
            className="application-detail-panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="application-detail-title"
            onClick={(event) => event.stopPropagation()}
          >

            {/* Panel heading */}
            <div className="application-detail-heading">

              <div>
                <span className="admin-eyebrow">
                  APPLICATION RECORD
                </span>

                <h2 id="application-detail-title">
                  Application Details
                </h2>
              </div>

              <button
                className="application-detail-close"
                onClick={closeDetails}
                aria-label="Close details"
              >
                ×
              </button>

            </div>

            {/* Student details */}
            <div className="application-detail-block">

              <h3>Student Information</h3>

              <div className="application-detail-identity">

                <div className="application-avatar large">
                  {selectedApplication.user?.name
                    ? selectedApplication.user.name
                        .charAt(0)
                        .toUpperCase()
                    : "?"}
                </div>

                <div>
                  <strong>
                    {selectedApplication.user?.name || "Unavailable"}
                  </strong>

                  <span>
                    {selectedApplication.user?.email || "—"}
                  </span>

                  <span>
                    Department:{" "}
                    {selectedApplication.user?.department || "—"}
                  </span>
                </div>

              </div>

            </div>

            {/* Company and drive details */}
            <div className="application-detail-block">

              <h3>Company Information</h3>

              <div className="application-detail-grid">

                <div>
                  <span>Company</span>
                  <strong>
                    {selectedApplication.drive?.companyName || "Unavailable"}
                  </strong>
                </div>

                <div>
                  <span>Role</span>
                  <strong>
                    {selectedApplication.drive?.role || "—"}
                  </strong>
                </div>

                <div>
                  <span>Package</span>
                  <strong>
                    {selectedApplication.drive?.packageLPA !== undefined
                      ? `${selectedApplication.drive.packageLPA} LPA`
                      : "Not specified"}
                  </strong>
                </div>

                <div>
                  <span>Drive type</span>
                  <strong>
                    {selectedApplication.drive?.driveType || "—"}
                  </strong>
                </div>

                <div>
                  <span>Location</span>
                  <strong>
                    {selectedApplication.drive?.location || "—"}
                  </strong>
                </div>

                <div>
                  <span>Application deadline</span>
                  <strong>
                    {formatDate(selectedApplication.drive?.lastDate)}
                  </strong>
                </div>

                <div>
                  <span>Applied on</span>
                  <strong>
                    {formatDate(selectedApplication.appliedDate)}
                  </strong>
                </div>

              </div>

            </div>

            {/* Application status */}
            <div className="application-detail-block">

              <h3>Placement Status</h3>

              <div className="application-current-status">
                <span>Current status</span>

                <span
                  className={`application-status ${getStatusClass(
                    selectedApplication.status
                  )}`}
                >
                  {selectedApplication.status}
                </span>
              </div>

              <label
                className="application-status-label"
                htmlFor="admin-application-status"
              >
                Update official application status
              </label>

              <select
                id="admin-application-status"
                value={detailStatus}
                onChange={(event) => {
                  setDetailStatus(event.target.value);
                  setDetailError("");
                  setDetailMessage("");
                }}
              >
                {STATUSES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>

              {detailError && (
                <div className="alert alert-error">
                  {detailError}
                </div>
              )}

              {detailMessage && (
                <div className="alert alert-success">
                  {detailMessage}
                </div>
              )}

              <button
                className="application-save-status"
                onClick={handleStatusUpdate}
                disabled={
                  saving ||
                  detailStatus === selectedApplication.status
                }
              >
                {saving
                  ? "Saving..."
                  : "Save application status"}
              </button>

            </div>

            {/* Student notes */}
            <div className="application-detail-block">

              <h3>Student Notes</h3>

              <div className="application-student-notes">
                {selectedApplication.notes?.trim()
                  ? selectedApplication.notes
                  : "No personal notes have been added by this student."}
              </div>

            </div>

          </section>

        </div>

      )}

    </div>
  );
}

export default AdminApplications;
