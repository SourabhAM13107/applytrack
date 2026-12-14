const mongoose = require("mongoose");

const {
  ACADEMIC_UNITS,
  DEGREE_TYPES,
  ACADEMIC_PROGRAMMES,
} = require("../config/academicPrograms");

// =============================================
// APPLYTRACK — COMPANY DRIVE MODEL
// =============================================

const driveSchema = new mongoose.Schema(
  {
    // =====================================
    // COMPANY INFORMATION
    // =====================================

    companyName: {
      type: String,
      required: [true, "Company name is required"],
      trim: true,
    },

    role: {
      type: String,
      required: [true, "Role is required"],
      trim: true,
    },

    // =====================================
    // DRIVE TYPE
    // =====================================

    driveType: {
      type: String,
      enum: [
        "Internship",
        "Full-time",
        "Internship + Full-time",
      ],
      default: "Full-time",
    },

    // =====================================
    // COMPENSATION
    // =====================================

    packageLPA: {
      type: Number,
      min: [0, "Package cannot be negative"],
    },

    stipend: {
      type: Number,
      min: [0, "Stipend cannot be negative"],
    },

    // =====================================
    // LOCATION AND WORK MODE
    // =====================================

    location: {
      type: String,
      trim: true,
    },

    workMode: {
      type: String,
      enum: ["Remote", "Hybrid", "On-site"],
      default: "On-site",
    },

    // =====================================
    // ACADEMIC REQUIREMENTS
    // =====================================

    minCGPA: {
      type: Number,
      min: [0, "CGPA cannot be negative"],
      max: [10, "CGPA cannot be above 10"],
      default: 0,
    },

    // =====================================
    // DEPARTMENT ELIGIBILITY
    // Existing department-based eligibility retained
    // =====================================

    eligibleDepartments: {
      type: [String],
      required: [true, "Choose at least one department"],
      validate: {
        validator(departments) {
          return (
            departments.length > 0 &&
            departments.every(
              (department) =>
                department === "ALL" ||
                ACADEMIC_UNITS.some(
                  (unit) => unit.code === department
                )
            )
          );
        },
        message: "Select valid eligible departments",
      },
    },

    // =====================================
    // DEGREE ELIGIBILITY
    //
    // Examples:
    // ["B.Tech", "M.Tech"]
    //
    // Empty array = all degree types
    // =====================================

    eligibleDegreeTypes: {
      type: [
        {
          type: String,
          enum: DEGREE_TYPES.map(
            (degree) => degree.value
          ),
        },
      ],
      default: [],
    },

    // =====================================
    // PROGRAMME ELIGIBILITY
    //
    // Examples:
    // ["BTECH_CSE", "BTECH_ECE"]
    //
    // Empty array = all programmes
    // =====================================

    eligibleProgrammeIds: {
      type: [
        {
          type: String,
          enum: ACADEMIC_PROGRAMMES.map(
            (programme) => programme.id
          ),
        },
      ],
      default: [],
    },

    // =====================================
    // GRADUATION YEAR ELIGIBILITY
    //
    // Examples:
    // [2027, 2028, 2029]
    //
    // Empty array = all batches
    // =====================================

    eligibleGraduationYears: {
      type: [
        {
          type: Number,
          min: [2000, "Invalid graduation year"],
          max: [2100, "Invalid graduation year"],
        },
      ],
      default: [],
    },

    // =====================================
    // APPLICATION DEADLINE
    // =====================================

    lastDate: {
      type: Date,
      required: [true, "Last date to apply is required"],
    },

    // =====================================
    // ADDITIONAL INFORMATION
    // =====================================

    description: {
      type: String,
      trim: true,
    },

    applyLink: {
      type: String,
      trim: true,
    },
  },

  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Drive", driveSchema);