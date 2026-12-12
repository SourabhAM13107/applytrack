const mongoose = require("mongoose");

// Connects our server to MongoDB Atlas
async function connectDB() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("MongoDB connected");
  } catch (error) {
    console.log("MongoDB connection failed:", error.message);
    process.exit(1); // stop the server, because it can't work without the database
  }
}

module.exports = connectDB;