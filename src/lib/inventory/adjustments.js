import "server-only";

import connectInventoryDB from "@/lib/inventory/mongodb";

import Product from "@/models/inventory/Product";
import Warehouse from "@/models/inventory/Warehouse";
import InventoryBalance from "@/models/inventory/InventoryBalance";
import StockTransaction from "@/models/inventory/StockTransaction";
import StockTransactionItem from "@/models/inventory/StockTransactionItem";

export default async function getAdjustmentsPageData() {
  await connectInventoryDB();

  const [products, warehouses, transactions] = await Promise.all([
    Product.find({ status: "ACTIVE" })
      .select("name sku unit")
      .sort({ name: 1 })
      .lean(),

    Warehouse.find({ status: "active" })
      .select("name code isDefault")
      .sort({ isDefault: -1, name: 1 })
      .lean(),

    StockTransaction.find({
      transactionType: "ADJUSTMENT",
      status: "POSTED",
    })
      .populate("warehouse", "name code")
      .sort({ transactionDate: -1, createdAt: -1 })
      .lean(),
  ]);

  const transactionIds = transactions.map((item) => item._id);

  const items = transactionIds.length
    ? await StockTransactionItem.find({
        transaction: { $in: transactionIds },
      })
        .populate("product", "name sku unit")
        .lean()
    : [];

  const itemsMap = new Map();

  for (const item of items) {
    const id = item.transaction.toString();

    if (!itemsMap.has(id)) {
      itemsMap.set(id, []);
    }

    itemsMap.get(id).push(item);
  }

  const adjustmentHistory = transactions.map((transaction) => ({
    ...transaction,
    items: itemsMap.get(transaction._id.toString()) || [],
  }));

  const balances = await InventoryBalance.find()
    .populate("product", "name sku unit")
    .populate("warehouse", "name code")
    .lean();

  return JSON.parse(
    JSON.stringify({
      products,
      warehouses,
      balances,
      transactions: adjustmentHistory,
      today: new Date().toISOString().slice(0, 10),
    })
  );
}