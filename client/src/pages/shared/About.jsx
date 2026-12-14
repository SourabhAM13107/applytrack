import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { request } from "../../api/api";
import { getUser } from "../../utils/user";
import "./about.css";

// ---------- Page content (edit the words here) ----------

const JOURNEY = {
  student: [
    { icon: "🪪", title: "Create account", text: "Register with your @student.nitw.ac.in email, a password and your department.", tip: "Your department decides which drives you can see." },
    { icon: "🔎", title: "Discover drives", text: "Only drives open to your branch (or to ALL) appear. Search by company or role, filter by type and sort.", tip: "Sort by package to see the highest paying drives first." },
    { icon: "🚀", title: "Apply", text: "One click records your application. Duplicate and late applications are blocked.", tip: "Check the minimum CGPA on the card before you apply." },
    { icon: "📈", title: "Track", text: "Move each application through Applied, Interview, Offer or Rejected and keep notes.", tip: "Write interview questions in the notes while they are fresh." },
    { icon: "🏆", title: "Stay ahead", text: "The Dashboard and Deadlines pages show what is closing soon and where you stand.", tip: "Open Deadlines once a day during placement season." },
  ],
  admin: [
    { icon: "🛡️", title: "Secure access", text: "Admin accounts need an @admin.nitw.ac.in email and the secret admin code.", tip: "Share the code only with the placement cell." },
    { icon: "✍️", title: "Post a drive", text: "Fill company, role, pay, requirements and eligible departments, with a live preview.", tip: "A clear description saves students from asking the same questions." },
    { icon: "🎯", title: "Reach the right students", text: "Each drive is shown only to the departments you select.", tip: "Choose ALL only when every branch can really apply." },
    { icon: "📊", title: "Monitor", text: "Overview shows open and closed drives with the applicant count for each.", tip: "Delete test drives so students see only real ones." },
  ],
};

const FEATURES = [
  { group: "Discover", icon: "💼", title: "Smart drive list", short: "Only what you are eligible for.", points: ["Filtered by department on the server", "Search by company or role", "Filter by drive type", "Sort by date, package or CGPA"], link: "/drives", role: "student" },
  { group: "Track", icon: "📝", title: "Application tracker", short: "Every stage in one place.", points: ["Applied, Interview, Offer, Rejected", "Private notes box for each company", "Colour-coded status badges"], link: "/my-applications", role: "student" },
  { group: "Track", icon: "📊", title: "Live dashboard", short: "Your season at a glance.", points: ["Count cards for each status", "Status bars", "Next three deadlines"], link: "/dashboard", role: "student" },
  { group: "Track", icon: "⏰", title: "Deadline timeline", short: "See what is closing next.", points: ["Countdown to the nearest deadline", "Grouped by urgency", "Apply straight from the list"], link: "/deadlines", role: "student" },
  { group: "Manage", icon: "➕", title: "Drive publisher", short: "Post in under a minute.", points: ["Four simple sections", "Department chips", "Live preview while typing"], link: "/post-drive", role: "admin" },
  { group: "Manage", icon: "🗂️", title: "Admin overview", short: "All drives, one screen.", points: ["Open and closed counts", "Applicants per drive", "Delete with its applications"], link: "/admin", role: "admin" },
  { group: "Account", icon: "⚙️", title: "Your settings", short: "You control your data.", points: ["Edit your profile", "Change your password", "Download your data as JSON", "Delete your account"], link: "/account" },
];

const GROUPS = ["All", "Discover", "Track", "Manage", "Account"];

const STAGES = [
  { name: "Applied", icon: "📨", text: "You have applied. Revise your resume and basics while you wait." },
  { name: "Interview", icon: "🎤", text: "You are shortlisted. Note the round dates and topics in your notes." },
  { name: "Offer", icon: "🎉", text: "You got it. Record the details of the offer in your notes." },
  { name: "Rejected", icon: "💪", text: "Not this one. Write down what was asked, it helps in the next drive." },
];

const STACK = [
  { name: "React", job: "Draws the pages you see", icon: "⚛️" },
  { name: "Express + Node.js", job: "Checks rules and answers requests", icon: "🛠️" },
  { name: "MongoDB Atlas", job: "Stores users, drives and applications", icon: "🗄️" },
];

const FAQS = [
  { q: "Why can't I see a drive my friend can see?", a: "Drives are filtered by department. If your branch is not in the eligible list, the drive is hidden from you." },
  { q: "Does Apply send my resume to the company?", a: "No. It records the application inside ApplyTrack. Follow the placement cell's instructions to submit documents." },
  { q: "Is the minimum CGPA checked automatically?", a: "Not yet. It is shown on each drive, so please check it yourself before applying." },
  { q: "Who changes my application status?", a: "You do, from My Applications. It is your personal tracker." },
  { q: "Is my password safe?", a: "It is stored as a bcrypt hash, not as plain text. This is still a learning project without login tokens, so do not reuse an important password." },
];

const ROADMAP = [
  { state: "done", title: "Core portal", text: "Accounts, drives, eligibility and tracking" },
  { state: "done", title: "Better experience", text: "Dashboard, deadlines, settings and sliding menu" },
  { state: "next", title: "Stronger security", text: "Login tokens (JWT) and email verification" },
  { state: "later", title: "Go further", text: "Edit drives, CGPA check and online deployment" },
];

// A drive stays open until the end of its last date (India time)
function isOpen(drive) {
  const closes = new Date(drive.lastDate);
  closes.setUTCHours(18, 29, 59, 999);
  return closes >= new Date();
}

// ---------- The page ----------

function About() {
  const user = getUser();
  const isAdmin = user.role === "admin";

  const [drives, setDrives] = useState(null); // null = not loaded
  const [view, setView] = useState(isAdmin ? "admin" : "student");
  const [step, setStep] = useState(0);
  const [group, setGroup] = useState("All");
  const [openCard, setOpenCard] = useState(null);
  const [stage, setStage] = useState(0);
  const [openFaq, setOpenFaq] = useState(0);

  // Real numbers from the database, using routes we already have
  useEffect(() => {
    const path = isAdmin
      ? `/api/drives/admin/all?userId=${user._id}`
      : `/api/drives?userId=${user._id}`;
    request(path)
      .then(setDrives)
      .catch(() => setDrives(null));
  }, []);

  const list = drives || [];
  const openCount = list.filter(isOpen).length;
  const companies = new Set(list.map((d) => d.companyName.toLowerCase())).size;
  const topPackage = Math.max(0, ...list.map((d) => d.packageLPA || 0));
  const last = isAdmin
    ? { value: list.reduce((sum, d) => sum + d.applicants, 0), label: "Total applicants" }
    : { value: list.filter((d) => d.applied).length, label: "You applied to" };

  const stats = [
    { value: openCount, label: isAdmin ? "Drives open now" : "Open for you" },
    { value: companies, label: "Companies" },
    { value: topPackage ? `${topPackage} LPA` : "—", label: "Highest package" },
    last,
  ];

  const steps = JOURNEY[view];
  const current = steps[step];
  const shown = FEATURES.filter((f) => group === "All" || f.group === group);

  function changeView(next) {
    setView(next);
    setStep(0);
  }

  return (
    <div className="ab">
      {/* Hero */}
      <section className="ab-hero">
        <span className="ab-chip">Built for NIT Warangal</span>
        <h1>
          Placement season,
          <br />
          <em>without the chaos.</em>
        </h1>
        <p>
          Drive details get scattered across mails and messages. ApplyTrack puts the
          role, package, eligibility and last date in one place, and remembers where
          you stand with each company.
        </p>
        <div className="ab-hero-actions">
          <Link className="ab-btn ab-btn-light" to={isAdmin ? "/post-drive" : "/drives"}>
            {isAdmin ? "Post a drive" : "Explore drives"}
          </Link>
          <Link className="ab-btn ab-btn-ghost" to={isAdmin ? "/admin" : "/dashboard"}>
            {isAdmin ? "Open overview" : "My dashboard"}
          </Link>
        </div>
      </section>

      {/* Live numbers */}
      {drives && (
        <section className="ab-stats">
          {stats.map((s) => (
            <div key={s.label} className="ab-stat">
              <strong>{s.value}</strong>
              <span>{s.label}</span>
            </div>
          ))}
        </section>
      )}

      {/* How it works */}
      <section className="ab-section">
        <div className="ab-head">
          <div>
            <h2>How it works</h2>
            <p>Click any step to see the details.</p>
          </div>
          <div className="ab-switch">
            {["student", "admin"].map((v) => (
              <button key={v} className={view === v ? "on" : ""} onClick={() => changeView(v)}>
                {v === "student" ? "Student" : "Admin"}
              </button>
            ))}
          </div>
        </div>

        <div className="ab-steps">
          {steps.map((s, i) => (
            <button
              key={s.title}
              className={i === step ? "ab-step on" : i < step ? "ab-step past" : "ab-step"}
              onClick={() => setStep(i)}
            >
              <span>{s.icon}</span>
              {s.title}
            </button>
          ))}
        </div>

        <div className="ab-detail" key={view + step}>
          <div className="ab-detail-icon">{current.icon}</div>
          <div>
            <small>Step {step + 1} of {steps.length}</small>
            <h3>{current.title}</h3>
            <p>{current.text}</p>
            <div className="ab-tip">💡 {current.tip}</div>
          </div>
          <button className="ab-next" onClick={() => setStep((step + 1) % steps.length)}>
            {step === steps.length - 1 ? "Start again" : "Next step →"}
          </button>
        </div>
      </section>

      {/* Feature explorer */}
      <section className="ab-section">
        <div className="ab-head">
          <div>
            <h2>Explore the features</h2>
            <p>Tap a card to open it.</p>
          </div>
          <div className="ab-switch">
            {GROUPS.map((g) => (
              <button key={g} className={group === g ? "on" : ""} onClick={() => setGroup(g)}>
                {g}
              </button>
            ))}
          </div>
        </div>

        <div className="ab-features">
          {shown.map((f) => {
            const expanded = openCard === f.title;
            const canVisit = !f.role || f.role === user.role;
            return (
              <div key={f.title} className={expanded ? "ab-feature on" : "ab-feature"}>
                <button className="ab-feature-top" onClick={() => setOpenCard(expanded ? null : f.title)}>
                  <span className="ab-feature-icon">{f.icon}</span>
                  <span>
                    <strong>{f.title}</strong>
                    <small>{f.short}</small>
                  </span>
                  <span className="ab-plus">{expanded ? "−" : "+"}</span>
                </button>
                {expanded && (
                  <div className="ab-feature-body">
                    <ul>
                      {f.points.map((p) => (
                        <li key={p}>{p}</li>
                      ))}
                    </ul>
                    {canVisit ? (
                      <Link to={f.link}>Try it →</Link>
                    ) : (
                      <em>Available to {f.role} accounts</em>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Application journey */}
      <section className="ab-section">
        <h2>Life of an application</h2>
        <p>Every application moves through these stages.</p>
        <div className="ab-pipeline">
          {STAGES.map((s, i) => (
            <button
              key={s.name}
              className={`ab-stage ab-${s.name} ${i === stage ? "on" : ""}`}
              onClick={() => setStage(i)}
            >
              <span>{s.icon}</span>
              {s.name}
            </button>
          ))}
        </div>
        <div className={`ab-stage-text ab-${STAGES[stage].name}`}>{STAGES[stage].text}</div>
      </section>

      {/* Under the hood */}
      <section className="ab-section ab-dark">
        <h2>Under the hood</h2>
        <p>A MERN app: each click travels this path and back.</p>
        <div className="ab-stack">
          {STACK.map((s) => (
            <div key={s.name} className="ab-node">
              <span>{s.icon}</span>
              <strong>{s.name}</strong>
              <small>{s.job}</small>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ and roadmap */}
      <div className="ab-two">
        <section className="ab-section">
          <h2>Questions</h2>
          {FAQS.map((f, i) => (
            <div key={f.q} className="ab-faq">
              <button onClick={() => setOpenFaq(openFaq === i ? null : i)}>
                {f.q}
                <span>{openFaq === i ? "−" : "+"}</span>
              </button>
              {openFaq === i && <p>{f.a}</p>}
            </div>
          ))}
        </section>

        <section className="ab-section">
          <h2>Roadmap</h2>
          <ul className="ab-road">
            {ROADMAP.map((r) => (
              <li key={r.title} className={r.state}>
                <strong>{r.title}</strong>
                <span className="ab-tag">{r.state}</span>
                <p>{r.text}</p>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

export default About;