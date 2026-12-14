import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { request, sendJson } from "../../api/api";
import { getUser } from "../../utils/user";
import { DRIVE_TYPES } from "../../utils/constants";

function Drives() {
  const user = getUser();

  const [drives, setDrives] = useState([]);
  const [catalogue, setCatalogue] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [catalogueError, setCatalogueError] = useState("");

  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [sortBy, setSortBy] = useState("lastDate");
  const [applyingId, setApplyingId] = useState(null);

  const academicProfileComplete = Boolean(
    user.programmeId && user.expectedGraduationYear
  );

  // =====================================
  // LOAD ELIGIBLE DRIVES
  // =====================================

  async function loadDrives(showLoader = true) {
    if (showLoader) {
      setLoading(true);
    }

    setError("");

    try {
      const data = await request(
        `/api/drives?userId=${encodeURIComponent(user._id)}`
      );

      setDrives(data);

    } catch (err) {
      setError(err.message || "Unable to load drives.");

    } finally {
      setLoading(false);
    }
  }

  // =====================================
  // LOAD ACADEMIC CATALOGUE
  // =====================================

  useEffect(() => {
    let cancelled = false;

    async function loadCatalogue() {
      try {
        const data = await request(
          "/api/users/academic-options"
        );

        if (!cancelled) {
          setCatalogue(data);
        }

      } catch (err) {
        if (!cancelled) {
          setCatalogueError(err.message);
        }
      }
    }

    loadCatalogue();

    return () => {
      cancelled = true;
    };
  }, []);

  // =====================================
  // INITIAL DRIVE LOADING
  // =====================================

  useEffect(() => {
    loadDrives();

  }, [user._id]);

  // =====================================
  // ACADEMIC LABEL HELPERS
  // =====================================

  function getDepartmentName(code) {
    if (code === "ALL") {
      return "All departments";
    }

    const unit = catalogue?.academicUnits?.find(
      (item) => item.code === code
    );

    return unit
      ? `${unit.code} — ${unit.name}`
      : code;
  }

  function getProgrammeName(id) {
    const programme = catalogue?.programmes?.find(
      (item) => item.id === id
    );

    if (!programme) {
      return id;
    }

    return (
      `${programme.programmeName}` +
      (programme.specialisation
        ? ` — ${programme.specialisation}`
        : "")
    );
  }

  // =====================================
  // APPLY TO DRIVE
  // =====================================

  async function handleApply(driveId) {
    setMessage("");
    setError("");

    setApplyingId(driveId);

    try {
      await sendJson(
        "/api/applications",
        "POST",
        {
          userId: user._id,
          driveId,
        }
      );

      setMessage("Application submitted successfully!");

      await loadDrives(false);

    } catch (err) {
      setError(err.message);

    } finally {
      setApplyingId(null);
    }
  }

  // =====================================
  // LOADING STATE
  // =====================================

  if (loading) {
    return (
      <div className="drives-loading">
        <p>Finding placement opportunities for you...</p>
      </div>
    );
  }

  // =====================================
  // SEARCH AND FILTER
  // =====================================

  const visibleDrives = drives.filter((drive) => {
    const searchValue = search.toLowerCase();

    const matchesSearch =
      drive.companyName.toLowerCase().includes(searchValue) ||
      drive.role.toLowerCase().includes(searchValue);

    const matchesType =
      typeFilter === "" ||
      drive.driveType === typeFilter;

    return matchesSearch && matchesType;
  });

  // =====================================
  // SORT DRIVES
  // =====================================

  visibleDrives.sort((a, b) => {
    if (sortBy === "package") {
      return (b.packageLPA || 0) - (a.packageLPA || 0);
    }

    if (sortBy === "cgpa") {
      return (a.minCGPA || 0) - (b.minCGPA || 0);
    }

    return new Date(a.lastDate) - new Date(b.lastDate);
  });

  // =====================================
  // RENDER ELIGIBILITY INFORMATION
  // =====================================

  function renderEligibility(drive) {
    const departments = drive.eligibleDepartments || [];
    const degrees = drive.eligibleDegreeTypes || [];
    const programmes = drive.eligibleProgrammeIds || [];
    const batches = drive.eligibleGraduationYears || [];

    return (
      <div className="drive-eligibility">

        <div className="drive-eligibility-heading">
          <strong>Academic eligibility</strong>
          <span>Who can apply?</span>
        </div>

        <div className="drive-eligibility-row">
          <span>Departments</span>
          <strong>
            {departments.includes("ALL")
              ? "All departments"
              : departments.map(getDepartmentName).join(", ")}
          </strong>
        </div>

        <div className="drive-eligibility-row">
          <span>Degrees</span>
          <strong>
            {degrees.length > 0
              ? degrees.join(", ")
              : "All degrees"}
          </strong>
        </div>

        <div className="drive-eligibility-row">
          <span>Programmes</span>
          <strong>
            {programmes.length > 0
              ? programmes.map(getProgrammeName).join(", ")
              : "All matching programmes"}
          </strong>
        </div>

        <div className="drive-eligibility-row">
          <span>Graduation batches</span>
          <strong>
            {batches.length > 0
              ? batches.join(", ")
              : "All batches"}
          </strong>
        </div>

      </div>
    );
  }

  // =====================================
  // MAIN UI
  // =====================================

  return (
    <div className="student-drives-page">

      {/* PAGE HEADING */}

      <header className="drives-heading">

        <div>
          <span className="admin-eyebrow">
            CAMPUS RECRUITMENT
          </span>

          <h1>Placement Opportunities</h1>

          <p>
            Explore internships and full-time opportunities
            matching your academic profile.
          </p>
        </div>

        <div className="drives-count">
          <strong>{drives.length}</strong>
          <span>Eligible drives</span>
        </div>

      </header>

      {/* ACADEMIC PROFILE REMINDER */}

      {!academicProfileComplete && (

        <div className="drive-profile-alert">

          <div>
            <strong>Complete your academic profile</strong>

            <p>
              Add your degree, programme and graduating batch
              to receive opportunities targeted specifically
              at your academic profile.
            </p>
          </div>

          <Link to="/account?tab=profile">
            Complete profile →
          </Link>

        </div>

      )}

      {/* MESSAGES */}

      {message && (
        <div className="alert alert-success">
          {message}
        </div>
      )}

      {error && (
        <div className="alert alert-error">
          {error}
        </div>
      )}

      {catalogueError && (
        <div className="alert alert-error">
          Academic eligibility labels could not be loaded.
          Please refresh the page.
        </div>
      )}

      {/* =================================
          SEARCH AND FILTER TOOLBAR
          ================================= */}

      <section className="drives-toolbar">

        <div className="drives-search">

          <span>⌕</span>

          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search companies or job roles..."
          />

        </div>

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
        >

          <option value="">All drive types</option>

          {DRIVE_TYPES.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}

        </select>

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
        >

          <option value="lastDate">
            Deadline: Soonest
          </option>

          <option value="package">
            Package: Highest
          </option>

          <option value="cgpa">
            CGPA: Lowest
          </option>

        </select>

      </section>

      {/* =================================
          DRIVE RESULTS
          ================================= */}

      <div className="drives-results-heading">

        <div>
          <h2>Available opportunities</h2>

          <p>
            Showing {visibleDrives.length} of {drives.length} drives
          </p>
        </div>

      </div>

      {drives.length === 0 ? (

        <div className="drives-empty">

          <span>◇</span>

          <h3>No eligible drives currently</h3>

          <p>
            New placement opportunities will appear here
            when they match your academic profile.
          </p>

        </div>

      ) : visibleDrives.length === 0 ? (

        <div className="drives-empty">

          <h3>No matching opportunities</h3>

          <p>
            Try changing your search or drive-type filter.
          </p>

          <button
            onClick={() => {
              setSearch("");
              setTypeFilter("");
            }}
          >
            Clear filters
          </button>

        </div>

      ) : (

        <div className="card-grid">

          {visibleDrives.map((drive) => (

            <article
              key={drive._id}
              className="card drive-card"
            >

              {/* COMPANY HEADER */}

              <div className="card-header">

                <div>
                  <h3>{drive.companyName}</h3>

                  <p className="card-sub">
                    {drive.role}
                  </p>
                </div>

                <span className="tag">
                  {drive.driveType}
                </span>

              </div>

              {/* COMPANY DETAILS */}

              <div className="details">

                {drive.packageLPA !== undefined && (
                  <div>
                    <span>Package</span>
                    {drive.packageLPA} LPA
                  </div>
                )}

                {drive.stipend !== undefined && (
                  <div>
                    <span>Stipend</span>
                    ₹{drive.stipend}/month
                  </div>
                )}

                {drive.location && (
                  <div>
                    <span>Location</span>
                    {drive.location}
                  </div>
                )}

                <div>
                  <span>Work mode</span>
                  {drive.workMode}
                </div>

                <div>
                  <span>Minimum CGPA</span>
                  {drive.minCGPA ?? 0}
                </div>

                <div>
                  <span>Last date</span>
                  {new Date(
                    drive.lastDate
                  ).toLocaleDateString("en-IN")}
                </div>

              </div>

              {/* ACADEMIC ELIGIBILITY */}

              {renderEligibility(drive)}

              {/* COMPANY DESCRIPTION */}

              {drive.description && (
                <p className="drive-description">
                  {drive.description}
                </p>
              )}

              {/* EXTERNAL APPLICATION LINK */}

              {drive.applyLink && (
                <p className="drive-external-link">
                  <a
                    href={drive.applyLink}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    External application link ↗
                  </a>
                </p>
              )}

              {/* APPLICATION ACTION */}

              <div className="card-footer">

                {drive.applied ? (

                  <span className="badge badge-Applied">
                    Applied
                  </span>

                ) : (

                  <button
                    onClick={() => handleApply(drive._id)}
                    disabled={applyingId !== null}
                  >
                    {applyingId === drive._id
                      ? "Applying..."
                      : "Apply now →"}
                  </button>

                )}

              </div>

            </article>

          ))}

        </div>

      )}

    </div>
  );
}

export default Drives;