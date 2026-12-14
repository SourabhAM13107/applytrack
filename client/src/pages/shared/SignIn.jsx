import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { request, sendJson } from "../../api/api";
import { saveUser } from "../../utils/user";

const FEATURES = {
  student: [
    "See only the drives open to your academic profile",
    "Apply in one click and track every stage",
    "Never miss a deadline again",
  ],
  admin: [
    "Post a drive in under a minute",
    "Choose exactly which students can see it",
    "Placement cell access only",
  ],
};

function SignIn() {
  const [role, setRole] = useState("student");
  const [mode, setMode] = useState("signin");

  // Basic account information
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);

  // Academic information
  const [academicOptions, setAcademicOptions] = useState(null);
  const [degreeType, setDegreeType] = useState("");
  const [programmeId, setProgrammeId] = useState("");
  const [expectedGraduationYear, setExpectedGraduationYear] =
    useState("");

  const [academicLoading, setAcademicLoading] = useState(false);
  const [academicError, setAcademicError] = useState("");

  // Admin information
  const [adminCode, setAdminCode] = useState("");

  // Form states
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Dark / Light mode
  const [theme, setTheme] = useState(
    () => localStorage.getItem("applytrack-theme") || "light"
  );

  const navigate = useNavigate();

  const isRegister = mode === "register";
  const isAdmin = role === "admin";

  // =====================================
  // LOAD ACADEMIC CATALOGUE
  // =====================================

  useEffect(() => {
    if (!isRegister || isAdmin) return;

    let cancelled = false;

    async function loadAcademicOptions() {
      setAcademicLoading(true);
      setAcademicError("");

      try {
        const data = await request(
          "/api/users/academic-options"
        );

        if (cancelled) return;

        setAcademicOptions(data);

        const firstDegree = data.degreeTypes?.[0]?.value || "";

        const firstProgramme = data.programmes?.find(
          (programme) => programme.degreeType === firstDegree
        );

        setDegreeType(firstDegree);
        setProgrammeId(firstProgramme?.id || "");

      } catch (err) {
        if (!cancelled) {
          setAcademicError(
            err.message || "Unable to load academic programmes."
          );
        }
      } finally {
        if (!cancelled) {
          setAcademicLoading(false);
        }
      }
    }

    loadAcademicOptions();

    return () => {
      cancelled = true;
    };
  }, [isRegister, isAdmin]);

  // =====================================
  // DERIVE SELECTED PROGRAMME
  // =====================================

  const selectedProgramme =
    academicOptions?.programmes?.find(
      (programme) => programme.id === programmeId
    ) || null;

  const selectedAcademicUnit =
    academicOptions?.academicUnits?.find(
      (unit) => unit.code === selectedProgramme?.departmentCode
    ) || null;

  const availableProgrammes =
    academicOptions?.programmes?.filter(
      (programme) => programme.degreeType === degreeType
    ) || [];

  const currentYear = new Date().getFullYear();

  const graduationYears = Array.from(
    { length: 11 },
    (_, index) => currentYear + index
  );

  // =====================================
  // THEME
  // =====================================

  function toggleTheme() {
    const nextTheme =
      theme === "light" ? "dark" : "light";

    setTheme(nextTheme);

    localStorage.setItem("applytrack-theme", nextTheme);

    document.documentElement.setAttribute(
      "data-theme",
      nextTheme
    );
  }

  // =====================================
  // SWITCH STUDENT / ADMIN
  // =====================================

  function switchRole(newRole) {
    setRole(newRole);
    setError("");
  }

  // =====================================
  // SWITCH SIGN IN / REGISTER
  // =====================================

  function switchMode(newMode) {
    setMode(newMode);
    setError("");
  }

  // =====================================
  // CHANGE DEGREE TYPE
  // =====================================

  function handleDegreeChange(value) {
    setDegreeType(value);

    const firstProgramme = academicOptions?.programmes?.find(
      (programme) => programme.degreeType === value
    );

    setProgrammeId(firstProgramme?.id || "");
  }

  // =====================================
  // HANDLE FORM SUBMISSION
  // =====================================

  async function handleSubmit(event) {
    event.preventDefault();

    setError("");

    // Ensure academic information is complete
    if (
      isRegister &&
      !isAdmin &&
      (!programmeId || !expectedGraduationYear)
    ) {
      setError(
        "Please select your degree, programme and expected graduation year."
      );
      return;
    }

    setLoading(true);

    const path = isRegister
      ? "/api/users/register"
      : "/api/users/signin";

    const body = {
      email,
      password,
      role,
    };

    if (isRegister) {
      body.name = name;
    }

    if (isRegister && !isAdmin) {
      body.programmeId = programmeId;
      body.expectedGraduationYear =
        expectedGraduationYear;
    }

    if (isRegister && isAdmin) {
      body.adminCode = adminCode;
    }

    try {
      const user = await sendJson(
        path,
        "POST",
        body
      );

      saveUser(user);

      navigate(
        user.role === "admin"
          ? "/admin"
          : "/dashboard"
      );

    } catch (err) {
      setError(err.message);

    } finally {
      setLoading(false);
    }
  }

  // =====================================
  // MAIN UI
  // =====================================

  return (
    <div
      className={
        isAdmin
          ? "login-page is-admin"
          : "login-page"
      }
    >

      {/* =================================
          DARK / LIGHT MODE TOGGLE
          ================================= */}

      <button
        type="button"
        className={`login-theme-toggle ${
          theme === "dark" ? "active" : ""
        }`}
        onClick={toggleTheme}
        aria-label="Toggle dark and light mode"
        title={theme === "dark" ? "Light mode" : "Dark mode"}
      >
        <span className="theme-switch-icon sun-icon">
          ☀
        </span>

        <span className="theme-switch-icon moon-icon">
          ☾
        </span>

        <span className="theme-switch-knob"></span>
      </button>

      {/* =================================
          LEFT BRAND PANEL
          ================================= */}

      <div className="login-brand">

        <div className="brand-inner">

          <h1 className="wordmark">
            <span className="wm-apply">Apply</span>
            <span className="wm-track">Track</span>
            <span className="wm-dot"></span>
          </h1>

          <p className="wm-tag">
            Every drive. Every deadline. One place.
          </p>

          <h2 className="brand-headline">
            {isAdmin
              ? "Run campus placements without the chaos."
              : "Your placement season, organised."}
          </h2>

          <ul className="brand-points">
            {FEATURES[role].map((text) => (
              <li key={text}>
                <span className="tick">✓</span>
                {text}
              </li>
            ))}
          </ul>

          <p className="brand-foot">
            NIT Warangal placement tracker
          </p>

        </div>

      </div>

      {/* =================================
          RIGHT AUTHENTICATION PANEL
          ================================= */}

      <div className="login-panel">

        <div className="login-card">

          <h1 className="wordmark lg-mobile-brand">
            <span className="wm-apply">Apply</span>
            <span className="wm-track">Track</span>
            <span className="wm-dot"></span>
          </h1>

          <h2 className="lg-title">
            {isRegister
              ? "Create your account"
              : "Welcome back"}
          </h2>

          <p className="lg-sub">
            {isRegister
              ? "Set up your academic profile and get started."
              : "Sign in to continue to ApplyTrack."}
          </p>

          {/* =================================
              STUDENT / ADMIN SELECTOR
              ================================= */}

          <div className="role-seg">

            <button
              type="button"
              className={!isAdmin ? "role-opt on" : "role-opt"}
              onClick={() => switchRole("student")}
            >
              <svg
                viewBox="0 0 24 24"
                width="20"
                height="20"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M22 10 12 5 2 10l10 5 10-5z" />
                <path d="M6 12v5c3 2 9 2 12 0v-5" />
              </svg>

              Student
            </button>

            <button
              type="button"
              className={isAdmin ? "role-opt on" : "role-opt"}
              onClick={() => switchRole("admin")}
            >
              <svg
                viewBox="0 0 24 24"
                width="20"
                height="20"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6l-8-3z" />
                <path d="m9 12 2 2 4-4" />
              </svg>

              Admin
            </button>

          </div>

          {/* =================================
              SIGN IN / REGISTER TABS
              ================================= */}

          <div className="mode-tabs">

            <button
              type="button"
              className={!isRegister ? "mode-tab on" : "mode-tab"}
              onClick={() => switchMode("signin")}
            >
              Sign in
            </button>

            <button
              type="button"
              className={isRegister ? "mode-tab on" : "mode-tab"}
              onClick={() => switchMode("register")}
            >
              Register
            </button>

          </div>

          {/* =================================
              AUTHENTICATION FORM
              ================================= */}

          <form onSubmit={handleSubmit}>

            {/* FULL NAME */}

            {isRegister && (
              <div className="lg-field">

                <label>Full name</label>

                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your full name"
                  required
                />

              </div>
            )}

            {/* EMAIL */}

            <div className="lg-field">

              <label>College email</label>

              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={
                  isAdmin
                    ? "name@admin.nitw.ac.in"
                    : "rollno@student.nitw.ac.in"
                }
                required
              />

            </div>

            {/* PASSWORD */}

            <div className="lg-field">

              <label>Password</label>

              <div className="pw-wrap">

                <input
                  type={showPw ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={
                    isRegister
                      ? "At least 6 characters"
                      : "Your password"
                  }
                  required
                />

                <button
                  type="button"
                  className="pw-toggle"
                  onClick={() => setShowPw(!showPw)}
                >
                  {showPw ? "Hide" : "Show"}
                </button>

              </div>

            </div>

            {/* =================================
                STUDENT ACADEMIC PROFILE
                ================================= */}

            {isRegister && !isAdmin && (

              <>

                {/* ACADEMIC CATALOGUE LOADING */}

                {academicLoading && (
                  <p className="lg-sub">
                    Loading NIT Warangal academic programmes...
                  </p>
                )}

                {/* ACADEMIC CATALOGUE ERROR */}

                {academicError && (
                  <div className="lg-error">
                    {academicError}
                  </div>
                )}

                {academicOptions && !academicLoading && (

                  <>

                    {/* DEGREE TYPE */}

                    <div className="lg-field">

                      <label>Degree</label>

                      <select
                        value={degreeType}
                        onChange={(e) =>
                          handleDegreeChange(e.target.value)
                        }
                        required
                      >

                        <option value="" disabled>
                          Select your degree
                        </option>

                        {academicOptions.degreeTypes.map((degree) => (
                          <option
                            key={degree.value}
                            value={degree.value}
                          >
                            {degree.value}
                          </option>
                        ))}

                      </select>

                    </div>

                    {/* PROGRAMME */}

                    <div className="lg-field">

                      <label>Programme / Specialisation</label>

                      <select
                        value={programmeId}
                        onChange={(e) =>
                          setProgrammeId(e.target.value)
                        }
                        required
                        disabled={availableProgrammes.length === 0}
                      >

                        <option value="" disabled>
                          Select your programme
                        </option>

                        {availableProgrammes.map((programme) => (

                          <option
                            key={programme.id}
                            value={programme.id}
                          >
                            {programme.programmeName}
                            {programme.specialisation
                              ? ` — ${programme.specialisation}`
                              : ""}
                          </option>

                        ))}

                      </select>

                    </div>

                    {/* AUTOMATIC DEPARTMENT */}

                    {selectedProgramme && (

                      <div className="lg-field">

                        <label>Academic department</label>

                        <input
                          type="text"
                          value={
                            selectedAcademicUnit
                              ? `${selectedAcademicUnit.code} — ${selectedAcademicUnit.name}`
                              : selectedProgramme.departmentCode
                          }
                          readOnly
                        />

                      </div>

                    )}

                    {/* GRADUATION YEAR */}

                    <div className="lg-field">

                      <label>Expected graduation year</label>

                      <select
                        value={expectedGraduationYear}
                        onChange={(e) =>
                          setExpectedGraduationYear(e.target.value)
                        }
                        required
                      >

                        <option value="" disabled>
                          Select graduation year
                        </option>

                        {graduationYears.map((year) => (

                          <option
                            key={year}
                            value={year}
                          >
                            {year}
                          </option>

                        ))}

                      </select>

                    </div>

                  </>

                )}

              </>

            )}

            {/* =================================
                ADMIN CODE
                ================================= */}

            {isRegister && isAdmin && (

              <div className="lg-field">

                <label>Admin code</label>

                <input
                  type="password"
                  value={adminCode}
                  onChange={(e) => setAdminCode(e.target.value)}
                  placeholder="Given by the placement cell"
                  required
                />

              </div>

            )}

            {/* =================================
                ERROR MESSAGE
                ================================= */}

            {error && (
              <div className="lg-error">
                {error}
              </div>
            )}

            {/* =================================
                SUBMIT BUTTON
                ================================= */}

            <button
              type="submit"
              className="lg-submit"
              disabled={
                loading ||
                (
                  isRegister &&
                  !isAdmin &&
                  (
                    academicLoading ||
                    !academicOptions ||
                    Boolean(academicError)
                  )
                )
              }
            >

              {loading
                ? "Please wait..."
                : isRegister
                ? isAdmin
                  ? "Create admin account"
                  : "Create account"
                : isAdmin
                ? "Sign in as admin"
                : "Sign in"}

            </button>

          </form>

          {/* =================================
              SWITCH BETWEEN SIGN IN / REGISTER
              ================================= */}

          <p className="lg-switch">

            {isRegister
              ? "Already have an account?"
              : "New here?"}{" "}

            <button
              type="button"
              className="link-btn"
              onClick={() =>
                switchMode(isRegister ? "signin" : "register")
              }
            >
              {isRegister
                ? "Sign in"
                : "Create an account"}
            </button>

          </p>

        </div>

      </div>

    </div>
  );
}

export default SignIn;