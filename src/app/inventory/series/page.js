import { redirect } from "next/navigation";

import { requirePermission } from "@/lib/auth/authorization";
import getSeriesPageData from "@/lib/inventory/series";

import SeriesClient from "./SeriesClient";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const metadata = {
  title: "Series Management | Pool Captain Inventory",
};

export default async function SeriesPage() {
  const auth = await requirePermission("series", "view");

  if (!auth.authorized) {
    if (auth.response?.status === 401) {
      redirect("/login");
    }

    redirect("/inventory");
  }

  if (auth.user?.mustChangePassword) {
    redirect("/change-password");
  }

  const initialData = await getSeriesPageData();

  return <SeriesClient initialData={initialData} />;
}