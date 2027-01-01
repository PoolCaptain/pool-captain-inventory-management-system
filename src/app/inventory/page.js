import { redirect, forbidden } from "next/navigation";

import { requirePermission } from "@/lib/auth/authorization";
import { getDashboardData } from "@/lib/inventory/dashboard";

import DashboardClient from "./DashboardClient";

export const dynamic = "force-dynamic";

export default async function InventoryDashboardPage() {
  const auth = await requirePermission("dashboard", "view");

  if (!auth.authorized) {
    if (auth.response?.status === 401) {
      redirect("/login");
    }

    if (
      auth.response?.status === 403 &&
      auth.user?.mustChangePassword
    ) {
      redirect("/change-password");
    }

    forbidden();
  }

  const dashboard = await getDashboardData();

  return <DashboardClient initialDashboard={dashboard} />;
}