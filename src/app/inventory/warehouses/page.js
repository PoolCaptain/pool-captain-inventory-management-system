import { redirect } from "next/navigation";

import { requirePermission } from "@/lib/auth/authorization";
import getWarehousesPageData from "@/lib/inventory/warehouses";

import WarehousesClient from "./WarehousesClient";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export default async function WarehousesPage() {
  const auth = await requirePermission("warehouses", "view");

  if (!auth.authorized) {
    if (auth.response?.status === 401) {
      redirect("/login");
    }

    if (auth.user?.mustChangePassword) {
      redirect("/change-password");
    }

    redirect("/inventory");
  }

  const initialData = await getWarehousesPageData();

  return <WarehousesClient initialData={initialData} />;
}