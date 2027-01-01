import "server-only";

import connectInventoryDB from "@/lib/inventory/mongodb";
import Client from "@/models/inventory/Client";

export default async function getClientsPageData() {
  await connectInventoryDB();

  const clients = await Client.find({})
    .sort({ createdAt: -1 })
    .lean();

  return JSON.parse(
    JSON.stringify({
      clients,
    })
  );
}