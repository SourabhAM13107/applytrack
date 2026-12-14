import { useEffect, useState } from "react";
import { request, sendJson } from "../../api/api";
import { getUser } from "../../utils/user";
import {
  DRIVE_TYPES,
  WORK_MODES,
} from "../../utils/constants";

const EMPTY_FORM = {
  companyName: "",
  role: "",
  driveType: "Full-time",
  packageLPA: "",
  stipend: "",
  location: "",
  workMode: "On-site",
  minCGPA: "0",
  lastDate: "",
  description: "",
  applyLink: "",
};

function PostDrive() {
  const user = getUser();

  // =====================================
  // FORM DATA
  // =====================================

  const [form, setForm] = useState(EMPTY_FORM);

  // =====================================
  // ACADEMIC CATALOGUE
  // =====================================

  const [catalogue, setCatalogue] = useState(null);
  const [catalogueLoading, setCatalogueLoading] = useState(true);
  const [catalogueError, setCatalogueError] = useState("");

  // =====================================
  // ELIGIBILITY SELECTIONS
  // =====================================

  // ALL is selected by default for departments.
  const [departments, setDepartments] = useState(["ALL"]);

  // Empty arrays mean unrestricted eligibility.
  const [degreeTypes, setDegreeTypes] = useState([]);
  const [programmeIds, setProgrammeIds] = useState([]);
  const [graduationYears, setGraduationYears] = useState([]);

  // =====================================
  // PAGE STATES
  // =====================================

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  // =====================================
  // LOAD ACADEMIC CATALOGUE
  // =====================================

  useEffect(() => {
    let cancelled = false;

    async function loadCatalogue() {
      setCatalogueLoading(true);
      setCatalogueError("");

      try {
        const result = await request(
          "/api/users/academic-options"
        );

        if (!cancelled) {
          setCatalogue(result);
        }
      } catch (err) {
        if (!cancelled) {
          setCatalogueError(
            err.message || "Unable to load academic programmes."
          );
        }
      } finally {
        if (!cancelled) {
          setCatalogueLoading(false);
        }
      }
    }

    loadCatalogue();

    return () => {
      cancelled = true;
    };
  }, []);

  // =====================================
  // BASIC FORM HANDLING
  // =====================================

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  // =====================================
  // DEPARTMENT SELECTION
  // ALL IS EXCLUSIVE
  // =====================================

  function toggleDepartment(department) {
    if (department === "ALL") {
      setDepartments(
        departments.includes("ALL") ? [] : ["ALL"]
      );

      return;
    }

    setDepartments((previous) => {
      const selected = previous.filter(
        (item) => item !== "ALL"
      );

      if (selected.includes(department)) {
        return selected.filter(
          (item) => item !== department
        );
      }

      return [...selected, department];
    });
  }

  // =====================================
  // DEGREE SELECTION
  // =====================================

  function toggleDegree(degree) {
    setDegreeTypes((previous) => {
      const isSelected = previous.includes(degree);

      const updated = isSelected
        ? previous.filter((item) => item !== degree)
        : [...previous, degree];

      // Remove programmes that no longer match
      // the selected degree types.
      if (isSelected) {
        const remainingProgrammeIds =
          catalogue?.programmes
            ?.filter(
              (programme) =>
                updated.length === 0 ||
                updated.includes(programme.degreeType)
            )
            .map((programme) => programme.id) || [];

        setProgrammeIds((current) =>
          current.filter((id) =>
            remainingProgrammeIds.includes(id)
          )
        );
      }

      return updated;
    });
  }

  // =====================================
  // PROGRAMME SELECTION
  // =====================================

  function toggleProgramme(programmeId) {
    setProgrammeIds((previous) =>
      previous.includes(programmeId)
        ? previous.filter((id) => id !== programmeId)
        : [...previous, programmeId]
    );
  }

  // =====================================
  // GRADUATION YEAR SELECTION
  // =====================================

  function toggleGraduationYear(year) {
    setGraduationYears((previous) =>
      previous.includes(year)
        ? previous.filter((item) => item !== year)
        : [...previous, year].sort((a, b) => a - b)
    );
  }

  // =====================================
  // AVAILABLE PROGRAMMES
  // =====================================

  const availableProgrammes =
    catalogue?.programmes?.filter(
      (programme) =>
        degreeTypes.length === 0 ||
        degreeTypes.includes(programme.degreeType)
    ) || [];

  // =====================================
  // LIVE PREVIEW DATA
  // =====================================

  const selectedProgrammeDetails =
    catalogue?.programmes?.filter(
      (programme) =>
        programmeIds.includes(programme.id)
    ) || [];

  const selectedDepartmentDetails =
    catalogue?.academicUnits?.filter(
      (unit) =>
        departments.includes(unit.code)
    ) || [];

  const hasDepartmentConflict =
    departments.length > 0 &&
    !departments.includes("ALL") &&
    selectedProgrammeDetails.some(
      (programme) =>
        !departments.includes(programme.departmentCode)
    );

  // =====================================
  // RESET FORM AFTER SUCCESS
  // =====================================

  function resetForm() {
    setForm(EMPTY_FORM);
    setDepartments(["ALL"]);
    setDegreeTypes([]);
    setProgrammeIds([]);
    setGraduationYears([]);
  }

  // =====================================
  // SUBMIT DRIVE
  // =====================================

  async function handleSubmit(event) {
    event.preventDefault();

    setError("");
    setMessage("");

    if (!catalogue) {
      setError("Academic catalogue is unavailable.");
      return;
    }

    if (departments.length === 0) {
      setError(
        "Please select at least one department or choose ALL."
      );
      return;
    }

    if (
      degreeTypes.length > 0 &&
      !degreeTypes.every((degree) =>
        catalogue.degreeTypes.some(
          (item) => item.value === degree
        )
      )
    ) {
      setError("Invalid degree selection.");
      return;
    }

    if (
      !programmeIds.every((id) =>
        catalogue.programmes.some(
          (programme) =>
            programme.id === id &&
            (
              degreeTypes.length === 0 ||
              degreeTypes.includes(programme.degreeType)
            )
        )
      )
    ) {
      setError("Invalid programme selection.");
      return;
    }

    if (hasDepartmentConflict) {
      setError(
        "Your selected programmes and departments do not match. Please correct the eligibility selections."
      );
      return;
    }

    if (
      form.lastDate &&
      new Date(`${form.lastDate}T23:59:59`) < new Date()
    ) {
      setError("The application deadline must be today or later.");
      return;
    }

    setSaving(true);

    const driveData = {
      userId: user._id,

      ...form,

      packageLPA:
        form.packageLPA === ""
          ? undefined
          : Number(form.packageLPA),

      stipend:
        form.stipend === ""
          ? undefined
          : Number(form.stipend),

      minCGPA: Number(form.minCGPA),

      eligibleDepartments: departments,

      eligibleDegreeTypes: degreeTypes,

      eligibleProgrammeIds: programmeIds,

      eligibleGraduationYears: graduationYears,
    };

    try {
      await sendJson(
        "/api/drives",
        "POST",
        driveData
      );

      setMessage(
        "Drive posted successfully! Eligible students can now see this opportunity."
      );

      resetForm();

    } catch (err) {
      setError(err.message);

    } finally {
      setSaving(false);
    }
  }

  // =====================================
  // ACCESS CONTROL
  // =====================================

  if (user.role !== "admin") {
    return <p>Only admins can post drives.</p>;
  }

  const currentYear = new Date().getFullYear();

  const availableGraduationYears = Array.from(
    { length: 11 },
    (_, index) => currentYear + index
  );

  // =====================================
  // MAIN UI
  // =====================================

  return (
    <div>

      <h1>Post a drive</h1>

      <p>
        Create a company opportunity and define exactly
        which students are eligible to apply.
      </p>

      {/* PAGE MESSAGES */}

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
          {catalogueError}
        </div>
      )}

      {catalogueLoading && (
        <p>Loading NIT Warangal academic catalogue...</p>
      )}

      <div className="post-layout">

        {/* =================================
            DRIVE FORM
            ================================= */}

        <form
          className="post-form"
          onSubmit={handleSubmit}
        >

          {/* =================================
              SECTION 1: COMPANY AND ROLE
              ================================= */}

          <div className="form-section">

            <div className="section-title">
              <span className="step-num">1</span>
              Company and role
            </div>

            <div className="form-grid">

              <div className="f">

                <label>Company name</label>

                <input
                  name="companyName"
                  value={form.companyName}
                  onChange={handleChange}
                  placeholder="e.g. Google"
                  required
                />

              </div>

              <div className="f">

                <label>Role</label>

                <input
                  name="role"
                  value={form.role}
                  onChange={handleChange}
                  placeholder="e.g. Software Engineer"
                  required
                />

              </div>

              <div className="f">

                <label>Drive type</label>

                <select
                  name="driveType"
                  value={form.driveType}
                  onChange={handleChange}
                >
                  {DRIVE_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>

              </div>

              <div className="f">

                <label>Work mode</label>

                <select
                  name="workMode"
                  value={form.workMode}
                  onChange={handleChange}
                >
                  {WORK_MODES.map((mode) => (
                    <option key={mode} value={mode}>
                      {mode}
                    </option>
                  ))}
                </select>

              </div>

              <div className="f full">

                <label>Location</label>

                <input
                  name="location"
                  value={form.location}
                  onChange={handleChange}
                  placeholder="e.g. Bangalore"
                />

              </div>

            </div>

          </div>

          {/* =================================
              SECTION 2: COMPENSATION
              ================================= */}

          <div className="form-section">

            <div className="section-title">
              <span className="step-num">2</span>
              Compensation
            </div>

            <div className="form-grid">

              <div className="f">

                <label>Package (LPA)</label>

                <input
                  type="number"
                  min="0"
                  step="0.1"
                  name="packageLPA"
                  value={form.packageLPA}
                  onChange={handleChange}
                  placeholder="e.g. 12"
                />

              </div>

              <div className="f">

                <label>Stipend (Rs per month)</label>

                <input
                  type="number"
                  min="0"
                  name="stipend"
                  value={form.stipend}
                  onChange={handleChange}
                  placeholder="For internships"
                />

              </div>

            </div>

          </div>

          {/* =================================
              SECTION 3: REQUIREMENTS
              ================================= */}

          <div className="form-section">

            <div className="section-title">
              <span className="step-num">3</span>
              Requirements
            </div>

            <div className="form-grid">

              <div className="f">

                <label>Minimum CGPA</label>

                <input
                  type="number"
                  min="0"
                  max="10"
                  step="0.1"
                  name="minCGPA"
                  value={form.minCGPA}
                  onChange={handleChange}
                  required
                />

              </div>

              <div className="f">

                <label>Last date to apply</label>

                <input
                  type="date"
                  name="lastDate"
                  value={form.lastDate}
                  onChange={handleChange}
                  min={new Date().toISOString().slice(0, 10)}
                  required
                />

              </div>

              <div className="f full">

                <label>Application link (optional)</label>

                <input
                  type="url"
                  name="applyLink"
                  value={form.applyLink}
                  onChange={handleChange}
                  placeholder="https://company.com/careers"
                />

              </div>

              <div className="f full">

                <label>Description</label>

                <textarea
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  placeholder="Rounds, required skills, bond, selection process and other details"
                />

              </div>

            </div>

          </div>

          {/* =================================
              SECTION 4: DEPARTMENT ELIGIBILITY
              ================================= */}

          <div className="form-section">

            <div className="section-title">
              <span className="step-num">4</span>
              Eligible departments
            </div>

            {catalogue && (

              <div className="chips">

                <button
                  type="button"
                  className={
                    departments.includes("ALL")
                      ? "chip chip-on"
                      : "chip"
                  }
                  onClick={() => toggleDepartment("ALL")}
                >
                  ALL DEPARTMENTS
                </button>

                {catalogue.academicUnits.map((unit) => (

                  <button
                    type="button"
                    key={unit.code}
                    className={
                      departments.includes(unit.code)
                        ? "chip chip-on"
                        : "chip"
                    }
                    onClick={() =>
                      toggleDepartment(unit.code)
                    }
                  >
                    {unit.code}
                  </button>

                ))}

              </div>

            )}

            <p className="hint">
              Select one or more departments.
              Choose ALL DEPARTMENTS to include everyone.
            </p>

          </div>

          {/* =================================
              SECTION 5: DEGREE ELIGIBILITY
              ================================= */}

          <div className="form-section">

            <div className="section-title">
              <span className="step-num">5</span>
              Eligible degrees
            </div>

            {catalogue && (

              <div className="chips">

                {catalogue.degreeTypes.map((degree) => (

                  <button
                    type="button"
                    key={degree.value}
                    className={
                      degreeTypes.includes(degree.value)
                        ? "chip chip-on"
                        : "chip"
                    }
                    onClick={() =>
                      toggleDegree(degree.value)
                    }
                  >
                    {degree.value}
                  </button>

                ))}

              </div>

            )}

            <p className="hint">
              {degreeTypes.length === 0
                ? "All degrees are currently eligible."
                : `${degreeTypes.length} degree type(s) selected.`}
              {" "}
              Leave every degree unselected to allow all degrees.
            </p>

          </div>

          {/* =================================
              SECTION 6: PROGRAMME ELIGIBILITY
              ================================= */}

          <div className="form-section">

            <div className="section-title">
              <span className="step-num">6</span>
              Specific programmes
            </div>

            {catalogue && (

              <>

                <div className="chips">

                  {availableProgrammes.map((programme) => (

                    <button
                      type="button"
                      key={programme.id}
                      className={
                        programmeIds.includes(programme.id)
                          ? "chip chip-on"
                          : "chip"
                      }
                      onClick={() =>
                        toggleProgramme(programme.id)
                      }
                    >
                      {programme.programmeName}
                      {programme.specialisation
                        ? ` — ${programme.specialisation}`
                        : ""}
                    </button>

                  ))}

                </div>

                {availableProgrammes.length === 0 && (
                  <p className="hint">
                    No programmes available for the selected degrees.
                  </p>
                )}

              </>

            )}

            <p className="hint">
              {programmeIds.length === 0
                ? "All programmes within the selected degree criteria are eligible."
                : `${programmeIds.length} specific programme(s) selected.`}
              {" "}
              Leave all programmes unselected to allow every matching programme.
            </p>

          </div>

          {/* =================================
              SECTION 7: GRADUATION BATCH
              ================================= */}

          <div className="form-section">

            <div className="section-title">
              <span className="step-num">7</span>
              Eligible graduating batches
            </div>

            <div className="chips">

              {availableGraduationYears.map((year) => (

                <button
                  type="button"
                  key={year}
                  className={
                    graduationYears.includes(year)
                      ? "chip chip-on"
                      : "chip"
                  }
                  onClick={() =>
                    toggleGraduationYear(year)
                  }
                >
                  {year}
                </button>

              ))}

            </div>

            <p className="hint">
              {graduationYears.length === 0
                ? "All graduating batches are currently eligible."
                : `${graduationYears.length} graduating batch(es) selected.`}
              {" "}
              Leave every batch unselected to allow all batches.
            </p>

          </div>

          {/* =================================
              ELIGIBILITY VALIDATION
              ================================= */}

          {hasDepartmentConflict && (

            <div className="alert alert-error">
              Some selected programmes belong to departments
              outside your department selection. Please correct
              the selections before posting.
            </div>

          )}

          {/* =================================
              SUBMIT
              ================================= */}

          <button
            type="submit"
            className="post-btn"
            disabled={
              saving ||
              catalogueLoading ||
              !catalogue ||
              Boolean(catalogueError) ||
              departments.length === 0 ||
              hasDepartmentConflict
            }
          >
            {saving ? "Posting..." : "Post drive"}
          </button>

        </form>

        {/* =================================
            LIVE PREVIEW
            ================================= */}

        <div className="preview">

          <div className="preview-label">
            Live preview
          </div>

          <div className="card preview-card">

            {/* COMPANY */}

            <div className="card-header">

              <div>
                <h3>
                  {form.companyName || "Company name"}
                </h3>

                <p className="card-sub">
                  {form.role || "Role"}
                </p>
              </div>

              <span className="tag">
                {form.driveType}
              </span>

            </div>

            {/* COMPANY DETAILS */}

            <div className="details">

              {form.packageLPA && (
                <div>
                  <span>Package</span>
                  {form.packageLPA} LPA
                </div>
              )}

              {form.stipend && (
                <div>
                  <span>Stipend</span>
                  Rs {form.stipend}/month
                </div>
              )}

              {form.location && (
                <div>
                  <span>Location</span>
                  {form.location}
                </div>
              )}

              <div>
                <span>Work mode</span>
                {form.workMode}
              </div>

              <div>
                <span>Minimum CGPA</span>
                {form.minCGPA || 0}
              </div>

              <div>
                <span>Departments</span>
                {departments.includes("ALL")
                  ? "All departments"
                  : selectedDepartmentDetails
                      .map((unit) => unit.code)
                      .join(", ") || "Not selected"}
              </div>

              <div>
                <span>Degrees</span>
                {degreeTypes.length > 0
                  ? degreeTypes.join(", ")
                  : "All degrees"}
              </div>

              <div>
                <span>Programmes</span>
                {programmeIds.length > 0
                  ? selectedProgrammeDetails.length
                  : "All matching programmes"}
              </div>

              <div>
                <span>Graduation batches</span>
                {graduationYears.length > 0
                  ? graduationYears.join(", ")
                  : "All batches"}
              </div>

              <div>
                <span>Last date</span>
                {form.lastDate
                  ? new Date(
                      `${form.lastDate}T00:00:00`
                    ).toLocaleDateString("en-IN")
                  : "Not set"}
              </div>

            </div>

            {/* PROGRAMME DETAILS */}

            {selectedProgrammeDetails.length > 0 && (

              <div className="preview-eligibility">

                <strong>Selected programmes</strong>

                <ul>
                  {selectedProgrammeDetails.map((programme) => (
                    <li key={programme.id}>
                      {programme.programmeName}
                      {programme.specialisation
                        ? ` — ${programme.specialisation}`
                        : ""}
                    </li>
                  ))}
                </ul>

              </div>

            )}

            {form.description && (
              <p>{form.description}</p>
            )}

            <div className="card-footer">

              <span className="fake-btn">
                Apply
              </span>

            </div>

          </div>

        </div>

      </div>

    </div>
  );
}

export default PostDrive;