import "server-only";

import connectInventoryDB from "@/lib/inventory/mongodb";

import Project from "@/models/inventory/Project";
import Client from "@/models/inventory/Client";

export default async function getProjectsPageData() {
  await connectInventoryDB();

  // Ensure the referenced Client model is registered.
  void Client;

  const [projects, clients] = await Promise.all([
    Project.find({})
      .populate("client", "name clientCode clientType phone email")
      .sort({ createdAt: -1 })
      .lean(),

    Client.find({ status: "ACTIVE" })
      .sort({ name: 1 })
      .lean(),
  ]);

  return JSON.parse(
    JSON.stringify({
      projects,
      clients,
    })
  );
}