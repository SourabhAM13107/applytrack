
const express = require("express");
const Drive = require("../models/Drive");
const User = require("../models/User");
const Application = require("../models/Application");
const requireAdmin = require("../middleware/checkAdmin");

const {
  getProgrammeById,
} = require("../config/academicPrograms");

const router = express.Router();

// =============================================
// CHECK ACADEMIC ELIGIBILITY
// =============================================

function matchesAcademicEligibility(drive, user) {
  const programme = getProgrammeById(user.programmeId);

  const degreeType = programme?.degreeType;

  const eligibleDegreeTypes =
    Array.isArray(drive.eligibleDegreeTypes)
      ? drive.eligibleDegreeTypes
      : [];

  const eligibleProgrammeIds =
    Array.isArray(drive.eligibleProgrammeIds)
      ? drive.eligibleProgrammeIds
      : [];

  const eligibleGraduationYears =
    Array.isArray(drive.eligibleGraduationYears)
      ? drive.eligibleGraduationYears
      : [];

  // Degree eligibility
  if (
    eligibleDegreeTypes.length > 0 &&
    (
      !degreeType ||
      !eligibleDegreeTypes.includes(degreeType)
    )
  ) {
    return false;
  }

  // Specific programme eligibility
  if (
    eligibleProgrammeIds.length > 0 &&
    (
      !user.programmeId ||
      !eligibleProgrammeIds.includes(user.programmeId)
    )
  ) {
    return false;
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
    return false;
  }

  return true;
}

// =============================================
// ADMIN: POST A NEW DRIVE
// POST /api/drives
// =============================================

router.post("/", async (req, res) => {
  try {
    const {
      userId,
      ...driveData
    } = req.body;

    const admin = await requireAdmin(
      userId,
      res,
      "Only admins can post drives"
    );

    if (!admin) return;

    const drive = await Drive.create(driveData);

    res.status(201).json(drive);

  } catch (error) {
    res.status(400).json({
      message: error.message,
    });
  }
});

// =============================================
// STUDENT: GET ELIGIBLE DRIVES
// GET /api/drives?userId=...
// =============================================

router.get("/", async (req, res) => {
  try {
    const { userId } = req.query;

    const user = await User.findById(userId);

    if (!user || user.role !== "student") {
      return res.status(404).json({
        message: "Student not found",
      });
    }

    // Department eligibility
    const departmentDrives = await Drive.find({
      eligibleDepartments: {
        $in: [user.department, "ALL"],
      },
    })
      .sort({ lastDate: 1 })
      .lean();

    // Degree, programme and batch eligibility
    const eligibleDrives = departmentDrives.filter(
      (drive) =>
        matchesAcademicEligibility(drive, user)
    );

    // Find applications already submitted
    const applications = await Application.find({
      user: user._id,
    }).select("drive");

    const appliedDriveIds = new Set(
      applications.map((application) =>
        String(application.drive)
      )
    );

    const result = eligibleDrives.map((drive) => ({
      ...drive,
      applied: appliedDriveIds.has(
        String(drive._id)
      ),
    }));

    res.json(result);

  } catch (error) {
    res.status(400).json({
      message: error.message,
    });
  }
});

// =============================================
// ADMIN: GET ALL DRIVES
// GET /api/drives/admin/all?userId=...
// =============================================

router.get("/admin/all", async (req, res) => {
  try {
    const admin = await requireAdmin(
      req.query.userId,
      res,
      "Only admins can view this"
    );

    if (!admin) return;

    const drives = await Drive.find()
      .sort({ createdAt: -1 })
      .lean();

    const result = await Promise.all(
      drives.map(async (drive) => {
        const applicants = await Application.countDocuments({
          drive: drive._id,
        });

        return {
          ...drive,
          applicants,
        };
      })
    );

    res.json(result);

  } catch (error) {
    res.status(400).json({
      message: error.message,
    });
  }
});

// =============================================
// HELPER: BUILD ACADEMIC BREAKDOWN
// =============================================

function buildBreakdown(students, getKey) {
  const groups = new Map();

  students.forEach((student) => {
    const key = getKey(student);

    if (!groups.has(key)) {
      groups.set(key, {
        name: key,
        students: 0,
        applications: 0,
        offers: 0,
        placedStudents: 0,
      });
    }

    const group = groups.get(key);

    group.students += 1;

    group.applications +=
      student.totalApplications || 0;

    group.offers +=
      student.totalOffers || 0;

    if (student.isPlaced) {
      group.placedStudents += 1;
    }
  });

  return Array.from(groups.values())
    .map((group) => ({
      ...group,

      placementRate:
        group.students > 0
          ? Number(
              (
                (group.placedStudents / group.students) *
                100
              ).toFixed(1)
            )
          : 0,
    }))
    .sort((a, b) => b.students - a.students);
}

// =============================================
// ADMIN: PLACEMENT OVERVIEW
// GET /api/drives/admin/overview?userId=...
// =============================================

router.get("/admin/overview", async (req, res) => {
  try {
    const admin = await requireAdmin(
      req.query.userId,
      res,
      "Only admins can view this"
    );

    if (!admin) return;

    const now = new Date();

    const [
      totalStudents,
      totalDrives,
      totalApplications,
      activeDrives,
      placedStudentIds,
      departmentTotals,
      departmentOffers,
      topRecruiters,
      upcomingDeadlines,
      academicStudents,
    ] = await Promise.all([

      // Total registered students
      User.countDocuments({
        role: "student",
      }),

      // Total drives
      Drive.countDocuments(),

      // Total applications
      Application.countDocuments(),

      // Active drives
      Drive.countDocuments({
        lastDate: { $gte: now },
      }),

      // Distinct students with at least one offer
      Application.distinct("user", {
        status: "Offer",
      }),

      // Department-wise student counts
      User.aggregate([
        {
          $match: {
            role: "student",
          },
        },
        {
          $group: {
            _id: "$department",
            students: {
              $sum: 1,
            },
          },
        },
        {
          $sort: {
            students: -1,
          },
        },
      ]),

      // Department-wise placed students
      Application.aggregate([
        {
          $match: {
            status: "Offer",
          },
        },
        {
          $lookup: {
            from: "users",
            localField: "user",
            foreignField: "_id",
            as: "student",
          },
        },
        {
          $unwind: "$student",
        },
        {
          $group: {
            _id: "$student.department",
            students: {
              $addToSet: "$user",
            },
          },
        },
        {
          $project: {
            placed: {
              $size: "$students",
            },
          },
        },
      ]),

      // Top recruiters
      Application.aggregate([
        {
          $match: {
            status: "Offer",
          },
        },
        {
          $lookup: {
            from: "drives",
            localField: "drive",
            foreignField: "_id",
            as: "drive",
          },
        },
        {
          $unwind: "$drive",
        },
        {
          $group: {
            _id: "$drive.companyName",
            offers: {
              $sum: 1,
            },
            roles: {
              $addToSet: "$drive.role",
            },
          },
        },
        {
          $sort: {
            offers: -1,
          },
        },
        {
          $limit: 5,
        },
      ]),

      // Upcoming deadlines
      Drive.find({
        lastDate: {
          $gte: now,
        },
      })
        .sort({ lastDate: 1 })
        .limit(5)
        .select(
          "companyName role lastDate packageLPA"
        )
        .lean(),

      // =====================================
      // STUDENT ACADEMIC DATA
      // =====================================

      User.aggregate([
        {
          $match: {
            role: "student",
          },
        },
        {
          $lookup: {
            from: "applications",
            let: {
              studentId: "$_id",
            },
            pipeline: [
              {
                $match: {
                  $expr: {
                    $eq: ["$user", "$$studentId"],
                  },
                },
              },
              {
                $project: {
                  status: 1,
                },
              },
            ],
            as: "applications",
          },
        },
        {
          $addFields: {
            totalApplications: {
              $size: "$applications",
            },

            offerApplications: {
              $filter: {
                input: "$applications",
                as: "application",
                cond: {
                  $eq: ["$$application.status", "Offer"],
                },
              },
            },
          },
        },
        {
          $project: {
            department: 1,
            programmeId: 1,
            expectedGraduationYear: 1,
            totalApplications: 1,

            totalOffers: {
              $size: "$offerApplications",
            },

            isPlaced: {
              $gt: [
                {
                  $size: "$offerApplications",
                },
                0,
              ],
            },
          },
        },
      ]),
    ]);

    // =====================================
    // CALCULATE OVERALL STATISTICS
    // =====================================

    const placed = placedStudentIds.length;

    // =====================================
    // DEPARTMENT-WISE ANALYTICS
    // =====================================

    const departmentOfferMap = new Map(
      departmentOffers.map((item) => [
        item._id,
        item.placed,
      ])
    );

    const departments = departmentTotals.map((item) => {
      const placedCount =
        departmentOfferMap.get(item._id) || 0;

      return {
        name: item._id,
        students: item.students,
        placed: placedCount,

        placementRate:
          item.students > 0
            ? Number(
                (
                  (placedCount / item.students) *
                  100
                ).toFixed(1)
              )
            : 0,
      };
    });

    // =====================================
    // DEGREE-WISE ANALYTICS
    // =====================================

    const degreeWise = buildBreakdown(
      academicStudents,
      (student) => {
        const programme = getProgrammeById(
          student.programmeId
        );

        return programme?.degreeType || "Unspecified";
      }
    );

    // =====================================
    // PROGRAMME-WISE ANALYTICS
    // =====================================

    const programmeWise = buildBreakdown(
      academicStudents,
      (student) => student.programmeId || "Unspecified"
    );

    // =====================================
    // BATCH-WISE ANALYTICS
    // =====================================

    const batchWise = buildBreakdown(
      academicStudents,
      (student) =>
        student.expectedGraduationYear
          ? String(student.expectedGraduationYear)
          : "Unspecified"
    ).sort((a, b) => {
      if (a.name === "Unspecified") return 1;
      if (b.name === "Unspecified") return -1;

      return Number(a.name) - Number(b.name);
    });

    // =====================================
    // SEND ANALYTICS RESPONSE
    // =====================================

    res.json({
      totalStudents,
      totalDrives,
      activeDrives,
      totalApplications,

      placedStudents: placed,

      placementRate:
        totalStudents > 0
          ? Number(
              (
                (placed / totalStudents) *
                100
              ).toFixed(1)
            )
          : 0,

      // Existing department analytics
      departments,

      // New academic analytics
      academicBreakdown: {
        degrees: degreeWise,
        programmes: programmeWise,
        batches: batchWise,
      },

      // Existing recruiter analytics
      topRecruiters: topRecruiters.map((item) => ({
        company: item._id,
        offers: item.offers,
        roles: item.roles,
      })),

      // Existing deadline analytics
      upcomingDeadlines,
    });

  } catch (error) {
    res.status(400).json({
      message: error.message,
    });
  }
});

// =============================================
// ADMIN: DELETE DRIVE
// DELETE /api/drives/:id?userId=...
// =============================================

router.delete("/:id", async (req, res) => {
  try {
    const admin = await requireAdmin(
      req.query.userId,
      res,
      "Only admins can delete drives"
    );

    if (!admin) return;

    const drive = await Drive.findByIdAndDelete(
      req.params.id
    );

    if (!drive) {
      return res.status(404).json({
        message: "Drive not found",
      });
    }

    // Remove applications linked to this drive
    await Application.deleteMany({
      drive: drive._id,
    });

    res.json({
      message: "Drive deleted",
    });

  } catch (error) {
    res.status(400).json({
      message: error.message,
    });
  }
});

module.exports = router;
