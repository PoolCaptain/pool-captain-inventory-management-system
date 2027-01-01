import "server-only";

import { unstable_noStore as noStore } from "next/cache";

import connectInventoryDB from "@/lib/inventory/mongodb";

import Product from "@/models/inventory/Product";
import Category from "@/models/inventory/Category";
import Brand from "@/models/inventory/Brand";
import Warehouse from "@/models/inventory/Warehouse";
import InventoryBalance from "@/models/inventory/InventoryBalance";
import StockTransaction from "@/models/inventory/StockTransaction";
import StockTransactionItem from "@/models/inventory/StockTransactionItem";

// Explicitly register referenced Mongoose models before populate().
import "@/models/inventory/Vendor";

export async function getStockOverviewData() {
  noStore();

  await connectInventoryDB();

  const transactionStatuses = ["POSTED", "REVERSED"];

  const [
    totalProducts,
    totalCategories,
    totalBrands,
    totalWarehouses,
    stockTotals,
    categoryStock,
    warehouseStock,
    productBalances,
    activeProducts,
    recentTransactions,
  ] = await Promise.all([
    Product.countDocuments({ status: "ACTIVE" }),

    Category.countDocuments({ status: "ACTIVE" }),

    Brand.countDocuments({ status: "ACTIVE" }),

    Warehouse.countDocuments({ status: "ACTIVE" }),

    InventoryBalance.aggregate([
      {
        $group: {
          _id: null,
          totalStock: { $sum: "$quantity" },
          reservedStock: { $sum: "$reservedQuantity" },
        },
      },
    ]),

    InventoryBalance.aggregate([
      {
        $lookup: {
          from: Product.collection.name,
          localField: "product",
          foreignField: "_id",
          as: "product",
        },
      },
      { $unwind: "$product" },
      {
        $match: {
          "product.status": "ACTIVE",
        },
      },
      {
        $lookup: {
          from: Category.collection.name,
          localField: "product.category",
          foreignField: "_id",
          as: "category",
        },
      },
      { $unwind: "$category" },
      {
        $match: {
          "category.status": "ACTIVE",
        },
      },
      {
        $group: {
          _id: "$category._id",
          name: { $first: "$category.name" },
          quantity: { $sum: "$quantity" },
          reserved: { $sum: "$reservedQuantity" },
        },
      },
      { $sort: { name: 1 } },
    ]),

    InventoryBalance.aggregate([
      {
        $lookup: {
          from: Warehouse.collection.name,
          localField: "warehouse",
          foreignField: "_id",
          as: "warehouse",
        },
      },
      { $unwind: "$warehouse" },
      {
        $match: {
          "warehouse.status": "ACTIVE",
        },
      },
      {
        $group: {
          _id: "$warehouse._id",
          name: { $first: "$warehouse.name" },
          code: { $first: "$warehouse.code" },
          quantity: { $sum: "$quantity" },
        },
      },
      { $sort: { name: 1 } },
    ]),

    InventoryBalance.aggregate([
      {
        $group: {
          _id: "$product",
          quantity: { $sum: "$quantity" },
          reserved: { $sum: "$reservedQuantity" },
        },
      },
    ]),

    Product.find({ status: "ACTIVE" })
      .select("name sku minimumStock category brand")
      .populate("category", "name")
      .populate("brand", "name")
      .lean(),

    StockTransaction.find({
      status: { $in: transactionStatuses },
    })
      .populate("warehouse", "name code")
      .populate("vendor", "name")
      .populate({
        path: "reversalOf",
        select: "transactionNumber transactionType",
      })
      .sort({
        createdAt: -1,
      })
      .limit(12)
      .lean(),
  ]);

  // PRODUCT STOCK MAP

  const productStockMap = new Map();

  for (const balance of productBalances) {
    productStockMap.set(balance._id.toString(), {
      quantity: Number(balance.quantity || 0),
      reserved: Number(balance.reserved || 0),
    });
  }

  // LOW STOCK PRODUCTS

  const lowStockProducts = [];

  for (const product of activeProducts) {
    const stock = productStockMap.get(
      product._id.toString()
    ) || {
      quantity: 0,
      reserved: 0,
    };

    const available = Math.max(
      0,
      stock.quantity - stock.reserved
    );

    const minimumStock = Number(
      product.minimumStock || 0
    );

    if (available <= minimumStock) {
      lowStockProducts.push({
        _id: product._id.toString(),
        name: product.name || "",
        sku: product.sku || "",
        category: product.category?.name || "",
        brand: product.brand?.name || "",
        available,
        minimumStock,
      });
    }
  }

  lowStockProducts.sort(
    (a, b) => a.available - b.available
  );

  // OVERALL STOCK TOTALS

  const totalStock = Number(
    stockTotals[0]?.totalStock || 0
  );

  const reservedStock = Number(
    stockTotals[0]?.reservedStock || 0
  );

  const availableStock = Math.max(
    0,
    totalStock - reservedStock
  );

  // RECENT TRANSACTION ITEM TOTALS

  const transactionIds = recentTransactions.map(
    (transaction) => transaction._id
  );

  const transactionItemTotals = transactionIds.length
    ? await StockTransactionItem.aggregate([
        {
          $match: {
            transaction: { $in: transactionIds },
          },
        },
        {
          $group: {
            _id: "$transaction",
            itemCount: { $sum: 1 },
            totalQuantity: { $sum: "$quantity" },
          },
        },
      ])
    : [];

  const transactionTotalsMap = new Map();

  for (const item of transactionItemTotals) {
    transactionTotalsMap.set(
      item._id.toString(),
      {
        itemCount: Number(item.itemCount || 0),
        totalQuantity: Number(item.totalQuantity || 0),
      }
    );
  }

  // FORMAT RECENT TRANSACTIONS

  const formattedTransactions = recentTransactions.map(
    (transaction) => {
      const totals = transactionTotalsMap.get(
        transaction._id.toString()
      ) || {
        itemCount: 0,
        totalQuantity: 0,
      };

      return {
        _id: transaction._id.toString(),

        transactionNumber:
          transaction.transactionNumber || "",

        transactionType:
          transaction.transactionType || "",

        transactionDate:
          transaction.transactionDate?.toISOString() || null,

        status: transaction.status || "",

        warehouse: transaction.warehouse
          ? {
              name: transaction.warehouse.name || "",
              code: transaction.warehouse.code || "",
            }
          : null,

        vendor: transaction.vendor?.name || "",

        totalAmount: Number(
          transaction.totalAmount || 0
        ),

        itemCount: totals.itemCount,

        totalQuantity: totals.totalQuantity,

        originalTransactionNumber:
          transaction.reversalOf?.transactionNumber || "",

        originalTransactionType:
          transaction.reversalOf?.transactionType || "",

        reversalReason:
          transaction.reversalReason || "",

        reversalOf:
          transaction.reversalOf?._id?.toString() || null,

        reversedAt:
          transaction.reversedAt?.toISOString() || null,
      };
    }
  );

  return {
    success: true,

    summary: {
      totalProducts,
      totalCategories,
      totalBrands,
      totalWarehouses,
      totalStock,
      reservedStock,
      availableStock,
      lowStockCount: lowStockProducts.length,
    },

    categoryStock: categoryStock.map((item) => ({
      _id: item._id.toString(),
      name: item.name,
      quantity: Number(item.quantity || 0),
      reserved: Number(item.reserved || 0),
    })),

    warehouseStock: warehouseStock.map((item) => ({
      _id: item._id.toString(),
      name: item.name,
      code: item.code,
      quantity: Number(item.quantity || 0),
    })),

    lowStockProducts: lowStockProducts.slice(0, 10),

    recentTransactions: formattedTransactions,
  };
}