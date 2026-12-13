import { useState } from "react";

const API_URL = "http://localhost:5001";
const DEPARTMENTS = ["CSE", "ECE", "EEE", "MECH", "CIVIL", "CHEM", "MME", "BIOTECH"];

const EMPTY_FORM = {
  companyName: "",
  role: "",
  driveType: "Full-time",
  packageLPA: "",
  stipend: "",
  location: "",
  workMode: "On-site",
  minCGPA: "",
  lastDate: "",
  description: "",
};

function PostDrive() {
  const user = JSON.parse(localStorage.getItem("user"));

  const [form, setForm] = useState(EMPTY_FORM);
  const [departments, setDepartments] = useState([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  if (user.role !== "admin") {
    return <p>Only admins can post drives.</p>;
  }

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  function toggleDepartment(dept) {
    if (departments.includes(dept)) {
      setDepartments(departments.filter((d) => d !== dept));
    } else {
      setDepartments([...departments, dept]);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setMessage("");
    setSaving(true);

    const data = { userId: user._id, eligibleDepartments: departments };
    for (const key in form) {
      if (form[key] !== "") data[key] = form[key];
    }

    try {
      const response = await fetch(`${API_URL}/api/drives`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const result = await response.json();

      if (!response.ok) {
        setError(result.message || "Could not post drive");
      } else {
        setMessage("Drive posted successfully!");
        setForm(EMPTY_FORM); // clear the form for the next drive
        setDepartments([]);
      }
    } catch (err) {
      setError("Cannot reach the server. Is it running?");
    }
    setSaving(false);
  }

  return (
    <div>
      <h1>Post a drive</h1>
      <p>Fill in the details and students from the chosen departments will see it instantly.</p>

      {message && <div className="alert alert-success">{message}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      <div className="post-layout">
        <form className="post-form" onSubmit={handleSubmit}>
          {/* Section 1 */}
          <div className="form-section">
            <div className="section-title">
              <span className="step-num">1</span> Company and role
            </div>
            <div className="form-grid">
              <div className="f">
                <label>Company name</label>
                <input name="companyName" value={form.companyName} onChange={handleChange} placeholder="e.g. Google" />
              </div>
              <div className="f">
                <label>Role</label>
                <input name="role" value={form.role} onChange={handleChange} placeholder="e.g. Software Engineer" />
              </div>
              <div className="f">
                <label>Drive type</label>
                <select name="driveType" value={form.driveType} onChange={handleChange}>
                  <option>Full-time</option>
                  <option>Internship</option>
                  <option>Internship + Full-time</option>
                </select>
              </div>
              <div className="f">
                <label>Work mode</label>
                <select name="workMode" value={form.workMode} onChange={handleChange}>
                  <option>On-site</option>
                  <option>Hybrid</option>
                  <option>Remote</option>
                </select>
              </div>
              <div className="f full">
                <label>Location</label>
                <input name="location" value={form.location} onChange={handleChange} placeholder="e.g. Bangalore" />
              </div>
            </div>
          </div>

          {/* Section 2 */}
          <div className="form-section">
            <div className="section-title">
              <span className="step-num">2</span> Pay
            </div>
            <div className="form-grid">
              <div className="f">
                <label>Package (LPA)</label>
                <input type="number" name="packageLPA" value={form.packageLPA} onChange={handleChange} placeholder="e.g. 12" />
              </div>
              <div className="f">
                <label>Stipend (Rs per month)</label>
                <input type="number" name="stipend" value={form.stipend} onChange={handleChange} placeholder="For internships" />
              </div>
            </div>
          </div>

          {/* Section 3 */}
          <div className="form-section">
            <div className="section-title">
              <span className="step-num">3</span> Requirements
            </div>
            <div className="form-grid">
              <div className="f">
                <label>Minimum CGPA</label>
                <input type="number" step="0.1" name="minCGPA" value={form.minCGPA} onChange={handleChange} placeholder="e.g. 7.5" />
              </div>
              <div className="f">
                <label>Last date to apply</label>
                <input type="date" name="lastDate" value={form.lastDate} onChange={handleChange} />
              </div>
              <div className="f full">
                <label>Description</label>
                <textarea name="description" value={form.description} onChange={handleChange} placeholder="Anything students should know: rounds, skills, bond, and so on" />
              </div>
            </div>
          </div>

          {/* Section 4 */}
          <div className="form-section">
            <div className="section-title">
              <span className="step-num">4</span> Who can apply?
            </div>
            <div className="chips">
              {["ALL", ...DEPARTMENTS].map((dept) => (
                <button
                  type="button"
                  key={dept}
                  className={departments.includes(dept) ? "chip chip-on" : "chip"}
                  onClick={() => toggleDepartment(dept)}
                >
                  {dept}
                </button>
              ))}
            </div>
            <p className="hint">Tap one or more departments, or choose ALL to open it to everyone.</p>
          </div>

          <button type="submit" className="post-btn" disabled={saving}>
            {saving ? "Posting..." : "Post drive"}
          </button>
        </form>

        {/* Live preview */}
        <div className="preview">
          <div className="preview-label">Live preview</div>
          <div className="card preview-card">
            <div className="card-header">
              <div>
                <h3>{form.companyName || "Company name"}</h3>
                <p className="card-sub">{form.role || "Role"}</p>
              </div>
              <span className="tag">{form.driveType}</span>
            </div>
            <div className="details">
              {form.packageLPA && <div><span>Package</span>{form.packageLPA} LPA</div>}
              {form.stipend && <div><span>Stipend</span>Rs {form.stipend}/month</div>}
              {form.location && <div><span>Location</span>{form.location}</div>}
              <div><span>Work mode</span>{form.workMode}</div>
              <div><span>Minimum CGPA</span>{form.minCGPA || 0}</div>
              <div>
                <span>Eligible</span>
                {departments.length > 0 ? departments.join(", ") : "Not chosen yet"}
              </div>
              <div>
                <span>Last date</span>
                {form.lastDate ? new Date(form.lastDate).toLocaleDateString() : "Not set"}
              </div>
            </div>
            {form.description && <p>{form.description}</p>}
            <div className="card-footer">
              <span className="fake-btn">Apply</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default PostDrive;