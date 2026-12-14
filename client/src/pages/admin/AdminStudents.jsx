
import { useEffect, useState } from "react";
import { request } from "../../api/api";
import { getUser } from "../../utils/user";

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

const STATUSES = [
  "Applied",
  "Interview",
  "Offer",
  "Rejected",
];

function formatDate(date) {
  if (!date) return "—";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function AdminStudents() {
  const user = getUser();

  // Student listing
  const [students, setStudents] = useState([]);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState("ALL");

  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);

  // Loading and errors
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refresh, setRefresh] = useState(0);

  // Selected student
  const [selectedId, setSelectedId] = useState(null);
  const [detailData, setDetailData] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");

  // Application status editor
  const [pendingStatuses, setPendingStatuses] = useState({});
  const [savingId, setSavingId] = useState(null);
  const [detailMessage, setDetailMessage] = useState("");

  // =====================================
  // LOAD STUDENTS
  // =====================================

  useEffect(() => {
    let cancelled = false;

    async function loadStudents() {
      setLoading(true);
      setError("");

      try {
        const params = new URLSearchParams({
          userId: user._id,
          search,
          department,
          page: String(page),
        });

        const result = await request(
          `/api/applications/admin/students?${params.toString()}`
        );

        if (cancelled) return;

        setStudents(result.students);
        setTotal(result.total);
        setPages(Math.max(1, result.pages || 1));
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

    loadStudents();

    return () => {
      cancelled = true;
    };
  }, [user._id, search, department, page, refresh]);

  // =====================================
  // LOAD SELECTED STUDENT APPLICATIONS
  // =====================================

  useEffect(() => {
    if (!selectedId) {
      setDetailData(null);
      return;
    }

    let cancelled = false;

    async function loadStudentDetails() {
      setDetailLoading(true);
      setDetailError("");

      try {
        const result = await request(
          `/api/applications/admin/students/${encodeURIComponent(
            selectedId
          )}/applications?userId=${encodeURIComponent(user._id)}`
        );

        if (!cancelled) {
          setDetailData(result);
        }
      } catch (err) {
        if (!cancelled) {
          setDetailError(err.message);
        }
      } finally {
        if (!cancelled) {
          setDetailLoading(false);
        }
      }
    }

    loadStudentDetails();

    return () => {
      cancelled = true;
    };
  }, [selectedId, user._id]);

  // =====================================
  // SEARCH STUDENTS
  // =====================================

  function handleSearch(event) {
    event.preventDefault();

    setPage(1);
    setSearch(searchInput.trim());
  }

  // =====================================
  // UPDATE APPLICATION STATUS
  // =====================================

  async function saveStatus(application) {
    const nextStatus =
      pendingStatuses[application._id] ?? application.status;

    if (nextStatus === application.status) return;

    setSavingId(application._id);
    setDetailError("");
    setDetailMessage("");

    try {
      await request(
        `/api/applications/admin/${application._id}/status`,
        {
          method: "PUT",
          body: JSON.stringify({
            userId: user._id,
            status: nextStatus,
          }),
        }
      );

      // Clear the pending selection for this application
      setPendingStatuses((previous) => {
        const updated = { ...previous };
        delete updated[application._id];
        return updated;
      });

      // Refresh selected student's application history
      const result = await request(
        `/api/applications/admin/students/${encodeURIComponent(
          selectedId
        )}/applications?userId=${encodeURIComponent(user._id)}`
      );

      setDetailData(result);

      // Refresh student application counts in the main table
      setRefresh((value) => value + 1);

      setDetailMessage(
        "Application status updated successfully."
      );
    } catch (err) {
      setDetailError(err.message);
    } finally {
      setSavingId(null);
    }
  }

  // =====================================
  // CLOSE STUDENT DETAILS
  // =====================================

  function closeDetails() {
    setSelectedId(null);
    setDetailData(null);
    setPendingStatuses({});
    setDetailError("");
    setDetailMessage("");
  }

  // Close detail panel with Escape
  useEffect(() => {
    if (!selectedId) return;

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        closeDetails();
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [selectedId]);

  // =====================================
  // RESET FILTERS
  // =====================================

  function clearFilters() {
    setSearchInput("");
    setSearch("");
    setDepartment("ALL");
    setPage(1);
  }

  // =====================================
  // MAIN UI
  // =====================================

  return (
    <div className="admin-students-page">

      {/* Page heading */}
      <div className="students-heading">
        <div>
          <span className="admin-eyebrow">
            PLACEMENT MANAGEMENT
          </span>

          <h1>Students</h1>

          <p>
            Search student records and manage their placement progress.
          </p>
        </div>

        <button
          className="students-refresh"
          onClick={() => setRefresh((value) => value + 1)}
          disabled={loading}
        >
          ↻ Refresh
        </button>
      </div>

      {/* Summary cards */}
      <div className="students-summary">

        <div className="students-summary-card">
          <span>Total registered students</span>
          <strong>{total}</strong>
        </div>

        <div className="students-summary-card">
          <span>Students on this page</span>
          <strong>{students.length}</strong>
        </div>

        <div className="students-summary-card">
          <span>Department filter</span>
          <strong>
            {department === "ALL" ? "All" : department}
          </strong>
        </div>

      </div>

      {/* Search and department filter */}
      <section className="students-toolbar">

        <form
          className="students-search"
          onSubmit={handleSearch}
        >
          <span>⌕</span>

          <input
            type="search"
            placeholder="Search by student name or college email..."
            value={searchInput}
            onChange={(event) =>
              setSearchInput(event.target.value)
            }
          />

          <button type="submit">
            Search
          </button>
        </form>

        <div className="students-filter">
          <label htmlFor="student-department">
            Department
          </label>

          <select
            id="student-department"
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

      </section>

      {/* Error message */}
      {error && (
        <div className="alert alert-error">
          {error}
        </div>
      )}

      {/* Students table */}
      <section className="students-table-section">

        <div className="students-table-heading">
          <div>
            <h2>Registered Students</h2>

            <p>
              Showing {students.length} of {total} matching students
            </p>
          </div>

          <span className="students-page-label">
            Page {page} of {pages}
          </span>
        </div>

        {loading ? (
          <div className="students-empty">
            Loading student records...
          </div>
        ) : students.length === 0 ? (
          <div className="students-empty">
            <span>🔍</span>

            <h3>No students found</h3>

            <p>
              Try another name, email or department.
            </p>

            <button onClick={clearFilters}>
              Clear filters
            </button>
          </div>
        ) : (
          <div className="students-table-wrap">

            <table className="students-table">

              <thead>
                <tr>
                  <th>Student</th>
                  <th>Department</th>
                  <th>Applications</th>
                  <th>Interviews</th>
                  <th>Offers</th>
                  <th>View</th>
                </tr>
              </thead>

              <tbody>
                {students.map((student) => (
                  <tr key={student._id}>

                    <td>
                      <div className="student-identity">

                        <span className="student-avatar">
                          {student.name.charAt(0).toUpperCase()}
                        </span>

                        <span>
                          <strong>{student.name}</strong>
                          <small>{student.email}</small>
                        </span>

                      </div>
                    </td>

                    <td>
                      <span className="student-department">
                        {student.department}
                      </span>
                    </td>

                    <td>
                      {student.applicationStats.totalApplications}
                    </td>

                    <td>
                      {student.applicationStats.Interview}
                    </td>

                    <td>
                      <span className="student-offer-count">
                        {student.applicationStats.Offer}
                      </span>
                    </td>

                    <td>
                      <button
                        className="student-view-button"
                        onClick={() => {
                          setSelectedId(student._id);
                          setDetailData(null);
                          setDetailError("");
                          setDetailMessage("");
                          setPendingStatuses({});
                        }}
                      >
                        View profile →
                      </button>
                    </td>

                  </tr>
                ))}
              </tbody>

            </table>

          </div>
        )}

        {/* Pagination */}
        {!loading && total > 0 && (
          <div className="students-pagination">

            <button
              disabled={page <= 1}
              onClick={() => setPage((value) => value - 1)}
            >
              ← Previous
            </button>

            <span>
              {page} / {pages}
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

      {/* =================================
          STUDENT DETAIL PANEL
          ================================= */}

      {selectedId && (
        <div
          className="student-detail-backdrop"
          onClick={closeDetails}
        >

          <section
            className="student-detail-panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="student-detail-title"
            onClick={(event) => event.stopPropagation()}
          >

            {/* Panel heading */}
            <div className="student-detail-header">

              <div>
                <span className="admin-eyebrow">
                  STUDENT RECORD
                </span>

                <h2 id="student-detail-title">
                  {detailData?.student?.name || "Student details"}
                </h2>
              </div>

              <button
                className="student-detail-close"
                onClick={closeDetails}
                aria-label="Close student details"
              >
                ×
              </button>

            </div>

            {/* Loading */}
            {detailLoading && !detailData ? (
              <div className="students-empty">
                Loading application history...
              </div>
            ) : detailError && !detailData ? (
              <div className="alert alert-error">
                {detailError}
              </div>
            ) : detailData ? (
              <>

                {/* Student information */}
                <div className="student-profile-card">

                  <div className="student-profile-avatar">
                    {detailData.student.name.charAt(0).toUpperCase()}
                  </div>

                  <div>
                    <strong>{detailData.student.name}</strong>

                    <span>{detailData.student.email}</span>

                    <span>
                      Department: {detailData.student.department}
                    </span>

                    <span>
                      Registered: {formatDate(detailData.student.createdAt)}
                    </span>
                  </div>

                </div>

                {/* Application summary */}
                <div className="student-detail-summary">

                  <div>
                    <span>Applications</span>
                    <strong>
                      {detailData.applications.length}
                    </strong>
                  </div>

                  <div>
                    <span>Offers</span>
                    <strong>
                      {detailData.applications.filter(
                        (app) => app.status === "Offer"
                      ).length}
                    </strong>
                  </div>

                  <div>
                    <span>Interviews</span>
                    <strong>
                      {detailData.applications.filter(
                        (app) => app.status === "Interview"
                      ).length}
                    </strong>
                  </div>

                </div>

                {/* Application history heading */}
                <div className="student-application-heading">

                  <h3>Application History</h3>

                  <span>
                    {detailData.applications.length} records
                  </span>

                </div>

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

                {/* Application list */}
                {detailData.applications.length === 0 ? (
                  <div className="students-empty">
                    <h3>No applications yet</h3>

                    <p>
                      This student has not applied to any drives.
                    </p>
                  </div>
                ) : (
                  <div className="student-application-list">

                    {detailData.applications.map((app) => {
                      const drive = app.drive;

                      const currentStatus =
                        pendingStatuses[app._id] ?? app.status;

                      return (
                        <article
                          className="student-application-card"
                          key={app._id}
                        >

                          {/* Company information */}
                          <div className="student-application-top">

                            <div>
                              <strong>
                                {drive?.companyName || "Drive unavailable"}
                              </strong>

                              <span>
                                {drive?.role || "Company drive details unavailable"}
                              </span>
                            </div>

                            <span
                              className={`student-status-badge ${app.status.toLowerCase()}`}
                            >
                              {app.status}
                            </span>

                          </div>

                          {/* Application details */}
                          <div className="student-application-meta">

                            <span>
                              Applied: {formatDate(app.appliedDate)}
                            </span>

                            <span>
                              Package:{" "}
                              {drive?.packageLPA !== undefined
                                ? `${drive.packageLPA} LPA`
                                : "Not specified"}
                            </span>

                            <span>
                              Deadline: {formatDate(drive?.lastDate)}
                            </span>

                          </div>

                          {/* Admin status editor */}
                          <div className="student-status-editor">

                            <label htmlFor={`status-${app._id}`}>
                              Update application status
                            </label>

                            <div>

                              <select
                                id={`status-${app._id}`}
                                value={currentStatus}
                                onChange={(event) =>
                                  setPendingStatuses((previous) => ({
                                    ...previous,
                                    [app._id]: event.target.value,
                                  }))
                                }
                              >
                                {STATUSES.map((status) => (
                                  <option
                                    key={status}
                                    value={status}
                                  >
                                    {status}
                                  </option>
                                ))}
                              </select>

                              <button
                                disabled={
                                  savingId === app._id ||
                                  currentStatus === app.status
                                }
                                onClick={() => saveStatus(app)}
                              >
                                {savingId === app._id
                                  ? "Saving..."
                                  : "Save status"}
                              </button>

                            </div>

                          </div>

                        </article>
                      );
                    })}

                  </div>
                )}

              </>
            ) : null}

          </section>

        </div>
      )}

    </div>
  );
}

export default AdminStudents;
