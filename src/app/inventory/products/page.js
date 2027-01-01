import { redirect, forbidden } from "next/navigation";

import { requirePermission } from "@/lib/auth/authorization";
import getProductsPageData from "@/lib/inventory/products";

import ProductsClient from "./ProductsClient";

export const dynamic = "force-dynamic";

export default async function ProductsPage() {
  const auth = await requirePermission("products", "view");

  if (!auth.authorized) {
    if (auth.response?.status === 401) {
      redirect("/login");
    }

    forbidden();
  }

  const initialData = await getProductsPageData();

  return <ProductsClient initialData={initialData} />;
}