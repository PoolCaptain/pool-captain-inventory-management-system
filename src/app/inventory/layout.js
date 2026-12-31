import { redirect } from "next/navigation";

import { getCurrentUser } from "@/lib/auth/session";
import InventoryLayoutClient from "@/components/inventory/InventoryLayoutClient";

export default async function InventoryLayout({ children }) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  if (user.status !== "ACTIVE") {
    redirect("/login");
  }

  // Force users with temporary passwords to change them first.
  if (user.mustChangePassword === true) {
    redirect("/change-password");
  }

  return (
    <InventoryLayoutClient>
      {children}
    </InventoryLayoutClient>
  );
}