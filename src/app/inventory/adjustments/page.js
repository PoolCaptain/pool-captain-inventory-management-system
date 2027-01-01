import { redirect, forbidden } from "next/navigation";

import { requirePermission } from "@/lib/auth/authorization";
import getAdjustmentsPageData from "@/lib/inventory/adjustments";

import AdjustmentsClient from "./AdjustmentsClient";

export const dynamic = "force-dynamic";

export default async function AdjustmentsPage() {
  const auth = await requirePermission("stock", "view");

  if (!auth.authorized) {
    if (auth.response?.status === 401) {
      redirect("/login");
    }

    if (auth.user?.mustChangePassword) {
      redirect("/change-password");
    }

    forbidden();
  }

  const initialData = await getAdjustmentsPageData();

  return <AdjustmentsClient initialData={initialData} />;
}