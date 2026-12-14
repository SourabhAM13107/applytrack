const Application = require("../models/Application");
const express = require("express");
const bcrypt = require("bcryptjs");
const User = require("../models/User");

const router = express.Router();

const STUDENT_DOMAIN = "@student.nitw.ac.in";
const ADMIN_DOMAIN = "@admin.nitw.ac.in";

// Returns an error message if the email doesn't fit the role, otherwise null
function domainError(email, isAdmin) {
  const needed = isAdmin ? ADMIN_DOMAIN : STUDENT_DOMAIN;
  return email.endsWith(needed) ? null : "Email must end with " + needed;
}

function adminCodeIsValid(code) {
  return Boolean(process.env.ADMIN_CODE) && code === process.env.ADMIN_CODE;
}

// Turns a user into a plain object without the password hash
function safeUser(user) {
  const obj = user.toObject();
  delete obj.passwordHash;
  return obj;
}

// POST /api/users/register
// Body: { name, email, password, department, role, adminCode }
router.post("/register", async (req, res) => {
  try {
    const { name, email, password, department, role, adminCode } = req.body;
    const isAdmin = role === "admin";

    if (!name || !email || !password) {
      return res
        .status(400)
        .json({ message: "Name, email and password are required" });
    }
    if (password.length < 6) {
      return res
        .status(400)
        .json({ message: "Password must be at least 6 characters" });
    }
    if (!isAdmin && !department) {
      return res.status(400).json({ message: "Department is required" });
    }

    const cleanEmail = email.trim().toLowerCase();
    const emailProblem = domainError(cleanEmail, isAdmin);
    if (emailProblem) {
      return res.status(400).json({ message: emailProblem });
    }

    if (isAdmin && !adminCodeIsValid(adminCode)) {
      return res.status(403).json({ message: "Invalid admin code" });
    }

    const existing = await User.findOne({ email: cleanEmail });
    if (existing) {
      return res
        .status(409)
        .json({ message: "This email is already registered. Please sign in." });
    }

    // Scramble the password before saving (10 = how much work the scrambling does)
    const passwordHash = await bcrypt.hash(password, 10);

    const user = await User.create({
      name,
      email: cleanEmail,
      passwordHash,
      department: isAdmin ? undefined : department,
      role: isAdmin ? "admin" : "student",
    });
    res.status(201).json(safeUser(user));
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// POST /api/users/signin
// Body: { email, password, role }
router.post("/signin", async (req, res) => {
  try {
    const { email, password, role } = req.body;
    const isAdmin = role === "admin";

    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const cleanEmail = email.trim().toLowerCase();
    const emailProblem = domainError(cleanEmail, isAdmin);
    if (emailProblem) {
      return res.status(400).json({ message: emailProblem });
    }

    // select("+passwordHash") asks for the hidden field this one time
    const user = await User.findOne({ email: cleanEmail }).select("+passwordHash");

    const passwordOk = user && (await bcrypt.compare(password, user.passwordHash));
    if (!passwordOk) {
      return res.status(401).json({
        message: "Incorrect email or password. New here? Register first.",
      });
    }

    if (isAdmin && user.role !== "admin") {
      return res.status(403).json({ message: "This is not an admin account" });
    }
    if (!isAdmin && user.role === "admin") {
      return res
        .status(403)
        .json({ message: "This is an admin account. Use the Admin option." });
    }

    res.status(200).json(safeUser(user));
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Finds a user and checks the password. Returns the user, or null if wrong.
async function userWithPassword(id, password) {
  const user = await User.findById(id).select("+passwordHash");
  if (!user) return null;
  const ok = await bcrypt.compare(password || "", user.passwordHash);
  return ok ? user : null;
}

// GET /api/users/:id/data
// Everything stored about this user: profile, counts and applications
router.get("/:id/data", async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const applications = await Application.find({ user: user._id })
      .populate("drive")
      .lean();

    const counts = { total: applications.length, Applied: 0, Interview: 0, Offer: 0, Rejected: 0 };
    applications.forEach((a) => {
      counts[a.status] += 1;
    });

    res.json({ profile: safeUser(user), counts, applications });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// PUT /api/users/:id
// Updates name (and department for students). Body: { name, department, password }
router.put("/:id", async (req, res) => {
  try {
    const { name, department, password } = req.body;

    const user = await userWithPassword(req.params.id, password);
    if (!user) {
      return res.status(401).json({ message: "Incorrect password" });
    }

    if (!name || !name.trim()) {
      return res.status(400).json({ message: "Name cannot be empty" });
    }
    user.name = name.trim();

    if (user.role === "student" && department) {
      user.department = department;
    }

    await user.save();
    res.json(safeUser(user));
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// PUT /api/users/:id/password
// Body: { currentPassword, newPassword }
router.put("/:id/password", async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    const user = await userWithPassword(req.params.id, currentPassword);
    if (!user) {
      return res.status(401).json({ message: "Current password is incorrect" });
    }
    if (!newPassword || newPassword.length < 6) {
      return res
        .status(400)
        .json({ message: "New password must be at least 6 characters" });
    }
    if (newPassword === currentPassword) {
      return res
        .status(400)
        .json({ message: "New password must be different from the old one" });
    }

    user.passwordHash = await bcrypt.hash(newPassword, 10);
    await user.save();
    res.json({ message: "Password changed" });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// DELETE /api/users/:id
// Deletes the account and its applications. Body: { password }
router.delete("/:id", async (req, res) => {
  try {
    const user = await userWithPassword(req.params.id, req.body.password);
    if (!user) {
      return res.status(401).json({ message: "Incorrect password" });
    }

    await Application.deleteMany({ user: user._id });
    await User.findByIdAndDelete(user._id);
    res.json({ message: "Account deleted" });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

module.exports = router;