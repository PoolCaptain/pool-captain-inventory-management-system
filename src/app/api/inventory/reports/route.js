import { NextResponse } from "next/server";

import connectDB from "@/lib/inventory/mongodb";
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

export async function GET(request) {
  try {
    // Reports permission check
    const auth = await requirePermission("reports", "view");

    if (!auth.authorized) {
      return auth.response;
    }

    await connectDB();

    const { searchParams } = new URL(request.url);

    const report = searchParams.get("report") || "summary";

    const search = searchParams.get("search") || "";
    const category = searchParams.get("category") || "";
    const brand = searchParams.get("brand") || "";
    const product = searchParams.get("product") || "";
    const warehouse = searchParams.get("warehouse") || "";
    const client = searchParams.get("client") || "";
    const project = searchParams.get("project") || "";

    const from = searchParams.get("from");
    const to = searchParams.get("to");

    const startDate = from ? new Date(from) : null;
    const endDate = to ? new Date(to) : null;

    if (
      (startDate && Number.isNaN(startDate.getTime())) ||
      (endDate && Number.isNaN(endDate.getTime()))
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid date filter.",
        },
        { status: 400 }
      );
    }

    if (startDate && endDate && startDate > endDate) {
      return NextResponse.json(
        {
          success: false,
          message: "Start date cannot be after end date.",
        },
        { status: 400 }
      );
    }

    const dateFilter = {};

    if (startDate || endDate) {
      dateFilter.transactionDate = {};

      if (startDate) {
        dateFilter.transactionDate.$gte = startDate;
      }

      if (endDate) {
        const inclusiveEndDate = new Date(endDate);
        inclusiveEndDate.setHours(23, 59, 59, 999);

        dateFilter.transactionDate.$lte = inclusiveEndDate;
      }
    }

    // Register referenced models before populate.
    void Product;
    void Category;
    void Brand;
    void Series;
    void Warehouse;
    void Client;
    void Project;
    void Vendor;

    // --------------------------------------------------
    // LOAD STOCK BALANCES
    // --------------------------------------------------

    const balanceQuery = {};

    if (warehouse) {
      balanceQuery.warehouse = warehouse;
    }

    if (product) {
      balanceQuery.product = product;
    }

    let balances = await InventoryBalance.find(balanceQuery)
      .populate({
        path: "product",
        populate: [
          { path: "category", select: "name slug" },
          { path: "brand", select: "name slug" },
          { path: "series", select: "name slug" },
        ],
      })
      .populate("warehouse", "name code city")
      .lean();

    balances = balances.filter((balance) => {
      const item = balance.product;

      if (!item) return false;

      if (category && String(item.category?._id) !== category) {
        return false;
      }

      if (brand && String(item.brand?._id) !== brand) {
        return false;
      }

      if (search) {
        const text = [
          item.name,
          item.sku,
          item.category?.name,
          item.brand?.name,
          item.series?.name,
        ]
          .join(" ")
          .toLowerCase();

        if (!text.includes(search.toLowerCase())) {
          return false;
        }
      }

      return true;
    });

    // --------------------------------------------------
    // STOCK SUMMARY
    // --------------------------------------------------

    const totalQuantity = balances.reduce(
      (sum, item) => sum + Number(item.quantity || 0),
      0
    );

    const totalReserved = balances.reduce(
      (sum, item) => sum + Number(item.reservedQuantity || 0),
      0
    );

    const totalAvailable = totalQuantity - totalReserved;

    const totalValue = balances.reduce((sum, item) => {
      const price = Number(item.product?.purchasePrice || 0);
      const quantity = Number(item.quantity || 0);

      return sum + price * quantity;
    }, 0);

    const uniqueProducts = new Set(
      balances.map((item) => String(item.product?._id))
    );

    const uniqueWarehouses = new Set(
      balances.map((item) => String(item.warehouse?._id))
    );

    // --------------------------------------------------
    // LOAD TRANSACTIONS
    // --------------------------------------------------

    const transactionQuery = {
      status: "POSTED",
      ...dateFilter,
    };

    if (warehouse) {
      transactionQuery.warehouse = warehouse;
    }

    if (client) {
      transactionQuery.client = client;
    }

    if (project) {
      transactionQuery.project = project;
    }

    const transactions = await StockTransaction.find(transactionQuery)
      .populate("warehouse", "name code")
      .populate("vendor", "name vendorCode")
      .populate("client", "name clientCode clientType")
      .populate("project", "projectName projectCode")
      .sort({ transactionDate: -1 })
      .lean();

    const transactionIds = transactions.map((item) => item._id);

    let transactionItems = [];

    if (transactionIds.length > 0) {
      transactionItems = await StockTransactionItem.find({
        transaction: { $in: transactionIds },
      })
        .populate({
          path: "product",
          populate: [
            { path: "category", select: "name" },
            { path: "brand", select: "name" },
            { path: "series", select: "name" },
          ],
        })
        .populate({
          path: "transaction",
          populate: [
            { path: "warehouse", select: "name code" },
            { path: "vendor", select: "name vendorCode" },
            { path: "client", select: "name clientCode" },
            { path: "project", select: "projectName projectCode" },
          ],
        })
        .sort({ createdAt: -1 })
        .lean();
    }

    // Apply product filters to transaction items.
    transactionItems = transactionItems.filter((item) => {
      const productInfo = item.product;

      if (!productInfo) return false;

      if (category && String(productInfo.category?._id) !== category) {
        return false;
      }

      if (brand && String(productInfo.brand?._id) !== brand) {
        return false;
      }

      if (product && String(productInfo._id) !== product) {
        return false;
      }

      if (search) {
        const text = [
          productInfo.name,
          productInfo.sku,
          productInfo.category?.name,
          productInfo.brand?.name,
          productInfo.series?.name,
        ]
          .join(" ")
          .toLowerCase();

        if (!text.includes(search.toLowerCase())) {
          return false;
        }
      }

      return true;
    });

    // --------------------------------------------------
    // STOCK IN / STOCK OUT / MOVEMENT
    // --------------------------------------------------

    const stockIn = transactionItems.filter((item) => {
      const type = item.transaction?.transactionType;

      return type === "STOCK_IN" || type === "RETURN";
    });

    const stockOut = transactionItems.filter(
      (item) => item.transaction?.transactionType === "STOCK_OUT"
    );

    const totalStockIn = stockIn.reduce(
      (sum, item) => sum + Number(item.quantity || 0),
      0
    );

    const totalStockOut = stockOut.reduce(
      (sum, item) => sum + Number(item.quantity || 0),
      0
    );

    // --------------------------------------------------
    // LOW STOCK
    // --------------------------------------------------

    const productBalances = {};

    balances.forEach((balance) => {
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

    const currentProducts = Object.values(productBalances).map((item) => {
      const available = item.quantity - item.reservedQuantity;

      return {
        ...item,
        availableQuantity: available,
        stockValue:
          item.quantity * Number(item.product.purchasePrice || 0),
      };
    });

    const lowStock = currentProducts.filter((item) => {
      const minimum = Number(item.product.minimumStock || 0);

      return minimum > 0 && item.availableQuantity <= minimum;
    });

    // --------------------------------------------------
    // WAREHOUSE REPORT
    // --------------------------------------------------

    const warehouseReport = {};

    balances.forEach((balance) => {
      if (!balance.warehouse) return;

      const warehouseId = String(balance.warehouse._id);

      if (!warehouseReport[warehouseId]) {
        warehouseReport[warehouseId] = {
          warehouse: balance.warehouse,
          totalProducts: 0,
          quantity: 0,
          reservedQuantity: 0,
          availableQuantity: 0,
          stockValue: 0,
        };
      }

      const row = warehouseReport[warehouseId];

      row.totalProducts += 1;
      row.quantity += Number(balance.quantity || 0);
      row.reservedQuantity += Number(balance.reservedQuantity || 0);

      row.availableQuantity =
        row.quantity - row.reservedQuantity;

      row.stockValue +=
        Number(balance.quantity || 0) *
        Number(balance.product?.purchasePrice || 0);
    });

    // --------------------------------------------------
    // CLIENT REPORT
    // --------------------------------------------------

    const clientReport = {};

    transactionItems.forEach((item) => {
      const transaction = item.transaction;

      if (!transaction?.client) return;

      const clientId = String(transaction.client._id);

      if (!clientReport[clientId]) {
        clientReport[clientId] = {
          client: transaction.client,
          totalTransactions: 0,
          totalQuantity: 0,
          totalAmount: 0,
          products: [],
        };
      }

      const row = clientReport[clientId];

      row.totalQuantity += Number(item.quantity || 0);
      row.totalAmount += Number(item.total || 0);

      row.products.push({
        product: item.product,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        total: item.total,
        transactionNumber: transaction.transactionNumber,
        transactionDate: transaction.transactionDate,
        transactionType: transaction.transactionType,
      });
    });

    // --------------------------------------------------
    // PROJECT REPORT
    // --------------------------------------------------

    const projectReport = {};

    transactionItems.forEach((item) => {
      const transaction = item.transaction;

      if (!transaction?.project) return;

      const projectId = String(transaction.project._id);

      if (!projectReport[projectId]) {
        projectReport[projectId] = {
          project: transaction.project,
          client: transaction.client || null,
          totalTransactions: 0,
          totalQuantity: 0,
          totalAmount: 0,
          products: [],
        };
      }

      const row = projectReport[projectId];

      row.totalQuantity += Number(item.quantity || 0);
      row.totalAmount += Number(item.total || 0);

      row.products.push({
        product: item.product,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        total: item.total,
        transactionNumber: transaction.transactionNumber,
        transactionDate: transaction.transactionDate,
        transactionType: transaction.transactionType,
      });
    });

    // --------------------------------------------------
    // REPORT RESPONSE
    // --------------------------------------------------

    let data = {};

    switch (report) {
      case "summary":
        data = {
          totalProducts: await Product.countDocuments({}),
          totalWarehouses: uniqueWarehouses.size,
          totalQuantity,
          totalReserved,
          totalAvailable,
          totalStockValue: totalValue,
          totalStockIn,
          totalStockOut,
          lowStockCount: lowStock.length,
          totalTransactions: transactions.length,
        };
        break;

      case "current-stock":
        data = currentProducts;
        break;

      case "low-stock":
        data = lowStock;
        break;

      case "stock-in":
        data = stockIn;
        break;

      case "stock-out":
        data = stockOut;
        break;

      case "movements":
        data = transactionItems;
        break;

      case "warehouses":
        data = Object.values(warehouseReport);
        break;

      case "clients":
        data = Object.values(clientReport);
        break;

      case "projects":
        data = Object.values(projectReport);
        break;

      case "valuation":
        data = currentProducts.map((item) => ({
          product: item.product,
          quantity: item.quantity,
          purchasePrice: Number(item.product.purchasePrice || 0),
          stockValue: item.stockValue,
        }));
        break;

      default:
        return NextResponse.json(
          {
            success: false,
            message: "Invalid report type.",
          },
          { status: 400 }
        );
    }

    return NextResponse.json({
      success: true,
      report,
      data,
      filters: {
        search,
        category,
        brand,
        product,
        warehouse,
        client,
        project,
        from,
        to,
      },
    });
  } catch (error) {
    console.error("Inventory Reports API Error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to generate inventory report.",
        error: error.message,
      },
      { status: 500 }
    );
  }
}