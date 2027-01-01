import { NextResponse } from "next/server";

import { requirePermission } from "@/lib/auth/authorization";
import { getStockOverviewData } from "@/lib/inventory/stock-overview";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const auth = await requirePermission("stock", "view");

    if (!auth.authorized) {
      return auth.response;
    }

    const data = await getStockOverviewData();

    return NextResponse.json(data, {
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    });
  } catch (error) {
    console.error("STOCK OVERVIEW API ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to load stock overview.",
      },
      {
        status: 500,
        headers: {
          "Cache-Control": "no-store, max-age=0",
        },
      }
    );
  }
}