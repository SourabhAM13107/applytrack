const User = require("../models/User");

// Returns the admin user, or sends a 403 reply and returns null.
// Usage in a route:  const admin = await requireAdmin(userId, res);
//                    if (!admin) return;
async function requireAdmin(userId, res, message = "Only admins can do this") {
  const user = userId ? await User.findById(userId) : null;

  if (!user || user.role !== "admin") {
    res.status(403).json({ message });
    return null;
  }

  return user;
}

module.exports = requireAdmin;