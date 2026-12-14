
import { useState, useEffect } from "react";
import { request, sendJson } from "../../api/api";
import { getUser } from "../../utils/user";

function MyApplications() {
  const user = getUser();

  const [applications, setApplications] = useState([]);
  const [edits, setEdits] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [savingId, setSavingId] = useState(null);

  async function loadApplications(showLoader = true) {
    if (showLoader) setLoading(true);
    setError("");

    try {
      const data = await request(
        `/api/applications?userId=${encodeURIComponent(user?._id || "")}`
      );

      const safeApplications = Array.isArray(data) ? data : [];
      setApplications(safeApplications);

      const startingEdits = {};
      safeApplications.forEach((app) => {
        startingEdits[app._id] = {
          notes: app.notes || "",
        };
      });

      setEdits(startingEdits);
    } catch (err) {
      setError(err.message || "Unable to load your applications.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadApplications();

    // Load applications for the current signed-in user.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?._id]);

  function handleChange(appId, value) {
    setEdits((current) => ({
      ...current,
      [appId]: {
        ...current[appId],
        notes: value,
      },
    }));
  }

  async function handleSave(appId) {
    setMessage("");
    setError("");
    setSavingId(appId);

    try {
      await sendJson(`/api/applications/${appId}`, "PUT", {
        userId: user._id,
        notes: edits[appId]?.notes || "",
      });

      setMessage("Your notes have been saved successfully.");
      await loadApplications(false);
    } catch (err) {
      setError(err.message || "Unable to save your notes.");
    } finally {
      setSavingId(null);
    }
  }

  function formatDate(value) {
    if (!value) return "Not specified";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "Not specified";

    return date.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  }

  function getStatusClass(status) {
    return (status || "Applied").toLowerCase().replace(/\s+/g, "-");
  }

  if (loading) {
    return (
      <div className="my-applications-loading">
        <div className="my-applications-spinner" />
        <p>Loading your application history...</p>
      </div>
    );
  }

  return (
    <div className="my-applications-page">
      <header className="my-applications-heading">
        <div>
          <span className="admin-eyebrow">CAREER TRACKER</span>
          <h1>My Applications</h1>
          <p>
            Keep track of your placement applications, monitor their
            progress, and maintain personal notes.
          </p>
        </div>

        <div className="my-applications-count">
          <strong>{applications.length}</strong>
          <span>Total applications</span>
        </div>
      </header>

      {message && (
        <div className="my-applications-alert success" role="status">
          <span>✓</span>
          {message}
        </div>
      )}

      {error && (
        <div className="my-applications-alert error" role="alert">
          <span>!</span>
          {error}
        </div>
      )}

      <section className="my-applications-summary">
        <div className="my-applications-summary-card">
          <span className="summary-icon">▤</span>
          <div>
            <strong>{applications.length}</strong>
            <span>Applications submitted</span>
          </div>
        </div>

        <div className="my-applications-summary-card">
          <span className="summary-icon">◷</span>
          <div>
            <strong>
              {applications.filter(
                (app) => getStatusClass(app.status) === "interview"
              ).length}
            </strong>
            <span>Interviews</span>
          </div>
        </div>

        <div className="my-applications-summary-card">
          <span className="summary-icon">✦</span>
          <div>
            <strong>
              {applications.filter(
                (app) => getStatusClass(app.status) === "offer"
              ).length}
            </strong>
            <span>Offers received</span>
          </div>
        </div>
      </section>

      <div className="my-applications-section-heading">
        <div>
          <h2>Application history</h2>
          <p>
            {applications.length
              ? `You have ${applications.length} recorded application${applications.length === 1 ? "" : "s"}.`
              : "Your submitted placement applications will appear here."}
          </p>
        </div>
      </div>

      {applications.length === 0 ? (
        <div className="my-applications-empty">
          <div className="my-applications-empty-icon">▤</div>
          <h3>No applications yet</h3>
          <p>
            You haven't applied to any placement drives yet.
            Explore available opportunities and submit your first application.
          </p>
          <a href="/drives" className="my-applications-explore-link">
            Explore placement drives →
          </a>
        </div>
      ) : (
        <div className="my-applications-list">
          {applications.map((app) => {
            const drive = app.drive || {};
            const status = app.status || "Applied";
            const statusClass = getStatusClass(status);

            return (
              <article
                key={app._id}
                className="my-application-card"
              >
                <div className="my-application-card-top">
                  <div className="my-application-company">
                    <div className="my-application-company-mark">
                      {(drive.companyName || "C")
                        .charAt(0)
                        .toUpperCase()}
                    </div>

                    <div>
                      <h3>{drive.companyName || "Company"}</h3>
                      <p>{drive.role || "Role not specified"}</p>
                    </div>
                  </div>

                  <span
                    className={`my-application-status ${statusClass}`}
                  >
                    <span className="status-dot" />
                    {status}
                  </span>
                </div>

                <div className="my-application-details">
                  {drive.packageLPA !== undefined && (
                    <div>
                      <span>Package</span>
                      <strong>{drive.packageLPA} LPA</strong>
                    </div>
                  )}

                  <div>
                    <span>Applied on</span>
                    <strong>{formatDate(app.appliedDate)}</strong>
                  </div>

                  <div>
                    <span>Application deadline</span>
                    <strong>{formatDate(drive.lastDate)}</strong>
                  </div>

                  {drive.location && (
                    <div>
                      <span>Location</span>
                      <strong>{drive.location}</strong>
                    </div>
                  )}
                </div>

                <div className="my-application-notes">
                  <div className="my-application-notes-heading">
                    <label htmlFor={`notes-${app._id}`}>
                      Personal notes
                    </label>
                    <span>Private application notes</span>
                  </div>

                  <textarea
                    id={`notes-${app._id}`}
                    value={edits[app._id]?.notes || ""}
                    onChange={(e) =>
                      handleChange(app._id, e.target.value)
                    }
                    placeholder="Add interview dates, preparation notes, contact details, or reminders..."
                    rows={3}
                  />

                  <div className="my-application-card-footer">
                    <span>
                      {edits[app._id]?.notes?.length || 0} characters
                    </span>

                    <button
                      type="button"
                      onClick={() => handleSave(app._id)}
                      disabled={
                        savingId !== null ||
                        !edits[app._id] ||
                        edits[app._id].notes === (app.notes || "")
                      }
                    >
                      {savingId === app._id
                        ? "Saving..."
                        : "Save notes →"}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default MyApplications;
