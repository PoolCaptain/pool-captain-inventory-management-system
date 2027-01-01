import { redirect } from "next/navigation";

import { getCurrentUser } from "@/lib/auth/session";
import getRolesPageData from "@/lib/inventory/roles";

import RolesClient from "./RolesClient";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export default async function RolesPage() {
  const user = await getCurrentUser();

  if (!user || user.status !== "ACTIVE") {
    redirect("/login");
  }

  if (user.mustChangePassword) {
    redirect("/change-password");
  }

  if (user.isSuperAdmin !== true) {
    redirect("/inventory");
  }

  const initialData = await getRolesPageData();

  return <RolesClient initialData={initialData} />;
}