import { redirect, forbidden } from "next/navigation";

import { requirePermission } from "@/lib/auth/authorization";
import getWarehouseTransferPageData from "@/lib/inventory/warehouse-transfer";

import WarehouseTransferClient from "./WarehouseTransferClient";

export const dynamic = "force-dynamic";

export default async function WarehouseTransferPage() {
  const auth = await requirePermission(
    "transactions",
    "view"
  );

  if (!auth.authorized) {
    if (auth.response?.status === 401) {
      redirect("/login");
    }

    if (auth.user?.mustChangePassword) {
      redirect("/change-password");
    }

    forbidden();
  }

  const initialData =
    await getWarehouseTransferPageData();

  return (
    <WarehouseTransferClient initialData={initialData} />
  );
}