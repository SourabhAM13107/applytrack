const express = require("express");
const Application = require("../models/Application");
const Drive = require("../models/Drive");
const User = require("../models/User");

const router = express.Router();

// POST /api/applications
// A student applies to a drive. Body: { userId, driveId }
router.post("/", async (req, res) => {
  try {
    const { userId, driveId } = req.body;

    // 1. Find the student and the drive
    const user = await User.findById(userId);
    const drive = await Drive.findById(driveId);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    if (!drive) {
      return res.status(404).json({ message: "Drive not found" });
    }

    // 2. Check the student's department is eligible
    const allowed =
      drive.eligibleDepartments.includes("ALL") ||
      drive.eligibleDepartments.includes(user.department);
    if (!allowed) {
      return res
        .status(403)
        .json({ message: "Your department is not eligible for this drive" });
    }

    // 3. Check the deadline has not passed
    if (new Date() > drive.lastDate) {
      return res
        .status(400)
        .json({ message: "The last date to apply has passed" });
    }

    // 4. Check the student has not already applied
    const existing = await Application.findOne({
      user: user._id,
      drive: drive._id,
    });
    if (existing) {
      return res.status(400).json({ message: "You already applied" });
    }

    // 5. Save the application
    const application = await Application.create({
      user: user._id,
      drive: drive._id,
    });
    res.status(201).json(application);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// GET /api/applications?userId=...
// Returns all applications of one student, with full drive details
router.get("/", async (req, res) => {
  try {
    const { userId } = req.query;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const applications = await Application.find({ user: user._id })
      .populate("drive")
      .sort({ appliedDate: -1 });

    res.json(applications);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// PUT /api/applications/:id
// Updates the status and notes. Body: { userId, status, notes }
router.put("/:id", async (req, res) => {
  try {
    const { userId, status, notes } = req.body;

    const application = await Application.findById(req.params.id);
    if (!application) {
      return res.status(404).json({ message: "Application not found" });
    }

    // Only the student who owns it can change it
    if (application.user.toString() !== userId) {
      return res
        .status(403)
        .json({ message: "You can only edit your own applications" });
    }

    if (status !== undefined) application.status = status;
    if (notes !== undefined) application.notes = notes;

    await application.save();
    res.json(application);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// GET /api/applications/stats?userId=...
// Returns counts of this student's applications by status
router.get("/stats", async (req, res) => {
  try {
    const { userId } = req.query;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const [total, applied, interview, offer, rejected] = await Promise.all([
      Application.countDocuments({ user: user._id }),
      Application.countDocuments({ user: user._id, status: "Applied" }),
      Application.countDocuments({ user: user._id, status: "Interview" }),
      Application.countDocuments({ user: user._id, status: "Offer" }),
      Application.countDocuments({ user: user._id, status: "Rejected" }),
    ]);

    res.json({ total, applied, interview, offer, rejected });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

module.exports = router;