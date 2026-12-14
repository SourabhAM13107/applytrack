import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { request, sendJson } from "../../api/api";
import { getUser, saveUser, clearUser } from "../../utils/user";
import { DEPARTMENTS } from "../../utils/constants";
import ConfirmDialog from "../../components/ConfirmDialog";
import "./account.css";

const SECTIONS = [
  { key: "overview", icon: "✨", label: "Overview", hint: "Your account at a glance" },
  { key: "profile", icon: "👤", label: "Profile", hint: "Name and department" },
  { key: "security", icon: "🔒", label: "Security", hint: "Password" },
  { key: "data", icon: "🗂️", label: "My data", hint: "View and download" },
  { key: "danger", icon: "⚠️", label: "Danger zone", hint: "Delete account" },
];

// Makes the downloaded files
function saveFile(name, text, type) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([text], { type }));
  link.download = name;
  link.click();
  URL.revokeObjectURL(link.href);
}

// Wraps a value safely for a spreadsheet cell
function cell(value) {
  let text = String(value ?? "");
  if (/^[=+\-@]/.test(text)) text = "'" + text;
  return `"${text.replace(/"/g, '""')}"`;
}

function Account() {
  const [user, setUser] = useState(getUser());
  const navigate = useNavigate();
  const isAdmin = user.role === "admin";

  const [params, setParams] = useSearchParams();
  const tab = SECTIONS.some((s) => s.key === params.get("tab")) ? params.get("tab") : "overview";

  const [data, setData] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const [name, setName] = useState(user.name);
  const [department, setDepartment] = useState(user.department || "CSE");
  const [profilePw, setProfilePw] = useState("");

  const [currentPw, setCurrentPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [show, setShow] = useState(false);

  const [deleteWord, setDeleteWord] = useState("");
  const [deletePw, setDeletePw] = useState("");
  const [askDelete, setAskDelete] = useState(false);
  const [askSignOut, setAskSignOut] = useState(false);

  useEffect(() => {
    request(`/api/users/${user._id}/data`)
      .then(setData)
      .catch((err) => setError(err.message));
  }, []);

  // Clear messages and passwords when moving between sections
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

  // Runs a server action and shows the result
  async function run(action, success) {
    setMessage("");
    setError("");
    setBusy(true);
    try {
      await action();
      setMessage(success);
    } catch (err) {
      setError(err.message);
    }
    setBusy(false);
  }

  const changed = name.trim() !== user.name || (!isAdmin && department !== user.department);

  function saveProfile(e) {
    e.preventDefault();
    run(async () => {
      const updated = await sendJson(`/api/users/${user._id}`, "PUT", {
        name,
        department: isAdmin ? undefined : department,
        password: profilePw,
      });
      saveUser(updated);
      setUser(updated);
      setProfilePw("");
    }, "Profile saved. The top bar and menu update when you open another page.");
  }

  const checks = [
    { ok: newPw.length >= 6, text: "At least 6 characters" },
    { ok: newPw !== "" && newPw !== currentPw, text: "Different from the current one" },
    { ok: newPw !== "" && newPw === confirmPw, text: "Both new passwords match" },
  ];
  const strength = [
    newPw.length >= 6,
    newPw.length >= 10,
    /[A-Z]/.test(newPw) && /[a-z]/.test(newPw),
    /\d/.test(newPw) && /[^A-Za-z0-9]/.test(newPw),
  ].filter(Boolean).length;

  function changePassword(e) {
    e.preventDefault();
    run(async () => {
      await sendJson(`/api/users/${user._id}/password`, "PUT", {
        currentPassword: currentPw,
        newPassword: newPw,
      });
      setCurrentPw("");
      setNewPw("");
      setConfirmPw("");
    }, "Password changed. Use the new one next time you sign in.");
  }

  function downloadCsv() {
    const rows = [["Company", "Role", "Status", "Notes"]];
    data.applications.forEach((a) =>
      rows.push([a.drive?.companyName, a.drive?.role, a.status, a.notes])
    );
    saveFile("my-applications.csv", rows.map((r) => r.map(cell).join(",")).join("\n"), "text/csv");
  }

  function deleteAccount() {
    setAskDelete(false);
    run(async () => {
      await request(`/api/users/${user._id}`, {
        method: "DELETE",
        body: JSON.stringify({ password: deletePw }),
      });
      clearUser();
      navigate("/");
    }, "");
  }

  function signOut() {
    clearUser();
    navigate("/");
  }

  const since = user.createdAt ? new Date(user.createdAt).toLocaleDateString() : "Not available";
  const pwType = show ? "text" : "password";

  return (
    <div className="st">
      <header className="st-banner">
        <div className="st-avatar">{user.name.charAt(0).toUpperCase()}</div>
        <div className="st-who">
          <h1>{user.name}</h1>
          <p>{user.email}</p>
          <div className="st-chips">
            <span>{isAdmin ? "Admin" : "Student"}</span>
            {user.department && <span>{user.department}</span>}
            <span>Member since: {since}</span>
          </div>
        </div>
        <button className="st-signout" onClick={() => setAskSignOut(true)}>Sign out</button>
      </header>

      <div className="st-body">
        <nav className="st-menu">
          {SECTIONS.map((s) => (
            <button
              key={s.key}
              className={`st-item ${tab === s.key ? "on" : ""} ${s.key === "danger" ? "red" : ""}`}
              onClick={() => setParams({ tab: s.key })}
            >
              <span className="st-icon">{s.icon}</span>
              <span>
                <strong>{s.label}</strong>
                <small>{s.hint}</small>
              </span>
            </button>
          ))}
        </nav>

        <section className="st-panel" key={tab}>
          {message && <div className="alert alert-success">{message}</div>}
          {error && <div className="alert alert-error">{error}</div>}

          {tab === "overview" && (
            <>
              <h2>Overview</h2>
              {!isAdmin && data && (
                <div className="st-stats">
                  {["total", "Applied", "Interview", "Offer", "Rejected"].map((k) => (
                    <div key={k}>
                      <strong>{data.counts[k]}</strong>
                      <span>{k === "total" ? "Total" : k}</span>
                    </div>
                  ))}
                </div>
              )}
              <h3>Quick actions</h3>
              <div className="st-actions">
                <button onClick={() => setParams({ tab: "profile" })}>✏️ Edit profile</button>
                <button onClick={() => setParams({ tab: "security" })}>🔑 Change password</button>
                <button onClick={() => setParams({ tab: "data" })}>⬇️ Download data</button>
                <button onClick={() => navigate(isAdmin ? "/post-drive" : "/deadlines")}>
                  {isAdmin ? "➕ Post a drive" : "⏰ Check deadlines"}
                </button>
              </div>
              <p className="st-note">Tip: press Cmd + B to shrink or expand the left menu.</p>
            </>
          )}

          {tab === "profile" && (
            <form onSubmit={saveProfile}>
              <h2>Profile</h2>
              <p>Change your details, then confirm with your password.</p>
              <div className="st-grid">
                <div className="f">
                  <label>Full name</label>
                  <input value={name} onChange={(e) => setName(e.target.value)} />
                </div>
                <div className="f">
                  <label>College email (locked)</label>
                  <input value={user.email} disabled />
                </div>
                {!isAdmin && (
                  <div className="f">
                    <label>Department</label>
                    <select value={department} onChange={(e) => setDepartment(e.target.value)}>
                      {DEPARTMENTS.map((d) => (
                        <option key={d}>{d}</option>
                      ))}
                    </select>
                  </div>
                )}
                <div className="f">
                  <label>Current password</label>
                  <input type="password" value={profilePw} onChange={(e) => setProfilePw(e.target.value)} />
                </div>
              </div>
              {!isAdmin && department !== user.department && (
                <p className="st-warn">Changing department changes which drives you can see.</p>
              )}
              <button type="submit" disabled={busy || !changed || !profilePw || !name.trim()}>
                Save changes
              </button>
            </form>
          )}

          {tab === "security" && (
            <form onSubmit={changePassword}>
              <h2>Security</h2>
              <p>Choose a password you do not use anywhere important.</p>
              <div className="st-narrow">
                <div className="f">
                  <label>Current password</label>
                  <input type={pwType} value={currentPw} onChange={(e) => setCurrentPw(e.target.value)} />
                </div>
                <div className="f">
                  <label>New password</label>
                  <input type={pwType} value={newPw} onChange={(e) => setNewPw(e.target.value)} />
                </div>
                <div className={`st-meter s${strength}`}><i></i><i></i><i></i><i></i></div>
                <div className="f">
                  <label>Confirm new password</label>
                  <input type={pwType} value={confirmPw} onChange={(e) => setConfirmPw(e.target.value)} />
                </div>
                <label className="st-show">
                  <input type="checkbox" checked={show} onChange={() => setShow(!show)} /> Show passwords
                </label>
                <ul className="st-checks">
                  {checks.map((c) => (
                    <li key={c.text} className={c.ok ? "ok" : ""}>{c.ok ? "✓" : "○"} {c.text}</li>
                  ))}
                </ul>
                <button type="submit" disabled={busy || !currentPw || checks.some((c) => !c.ok)}>
                  Change password
                </button>
              </div>
            </form>
          )}

          {tab === "data" && (
            <>
              <h2>My data</h2>
              <p>Your password is stored only as a scrambled hash and is never included.</p>
              {!data && !error && <p>Loading...</p>}
              {data && !isAdmin && (
                data.applications.length === 0 ? (
                  <p className="st-note">No applications yet.</p>
                ) : (
                  <div className="st-table">
                    <table>
                      <thead>
                        <tr><th>Company</th><th>Role</th><th>Status</th></tr>
                      </thead>
                      <tbody>
                        {data.applications.map((a) => (
                          <tr key={a._id}>
                            <td>{a.drive?.companyName || "Removed drive"}</td>
                            <td>{a.drive?.role || "-"}</td>
                            <td><span className={`badge badge-${a.status}`}>{a.status}</span></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )
              )}
              {data && (
                <div className="st-row">
                  <button onClick={() => saveFile("my-applytrack-data.json", JSON.stringify(data, null, 2), "application/json")}>
                    Download all (JSON)
                  </button>
                  {!isAdmin && data.applications.length > 0 && (
                    <button onClick={downloadCsv}>Download for Excel (CSV)</button>
                  )}
                </div>
              )}
            </>
          )}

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
                This permanently removes your account{isAdmin ? "" : " and all your applications"}.
                It cannot be undone.
              </p>
              <div className="st-narrow">
                <div className="f">
                  <label>Type DELETE to continue</label>
                  <input value={deleteWord} onChange={(e) => setDeleteWord(e.target.value)} />
                </div>
                <div className="f">
                  <label>Your password</label>
                  <input type="password" value={deletePw} onChange={(e) => setDeletePw(e.target.value)} />
                </div>
                <button type="submit" className="danger-btn" disabled={busy || deleteWord !== "DELETE" || !deletePw}>
                  Delete my account
                </button>
              </div>
            </form>
          )}
        </section>
      </div>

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