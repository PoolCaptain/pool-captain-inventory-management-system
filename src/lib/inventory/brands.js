import "server-only";

import connectInventoryDB from "@/lib/inventory/mongodb";
import Brand from "@/models/inventory/Brand";

export default async function getBrandsPageData() {
  await connectInventoryDB();

  const brands = await Brand.find({})
    .sort({ name: 1 })
    .lean();

  return JSON.parse(
    JSON.stringify({
      brands,
    })
  );
}