const express = require("express");
const Application = require("../models/Application");
const Drive = require("../models/Drive");
const User = require("../models/User");
const requireAdmin = require("../middleware/checkAdmin");

const {
  ACADEMIC_UNITS,
  DEGREE_TYPES,
  ACADEMIC_PROGRAMMES,
  getProgrammeById,
} = require("../config/academicPrograms");

const router = express.Router();

// =============================================
// CONSTANTS
// =============================================

const STATUSES = [
  "Applied",
  "Interview",
  "Offer",
  "Rejected",
];

const DEPARTMENTS = ACADEMIC_UNITS.map(
  (unit) => unit.code
);

// =============================================
// ACADEMIC ELIGIBILITY VALIDATION
// =============================================

function getEligibilityError(drive, user) {
  const eligibleDepartments =
    drive.eligibleDepartments || [];

  const eligibleDegreeTypes =
    drive.eligibleDegreeTypes || [];

  const eligibleProgrammeIds =
    drive.eligibleProgrammeIds || [];

  const eligibleGraduationYears =
    drive.eligibleGraduationYears || [];

  // Department eligibility
  if (
    !eligibleDepartments.includes("ALL") &&
    !eligibleDepartments.includes(user.department)
  ) {
    return "Your department is not eligible for this drive.";
  }

  const programme = getProgrammeById(
    user.programmeId
  );

  // Degree eligibility
  if (
    eligibleDegreeTypes.length > 0 &&
    (
      !programme ||
      !eligibleDegreeTypes.includes(programme.degreeType)
    )
  ) {
    return "Your degree is not eligible for this drive.";
  }

  // Programme eligibility
  if (
    eligibleProgrammeIds.length > 0 &&
    (
      !user.programmeId ||
      !eligibleProgrammeIds.includes(user.programmeId)
    )
  ) {
    return "Your academic programme is not eligible for this drive.";
  }

  // Graduation year eligibility
  if (
    eligibleGraduationYears.length > 0 &&
    (
      !user.expectedGraduationYear ||
      !eligibleGraduationYears.includes(
        Number(user.expectedGraduationYear)
      )
    )
  ) {
    return "Your graduation batch is not eligible for this drive.";
  }

  return null;
}

// =============================================
// STUDENT: APPLY TO A DRIVE
// POST /api/applications
// =============================================

router.post("/", async (req, res) => {
  try {
    const { userId, driveId } = req.body;

    if (!userId || !driveId) {
      return res.status(400).json({
        message: "User ID and drive ID are required",
      });
    }

    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    if (user.role !== "student") {
      return res.status(403).json({
        message: "Only students can apply to drives",
      });
    }

    const drive = await Drive.findById(driveId);

    if (!drive) {
      return res.status(404).json({
        message: "Drive not found",
      });
    }

    // Academic eligibility
    const eligibilityError = getEligibilityError(
      drive,
      user
    );

    if (eligibilityError) {
      return res.status(403).json({
        message: eligibilityError,
      });
    }

    // Application deadline
    if (new Date() > drive.lastDate) {
      return res.status(400).json({
        message: "The last date to apply has passed",
      });
    }

    // Duplicate application prevention
    const existing = await Application.findOne({
      user: user._id,
      drive: drive._id,
    });

    if (existing) {
      return res.status(400).json({
        message: "You already applied",
      });
    }

    const application = await Application.create({
      user: user._id,
      drive: drive._id,
    });

    res.status(201).json(application);

  } catch (error) {
    res.status(400).json({
      message: error.message,
    });
  }
});

// =============================================
// STUDENT: GET OWN APPLICATIONS
// GET /api/applications?userId=...
// =============================================

router.get("/", async (req, res) => {
  try {
    const user = await User.findById(
      req.query.userId
    );

    if (!user || user.role !== "student") {
      return res.status(404).json({
        message: "Student not found",
      });
    }

    const applications = await Application.find({
      user: user._id,
    })
      .populate("drive")
      .sort({ appliedDate: -1 });

    res.json(applications);

  } catch (error) {
    res.status(400).json({
      message: error.message,
    });
  }
});

// =============================================
// STUDENT: UPDATE PERSONAL NOTES
// PUT /api/applications/:id
// =============================================

router.put("/:id", async (req, res) => {
  try {
    const {
      userId,
      status,
      notes,
    } = req.body;

    const user = await User.findById(userId);

    if (!user || user.role !== "student") {
      return res.status(403).json({
        message:
          "Only the application owner can update personal notes",
      });
    }

    const application = await Application.findById(
      req.params.id
    );

    if (!application) {
      return res.status(404).json({
        message: "Application not found",
      });
    }

    if (
      application.user.toString() !==
      user._id.toString()
    ) {
      return res.status(403).json({
        message:
          "You can only edit your own applications",
      });
    }

    // Students cannot change official application status
    if (
      status !== undefined &&
      status !== application.status
    ) {
      return res.status(403).json({
        message:
          "Only the placement admin can change application status",
      });
    }

    if (notes !== undefined) {
      if (typeof notes !== "string") {
        return res.status(400).json({
          message: "Notes must be text",
        });
      }

      application.notes = notes;
    }

    await application.save();

    res.json(application);

  } catch (error) {
    res.status(400).json({
      message: error.message,
    });
  }
});

// =============================================
// STUDENT: APPLICATION STATISTICS
// GET /api/applications/stats?userId=...
// =============================================

router.get("/stats", async (req, res) => {
  try {
    const user = await User.findById(
      req.query.userId
    );

    if (!user || user.role !== "student") {
      return res.status(404).json({
        message: "Student not found",
      });
    }

    const [
      total,
      applied,
      interview,
      offer,
      rejected,
    ] = await Promise.all([
      Application.countDocuments({
        user: user._id,
      }),

      Application.countDocuments({
        user: user._id,
        status: "Applied",
      }),

      Application.countDocuments({
        user: user._id,
        status: "Interview",
      }),

      Application.countDocuments({
        user: user._id,
        status: "Offer",
      }),

      Application.countDocuments({
        user: user._id,
        status: "Rejected",
      }),
    ]);

    res.json({
      total,
      applied,
      interview,
      offer,
      rejected,
    });

  } catch (error) {
    res.status(400).json({
      message: error.message,
    });
  }
});

// =============================================
// ADMIN: CENTRALIZED APPLICATION MANAGEMENT
// GET /api/applications/admin/all
// =============================================

router.get("/admin/all", async (req, res) => {
  try {
    const admin = await requireAdmin(
      req.query.userId,
      res,
      "Only admins can view all applications"
    );

    if (!admin) return;

    const search = String(req.query.search || "")
      .trim()
      .slice(0, 100);

    const department = String(
      req.query.department || "ALL"
    );

    const status = String(
      req.query.status || "ALL"
    );

    const page = Math.max(
      1,
      Number.parseInt(req.query.page, 10) || 1
    );

    const limit = 20;

    // Validate department
    if (
      department !== "ALL" &&
      !DEPARTMENTS.includes(department)
    ) {
      return res.status(400).json({
        message: "Invalid department filter",
      });
    }

    // Validate status
    if (
      status !== "ALL" &&
      !STATUSES.includes(status)
    ) {
      return res.status(400).json({
        message: "Invalid application status filter",
      });
    }

    const conditions = [];

    // Department filter
    if (department !== "ALL") {
      const departmentStudentIds =
        await User.find({
          role: "student",
          department,
        }).distinct("_id");

      if (departmentStudentIds.length === 0) {
        return res.json({
          applications: [],
          total: 0,
          page,
          limit,
          pages: 0,
          statusCounts: {
            Applied: 0,
            Interview: 0,
            Offer: 0,
            Rejected: 0,
          },
          totalMatching: 0,
        });
      }

      conditions.push({
        user: {
          $in: departmentStudentIds,
        },
      });
    }

    // Search students and drives
    if (search) {
      const safeSearch = search.replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&"
      );

      const [
        matchingStudents,
        matchingDrives,
      ] = await Promise.all([
        User.find({
          role: "student",
          $or: [
            {
              name: {
                $regex: safeSearch,
                $options: "i",
              },
            },
            {
              email: {
                $regex: safeSearch,
                $options: "i",
              },
            },
          ],
        }).distinct("_id"),

        Drive.find({
          $or: [
            {
              companyName: {
                $regex: safeSearch,
                $options: "i",
              },
            },
            {
              role: {
                $regex: safeSearch,
                $options: "i",
              },
            },
          ],
        }).distinct("_id"),
      ]);

      if (
        matchingStudents.length === 0 &&
        matchingDrives.length === 0
      ) {
        return res.json({
          applications: [],
          total: 0,
          page,
          limit,
          pages: 0,
          statusCounts: {
            Applied: 0,
            Interview: 0,
            Offer: 0,
            Rejected: 0,
          },
          totalMatching: 0,
        });
      }

      conditions.push({
        $or: [
          {
            user: {
              $in: matchingStudents,
            },
          },
          {
            drive: {
              $in: matchingDrives,
            },
          },
        ],
      });
    }

    // Base filter for summary counts
    const baseFilter = conditions.length
      ? { $and: conditions }
      : {};

    // Filter including selected status
    const applicationFilter = {
      ...baseFilter,
    };

    if (status !== "ALL") {
      applicationFilter.$and = [
        ...(applicationFilter.$and || []),
        { status },
      ];
    }

    // Fetch application data
    const [
      total,
      applications,
      statusRows,
    ] = await Promise.all([
      Application.countDocuments(
        applicationFilter
      ),

      Application.find(applicationFilter)
        .populate({
          path: "user",
          select:
            "name email department programmeId expectedGraduationYear",
        })
        .populate({
          path: "drive",
          select:
            "companyName role packageLPA lastDate driveType location",
        })
        .sort({ appliedDate: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),

      Application.aggregate([
        {
          $match: baseFilter,
        },
        {
          $group: {
            _id: "$status",
            count: {
              $sum: 1,
            },
          },
        },
      ]),
    ]);

    // Status counts
    const statusCounts = {
      Applied: 0,
      Interview: 0,
      Offer: 0,
      Rejected: 0,
    };

    statusRows.forEach((row) => {
      if (
        Object.prototype.hasOwnProperty.call(
          statusCounts,
          row._id
        )
      ) {
        statusCounts[row._id] = row.count;
      }
    });

    const totalMatching = Object.values(
      statusCounts
    ).reduce(
      (sum, count) => sum + count,
      0
    );

    res.json({
      applications,
      total,
      page,
      limit,
      pages: Math.ceil(total / limit),
      statusCounts,
      totalMatching,
    });

  } catch (error) {
    res.status(400).json({
      message: error.message,
    });
  }
});

// =============================================
// ADMIN: GET REGISTERED STUDENTS
// GET /api/applications/admin/students
//
// Filters:
// - Search
// - Department
// - Degree
// - Programme
// - Graduation year
// =============================================

router.get("/admin/students", async (req, res) => {
  try {
    const admin = await requireAdmin(
      req.query.userId,
      res,
      "Only admins can view students"
    );

    if (!admin) return;

    const search = String(req.query.search || "")
      .trim()
      .slice(0, 100);

    const department = String(
      req.query.department || "ALL"
    );

    const degreeType = String(
      req.query.degreeType || "ALL"
    );

    const programmeId = String(
      req.query.programmeId || "ALL"
    );

    const graduationYear = String(
      req.query.graduationYear || "ALL"
    );

    const page = Math.max(
      1,
      Number.parseInt(req.query.page, 10) || 1
    );

    // 10 students per page
    const limit = 10;

    const studentFilter = {
      role: "student",
    };

    // Department filter
    if (department !== "ALL") {
      if (!DEPARTMENTS.includes(department)) {
        return res.status(400).json({
          message: "Invalid department filter",
        });
      }

      studentFilter.department = department;
    }

    // Degree filter
    if (
      degreeType !== "ALL" &&
      !DEGREE_TYPES.some(
        (degree) => degree.value === degreeType
      )
    ) {
      return res.status(400).json({
        message: "Invalid degree filter",
      });
    }

    // Programme filter
    if (programmeId !== "ALL") {
      const selectedProgramme =
        getProgrammeById(programmeId);

      if (!selectedProgramme) {
        return res.status(400).json({
          message: "Invalid academic programme filter",
        });
      }

      if (
        degreeType !== "ALL" &&
        selectedProgramme.degreeType !== degreeType
      ) {
        return res.status(400).json({
          message: "Programme does not match selected degree",
        });
      }

      studentFilter.programmeId = programmeId;

    } else if (degreeType !== "ALL") {

      const matchingProgrammeIds =
        ACADEMIC_PROGRAMMES
          .filter(
            (programme) =>
              programme.degreeType === degreeType
          )
          .map((programme) => programme.id);

      studentFilter.programmeId = {
        $in: matchingProgrammeIds,
      };
    }

    // Graduation year filter
    if (graduationYear !== "ALL") {
      const year = Number(graduationYear);

      if (
        !Number.isInteger(year) ||
        year < 2000 ||
        year > 2100
      ) {
        return res.status(400).json({
          message: "Invalid graduation year filter",
        });
      }

      studentFilter.expectedGraduationYear = year;
    }

    // Search by student name or email
    if (search) {
      const safeSearch = search.replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&"
      );

      studentFilter.$or = [
        {
          name: {
            $regex: safeSearch,
            $options: "i",
          },
        },
        {
          email: {
            $regex: safeSearch,
            $options: "i",
          },
        },
      ];
    }

    // Fetch students
    const [
      total,
      students,
    ] = await Promise.all([
      User.countDocuments(studentFilter),

      User.find(studentFilter)
        .select(
          "name email department programmeId expectedGraduationYear createdAt"
        )
        .sort({ name: 1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
    ]);

    const studentIds = students.map(
      (student) => student._id
    );

    // Application statistics
    const applicationCounts = studentIds.length
      ? await Application.aggregate([
          {
            $match: {
              user: {
                $in: studentIds,
              },
            },
          },
          {
            $group: {
              _id: {
                user: "$user",
                status: "$status",
              },
              count: {
                $sum: 1,
              },
            },
          },
        ])
      : [];

    const countsMap = new Map();

    applicationCounts.forEach((row) => {
      const studentId = String(row._id.user);

      if (!countsMap.has(studentId)) {
        countsMap.set(studentId, {
          totalApplications: 0,
          Applied: 0,
          Interview: 0,
          Offer: 0,
          Rejected: 0,
        });
      }

      const counts = countsMap.get(studentId);

      counts[row._id.status] = row.count;
      counts.totalApplications += row.count;
    });

    // Combine student data and statistics
    const result = students.map((student) => ({
      ...student,

      applicationStats:
        countsMap.get(String(student._id)) || {
          totalApplications: 0,
          Applied: 0,
          Interview: 0,
          Offer: 0,
          Rejected: 0,
        },
    }));

    res.json({
      students: result,
      total,
      page,
      limit,
      pages: Math.ceil(total / limit),
    });

  } catch (error) {
    res.status(400).json({
      message: error.message,
    });
  }
});

// =============================================
// ADMIN: GET STUDENT APPLICATION HISTORY
// =============================================

router.get(
  "/admin/students/:studentId/applications",
  async (req, res) => {
    try {
      const admin = await requireAdmin(
        req.query.userId,
        res,
        "Only admins can view student applications"
      );

      if (!admin) return;

      const student = await User.findOne({
        _id: req.params.studentId,
        role: "student",
      }).select(
        "name email department programmeId expectedGraduationYear createdAt"
      );

      if (!student) {
        return res.status(404).json({
          message: "Student not found",
        });
      }

      const applications = await Application.find({
        user: student._id,
      })
        .populate({
          path: "drive",
          select:
            "companyName role packageLPA lastDate driveType location",
        })
        .sort({ appliedDate: -1 })
        .lean();

      res.json({
        student,
        applications,
      });

    } catch (error) {
      res.status(400).json({
        message: error.message,
      });
    }
  }
);

// =============================================
// ADMIN: UPDATE APPLICATION STATUS
// PUT /api/applications/admin/:applicationId/status
// =============================================

router.put(
  "/admin/:applicationId/status",
  async (req, res) => {
    try {
      const admin = await requireAdmin(
        req.body.userId,
        res,
        "Only admins can update application statuses"
      );

      if (!admin) return;

      const { status } = req.body;

      if (!STATUSES.includes(status)) {
        return res.status(400).json({
          message: "Invalid application status",
        });
      }

      const application = await Application.findById(
        req.params.applicationId
      );

      if (!application) {
        return res.status(404).json({
          message: "Application not found",
        });
      }

      application.status = status;

      await application.save();

      res.json({
        message:
          "Application status updated successfully",

        application: {
          _id: application._id,
          status: application.status,
        },
      });

    } catch (error) {
      res.status(400).json({
        message: error.message,
      });
    }
  }
);

module.exports = router;