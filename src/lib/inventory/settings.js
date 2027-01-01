import "server-only";

import connectInventoryDB from "@/lib/inventory/mongodb";
import Settings from "@/models/inventory/Settings";
import Warehouse from "@/models/inventory/Warehouse";

export default async function getSettingsPageData() {
  await connectInventoryDB();

  // Register Warehouse model for populate.
  void Warehouse;

  let settings = await Settings.findOne({
    key: "POOL_CAPTAIN_SETTINGS",
  }).populate("inventory.defaultWarehouse", "name code");

  if (!settings) {
    settings = await Settings.create({
      key: "POOL_CAPTAIN_SETTINGS",
    });

    settings = await Settings.findById(settings._id).populate(
      "inventory.defaultWarehouse",
      "name code"
    );
  }

  return JSON.parse(
    JSON.stringify({
      settings,
    })
  );
}