import { redirect, forbidden } from "next/navigation";

import { requirePermission } from "@/lib/auth/authorization";
import getReportsPageData from "@/lib/inventory/reports";

import ReportsClient from "./ReportsClient";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export default async function ReportsPage() {
  const auth = await requirePermission("reports", "view");

  if (!auth.authorized) {
    if (auth.response?.status === 401) {
      redirect("/login");
    }

    if (auth.user?.mustChangePassword) {
      redirect("/change-password");
    }

    forbidden();
  }

  const initialData = await getReportsPageData();

  return <ReportsClient initialData={initialData} />;
}