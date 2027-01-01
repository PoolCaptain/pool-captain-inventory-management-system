import "server-only";

import connectInventoryDB from "@/lib/inventory/mongodb";
import Category from "@/models/inventory/Category";

export default async function getCategoryBrowserInitialData() {
  await connectInventoryDB();

  const categories = await Category.find({
    status: "ACTIVE",
    parentCategory: null,
  })
    .select("_id name slug parentCategory hierarchy sortOrder status")
    .sort({
      sortOrder: 1,
      name: 1,
    })
    .lean();

  return JSON.parse(
    JSON.stringify({
      categories,
    })
  );
}