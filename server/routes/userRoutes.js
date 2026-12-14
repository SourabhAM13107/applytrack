const Application = require("../models/Application");
const express = require("express");
const bcrypt = require("bcryptjs");
const User = require("../models/User");

const {
  ACADEMIC_UNITS,
  DEGREE_TYPES,
  ACADEMIC_PROGRAMMES,
  getProgrammeById,
} = require("../config/academicPrograms");

const router = express.Router();

const STUDENT_DOMAIN = "@student.nitw.ac.in";
const ADMIN_DOMAIN = "@admin.nitw.ac.in";

// =====================================
// EMAIL VALIDATION
// =====================================

function domainError(email, isAdmin) {
  const needed = isAdmin ? ADMIN_DOMAIN : STUDENT_DOMAIN;

  return email.endsWith(needed)
    ? null
    : "Email must end with " + needed;
}

// =====================================
// ADMIN CODE VALIDATION
// =====================================

function adminCodeIsValid(code) {
  return Boolean(process.env.ADMIN_CODE) &&
    code === process.env.ADMIN_CODE;
}

// =====================================
// SAFE USER RESPONSE
// Never expose passwordHash
// =====================================

function safeUser(user) {
  const obj = user.toObject();

  delete obj.passwordHash;

  return obj;
}

// =====================================
// ACADEMIC OPTIONS
// GET /api/users/academic-options
// =====================================

router.get("/academic-options", (req, res) => {
  res.json({
    academicUnits: ACADEMIC_UNITS,
    degreeTypes: DEGREE_TYPES,
    programmes: ACADEMIC_PROGRAMMES,
  });
});

// =====================================
// STUDENT / ADMIN REGISTRATION
// POST /api/users/register
// =====================================

router.post("/register", async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      programmeId,
      expectedGraduationYear,
      role,
      adminCode,
    } = req.body;

    const isAdmin = role === "admin";

    // Basic validation
    if (
      typeof name !== "string" ||
      !name.trim() ||
      typeof email !== "string" ||
      !email.trim() ||
      typeof password !== "string" ||
      !password
    ) {
      return res.status(400).json({
        message: "Name, email and password are required",
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        message: "Password must be at least 6 characters",
      });
    }

    // =====================================
    // VALIDATE STUDENT ACADEMIC INFORMATION
    // =====================================

    let academicProgramme = null;
    let graduationYear = null;

    if (!isAdmin) {
      academicProgramme = getProgrammeById(programmeId);

      if (!academicProgramme) {
        return res.status(400).json({
          message: "Please select a valid academic programme",
        });
      }

      graduationYear = Number(expectedGraduationYear);

      const currentYear = new Date().getFullYear();

      if (
        !Number.isInteger(graduationYear) ||
        graduationYear < currentYear ||
        graduationYear > currentYear + 10
      ) {
        return res.status(400).json({
          message: "Please select a valid expected graduation year",
        });
      }
    }

    // =====================================
    // VALIDATE EMAIL DOMAIN
    // =====================================

    const cleanEmail = email.trim().toLowerCase();

    const emailProblem = domainError(cleanEmail, isAdmin);

    if (emailProblem) {
      return res.status(400).json({
        message: emailProblem,
      });
    }

    // =====================================
    // VALIDATE ADMIN CODE
    // =====================================

    if (isAdmin && !adminCodeIsValid(adminCode)) {
      return res.status(403).json({
        message: "Invalid admin code",
      });
    }

    // =====================================
    // CHECK EXISTING ACCOUNT
    // =====================================

    const existing = await User.findOne({
      email: cleanEmail,
    });

    if (existing) {
      return res.status(409).json({
        message:
          "This email is already registered. Please sign in.",
      });
    }

    // =====================================
    // HASH PASSWORD
    // =====================================

    const passwordHash = await bcrypt.hash(password, 10);

    // =====================================
    // CREATE USER
    // =====================================

    const user = await User.create({
      name: name.trim(),
      email: cleanEmail,
      passwordHash,

      // Department is derived from the selected programme.
      department: academicProgramme?.departmentCode,

      programmeId: academicProgramme?.id,

      expectedGraduationYear: graduationYear,

      role: isAdmin ? "admin" : "student",
    });

    res.status(201).json(safeUser(user));

  } catch (error) {
    res.status(400).json({
      message: error.message,
    });
  }
});

// =====================================
// STUDENT / ADMIN SIGN IN
// POST /api/users/signin
// =====================================

router.post("/signin", async (req, res) => {
  try {
    const {
      email,
      password,
      role,
    } = req.body;

    const isAdmin = role === "admin";

    if (
      typeof email !== "string" ||
      !email.trim() ||
      typeof password !== "string" ||
      !password
    ) {
      return res.status(400).json({
        message: "Email and password are required",
      });
    }

    const cleanEmail = email.trim().toLowerCase();

    const emailProblem = domainError(cleanEmail, isAdmin);

    if (emailProblem) {
      return res.status(400).json({
        message: emailProblem,
      });
    }

    const user = await User.findOne({
      email: cleanEmail,
    }).select("+passwordHash");

    const passwordOk =
      user &&
      (await bcrypt.compare(password, user.passwordHash));

    if (!passwordOk) {
      return res.status(401).json({
        message:
          "Incorrect email or password. New here? Register first.",
      });
    }

    if (isAdmin && user.role !== "admin") {
      return res.status(403).json({
        message: "This is not an admin account",
      });
    }

    if (!isAdmin && user.role === "admin") {
      return res.status(403).json({
        message:
          "This is an admin account. Use the Admin option.",
      });
    }

    res.status(200).json(safeUser(user));

  } catch (error) {
    res.status(400).json({
      message: error.message,
    });
  }
});

// =====================================
// FIND USER AND VERIFY PASSWORD
// =====================================

async function userWithPassword(id, password) {
  const user = await User.findById(id)
    .select("+passwordHash");

  if (!user) return null;

  const ok = await bcrypt.compare(
    password || "",
    user.passwordHash
  );

  return ok ? user : null;
}

// =====================================
// GET USER DATA
// GET /api/users/:id/data
// =====================================

router.get("/:id/data", async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    const applications = await Application.find({
      user: user._id,
    })
      .populate("drive")
      .lean();

    const counts = {
      total: applications.length,
      Applied: 0,
      Interview: 0,
      Offer: 0,
      Rejected: 0,
    };

    applications.forEach((application) => {
      counts[application.status] += 1;
    });

    res.json({
      profile: safeUser(user),
      counts,
      applications,
    });

  } catch (error) {
    res.status(400).json({
      message: error.message,
    });
  }
});

// =====================================
// UPDATE USER PROFILE
// PUT /api/users/:id
//
// Supports:
// - Name updates
// - Academic programme updates
// - Graduation year updates
// - Automatic department assignment
// =====================================

router.put("/:id", async (req, res) => {
  try {
    const {
      name,
      programmeId,
      expectedGraduationYear,
      password,
    } = req.body;

    const user = await userWithPassword(
      req.params.id,
      password
    );

    if (!user) {
      return res.status(401).json({
        message: "Incorrect password",
      });
    }

    // Validate name
    if (
      typeof name !== "string" ||
      !name.trim()
    ) {
      return res.status(400).json({
        message: "Name cannot be empty",
      });
    }

    user.name = name.trim();

    // =====================================
    // UPDATE STUDENT ACADEMIC PROFILE
    // =====================================

    if (user.role === "student") {

      const academicUpdateRequested =
        programmeId !== undefined ||
        expectedGraduationYear !== undefined;

      if (academicUpdateRequested) {

        // Validate programme
        const academicProgramme =
          getProgrammeById(programmeId);

        if (!academicProgramme) {
          return res.status(400).json({
            message: "Please select a valid academic programme",
          });
        }

        // Validate graduation year
        const graduationYear =
          Number(expectedGraduationYear);

        const currentYear = new Date().getFullYear();

        if (
          !Number.isInteger(graduationYear) ||
          graduationYear < currentYear ||
          graduationYear > currentYear + 10
        ) {
          return res.status(400).json({
            message: "Please select a valid graduation year",
          });
        }

        // Save academic details
        user.programmeId = academicProgramme.id;

        user.expectedGraduationYear = graduationYear;

        // Department always comes from the catalogue
        user.department = academicProgramme.departmentCode;
      }
    }

    await user.save();

    res.json(safeUser(user));

  } catch (error) {
    res.status(400).json({
      message: error.message,
    });
  }
});

// =====================================
// CHANGE PASSWORD
// PUT /api/users/:id/password
// =====================================

router.put("/:id/password", async (req, res) => {
  try {
    const {
      currentPassword,
      newPassword,
    } = req.body;

    const user = await userWithPassword(
      req.params.id,
      currentPassword
    );

    if (!user) {
      return res.status(401).json({
        message: "Current password is incorrect",
      });
    }

    if (
      typeof newPassword !== "string" ||
      newPassword.length < 6
    ) {
      return res.status(400).json({
        message: "New password must be at least 6 characters",
      });
    }

    if (newPassword === currentPassword) {
      return res.status(400).json({
        message:
          "New password must be different from the old one",
      });
    }

    user.passwordHash = await bcrypt.hash(
      newPassword,
      10
    );

    await user.save();

    res.json({
      message: "Password changed",
    });

  } catch (error) {
    res.status(400).json({
      message: error.message,
    });
  }
});

// =====================================
// DELETE USER ACCOUNT
// DELETE /api/users/:id
// =====================================

router.delete("/:id", async (req, res) => {
  try {
    const user = await userWithPassword(
      req.params.id,
      req.body.password
    );

    if (!user) {
      return res.status(401).json({
        message: "Incorrect password",
      });
    }

    await Application.deleteMany({
      user: user._id,
    });

    await User.findByIdAndDelete(user._id);

    res.json({
      message: "Account deleted",
    });

  } catch (error) {
    res.status(400).json({
      message: error.message,
    });
  }
});

module.exports = router;