
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { sendJson } from "../../api/api";
import { saveUser } from "../../utils/user";
import { DEPARTMENTS } from "../../utils/constants";

const FEATURES = {
  student: [
    "See only the drives open to your department",
    "Apply in one click and track every stage",
    "Never miss a deadline again",
  ],
  admin: [
    "Post a drive in under a minute",
    "Choose exactly which departments can see it",
    "Placement cell access only",
  ],
};

function SignIn() {
  const [role, setRole] = useState("student");
  const [mode, setMode] = useState("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [department, setDepartment] = useState("CSE");
  const [adminCode, setAdminCode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Dark / Light mode
  const [theme, setTheme] = useState(
    () => localStorage.getItem("applytrack-theme") || "light"
  );

  const navigate = useNavigate();

  const isRegister = mode === "register";
  const isAdmin = role === "admin";

  function toggleTheme() {
    const nextTheme = theme === "light" ? "dark" : "light";

    setTheme(nextTheme);
    localStorage.setItem("applytrack-theme", nextTheme);
    document.documentElement.setAttribute("data-theme", nextTheme);
  }

  function switchRole(newRole) {
    setRole(newRole);
    setError("");
  }

  function switchMode(newMode) {
    setMode(newMode);
    setError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);

    const path = isRegister
      ? "/api/users/register"
      : "/api/users/signin";

    const body = { email, password, role };

    if (isRegister) body.name = name;
    if (isRegister && !isAdmin) body.department = department;
    if (isRegister && isAdmin) body.adminCode = adminCode;

    try {
      const user = await sendJson(path, "POST", body);

      saveUser(user);

      navigate(user.role === "admin" ? "/admin" : "/dashboard");
    } catch (err) {
      setError(err.message);
    }

    setLoading(false);
  }

  return (
    <div className={isAdmin ? "login-page is-admin" : "login-page"}>

      {/* Dark / Light Mode Toggle */}
<button
  type="button"
  className={`login-theme-toggle ${theme === "dark" ? "active" : ""}`}
  onClick={toggleTheme}
  aria-label="Toggle dark and light mode"
  title={theme === "dark" ? "Light mode" : "Dark mode"}
>
  <span className="theme-switch-icon sun-icon">☀</span>
  <span className="theme-switch-icon moon-icon">☾</span>
  <span className="theme-switch-knob"></span>
</button>

      {/* Left: Brand Panel */}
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

      {/* Right: Authentication Form */}
      <div className="login-panel">
        <div className="login-card">

          <h1 className="wordmark lg-mobile-brand">
            <span className="wm-apply">Apply</span>
            <span className="wm-track">Track</span>
            <span className="wm-dot"></span>
          </h1>

          <h2 className="lg-title">
            {isRegister ? "Create your account" : "Welcome back"}
          </h2>

          <p className="lg-sub">
            {isRegister
              ? "It takes less than a minute."
              : "Sign in to continue to ApplyTrack."}
          </p>

          {/* Student / Admin Selector */}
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

          {/* Sign In / Register Tabs */}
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

          {/* Authentication Form */}
          <form onSubmit={handleSubmit}>

            {/* Full Name */}
            {isRegister && (
              <div className="lg-field">
                <label>Full name</label>

                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your full name"
                />
              </div>
            )}

            {/* Email */}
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
              />
            </div>

            {/* Password */}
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

            {/* Department Selection */}
            {isRegister && !isAdmin && (
              <div className="lg-field">
                <label>Department</label>

                <select
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                >
                  <option value="CSE">CSE</option>
                  <option value="ECE">ECE</option>
                  <option value="EEE">EEE</option>
                  <option value="MECH">MECH</option>
                  <option value="CIVIL">CIVIL</option>
                  <option value="CHEM">CHEM</option>
                  <option value="MME">MME</option>
                  <option value="BIOTECH">BIOTECH</option>
                </select>
              </div>
            )}

            {/* Admin Code */}
            {isRegister && isAdmin && (
              <div className="lg-field">
                <label>Admin code</label>

                <input
                  type="password"
                  value={adminCode}
                  onChange={(e) => setAdminCode(e.target.value)}
                  placeholder="Given by the placement cell"
                />
              </div>
            )}

            {/* Error Message */}
            {error && (
              <div className="lg-error">
                {error}
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              className="lg-submit"
              disabled={loading}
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

          {/* Switch Between Sign In and Register */}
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
              {isRegister ? "Sign in" : "Create an account"}
            </button>
          </p>

        </div>
      </div>

    </div>
  );
}

export default SignIn;
