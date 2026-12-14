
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
    user?.programmeId && user?.expectedGraduationYear
  );

  async function loadDrives(showLoader = true) {
    if (showLoader) setLoading(true);

    setError("");

    try {
      const data = await request(
        `/api/drives?userId=${encodeURIComponent(user?._id || "")}`
      );

      setDrives(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || "Unable to load drives.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let cancelled = false;

    async function loadCatalogue() {
      try {
        const data = await request("/api/users/academic-options");

        if (!cancelled) setCatalogue(data);
      } catch (err) {
        if (!cancelled) {
          setCatalogueError(err.message || "Unable to load academic options.");
        }
      }
    }

    loadCatalogue();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    loadDrives();

    // loadDrives is intentionally called when the user ID changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?._id]);

  function getDepartmentName(code) {
    if (code === "ALL") return "All departments";

    const unit = catalogue?.academicUnits?.find(
      (item) => item.code === code
    );

    return unit ? `${unit.code} — ${unit.name}` : code;
  }

  function getProgrammeName(id) {
    const programme = catalogue?.programmes?.find(
      (item) => item.id === id
    );

    if (!programme) return id;

    return (
      `${programme.programmeName}` +
      (programme.specialisation
        ? ` — ${programme.specialisation}`
        : "")
    );
  }

  async function handleApply(driveId) {
    setMessage("");
    setError("");
    setApplyingId(driveId);

    try {
      await sendJson("/api/applications", "POST", {
        userId: user._id,
        driveId,
      });

      setMessage("Application submitted successfully!");
      await loadDrives(false);
    } catch (err) {
      setError(err.message || "Unable to submit your application.");
    } finally {
      setApplyingId(null);
    }
  }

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
              : departments.length
                ? departments.map(getDepartmentName).join(", ")
                : "Not specified"}
          </strong>
        </div>

        <div className="drive-eligibility-row">
          <span>Degrees</span>
          <strong>
            {degrees.length ? degrees.join(", ") : "All degrees"}
          </strong>
        </div>

        <div className="drive-eligibility-row">
          <span>Programmes</span>
          <strong>
            {programmes.length
              ? programmes.map(getProgrammeName).join(", ")
              : "All matching programmes"}
          </strong>
        </div>

        <div className="drive-eligibility-row">
          <span>Graduation batches</span>
          <strong>
            {batches.length ? batches.join(", ") : "All batches"}
          </strong>
        </div>
      </div>
    );
  }

  const searchValue = search.trim().toLowerCase();

  const visibleDrives = drives
    .filter((drive) => {
      const company = (drive.companyName || "").toLowerCase();
      const role = (drive.role || "").toLowerCase();

      const matchesSearch =
        company.includes(searchValue) || role.includes(searchValue);

      const matchesType =
        !typeFilter || drive.driveType === typeFilter;

      return matchesSearch && matchesType;
    })
    .sort((a, b) => {
      if (sortBy === "package") {
        return (Number(b.packageLPA) || 0) - (Number(a.packageLPA) || 0);
      }

      if (sortBy === "cgpa") {
        return (Number(a.minCGPA) || 0) - (Number(b.minCGPA) || 0);
      }

      const dateA = new Date(a.lastDate).getTime();
      const dateB = new Date(b.lastDate).getTime();

      return (
        (Number.isNaN(dateA) ? Infinity : dateA) -
        (Number.isNaN(dateB) ? Infinity : dateB)
      );
    });

  if (loading) {
    return (
      <div className="drives-loading">
        <div className="drives-loading-spinner" />
        <p>Finding placement opportunities for you...</p>
      </div>
    );
  }

  return (
    <div className="student-drives-page">
      <header className="drives-heading">
        <div>
          <span className="admin-eyebrow">CAMPUS RECRUITMENT</span>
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

      {catalogueError && (
        <div className="alert alert-error" role="alert">
          Academic eligibility labels could not be loaded.
          Please refresh the page.
        </div>
      )}

      <section className="drives-toolbar">
        <label className="drives-search">
          <span aria-hidden="true">⌕</span>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search companies or job roles..."
            aria-label="Search companies or job roles"
          />
          {search && (
            <button
              type="button"
              className="drives-search-clear"
              onClick={() => setSearch("")}
              aria-label="Clear search"
            >
              ×
            </button>
          )}
        </label>

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          aria-label="Filter by drive type"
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
          aria-label="Sort opportunities"
        >
          <option value="lastDate">Deadline: Soonest</option>
          <option value="package">Package: Highest</option>
          <option value="cgpa">CGPA: Lowest</option>
        </select>
      </section>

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
          <span>⌕</span>
          <h3>No matching opportunities</h3>
          <p>Try changing your search or drive-type filter.</p>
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
        <div className="card-grid drives-card-grid">
          {visibleDrives.map((drive) => (
            <article
              key={drive._id}
              className="card drive-card"
            >
              <div className="drive-company-heading">
                <div className="drive-company-mark">
                  {(drive.companyName || "C").charAt(0).toUpperCase()}
                </div>

                <div className="drive-company-title">
                  <h3>{drive.companyName || "Company"}</h3>
                  <p className="card-sub">
                    {drive.role || "Role not specified"}
                  </p>
                </div>

                <span className="tag">
                  {drive.driveType || "Opportunity"}
                </span>
              </div>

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
                  {drive.workMode || "Not specified"}
                </div>

                <div>
                  <span>Minimum CGPA</span>
                  {drive.minCGPA ?? 0}
                </div>

                <div>
                  <span>Last date</span>
                  {drive.lastDate
                    ? new Date(drive.lastDate).toLocaleDateString("en-IN")
                    : "Not specified"}
                </div>
              </div>

              {renderEligibility(drive)}

              {drive.description && (
                <p className="drive-description">
                  {drive.description}
                </p>
              )}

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
