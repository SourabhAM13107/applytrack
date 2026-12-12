import { useState } from "react";

const API_URL = "http://localhost:5001";
const DEPARTMENTS = ["CSE", "ECE", "EEE", "MECH", "CIVIL", "CHEM", "MME", "BIOTECH"];

function PostDrive() {
  const user = JSON.parse(localStorage.getItem("user"));

  const [form, setForm] = useState({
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
  });
  const [departments, setDepartments] = useState([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  if (user.role !== "admin") {
    return <p>Only admins can post drives.</p>;
  }

  // Updates one field of the form
  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  // Adds or removes a department from the ticked list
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

    // Build the data, leaving out empty optional fields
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
        return;
      }

      setMessage("Drive posted successfully!");
    } catch (err) {
      setError("Cannot reach the server. Is it running?");
    }
  }

  return (
    <div>
      <h1>Post a drive</h1>
      {message && <p style={{ color: "green" }}>{message}</p>}
      {error && <p style={{ color: "red" }}>{error}</p>}

      <form onSubmit={handleSubmit}>
        <div>
          <label>Company name </label>
          <input name="companyName" value={form.companyName} onChange={handleChange} />
        </div>
        <div>
          <label>Role </label>
          <input name="role" value={form.role} onChange={handleChange} />
        </div>
        <div>
          <label>Drive type </label>
          <select name="driveType" value={form.driveType} onChange={handleChange}>
            <option>Full-time</option>
            <option>Internship</option>
            <option>Internship + Full-time</option>
          </select>
        </div>
        <div>
          <label>Package (LPA) </label>
          <input type="number" name="packageLPA" value={form.packageLPA} onChange={handleChange} />
        </div>
        <div>
          <label>Stipend (Rs per month) </label>
          <input type="number" name="stipend" value={form.stipend} onChange={handleChange} />
        </div>
        <div>
          <label>Location </label>
          <input name="location" value={form.location} onChange={handleChange} />
        </div>
        <div>
          <label>Work mode </label>
          <select name="workMode" value={form.workMode} onChange={handleChange}>
            <option>On-site</option>
            <option>Hybrid</option>
            <option>Remote</option>
          </select>
        </div>
        <div>
          <label>Minimum CGPA </label>
          <input type="number" step="0.1" name="minCGPA" value={form.minCGPA} onChange={handleChange} />
        </div>
        <div>
          <label>Last date to apply </label>
          <input type="date" name="lastDate" value={form.lastDate} onChange={handleChange} />
        </div>
        <div>
          <label>Description </label>
          <textarea name="description" value={form.description} onChange={handleChange} />
        </div>

        <div>
          <p>Eligible departments (tick at least one, or tick ALL):</p>
          {["ALL", ...DEPARTMENTS].map((dept) => (
            <label key={dept} style={{ marginRight: "10px" }}>
              <input
                type="checkbox"
                checked={departments.includes(dept)}
                onChange={() => toggleDepartment(dept)}
              />
              {dept}
            </label>
          ))}
        </div>

        <button type="submit">Post drive</button>
      </form>
    </div>
  );
}

export default PostDrive;