
import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { request, sendJson } from "../../api/api";
import { getUser, saveUser, clearUser } from "../../utils/user";
import ConfirmDialog from "../../components/ConfirmDialog";
import "./account.css";

const SECTIONS = [
  {
    key: "overview",
    icon: "✨",
    label: "Overview",
    hint: "Your account at a glance",
  },
  {
    key: "profile",
    icon: "👤",
    label: "Profile",
    hint: "Academic and personal details",
  },
  {
    key: "security",
    icon: "🔒",
    label: "Security",
    hint: "Password",
  },
  {
    key: "appearance",
    icon: "◐",
    label: "Appearance",
    hint: "Theme and display preferences",
  },
  {
    key: "data",
    icon: "🗂️",
    label: "My data",
    hint: "View and download",
  },
  {
    key: "danger",
    icon: "⚠️",
    label: "Danger zone",
    hint: "Delete account",
  },
];

function saveFile(name, text, type) {
  const link = document.createElement("a");

  link.href = URL.createObjectURL(
    new Blob([text], { type })
  );

  link.download = name;
  link.click();

  URL.revokeObjectURL(link.href);
}

function cell(value) {
  let text = String(value ?? "");

  if (/^[=+\-@]/.test(text)) {
    text = "'" + text;
  }

  return `"${text.replace(/"/g, '""')}"`;
}

function Account() {
  const [user, setUser] = useState(getUser());

  const navigate = useNavigate();

  const isAdmin = user.role === "admin";

  const [params, setParams] = useSearchParams();

  const tab = SECTIONS.some(
    (s) => s.key === params.get("tab")
  )
    ? params.get("tab")
    : "overview";

  // GENERAL ACCOUNT STATES

  const [data, setData] = useState(null);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [busy, setBusy] = useState(false);
  const [profileLoading, setProfileLoading] = useState(true);

  const [name, setName] = useState(user.name);

  const [profilePw, setProfilePw] = useState("");

  // APPEARANCE STATES

  const [selectedTheme, setSelectedTheme] = useState(
    () => localStorage.getItem("applytrack-theme") || "light"
  );

  // ACADEMIC PROFILE STATES

  const [academicOptions, setAcademicOptions] = useState(null);

  const [academicLoading, setAcademicLoading] = useState(!isAdmin);
  const [academicError, setAcademicError] = useState("");

  const [degreeType, setDegreeType] = useState("");

  const [programmeId, setProgrammeId] = useState(
    user.programmeId || ""
  );

  const [expectedGraduationYear, setExpectedGraduationYear] =
    useState(
      user.expectedGraduationYear
        ? String(user.expectedGraduationYear)
        : ""
    );

  // SECURITY STATES

  const [currentPw, setCurrentPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");

  const [show, setShow] = useState(false);

  // ACCOUNT DELETION STATES

  const [deleteWord, setDeleteWord] = useState("");
  const [deletePw, setDeletePw] = useState("");

  const [askDelete, setAskDelete] = useState(false);
  const [askSignOut, setAskSignOut] = useState(false);

  // LOAD USER PROFILE

  useEffect(() => {
    let cancelled = false;

    async function loadUserData() {
      try {
        const result = await request(
          `/api/users/${user._id}/data`
        );

        if (cancelled) return;

        setData(result);

        if (result.profile) {
          const profile = result.profile;

          setUser(profile);
          setName(profile.name || "");

          setProgrammeId(profile.programmeId || "");

          setExpectedGraduationYear(
            profile.expectedGraduationYear
              ? String(profile.expectedGraduationYear)
              : ""
          );
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message);
        }
      } finally {
        if (!cancelled) {
          setProfileLoading(false);
        }
      }
    }

    loadUserData();

    return () => {
      cancelled = true;
    };
  }, [user._id]);

  // LOAD ACADEMIC CATALOGUE

  useEffect(() => {
    if (isAdmin) return;

    let cancelled = false;

    async function loadAcademicOptions() {
      setAcademicLoading(true);
      setAcademicError("");

      try {
        const result = await request(
          "/api/users/academic-options"
        );

        if (!cancelled) {
          setAcademicOptions(result);
        }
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
  }, [isAdmin]);

  // MATCH SAVED PROGRAMME TO DEGREE

  useEffect(() => {
    if (!academicOptions || !programmeId) return;

    const savedProgramme = academicOptions.programmes.find(
      (programme) => programme.id === programmeId
    );

    if (savedProgramme) {
      setDegreeType(savedProgramme.degreeType);
    }
  }, [academicOptions, programmeId]);

  // DERIVE ACADEMIC INFORMATION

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

  const graduationYears = Array.from(
    { length: 11 },
    (_, index) => new Date().getFullYear() + index
  );

  const academicProfileComplete =
    isAdmin ||
    Boolean(
      user.programmeId &&
      user.expectedGraduationYear
    );

  // HANDLE DEGREE CHANGE

  function handleDegreeChange(value) {
    setDegreeType(value);

    const firstProgramme =
      academicOptions?.programmes?.find(
        (programme) => programme.degreeType === value
      );

    setProgrammeId(firstProgramme?.id || "");
  }

  // CHANGE APPEARANCE THEME

  function changeTheme(nextTheme) {
    if (nextTheme !== "light" && nextTheme !== "dark") return;

    setSelectedTheme(nextTheme);

    localStorage.setItem("applytrack-theme", nextTheme);

    window.dispatchEvent(
      new CustomEvent("applytrack-theme-change", {
        detail: nextTheme,
      })
    );
  }

  // CLEAR MESSAGES WHEN CHANGING TABS

  useEffect(() => {
    setMessage("");
    setError("");
    setProfilePw("");

    setCurrentPw("");
    setNewPw("");
    setConfirmPw("");

    setDeletePw("");
    setDeleteWord("");

    setShow(false);
  }, [tab]);

  // COMMON SERVER ACTION

  async function run(action, success) {
    setMessage("");
    setError("");

    setBusy(true);

    try {
      await action();

      setMessage(success);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  // CHECK PROFILE CHANGES

  const academicChanged =
    !isAdmin &&
    (
      programmeId !== (user.programmeId || "") ||
      Number(expectedGraduationYear) !==
        Number(user.expectedGraduationYear || 0)
    );

  const changed =
    name.trim() !== user.name ||
    academicChanged;

  const academicSelectionValid =
    isAdmin ||
    (
      programmeId &&
      expectedGraduationYear &&
      Number.isInteger(Number(expectedGraduationYear))
    );

  // SAVE PROFILE

  function saveProfile(e) {
    e.preventDefault();

    if (!isAdmin && !academicSelectionValid) {
      setError(
        "Please complete your academic information."
      );

      return;
    }

    run(async () => {
      const body = {
        name,
        password: profilePw,
      };

      if (!isAdmin) {
        body.programmeId = programmeId;

        body.expectedGraduationYear =
          Number(expectedGraduationYear);
      }

      const updated = await sendJson(
        `/api/users/${user._id}`,
        "PUT",
        body
      );

      saveUser(updated);

      setUser(updated);

      setData((previous) =>
        previous
          ? {
              ...previous,
              profile: updated,
            }
          : previous
      );

      setName(updated.name);

      setProgrammeId(updated.programmeId || "");

      setExpectedGraduationYear(
        updated.expectedGraduationYear
          ? String(updated.expectedGraduationYear)
          : ""
      );

      setProfilePw("");
    }, "Profile and academic information saved successfully.");
  }

  // PASSWORD VALIDATION

  const checks = [
    {
      ok: newPw.length >= 6,
      text: "At least 6 characters",
    },
    {
      ok: newPw !== "" && newPw !== currentPw,
      text: "Different from the current one",
    },
    {
      ok: newPw !== "" && newPw === confirmPw,
      text: "Both new passwords match",
    },
  ];

  const strength = [
    newPw.length >= 6,
    newPw.length >= 10,
    /[A-Z]/.test(newPw) && /[a-z]/.test(newPw),
    /\d/.test(newPw) && /[^A-Za-z0-9]/.test(newPw),
  ].filter(Boolean).length;

  const pwType = show ? "text" : "password";

  // CHANGE PASSWORD

  function changePassword(e) {
    e.preventDefault();

    run(async () => {
      await sendJson(
        `/api/users/${user._id}/password`,
        "PUT",
        {
          currentPassword: currentPw,
          newPassword: newPw,
        }
      );

      setCurrentPw("");
      setNewPw("");
      setConfirmPw("");
    }, "Password changed. Use the new one next time you sign in.");
  }

  // DOWNLOAD CSV

  function downloadCsv() {
    const rows = [
      ["Company", "Role", "Status", "Notes"],
    ];

    data.applications.forEach((application) =>
      rows.push([
        application.drive?.companyName,
        application.drive?.role,
        application.status,
        application.notes,
      ])
    );

    saveFile(
      "my-applications.csv",
      rows.map((row) => row.map(cell).join(",")).join("\n"),
      "text/csv"
    );
  }

  // DELETE ACCOUNT

  function deleteAccount() {
    setAskDelete(false);

    run(async () => {
      await request(
        `/api/users/${user._id}`,
        {
          method: "DELETE",
          body: JSON.stringify({
            password: deletePw,
          }),
        }
      );

      clearUser();

      navigate("/");
    }, "");
  }

  // SIGN OUT

  function signOut() {
    clearUser();
    navigate("/");
  }

  // ACCOUNT METADATA

  const since = user.createdAt
    ? new Date(user.createdAt).toLocaleDateString()
    : "Not available";

  // MAIN UI

  return (
    <div className="st">

      {/* PROFILE BANNER */}

      <header className="st-banner">
        <div className="st-avatar">
          {user.name.charAt(0).toUpperCase()}
        </div>

        <div className="st-who">
          <h1>{user.name}</h1>

          <p>{user.email}</p>

          <div className="st-chips">
            <span>{isAdmin ? "Admin" : "Student"}</span>

            {user.department && (
              <span>{user.department}</span>
            )}

            {!isAdmin && user.programmeId && (
              <span>
                {academicOptions?.programmes?.find(
                  (p) => p.id === user.programmeId
                )?.degreeType || "Programme"}
              </span>
            )}

            {!isAdmin && user.expectedGraduationYear && (
              <span>Batch {user.expectedGraduationYear}</span>
            )}

            <span>Member since: {since}</span>
          </div>
        </div>

        <button
          className="st-signout"
          onClick={() => setAskSignOut(true)}
        >
          Sign out
        </button>
      </header>

      <div className="st-body">

        {/* ACCOUNT NAVIGATION */}

        <nav className="st-menu">
          {SECTIONS.map((section) => (
            <button
              key={section.key}
              className={`st-item ${
                tab === section.key ? "on" : ""
              } ${
                section.key === "danger" ? "red" : ""
              }`}
              onClick={() =>
                setParams({ tab: section.key })
              }
            >
              <span className="st-icon">
                {section.icon}
              </span>

              <span>
                <strong>{section.label}</strong>
                <small>{section.hint}</small>
              </span>
            </button>
          ))}
        </nav>

        {/* ACCOUNT CONTENT */}

        <section className="st-panel" key={tab}>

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

          {/* OVERVIEW */}

          {tab === "overview" && (
            <>
              <h2>Overview</h2>

              {!isAdmin && data && (
                <div className="st-stats">
                  {[
                    "total",
                    "Applied",
                    "Interview",
                    "Offer",
                    "Rejected",
                  ].map((key) => (
                    <div key={key}>
                      <strong>{data.counts[key]}</strong>

                      <span>
                        {key === "total" ? "Total" : key}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {!isAdmin && !academicProfileComplete && (
                <div className="st-warn">
                  Your academic profile is incomplete.
                  Complete your degree and graduation details
                  to receive eligible placement opportunities.

                  <button
                    type="button"
                    onClick={() =>
                      setParams({ tab: "profile" })
                    }
                  >
                    Complete profile →
                  </button>
                </div>
              )}

              <h3>Quick actions</h3>

              <div className="st-actions">
                <button
                  onClick={() =>
                    setParams({ tab: "profile" })
                  }
                >
                  ✏️ Edit profile
                </button>

                <button
                  onClick={() =>
                    setParams({ tab: "security" })
                  }
                >
                  🔑 Change password
                </button>

                <button
                  onClick={() =>
                    setParams({ tab: "data" })
                  }
                >
                  ⬇️ Download data
                </button>

                <button
                  onClick={() =>
                    navigate(
                      isAdmin ? "/post-drive" : "/deadlines"
                    )
                  }
                >
                  {isAdmin
                    ? "➕ Post a drive"
                    : "⏰ Check deadlines"}
                </button>
              </div>

              <p className="st-note">
                Tip: press Cmd + B to shrink or expand the left menu.
              </p>
            </>
          )}

          {/* APPEARANCE */}

          {tab === "appearance" && (
            <div className="appearance-settings">
              <div className="appearance-heading">
                <div>
                  <span className="appearance-eyebrow">
                    PERSONALISATION
                  </span>

                  <h2>Appearance</h2>

                  <p>
                    Make ApplyTrack feel comfortable for your
                    workspace. Choose the theme you prefer.
                  </p>
                </div>

                <span className="appearance-heading-icon">◐</span>
              </div>

              <div className="appearance-section">
                <h3>Colour theme</h3>

                <p>
                  Your selection is saved automatically and
                  applies throughout the application.
                </p>

                <div className="appearance-options">

                  <button
                    type="button"
                    className={`appearance-option ${
                      selectedTheme === "light" ? "selected" : ""
                    }`}
                    onClick={() => changeTheme("light")}
                    aria-pressed={selectedTheme === "light"}
                  >
                    <div className="appearance-preview light-preview">
                      <div className="preview-sidebar" />
                      <div className="preview-content">
                        <span />
                        <span />
                        <span />
                      </div>
                    </div>

                    <div className="appearance-option-info">
                      <div>
                        <strong>Light mode</strong>
                        <small>Bright, clean and minimal</small>
                      </div>

                      {selectedTheme === "light" && (
                        <span className="appearance-check">✓</span>
                      )}
                    </div>
                  </button>

                  <button
                    type="button"
                    className={`appearance-option ${
                      selectedTheme === "dark" ? "selected" : ""
                    }`}
                    onClick={() => changeTheme("dark")}
                    aria-pressed={selectedTheme === "dark"}
                  >
                    <div className="appearance-preview dark-preview">
                      <div className="preview-sidebar" />
                      <div className="preview-content">
                        <span />
                        <span />
                        <span />
                      </div>
                    </div>

                    <div className="appearance-option-info">
                      <div>
                        <strong>Dark mode</strong>
                        <small>Easy on the eyes in low light</small>
                      </div>

                      {selectedTheme === "dark" && (
                        <span className="appearance-check">✓</span>
                      )}
                    </div>
                  </button>

                </div>
              </div>

              <div className="appearance-note">
                <span>✓</span>
                Your appearance preference is stored on this device.
              </div>
            </div>
          )}

          {/* PROFILE */}

          {tab === "profile" && (
            <form onSubmit={saveProfile}>
              <h2>Profile</h2>

              <p>
                Manage your personal and academic information.
                Confirm your changes with your current password.
              </p>

              {!isAdmin && !academicProfileComplete && (
                <div className="st-warn">
                  Complete your academic profile to help the
                  placement cell identify your eligibility for
                  company recruitment drives.
                </div>
              )}

              {profileLoading ? (
                <p>Loading profile...</p>
              ) : (
                <div className="st-grid">

                  <div className="f">
                    <label>Full name</label>

                    <input
                      value={name}
                      onChange={(e) =>
                        setName(e.target.value)
                      }
                      required
                    />
                  </div>

                  <div className="f">
                    <label>College email (locked)</label>

                    <input
                      value={user.email}
                      disabled
                    />
                  </div>

                  {!isAdmin && (
                    <>
                      {academicLoading && (
                        <p>
                          Loading NIT Warangal academic programmes...
                        </p>
                      )}

                      {academicError && (
                        <div className="alert alert-error">
                          {academicError}
                        </div>
                      )}

                      {academicOptions && (
                        <>
                          <div className="f">
                            <label>Degree</label>

                            <select
                              value={degreeType}
                              onChange={(e) =>
                                handleDegreeChange(e.target.value)
                              }
                              required
                            >
                              <option value="" disabled>
                                Select degree
                              </option>

                              {academicOptions.degreeTypes.map(
                                (degree) => (
                                  <option
                                    key={degree.value}
                                    value={degree.value}
                                  >
                                    {degree.value}
                                  </option>
                                )
                              )}
                            </select>
                          </div>

                          <div className="f">
                            <label>Programme / Specialisation</label>

                            <select
                              value={programmeId}
                              onChange={(e) =>
                                setProgrammeId(e.target.value)
                              }
                              required
                              disabled={!degreeType}
                            >
                              <option value="" disabled>
                                Select programme
                              </option>

                              {availableProgrammes.map(
                                (programme) => (
                                  <option
                                    key={programme.id}
                                    value={programme.id}
                                  >
                                    {programme.programmeName}
                                    {programme.specialisation
                                      ? ` — ${programme.specialisation}`
                                      : ""}
                                  </option>
                                )
                              )}
                            </select>
                          </div>

                          <div className="f">
                            <label>Academic department</label>

                            <input
                              value={
                                selectedAcademicUnit
                                  ? `${selectedAcademicUnit.code} — ${selectedAcademicUnit.name}`
                                  : selectedProgramme?.departmentCode || ""
                              }
                              readOnly
                              placeholder="Automatically determined"
                            />
                          </div>

                          <div className="f">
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
                                <option key={year} value={year}>
                                  {year}
                                </option>
                              ))}
                            </select>
                          </div>
                        </>
                      )}
                    </>
                  )}

                  <div className="f">
                    <label>Current password</label>

                    <input
                      type="password"
                      value={profilePw}
                      onChange={(e) =>
                        setProfilePw(e.target.value)
                      }
                      required
                    />
                  </div>

                </div>
              )}

              {!isAdmin && academicChanged && (
                <p className="st-warn">
                  Changing your academic programme may change
                  which placement drives you are eligible to see.
                </p>
              )}

              <button
                type="submit"
                disabled={
                  busy ||
                  profileLoading ||
                  academicLoading ||
                  !changed ||
                  !profilePw ||
                  !name.trim() ||
                  !academicSelectionValid ||
                  (!isAdmin && Boolean(academicError))
                }
              >
                {busy ? "Saving..." : "Save changes"}
              </button>
            </form>
          )}

          {/* SECURITY */}

          {tab === "security" && (
            <form onSubmit={changePassword}>
              <h2>Security</h2>

              <p>
                Choose a password you do not use anywhere important.
              </p>

              <div className="st-narrow">
                <div className="f">
                  <label>Current password</label>

                  <input
                    type={pwType}
                    value={currentPw}
                    onChange={(e) =>
                      setCurrentPw(e.target.value)
                    }
                  />
                </div>

                <div className="f">
                  <label>New password</label>

                  <input
                    type={pwType}
                    value={newPw}
                    onChange={(e) =>
                      setNewPw(e.target.value)
                    }
                  />
                </div>

                <div className={`st-meter s${strength}`}>
                  <i></i>
                  <i></i>
                  <i></i>
                  <i></i>
                </div>

                <div className="f">
                  <label>Confirm new password</label>

                  <input
                    type={pwType}
                    value={confirmPw}
                    onChange={(e) =>
                      setConfirmPw(e.target.value)
                    }
                  />
                </div>

                <label className="st-show">
                  <input
                    type="checkbox"
                    checked={show}
                    onChange={() => setShow(!show)}
                  />

                  Show passwords
                </label>

                <ul className="st-checks">
                  {checks.map((check) => (
                    <li
                      key={check.text}
                      className={check.ok ? "ok" : ""}
                    >
                      {check.ok ? "✓" : "○"} {check.text}
                    </li>
                  ))}
                </ul>

                <button
                  type="submit"
                  disabled={
                    busy ||
                    !currentPw ||
                    checks.some((check) => !check.ok)
                  }
                >
                  Change password
                </button>
              </div>
            </form>
          )}

          {/* MY DATA */}

          {tab === "data" && (
            <>
              <h2>My data</h2>

              <p>
                Your password is stored only as a scrambled hash
                and is never included.
              </p>

              {!data && !error && <p>Loading...</p>}

              {data && !isAdmin && (
                data.applications.length === 0 ? (
                  <p className="st-note">
                    No applications yet.
                  </p>
                ) : (
                  <div className="st-table">
                    <table>
                      <thead>
                        <tr>
                          <th>Company</th>
                          <th>Role</th>
                          <th>Status</th>
                        </tr>
                      </thead>

                      <tbody>
                        {data.applications.map((application) => (
                          <tr key={application._id}>
                            <td>
                              {application.drive?.companyName || "Removed drive"}
                            </td>

                            <td>
                              {application.drive?.role || "-"}
                            </td>

                            <td>
                              <span
                                className={`badge badge-${application.status}`}
                              >
                                {application.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )
              )}

              {data && (
                <div className="st-row">
                  <button
                    onClick={() =>
                      saveFile(
                        "my-applytrack-data.json",
                        JSON.stringify(data, null, 2),
                        "application/json"
                      )
                    }
                  >
                    Download all (JSON)
                  </button>

                  {!isAdmin && data.applications.length > 0 && (
                    <button onClick={downloadCsv}>
                      Download for Excel (CSV)
                    </button>
                  )}
                </div>
              )}
            </>
          )}

          {/* DANGER ZONE */}

          {tab === "danger" && (
            <form
              className="st-danger"
              onSubmit={(e) => {
                e.preventDefault();
                setAskDelete(true);
              }}
            >
              <h2>Delete account</h2>

              <p>
                This permanently removes your account
                {isAdmin ? "" : " and all your applications"}.
                It cannot be undone.
              </p>

              <div className="st-narrow">
                <div className="f">
                  <label>Type DELETE to continue</label>

                  <input
                    value={deleteWord}
                    onChange={(e) =>
                      setDeleteWord(e.target.value)
                    }
                  />
                </div>

                <div className="f">
                  <label>Your password</label>

                  <input
                    type="password"
                    value={deletePw}
                    onChange={(e) =>
                      setDeletePw(e.target.value)
                    }
                  />
                </div>

                <button
                  type="submit"
                  className="danger-btn"
                  disabled={
                    busy ||
                    deleteWord !== "DELETE" ||
                    !deletePw
                  }
                >
                  Delete my account
                </button>
              </div>
            </form>
          )}

        </section>
      </div>

      {/* DELETE CONFIRMATION */}

      <ConfirmDialog
        open={askDelete}
        icon="🗑️"
        title="Delete your account?"
        message="This cannot be undone."
        cancelText="Keep my account"
        confirmText="Delete forever"
        danger
        onCancel={() => setAskDelete(false)}
        onConfirm={deleteAccount}
      />

      {/* SIGN OUT CONFIRMATION */}

      <ConfirmDialog
        open={askSignOut}
        icon="👋"
        title="Sign out?"
        message="You will need your email and password to get back in."
        cancelText="Stay signed in"
        confirmText="Sign out"
        danger
        onCancel={() => setAskSignOut(false)}
        onConfirm={signOut}
      />

    </div>
  );
}

export default Account;
