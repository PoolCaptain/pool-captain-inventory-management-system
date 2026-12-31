import { redirect } from "next/navigation";

import { getCurrentUser } from "@/lib/auth/session";
import UsersClient from "./UsersClient";

export default async function UsersPage() {
  const user = await getCurrentUser();

  if (!user || user.status !== "ACTIVE") {
    redirect("/login");
  }

  if (user.isSuperAdmin !== true) {
    redirect("/inventory");
  }

  return <UsersClient />;
}