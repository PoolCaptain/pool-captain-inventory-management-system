import { redirect } from "next/navigation";

import { requirePermission } from "@/lib/auth/authorization";
import getCategoryBrowserInitialData from "@/lib/inventory/category-browser-initial";

import CategoryBrowseClient from "./CategoryBrowseClient";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export default async function CategoryBrowsePage() {
  const auth = await requirePermission("categories", "view");

  if (!auth.authorized) {
    if (auth.response?.status === 401) {
      redirect("/login");
    }

    if (auth.user?.mustChangePassword) {
      redirect("/change-password");
    }

    redirect("/inventory");
  }

  const initialData = await getCategoryBrowserInitialData();

  return (
    <CategoryBrowseClient initialData={initialData} />
  );
}