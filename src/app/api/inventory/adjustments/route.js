import { NextResponse } from "next/server";
import mongoose from "mongoose";

import connectInventoryDB from "@/lib/inventory/mongodb";

import Product from "@/models/inventory/Product";
import Warehouse from "@/models/inventory/Warehouse";
import InventoryBalance from "@/models/inventory/InventoryBalance";
import StockTransaction from "@/models/inventory/StockTransaction";
import StockTransactionItem from "@/models/inventory/StockTransactionItem";

import { requirePermission } from "@/lib/auth/authorization";

export async function GET() {
  try {
    const auth = await requirePermission("stock", "view");

    if (!auth.authorized) return auth.response;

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

      if (!itemsMap.has(id)) itemsMap.set(id, []);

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

    return NextResponse.json({
      success: true,
      products,
      warehouses,
      balances,
      transactions: adjustmentHistory,
    });
  } catch (error) {
    console.error("ADJUSTMENT GET ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to load adjustment data.",
        error: error.message,
      },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  let session;

  try {
    const auth = await requirePermission("stock", "edit");

    if (!auth.authorized) return auth.response;

    await connectInventoryDB();

    const body = await request.json();

    const {
      warehouse,
      transactionDate,
      purpose,
      remarks,
      items,
    } = body;

    if (
      !warehouse ||
      !transactionDate ||
      !purpose ||
      !Array.isArray(items) ||
      items.length === 0
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Please complete all required adjustment details.",
        },
        { status: 400 }
      );
    }

    if (!mongoose.isValidObjectId(warehouse)) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid warehouse.",
        },
        { status: 400 }
      );
    }

    const warehouseRecord = await Warehouse.findOne({
      _id: warehouse,
      status: "active",
    });

    if (!warehouseRecord) {
      return NextResponse.json(
        {
          success: false,
          message: "Selected warehouse is unavailable.",
        },
        { status: 400 }
      );
    }

    const normalizedItems = [];
    const seenProducts = new Set();

    for (const item of items) {
      if (!mongoose.isValidObjectId(item.product)) {
        return NextResponse.json(
          {
            success: false,
            message: "Invalid product selected.",
          },
          { status: 400 }
        );
      }

      const actualQuantity = Number(item.actualQuantity);

      if (!Number.isFinite(actualQuantity) || actualQuantity < 0) {
        return NextResponse.json(
          {
            success: false,
            message: "Enter a valid physical stock quantity.",
          },
          { status: 400 }
        );
      }

      const productId = item.product.toString();

      if (seenProducts.has(productId)) {
        return NextResponse.json(
          {
            success: false,
            message: "A product can only appear once in an adjustment.",
          },
          { status: 400 }
        );
      }

      seenProducts.add(productId);

      const product = await Product.findOne({
        _id: productId,
        status: "ACTIVE",
      }).select("_id name");

      if (!product) {
        return NextResponse.json(
          {
            success: false,
            message: "One of the selected products is unavailable.",
          },
          { status: 400 }
        );
      }

      normalizedItems.push({
        product: product._id,
        actualQuantity,
      });
    }

    const transactionNumber =
      `ADJ-${Date.now()}-${Math.floor(Math.random() * 10000)
        .toString()
        .padStart(4, "0")}`;

    session = await mongoose.startSession();

    let savedTransaction;

    await session.withTransaction(async () => {
      const transaction = await StockTransaction.create(
        [
          {
            transactionNumber,
            transactionType: "ADJUSTMENT",
            warehouse,
            transactionDate: new Date(transactionDate),
            purpose,
            remarks: remarks || "",
            status: "POSTED",
            createdBy: auth.user._id,
          },
        ],
        { session }
      );

      savedTransaction = transaction[0];

      const transactionItems = [];

      for (const item of normalizedItems) {
        const balance = await InventoryBalance.findOne({
          product: item.product,
          warehouse,
        }).session(session);

        const systemQuantity = Number(balance?.quantity || 0);
        const difference = item.actualQuantity - systemQuantity;

        if (difference === 0) continue;

        if (balance) {
          balance.quantity = item.actualQuantity;
          await balance.save({ session });
        } else {
          await InventoryBalance.create(
            [
              {
                product: item.product,
                warehouse,
                quantity: item.actualQuantity,
                reservedQuantity: 0,
              },
            ],
            { session }
          );
        }

        transactionItems.push({
          transaction: savedTransaction._id,
          product: item.product,
          quantity: Math.abs(difference),
          unitPrice: 0,
          total: 0,
          remarks:
            difference > 0
              ? `INCREASE | Previous: ${systemQuantity} | Actual: ${item.actualQuantity}`
              : `DECREASE | Previous: ${systemQuantity} | Actual: ${item.actualQuantity}`,
        });
      }

      if (transactionItems.length === 0) {
        throw new Error(
          "No stock difference found. Nothing to adjust."
        );
      }

      await StockTransactionItem.insertMany(transactionItems, {
        session,
      });
    });

    return NextResponse.json(
      {
        success: true,
        message: "Stock adjustment posted successfully.",
        transaction: {
          _id: savedTransaction._id,
          transactionNumber: savedTransaction.transactionNumber,
          status: savedTransaction.status,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("ADJUSTMENT POST ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: error.message || "Unable to post stock adjustment.",
        error: error.message,
      },
      {
        status: error.message?.startsWith("No stock difference")
          ? 400
          : 500,
      }
    );
  } finally {
    if (session) {
      await session.endSession();
    }
  }
}