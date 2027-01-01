import { redirect } from "next/navigation";

import { getCurrentUser } from "@/lib/auth/session";
import InventoryLayoutClient from "@/components/inventory/InventoryLayoutClient";

export default async function InventoryLayout({ children }) {
  const currentUser = await getCurrentUser();

  if (!currentUser) {
    redirect("/login");
  }

  if (currentUser.status !== "ACTIVE") {
    redirect("/login");
  }

  if (currentUser.mustChangePassword === true) {
    redirect("/change-password");
  }

  // Pass only the user information required by the client components.
  const user = {
    id: currentUser._id.toString(),
    name: currentUser.name || "",
    email: currentUser.email || "",
    phone: currentUser.phone || "",
    role: currentUser.role?.name || "",
    roleSlug: currentUser.role?.slug || "",
    isSuperAdmin: currentUser.isSuperAdmin === true,

    permissions: (currentUser.role?.permissions || []).map(
      (permission) => ({
        resource: permission.resource,
        actions: Array.isArray(permission.actions)
          ? [...permission.actions]
          : [],
      })
    ),
  };

  return (
    <InventoryLayoutClient user={user}>
      {children}
    </InventoryLayoutClient>
  );
}