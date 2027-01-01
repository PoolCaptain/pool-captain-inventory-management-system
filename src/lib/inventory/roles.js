import "server-only";

import connectInventoryDB from "@/lib/inventory/mongodb";
import Role from "@/models/inventory/Role";

export default async function getRolesPageData() {
  await connectInventoryDB();

  const roles = await Role.find({})
    .populate("createdBy", "name email")
    .sort({ isSystem: -1, name: 1 })
    .lean();

  return JSON.parse(
    JSON.stringify({
      roles,
    })
  );
}