const express = require("express");
const User = require("../models/User");

const router = express.Router();

// POST /api/users/signin
// Finds the student by email, or creates a new one
router.post("/signin", async (req, res) => {
  try {
    const { name, email, department } = req.body;

    // 1. Check that everything was filled in
    if (!name || !email || !department) {
      return res
        .status(400)
        .json({ message: "Name, email and department are required" });
    }

    // 2. Check the email ends with the college domain
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail.endsWith("@student.nitw.ac.in")) {
      return res
        .status(400)
        .json({ message: "Email must end with @student.nitw.ac.in" });
    }

    // 3. Look for an existing student with this email
    let user = await User.findOne({ email: cleanEmail });

    // 4. If not found, create a new one
    if (!user) {
      user = await User.create({ name, email: cleanEmail, department });
      return res.status(201).json(user);
    }

    // 5. If found, send back the existing student
    res.status(200).json(user);
  } catch (error) {
    // Mongoose validation errors (like a bad department) come here
    res.status(400).json({ message: error.message });
  }
});

module.exports = router;