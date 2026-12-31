import { NextResponse } from "next/server";
import mongoose from "mongoose";

import connectInventoryDB from "@/lib/inventory/mongodb";
import { requirePermission } from "@/lib/auth/authorization";

import Product from "@/models/inventory/Product";
import Category from "@/models/inventory/Category";
import Vendor from "@/models/inventory/Vendor";
import Warehouse from "@/models/inventory/Warehouse";
import InventoryBalance from "@/models/inventory/InventoryBalance";
import StockTransaction from "@/models/inventory/StockTransaction";
import StockTransactionItem from "@/models/inventory/StockTransactionItem";

export async function GET() {
  try {
    const auth = await requirePermission("transactions", "view");

    if (!auth.authorized) {
      return auth.response;
    }

    await connectInventoryDB();

    const [products, categories, vendors, warehouses] =
      await Promise.all([
        Product.find({ status: "ACTIVE" })
          .select(
            "name sku unit purchasePrice category brand"
          )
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
          .select(
            "name slug parentCategory sortOrder"
          )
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

    return NextResponse.json({
      success: true,
      products,
      categories,
      vendors,
      warehouses,
    });
  } catch (error) {
    console.error("STOCK IN GET ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to load Stock In data.",
        error: error.message,
      },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  let session;

  try {
    const auth = await requirePermission("transactions", "create");

    if (!auth.authorized) {
      return auth.response;
    }

    await connectInventoryDB();

    const body = await request.json();

    const {
      vendor,
      warehouse,
      transactionDate,
      referenceNumber,
      paymentStatus,
      purpose,
      remarks,
      items,
      correctionOf,
    } = body;

    if (
      !vendor ||
      !warehouse ||
      !transactionDate ||
      !Array.isArray(items) ||
      items.length === 0
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Please complete all required transaction details.",
        },
        { status: 400 }
      );
    }

    if (
      !mongoose.isValidObjectId(vendor) ||
      !mongoose.isValidObjectId(warehouse)
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid vendor or warehouse.",
        },
        { status: 400 }
      );
    }

    if (
      correctionOf &&
      !mongoose.isValidObjectId(correctionOf)
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid original transaction reference.",
        },
        { status: 400 }
      );
    }

    const parsedTransactionDate = new Date(transactionDate);

    if (Number.isNaN(parsedTransactionDate.getTime())) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid transaction date.",
        },
        { status: 400 }
      );
    }

    const [vendorRecord, warehouseRecord] = await Promise.all([
      Vendor.findOne({
        _id: vendor,
        status: "active",
      }),

      Warehouse.findOne({
        _id: warehouse,
        status: "active",
      }),
    ]);

    if (!vendorRecord) {
      return NextResponse.json(
        {
          success: false,
          message: "Selected vendor is unavailable.",
        },
        { status: 400 }
      );
    }

    if (!warehouseRecord) {
      return NextResponse.json(
        {
          success: false,
          message: "Selected warehouse is unavailable.",
        },
        { status: 400 }
      );
    }

    // Validate the original transaction when this is a correction.

    let originalTransaction = null;

    if (correctionOf) {
      originalTransaction = await StockTransaction.findOne({
        _id: correctionOf,
        transactionType: "STOCK_IN",
        status: "REVERSED",
      }).select(
        "_id transactionNumber transactionType status correctedByTransaction"
      );

      if (!originalTransaction) {
        return NextResponse.json(
          {
            success: false,
            message:
              "The original transaction must be a reversed Stock In transaction.",
          },
          { status: 400 }
        );
      }

      if (originalTransaction.correctedByTransaction) {
        return NextResponse.json(
          {
            success: false,
            message:
              "This transaction has already been corrected.",
          },
          { status: 409 }
        );
      }
    }

    // Validate products and quantities.

    const normalizedItems = [];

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

      const quantity = Number(item.quantity);
      const unitPrice = Number(item.unitPrice);

      if (
        !Number.isFinite(quantity) ||
        quantity <= 0 ||
        !Number.isFinite(unitPrice) ||
        unitPrice < 0
      ) {
        return NextResponse.json(
          {
            success: false,
            message: "Enter valid quantities and purchase prices.",
          },
          { status: 400 }
        );
      }

      const product = await Product.findOne({
        _id: item.product,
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
        quantity,
        unitPrice,
        total: quantity * unitPrice,
        remarks: item.remarks || "",
      });
    }

    const totalAmount = normalizedItems.reduce(
      (sum, item) => sum + item.total,
      0
    );

    const transactionNumber =
      `STI-${Date.now()}-${Math.floor(Math.random() * 10000)
        .toString()
        .padStart(4, "0")}`;

    session = await mongoose.startSession();

    let savedTransaction;

    await session.withTransaction(async () => {
      // Create the new Stock In transaction.

      const transaction = await StockTransaction.create(
        [
          {
            transactionNumber,
            transactionType: "STOCK_IN",
            vendor,
            warehouse,
            transactionDate: parsedTransactionDate,
            referenceNumber: referenceNumber || "",
            purpose: purpose || "Purchase",
            totalAmount,
            paymentStatus: paymentStatus || "unpaid",
            remarks: remarks || "",
            status: "POSTED",
            createdBy: auth.user._id,

            ...(correctionOf
              ? {
                  correctionOf: originalTransaction._id,
                }
              : {}),
          },
        ],
        { session }
      );

      savedTransaction = transaction[0];

      // Create transaction items.

      const transactionItems = normalizedItems.map((item) => ({
        ...item,
        transaction: savedTransaction._id,
      }));

      await StockTransactionItem.insertMany(
        transactionItems,
        { session }
      );

      // Update warehouse inventory balances.

      for (const item of normalizedItems) {
        await InventoryBalance.updateOne(
          {
            product: item.product,
            warehouse,
          },
          {
            $inc: {
              quantity: item.quantity,
            },
            $setOnInsert: {
              reservedQuantity: 0,
            },
          },
          {
            upsert: true,
            session,
          }
        );
      }

      // Link the corrected transaction to its original transaction.

      if (correctionOf) {
        const correctionUpdate =
          await StockTransaction.updateOne(
            {
              _id: originalTransaction._id,
              transactionType: "STOCK_IN",
              status: "REVERSED",
              $or: [
                {
                  correctedByTransaction: {
                    $exists: false,
                  },
                },
                {
                  correctedByTransaction: null,
                },
              ],
            },
            {
              $set: {
                correctedByTransaction: savedTransaction._id,
              },
            },
            { session }
          );

        if (correctionUpdate.modifiedCount !== 1) {
          const error = new Error(
            "This transaction has already been corrected or is no longer eligible for correction."
          );

          error.statusCode = 409;

          throw error;
        }
      }
    });

    return NextResponse.json(
      {
        success: true,

        message: correctionOf
          ? "Corrected Stock In transaction posted successfully."
          : "Stock In transaction posted successfully.",

        transaction: {
          _id: savedTransaction._id,
          transactionNumber: savedTransaction.transactionNumber,
          totalAmount: savedTransaction.totalAmount,
          status: savedTransaction.status,
          correctionOf: correctionOf || null,
          originalTransactionNumber:
            originalTransaction?.transactionNumber || null,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("STOCK IN POST ERROR:", error);

    return NextResponse.json(
      {
        success: false,

        message:
          error.statusCode === 409
            ? error.message
            : error.code === 11000
            ? "Transaction number already exists. Please try again."
            : "Unable to post Stock In transaction.",

        error: error.message,
      },
      {
        status: error.statusCode || 500,
      }
    );
  } finally {
    if (session) {
      await session.endSession();
    }
  }
}