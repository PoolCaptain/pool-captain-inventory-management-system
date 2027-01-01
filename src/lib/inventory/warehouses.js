import "server-only";

import connectInventoryDB from "@/lib/inventory/mongodb";
import Warehouse from "@/models/inventory/Warehouse";

export default async function getWarehousesPageData() {
  await connectInventoryDB();

  const warehouses = await Warehouse.find({})
    .sort({ isDefault: -1, name: 1 })
    .lean();

  return JSON.parse(
    JSON.stringify({
      warehouses,
    })
  );
}