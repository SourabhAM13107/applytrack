import { useEffect, useState } from "react";
import { request } from "../../api/api";
import { getUser } from "../../utils/user";

const FALLBACK_DEPARTMENTS = [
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

const CURRENT_YEAR = new Date().getFullYear();

const GRADUATION_YEARS = Array.from(
  { length: 16 },
  (_, index) => CURRENT_YEAR - 5 + index
);

function formatDate(date) {
  if (!date) return "—";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function getProgrammeName(programme) {
  if (!programme) return "Profile incomplete";

  return (
    programme.name ||
    programme.programmeName ||
    programme.title ||
    programme.label ||
    (typeof programme.programme === "string"
      ? programme.programme
      : programme.programme?.name) ||
    programme.id ||
    "Unknown programme"
  );
}

function getDegreeName(degreeTypes, degreeValue) {
  if (!degreeValue) return "—";

  const degree = degreeTypes?.find(
    (item) => item.value === degreeValue
  );

  return (
    degree?.label ||
    degree?.name ||
    degreeValue
  );
}

function AdminStudents() {
  const user = getUser();

  // =====================================
  // ACADEMIC CATALOGUE
  // =====================================

  const [academicOptions, setAcademicOptions] = useState({
    academicUnits: [],
    degreeTypes: [],
    programmes: [],
  });

  const [catalogueError, setCatalogueError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadAcademicOptions() {
      try {
        const result = await request(
          "/api/users/academic-options"
        );

        if (!cancelled) {
          setAcademicOptions({
            academicUnits: result.academicUnits || [],
            degreeTypes: result.degreeTypes || [],
            programmes: result.programmes || [],
          });
        }
      } catch (err) {
        if (!cancelled) {
          setCatalogueError(err.message);
        }
      }
    }

    loadAcademicOptions();

    return () => {
      cancelled = true;
    };
  }, []);

  const departments =
    academicOptions.academicUnits.length > 0
      ? academicOptions.academicUnits
      : FALLBACK_DEPARTMENTS.map((code) => ({
          code,
          name: code,
        }));

  // =====================================
  // STUDENT LISTING
  // =====================================

  const [students, setStudents] = useState([]);

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");

  const [department, setDepartment] = useState("ALL");
  const [degreeType, setDegreeType] = useState("ALL");
  const [programmeId, setProgrammeId] = useState("ALL");
  const [graduationYear, setGraduationYear] = useState("ALL");

  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);

  // =====================================
  // LOADING AND ERRORS
  // =====================================

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refresh, setRefresh] = useState(0);

  // =====================================
  // SELECTED STUDENT
  // =====================================

  const [selectedId, setSelectedId] = useState(null);
  const [detailData, setDetailData] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");

  // =====================================
  // APPLICATION STATUS EDITOR
  // =====================================

  const [pendingStatuses, setPendingStatuses] = useState({});
  const [savingId, setSavingId] = useState(null);
  const [detailMessage, setDetailMessage] = useState("");

  // =====================================
  // FILTERED PROGRAMMES
  // =====================================

  const filteredProgrammes =
    degreeType === "ALL"
      ? academicOptions.programmes
      : academicOptions.programmes.filter(
          (programme) =>
            programme.degreeType === degreeType
        );

  // =====================================
  // ACADEMIC DISPLAY HELPERS
  // =====================================

  function findProgramme(id) {
    if (!id) return null;

    return academicOptions.programmes.find(
      (programme) => programme.id === id
    );
  }

  function getProgrammeDepartment(code) {
    const unit = departments.find(
      (item) => item.code === code
    );

    return unit?.name || code || "—";
  }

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
          degreeType,
          programmeId,
          graduationYear,
          page: String(page),
        });

        const result = await request(
          `/api/applications/admin/students?${params.toString()}`
        );

        if (cancelled) return;

        setStudents(result.students || []);
        setTotal(result.total || 0);
        setPages(Math.max(1, result.pages || 1));

        // Handle a page that no longer exists after filtering
        if (
          result.pages > 0 &&
          page > result.pages
        ) {
          setPage(result.pages);
        }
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
  }, [
    user._id,
    search,
    department,
    degreeType,
    programmeId,
    graduationYear,
    page,
    refresh,
  ]);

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
      pendingStatuses[application._id] ??
      application.status;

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

      setPendingStatuses((previous) => {
        const updated = { ...previous };
        delete updated[application._id];
        return updated;
      });

      // Refresh selected student's history
      const result = await request(
        `/api/applications/admin/students/${encodeURIComponent(
          selectedId
        )}/applications?userId=${encodeURIComponent(user._id)}`
      );

      setDetailData(result);

      // Refresh counts in the main student table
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
      window.removeEventListener(
        "keydown",
        handleKeyDown
      );
    };
  }, [selectedId]);

  // =====================================
  // RESET FILTERS
  // =====================================

  function clearFilters() {
    setSearchInput("");
    setSearch("");
    setDepartment("ALL");
    setDegreeType("ALL");
    setProgrammeId("ALL");
    setGraduationYear("ALL");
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
            Search student records and manage their academic
            profiles and placement progress.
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
          <span>Active academic filters</span>
          <strong>
            {
              [
                department !== "ALL",
                degreeType !== "ALL",
                programmeId !== "ALL",
                graduationYear !== "ALL",
              ].filter(Boolean).length
            }
          </strong>
        </div>

      </div>

      {/* Search */}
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

      </section>

      {/* Academic filters */}
      <section className="students-academic-filters">

        <div className="students-filters-heading">
          <div>
            <h3>Academic Filters</h3>

            <p>
              Narrow down students by their academic profile.
            </p>
          </div>

          <button
            type="button"
            onClick={clearFilters}
          >
            Clear all filters
          </button>
        </div>

        <div className="students-filter-grid">

          {/* Department */}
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
              <option value="ALL">
                All departments
              </option>

              {departments.map((item) => (
                <option
                  key={item.code}
                  value={item.code}
                >
                  {item.name || item.code}
                </option>
              ))}
            </select>
          </div>

          {/* Degree */}
          <div className="students-filter">
            <label htmlFor="student-degree">
              Degree
            </label>

            <select
              id="student-degree"
              value={degreeType}
              onChange={(event) => {
                setDegreeType(event.target.value);
                setProgrammeId("ALL");
                setPage(1);
              }}
            >
              <option value="ALL">
                All degrees
              </option>

              {academicOptions.degreeTypes.map((degree) => (
                <option
                  key={degree.value}
                  value={degree.value}
                >
                  {degree.label || degree.name || degree.value}
                </option>
              ))}
            </select>
          </div>

          {/* Programme */}
          <div className="students-filter">
            <label htmlFor="student-programme">
              Programme
            </label>

            <select
              id="student-programme"
              value={programmeId}
              onChange={(event) => {
                setProgrammeId(event.target.value);
                setPage(1);
              }}
              disabled={academicOptions.programmes.length === 0}
            >
              <option value="ALL">
                All programmes
              </option>

              {filteredProgrammes.map((programme) => (
                <option
                  key={programme.id}
                  value={programme.id}
                >
                  {getProgrammeName(programme)}
                </option>
              ))}
            </select>
          </div>

          {/* Graduation year */}
          <div className="students-filter">
            <label htmlFor="student-batch">
              Graduation Batch
            </label>

            <select
              id="student-batch"
              value={graduationYear}
              onChange={(event) => {
                setGraduationYear(event.target.value);
                setPage(1);
              }}
            >
              <option value="ALL">
                All batches
              </option>

              {GRADUATION_YEARS.map((year) => (
                <option
                  key={year}
                  value={year}
                >
                  {year}
                </option>
              ))}
            </select>
          </div>

        </div>

        {catalogueError && (
          <p className="students-catalogue-warning">
            Academic filter options could not be loaded.
            {catalogueError}
          </p>
        )}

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
              {total === 0
                ? "Showing 0 students"
                : `Showing ${(page - 1) * 10 + 1}–${Math.min(
                    page * 10,
                    total
                  )} of ${total} matching students`}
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
              Try another name, email or academic filter.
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
                  <th>Programme / Degree</th>
                  <th>Department</th>
                  <th>Batch</th>
                  <th>Applications</th>
                  <th>Interviews</th>
                  <th>Offers</th>
                  <th>View</th>
                </tr>
              </thead>

              <tbody>
                {students.map((student) => {
                  const programme = findProgramme(
                    student.programmeId
                  );

                  return (
                    <tr key={student._id}>

                      {/* Student */}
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

                      {/* Programme and degree */}
                      <td>
                        <div className="student-academic-cell">

                          <strong>
                            {getProgrammeName(programme)}
                          </strong>

                          <small>
                            {getDegreeName(
                              academicOptions.degreeTypes,
                              programme?.degreeType
                            )}
                          </small>

                        </div>
                      </td>

                      {/* Department */}
                      <td>
                        <span className="student-department">
                          {getProgrammeDepartment(
                            student.department
                          )}
                        </span>
                      </td>

                      {/* Graduation batch */}
                      <td>
                        {student.expectedGraduationYear || "—"}
                      </td>

                      {/* Applications */}
                      <td>
                        {student.applicationStats.totalApplications}
                      </td>

                      {/* Interviews */}
                      <td>
                        {student.applicationStats.Interview}
                      </td>

                      {/* Offers */}
                      <td>
                        <span className="student-offer-count">
                          {student.applicationStats.Offer}
                        </span>
                      </td>

                      {/* View */}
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
                  );
                })}
              </tbody>

            </table>

          </div>
        )}

        {/* Pagination */}
        {!loading && total > 0 && (
          <div className="students-pagination">

            <button
              disabled={page <= 1}
              onClick={() =>
                setPage((value) => value - 1)
              }
            >
              ← Previous
            </button>

            <span>
              {page} / {pages}
            </span>

            <button
              disabled={page >= pages}
              onClick={() =>
                setPage((value) => value + 1)
              }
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
                    <strong>
                      {detailData.student.name}
                    </strong>

                    <span>
                      {detailData.student.email}
                    </span>

                    <span>
                      Department:{" "}
                      {getProgrammeDepartment(
                        detailData.student.department
                      )}
                    </span>

                    <span>
                      Degree:{" "}
                      {getDegreeName(
                        academicOptions.degreeTypes,
                        findProgramme(
                          detailData.student.programmeId
                        )?.degreeType
                      )}
                    </span>

                    <span>
                      Programme:{" "}
                      {getProgrammeName(
                        findProgramme(
                          detailData.student.programmeId
                        )
                      )}
                    </span>

                    <span>
                      Graduation batch:{" "}
                      {detailData.student.expectedGraduationYear || "Not provided"}
                    </span>

                    <span>
                      Registered:{" "}
                      {formatDate(detailData.student.createdAt)}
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

                {/* Application history */}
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
                        pendingStatuses[app._id] ??
                        app.status;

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