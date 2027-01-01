import { redirect } from "next/navigation";

import { getCurrentUser } from "@/lib/auth/session";
import getUsersPageData from "@/lib/inventory/users";

import UsersClient from "./UsersClient";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export default async function UsersPage() {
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

  const initialData = await getUsersPageData();

  return <UsersClient initialData={initialData} />;
}