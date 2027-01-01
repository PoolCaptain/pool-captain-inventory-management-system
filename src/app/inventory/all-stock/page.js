import { redirect, forbidden } from "next/navigation";

import { requirePermission } from "@/lib/auth/authorization";
import { getAllStockData } from "@/lib/inventory/all-stock";

import AllStockClient from "./AllStockClient";

export const dynamic = "force-dynamic";

export default async function AllStockPage() {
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
    initialData = await getAllStockData();
  } catch (error) {
    console.error("ALL STOCK PAGE ERROR:", error);

    initialError = "Unable to load product stock.";
  }

  return (
    <AllStockClient
      initialData={initialData}
      initialError={initialError}
    />
  );
}