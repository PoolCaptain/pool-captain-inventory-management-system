import "server-only";

import { unstable_noStore as noStore } from "next/cache";

import connectInventoryDB from "@/lib/inventory/mongodb";

import Product from "@/models/inventory/Product";
import Category from "@/models/inventory/Category";
import Vendor from "@/models/inventory/Vendor";
import Warehouse from "@/models/inventory/Warehouse";

// Convert MongoDB documents and ObjectIds into
// values that can safely be passed to Client Components.
function serialize(value) {
  if (value === null || value === undefined) {
    return value;
  }

  if (value instanceof Date) {
    return value.toISOString();
  }

  if (Array.isArray(value)) {
    return value.map(serialize);
  }

  if (typeof value === "object") {
    if (value._bsontype === "ObjectId") {
      return value.toString();
    }

    const result = {};

    for (const [key, item] of Object.entries(value)) {
      result[key] = serialize(item);
    }

    return result;
  }

  return value;
}

export async function getStockInData() {
  noStore();

  await connectInventoryDB();

  const [products, categories, vendors, warehouses] =
    await Promise.all([
      Product.find({ status: "ACTIVE" })
        .select("name sku unit purchasePrice category brand")
        .populate({
          path: "category",
          select: "name slug parentCategory",
          populate: {
            path: "parentCategory",
            select: "name slug",
          },
        })
        .populate("brand", "name")
        .sort({ name: 1 })
        .lean(),

      Category.find({ status: "ACTIVE" })
        .select("name slug parentCategory sortOrder")
        .sort({ sortOrder: 1, name: 1 })
        .lean(),

      Vendor.find({ status: "active" })
        .select("name companyName phone")
        .sort({ name: 1 })
        .lean(),

      Warehouse.find({ status: "active" })
        .select("name code city isDefault")
        .sort({ isDefault: -1, name: 1 })
        .lean(),
    ]);

  return {
    success: true,
    products: serialize(products),
    categories: serialize(categories),
    vendors: serialize(vendors),
    warehouses: serialize(warehouses),
  };
}