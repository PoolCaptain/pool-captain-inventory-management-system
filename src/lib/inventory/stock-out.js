import "server-only";

import connectInventoryDB from "@/lib/inventory/mongodb";

import Product from "@/models/inventory/Product";
import Brand from "@/models/inventory/Brand";
import Category from "@/models/inventory/Category";

import Client from "@/models/inventory/Client";
import Project from "@/models/inventory/Project";
import Warehouse from "@/models/inventory/Warehouse";

import InventoryBalance from "@/models/inventory/InventoryBalance";

export default async function getStockOutPageData() {
  await connectInventoryDB();

  // Ensure referenced models are registered.
  void Brand;
  void Category;

  const [
    products,
    categories,
    clients,
    projects,
    warehouses,
    balances,
  ] = await Promise.all([
    Product.find({ status: "ACTIVE" })
      .populate({
        path: "category",
        select: "name slug parentCategory sortOrder",
        populate: {
          path: "parentCategory",
          select: "name slug sortOrder",
        },
      })
      .populate("brand", "name")
      .sort({ name: 1 })
      .lean(),

    Category.find({ status: "ACTIVE" })
      .select("name slug parentCategory sortOrder")
      .populate("parentCategory", "name slug")
      .sort({ sortOrder: 1, name: 1 })
      .lean(),

    Client.find({})
      .sort({ name: 1 })
      .lean(),

    Project.find({})
      .sort({ name: 1 })
      .lean(),

    Warehouse.find({ status: "active" })
      .sort({ name: 1 })
      .lean(),

    InventoryBalance.find({})
      .select("product warehouse quantity reservedQuantity")
      .lean(),
  ]);

  const formattedBalances = balances.map((balance) => ({
    product: balance.product.toString(),
    warehouse: balance.warehouse.toString(),

    quantity: balance.quantity || 0,

    reservedQuantity: balance.reservedQuantity || 0,

    availableQuantity: Math.max(
      0,
      (balance.quantity || 0) -
        (balance.reservedQuantity || 0)
    ),
  }));

  return JSON.parse(
    JSON.stringify({
      products,
      categories,
      clients,
      projects,
      warehouses,
      balances: formattedBalances,
    })
  );
}