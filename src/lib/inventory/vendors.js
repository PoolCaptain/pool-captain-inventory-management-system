import "server-only";

import connectInventoryDB from "@/lib/inventory/mongodb";
import Vendor from "@/models/inventory/Vendor";

export default async function getVendorsPageData() {
  await connectInventoryDB();

  const vendors = await Vendor.find()
    .sort({ createdAt: -1 })
    .lean();

  return JSON.parse(
    JSON.stringify({
      vendors,
    })
  );
}