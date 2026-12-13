const express = require("express");
const Drive = require("../models/Drive");
const User = require("../models/User");
const Application = require("../models/Application");
const requireAdmin = require("../middleware/checkAdmin");
const router = express.Router();

// POST /api/drives
// Admin posts a new drive. Body must include userId plus the drive fields.
router.post("/", async (req, res) => {
  try {
    const { userId, ...driveData } = req.body;

    // 1. Check that the person posting is an admin
    const admin = await requireAdmin(userId, res, "Only admins can post drives");
    if (!admin) return;

    // 2. Save the drive
    const drive = await Drive.create(driveData);
    res.status(201).json(drive);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// GET /api/drives?userId=...
// Returns only the drives this student is eligible for,
// each marked applied: true or false
router.get("/", async (req, res) => {
  try {
    const { userId } = req.query;

    // 1. Find the student
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // 2. Find drives open to this student's department (or to ALL)
    const drives = await Drive.find({
      eligibleDepartments: { $in: [user.department, "ALL"] },
    })
      .sort({ lastDate: 1 })
      .lean();

    // 3. Find which of those this student already applied to
    const applications = await Application.find({ user: user._id });
    const appliedDriveIds = applications.map((a) => a.drive.toString());

    // 4. Add applied: true/false to each drive
    const result = drives.map((drive) => ({
      ...drive,
      applied: appliedDriveIds.includes(drive._id.toString()),
    }));

    res.json(result);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});// GET /api/drives/admin/all?userId=...
// Admin only: every drive with the number of applicants
router.get("/admin/all", async (req, res) => {
  try {
    const admin = await requireAdmin(req.query.userId, res, "Only admins can view this");
    if (!admin) return;

    const drives = await Drive.find().sort({ createdAt: -1 }).lean();

    const result = [];
    for (const drive of drives) {
      const applicants = await Application.countDocuments({ drive: drive._id });
      result.push({ ...drive, applicants });
    }

    res.json(result);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// DELETE /api/drives/:id?userId=...
// Admin only: deletes a drive and its applications
router.delete("/:id", async (req, res) => {
  try {
    const admin = await requireAdmin(req.query.userId, res, "Only admins can delete drives");
    if (!admin) return;

    const drive = await Drive.findByIdAndDelete(req.params.id);
    if (!drive) {
      return res.status(404).json({ message: "Drive not found" });
    }

    await Application.deleteMany({ drive: drive._id });
    res.json({ message: "Drive deleted" });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});



module.exports = router;