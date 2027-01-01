import "server-only";

import connectInventoryDB from "@/lib/inventory/mongodb";

import Product from "@/models/inventory/Product";
import Brand from "@/models/inventory/Brand";
import Category from "@/models/inventory/Category";
import Warehouse from "@/models/inventory/Warehouse";
import InventoryBalance from "@/models/inventory/InventoryBalance";

function getAvailableQuantity(balance) {
  if (!balance) return 0;

  return Math.max(
    0,
    Number(balance.quantity || 0) -
      Number(balance.reservedQuantity || 0)
  );
}

export default async function getWarehouseTransferPageData() {
  await connectInventoryDB();

  // Ensure referenced models are registered.
  void Brand;
  void Category;

  const [
    products,
    categories,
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
    quantity: Number(balance.quantity || 0),
    reservedQuantity: Number(
      balance.reservedQuantity || 0
    ),
    availableQuantity: getAvailableQuantity(balance),
  }));

  return JSON.parse(
    JSON.stringify({
      products,
      categories,
      warehouses,
      balances: formattedBalances,
    })
  );
}