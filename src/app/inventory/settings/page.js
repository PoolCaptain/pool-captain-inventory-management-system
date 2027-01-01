import { redirect, forbidden } from "next/navigation";

import { requireSuperAdmin } from "@/lib/auth/authorization";
import getSettingsPageData from "@/lib/inventory/settings";

import SettingsClient from "./SettingsClient";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export default async function SettingsPage() {
  const auth = await requireSuperAdmin();

  if (!auth.authorized) {
    if (auth.response?.status === 401) {
      redirect("/login");
    }

    if (auth.user?.mustChangePassword) {
      redirect("/change-password");
    }

    forbidden();
  }

  const initialData = await getSettingsPageData(auth.user?._id);

  return <SettingsClient initialData={initialData} />;
}