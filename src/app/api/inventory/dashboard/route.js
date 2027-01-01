import { NextResponse } from "next/server";

import { requirePermission } from "@/lib/auth/authorization";
import { getDashboardData } from "@/lib/inventory/dashboard";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const auth = await requirePermission("dashboard", "view");

    if (!auth.authorized) {
      return auth.response;
    }

    const dashboard = await getDashboardData();

    return NextResponse.json(dashboard, {
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    });
  } catch (error) {
    console.error("INVENTORY DASHBOARD ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to load inventory dashboard.",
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