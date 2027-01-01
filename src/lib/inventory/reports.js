import "server-only";

import connectInventoryDB from "@/lib/inventory/mongodb";
import { requirePermission } from "@/lib/auth/authorization";

import Vendor from "@/models/inventory/Vendor";
import Product from "@/models/inventory/Product";
import InventoryBalance from "@/models/inventory/InventoryBalance";
import StockTransaction from "@/models/inventory/StockTransaction";
import StockTransactionItem from "@/models/inventory/StockTransactionItem";
import Warehouse from "@/models/inventory/Warehouse";
import Category from "@/models/inventory/Category";
import Brand from "@/models/inventory/Brand";
import Series from "@/models/inventory/Series";
import Client from "@/models/inventory/Client";
import Project from "@/models/inventory/Project";

async function canView(resource) {
  const auth = await requirePermission(resource, "view");
  return auth.authorized;
}

async function getFilterOptions() {
  const [
    canCategories,
    canBrands,
    canProducts,
    canClients,
    canProjects,
  ] = await Promise.all([
    canView("categories"),
    canView("brands"),
    canView("products"),
    canView("clients"),
    canView("projects"),
  ]);

  const [
    categories,
    brands,
    products,
    warehouses,
    clients,
    projects,
  ] = await Promise.all([
    canCategories
      ? Category.find().sort({ sortOrder: 1, name: 1 }).lean()
      : [],
    canBrands
      ? Brand.find().sort({ name: 1 }).lean()
      : [],
    canProducts
      ? Product.find()
          .populate("category", "name slug parentCategory")
          .populate("brand", "name slug")
          .populate("series", "name slug")
          .sort({ createdAt: -1 })
          .lean()
      : [],
    Warehouse.find({})
      .sort({ isDefault: -1, name: 1 })
      .lean(),
    canClients
      ? Client.find().sort({ createdAt: -1 }).lean()
      : [],
    canProjects
      ? Project.find()
          .populate("client", "name clientCode clientType phone email")
          .sort({ createdAt: -1 })
          .lean()
      : [],
  ]);

  return {
    categories,
    brands,
    products,
    warehouses,
    clients,
    projects,
  };
}

async function getInitialSummary() {
  const [
    balances,
    totalProducts,
  ] = await Promise.all([
    InventoryBalance.find({})
      .populate({
        path: "product",
        populate: [
          { path: "category", select: "name slug" },
          { path: "brand", select: "name slug" },
          { path: "series", select: "name slug" },
        ],
      })
      .populate("warehouse", "name code city")
      .lean(),

    Product.countDocuments({}),
  ]);

  const validBalances = balances.filter((item) => item.product);

  const totalQuantity = validBalances.reduce(
    (sum, item) => sum + Number(item.quantity || 0),
    0
  );

  const totalReserved = validBalances.reduce(
    (sum, item) => sum + Number(item.reservedQuantity || 0),
    0
  );

  const totalAvailable = totalQuantity - totalReserved;

  const totalStockValue = validBalances.reduce(
    (sum, item) =>
      sum +
      Number(item.product?.purchasePrice || 0) *
        Number(item.quantity || 0),
    0
  );

  const uniqueWarehouses = new Set(
    validBalances
      .filter((item) => item.warehouse)
      .map((item) => String(item.warehouse._id))
  );

  const transactions = await StockTransaction.find({
    status: "POSTED",
  })
    .sort({ transactionDate: -1 })
    .lean();

  const transactionIds = transactions.map((item) => item._id);

  let transactionItems = [];

  if (transactionIds.length) {
    transactionItems = await StockTransactionItem.find({
      transaction: { $in: transactionIds },
    })
      .populate("product", "name sku")
      .populate("transaction", "transactionType")
      .lean();
  }

  const totalStockIn = transactionItems
    .filter((item) => {
      const type = item.transaction?.transactionType;
      return type === "STOCK_IN" || type === "RETURN";
    })
    .reduce((sum, item) => sum + Number(item.quantity || 0), 0);

  const totalStockOut = transactionItems
    .filter(
      (item) => item.transaction?.transactionType === "STOCK_OUT"
    )
    .reduce((sum, item) => sum + Number(item.quantity || 0), 0);

  const productBalances = {};

  validBalances.forEach((balance) => {
    const productId = String(balance.product._id);

    if (!productBalances[productId]) {
      productBalances[productId] = {
        product: balance.product,
        quantity: 0,
        reservedQuantity: 0,
      };
    }

    productBalances[productId].quantity += Number(
      balance.quantity || 0
    );

    productBalances[productId].reservedQuantity += Number(
      balance.reservedQuantity || 0
    );
  });

  const lowStockCount = Object.values(productBalances).filter(
    (item) => {
      const available =
        item.quantity - item.reservedQuantity;

      const minimum = Number(item.product.minimumStock || 0);

      return minimum > 0 && available <= minimum;
    }
  ).length;

  return {
    totalProducts,
    totalWarehouses: uniqueWarehouses.size,
    totalQuantity,
    totalReserved,
    totalAvailable,
    totalStockValue,
    totalStockIn,
    totalStockOut,
    lowStockCount,
    totalTransactions: transactions.length,
  };
}

export default async function getReportsPageData() {
  await connectInventoryDB();

  // Ensure referenced models are registered before populate.
  void Vendor;
  void Product;
  void Category;
  void Brand;
  void Series;
  void Warehouse;
  void Client;
  void Project;

  const [filterOptions, summary] = await Promise.all([
    getFilterOptions(),
    getInitialSummary(),
  ]);

  return JSON.parse(
    JSON.stringify({
      filterOptions,
      summary,
      reportData: [],
    })
  );
}