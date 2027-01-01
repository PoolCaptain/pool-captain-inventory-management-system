import { notFound, redirect } from "next/navigation";

import { requirePermission } from "@/lib/auth/authorization";
import getCategoryBrowseData from "@/lib/inventory/category-browse";

import CategoryProductsClient from "./CategoryProductsClient";

export const dynamic = "force-dynamic";

export default async function CategoryProductsPage({
  params,
}) {
  const auth = await requirePermission(
    "products",
    "view"
  );

  if (!auth.authorized) {
    if (auth.response?.status === 401) {
      redirect("/login");
    }

    if (auth.user?.mustChangePassword) {
      redirect("/change-password");
    }

    notFound();
  }

  const { slug } = await params;

  let initialData;

  try {
    initialData = await getCategoryBrowseData(slug);
  } catch (error) {
    if (error.message === "Category not found.") {
      notFound();
    }

    console.error("CATEGORY PAGE ERROR:", error);

    throw error;
  }

  return (
    <CategoryProductsClient
      initialData={initialData}
    />
  );
}