const mongoose = require("mongoose");

// Blueprint for one company drive posted by the admin
const driveSchema = new mongoose.Schema(
  {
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
    driveType: {
      type: String,
      enum: ["Internship", "Full-time", "Internship + Full-time"],
      default: "Full-time",
    },
    packageLPA: {
      type: Number, // package in lakhs per annum, e.g. 12 means 12 LPA
      min: [0, "Package cannot be negative"],
    },
    stipend: {
      type: Number, // monthly stipend in rupees, for internships
      min: [0, "Stipend cannot be negative"],
    },
    location: {
      type: String,
      trim: true,
    },
    workMode: {
      type: String,
      enum: ["Remote", "Hybrid", "On-site"],
      default: "On-site",
    },
    minCGPA: {
      type: Number,
      min: [0, "CGPA cannot be negative"],
      max: [10, "CGPA cannot be above 10"],
      default: 0,
    },
    eligibleDepartments: {
      type: [String], // e.g. ["CSE", "ECE"] or ["ALL"]
      required: [true, "Choose at least one department"],
    },
    lastDate: {
      type: Date,
      required: [true, "Last date to apply is required"],
    },
    description: {
      type: String,
      trim: true,
    },
    applyLink: {
      type: String,
      trim: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Drive", driveSchema);