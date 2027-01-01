import "server-only";

import { GET as getStockHistory } from "@/app/api/inventory/stock-history/route";

export default async function getStockHistoryInitialData() {
  const request = new Request(
    "http://localhost/api/inventory/stock-history",
    { method: "GET" }
  );

  const response = await getStockHistory(request);
  const result = await response.json();

  if (!response.ok || !result?.success) {
    throw new Error(result?.message || "Unable to load stock history.");
  }

  return result;
}
