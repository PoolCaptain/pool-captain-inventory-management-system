import { redirect, forbidden } from "next/navigation";

import { requirePermission } from "@/lib/auth/authorization";
import getStockOutPageData from "@/lib/inventory/stock-out";

import StockOutClient from "./StockOutClient";

export const dynamic = "force-dynamic";

export default async function StockOutPage() {
  const auth = await requirePermission("transactions", "view");

  if (!auth.authorized) {
    if (auth.response?.status === 401) {
      redirect("/login");
    }

    if (auth.user?.mustChangePassword) {
      redirect("/change-password");
    }

    forbidden();
  }

  const initialData = await getStockOutPageData();

  return <StockOutClient initialData={initialData} />;
}