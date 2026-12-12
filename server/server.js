// 1. Load the libraries we installed
const express = require("express");
const cors = require("cors");
require("dotenv").config();
const connectDB = require("./config/db");
const userRoutes = require("./routes/userRoutes");
const driveRoutes = require("./routes/driveRoutes");
const applicationRoutes = require("./routes/applicationRoutes");

// 2. Create the Express app
const app = express();
connectDB();

// 3. Choose the port number
const PORT = process.env.PORT || 5000;

// 4. Middleware (runs on every request)
app.use(cors());
app.use(express.json());

// 5. A test route
app.get("/", (req, res) => {
  res.json({ message: "ApplyTrack API is running" });
});
app.use("/api/users", userRoutes);
app.use("/api/drives", driveRoutes);
app.use("/api/applications", applicationRoutes);

// 6. Start the server
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});