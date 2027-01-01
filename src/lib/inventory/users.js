import "server-only";

import connectInventoryDB from "@/lib/inventory/mongodb";

import User from "@/models/User";
import Role from "@/models/inventory/Role";

export default async function getUsersPageData() {
  await connectInventoryDB();

  // Ensure Mongoose registers the Role model before population.
  void Role;

  const users = await User.find({})
    .select("-passwordHash -failedLoginAttempts")
    .populate("role", "name slug permissions")
    .populate("createdBy", "name email")
    .sort({ createdAt: -1 })
    .lean();

  const now = new Date();

  const formattedUsers = users.map((user) => ({
    ...user,
    isTemporarilyLocked:
      Boolean(user.lockUntil) && new Date(user.lockUntil) > now,
  }));

  const roles = await Role.find({})
    .populate("createdBy", "name email")
    .sort({ isSystem: -1, name: 1 })
    .lean();

  return JSON.parse(
    JSON.stringify({
      users: formattedUsers,
      roles,
    })
  );
}