import { redirect } from "next/navigation";

import { requirePermission } from "@/lib/auth/authorization";
import getBrandsPageData from "@/lib/inventory/brands";

import BrandsClient from "./BrandsClient";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export default async function BrandsPage() {
  const auth = await requirePermission("brands", "view");

  if (!auth.authorized) {
    if (auth.response?.status === 401) {
      redirect("/login");
    }

    if (auth.user?.mustChangePassword) {
      redirect("/change-password");
    }

    redirect("/inventory");
  }

  const initialData = await getBrandsPageData();

  return <BrandsClient initialData={initialData} />;
}