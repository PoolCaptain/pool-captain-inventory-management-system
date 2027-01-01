import { redirect, forbidden } from "next/navigation";

import { requirePermission } from "@/lib/auth/authorization";
import { getStockInData } from "@/lib/inventory/stock-in";

import StockInClient from "./StockInClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Stock In | Pool Captain Inventory",
};

export default async function StockInPage() {
  const auth = await requirePermission("transactions", "view");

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
    initialData = await getStockInData();
  } catch (error) {
    console.error("STOCK IN SERVER FETCH ERROR:", error);
    initialError = "Unable to load Stock In data.";
  }

  return (
    <StockInClient
      initialData={initialData}
      initialError={initialError}
    />
  );
}