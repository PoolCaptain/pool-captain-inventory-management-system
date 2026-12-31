import { redirect } from "next/navigation";

import { getCurrentUser } from "@/lib/auth/session";
import SettingsClient from "./SettingsClient";

export default async function SettingsPage() {
  const user = await getCurrentUser();

  if (!user || user.status !== "ACTIVE") {
    redirect("/login");
  }

  if (user.isSuperAdmin !== true) {
    redirect("/inventory");
  }

  return <SettingsClient />;
}