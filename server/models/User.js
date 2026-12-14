const mongoose = require("mongoose");

const {
  ACADEMIC_UNITS,
  ACADEMIC_PROGRAMMES,
} = require("../config/academicPrograms");

// Blueprint for one student or admin
const userSchema = new mongoose.Schema(
  {
    // =====================================
    // BASIC ACCOUNT INFORMATION
    // =====================================

    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
    },

    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [
        /^[^\s@]+@(student|admin)\.nitw\.ac\.in$/,
        "Email must end with @student.nitw.ac.in or @admin.nitw.ac.in",
      ],
    },

    passwordHash: {
      type: String,
      required: [true, "Password is required"],
      select: false,
    },

    // =====================================
    // ACADEMIC INFORMATION
    // =====================================

    department: {
      type: String,

      required: [
        function () {
          return this.role !== "admin";
        },
        "Department is required",
      ],

      enum: ACADEMIC_UNITS.map((unit) => unit.code),
    },

    programmeId: {
      type: String,

      enum: ACADEMIC_PROGRAMMES.map(
        (programme) => programme.id
      ),
    },

    expectedGraduationYear: {
      type: Number,

      min: [2000, "Invalid graduation year"],
      max: [2100, "Invalid graduation year"],

      validate: {
        validator: Number.isInteger,
        message: "Graduation year must be a whole number",
      },
    },

    // =====================================
    // ACCOUNT ROLE
    // =====================================

    role: {
      type: String,
      enum: ["student", "admin"],
      default: "student",
    },
  },

  {
    timestamps: true,
  }
);

module.exports = mongoose.model("User", userSchema);