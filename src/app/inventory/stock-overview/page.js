import { redirect, forbidden } from "next/navigation";

import { requirePermission } from "@/lib/auth/authorization";
import { getStockOverviewData } from "@/lib/inventory/stock-overview";

import StockOverviewClient from "./StockOverviewClient";

export const dynamic = "force-dynamic";

export default async function StockOverviewPage() {
  const auth = await requirePermission("stock", "view");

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

  let initialData = null;
  let initialError = "";

  try {
    initialData = await getStockOverviewData();
  } catch (error) {
    console.error("STOCK OVERVIEW SERVER ERROR:", error);

    initialError = "Unable to load stock overview.";
  }

  return (
    <StockOverviewClient
      initialData={initialData}
      initialError={initialError}
    />
  );
}