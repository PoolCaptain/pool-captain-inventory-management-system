import { redirect } from "next/navigation";

import { requirePermission } from "@/lib/auth/authorization";
import getStockHistoryInitialData from "@/lib/inventory/stock-history";
import StockHistoryClient from "./StockHistoryClient";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function StockHistoryPage() {
  const auth = await requirePermission("transactions", "view");

  if (!auth.authorized) {
    if (auth.response?.status === 401) redirect("/login");
    redirect("/inventory");
  }

  const initialData = await getStockHistoryInitialData();

  return <StockHistoryClient initialData={initialData} />;
}
