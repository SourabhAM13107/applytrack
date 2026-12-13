const mongoose = require("mongoose");

// Blueprint for one student (or admin)
const userSchema = new mongoose.Schema(
  {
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
      select: false, // never returned in queries unless we ask for it
    },
    department: {
      type: String,
      required: [
        function () {
          return this.role !== "admin";
        },
        "Department is required",
      ],
      enum: ["CSE", "ECE", "EEE", "MECH", "CIVIL", "CHEM", "MME", "BIOTECH"],
    },
    role: {
      type: String,
      enum: ["student", "admin"],
      default: "student",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);