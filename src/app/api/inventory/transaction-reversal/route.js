import mongoose from "mongoose";
import { NextResponse } from "next/server";

import connectInventoryDB from "@/lib/inventory/mongodb";

import StockTransaction from "@/models/inventory/StockTransaction";
import StockTransactionItem from "@/models/inventory/StockTransactionItem";
import InventoryBalance from "@/models/inventory/InventoryBalance";

import { requirePermission } from "@/lib/auth/authorization";

function generateTransactionNumber() {
  return `STR-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;
}

export async function POST(request) {
  let session;

  try {
    const auth = await requirePermission("transactions", "reverse");

    if (!auth.authorized) {
      return auth.response;
    }

    const body = await request.json();

    const { transactionId, reason } = body;

    if (!mongoose.Types.ObjectId.isValid(transactionId)) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid transaction ID.",
        },
        { status: 400 }
      );
    }

    if (!reason || typeof reason !== "string" || !reason.trim()) {
      return NextResponse.json(
        {
          success: false,
          message: "A reversal reason is required.",
        },
        { status: 400 }
      );
    }

    if (reason.trim().length < 5) {
      return NextResponse.json(
        {
          success: false,
          message: "Please provide a more detailed reversal reason.",
        },
        { status: 400 }
      );
    }

    await connectInventoryDB();

    session = await mongoose.startSession();

    let reversalResult = null;

    await session.withTransaction(async () => {
      const original = await StockTransaction.findById(transactionId)
        .session(session);

      if (!original) {
        throw new Error("Original transaction was not found.");
      }

      if (original.status !== "POSTED") {
        throw new Error(
          "Only posted transactions can be reversed."
        );
      }

      const supportedTypes = [
        "STOCK_IN",
        "STOCK_OUT",
        "WAREHOUSE_TRANSFER",
      ];

      if (!supportedTypes.includes(original.transactionType)) {
        throw new Error(
          "Only Stock IN, Stock OUT and Warehouse Transfer transactions can currently be reversed."
        );
      }

      if (original.reversedByTransaction) {
        throw new Error(
          "This transaction has already been reversed."
        );
      }

      const existingReversal = await StockTransaction.findOne({
        reversalOf: original._id,
      }).session(session);

      if (existingReversal) {
        throw new Error(
          "A reversal record already exists for this transaction."
        );
      }

      // --------------------------------------------------
      // VALIDATE WAREHOUSE TRANSFER
      // --------------------------------------------------

      if (original.transactionType === "WAREHOUSE_TRANSFER") {
        if (!original.warehouse) {
          throw new Error(
            "The original transfer source warehouse is missing."
          );
        }

        if (!original.destinationWarehouse) {
          throw new Error(
            "The original transfer destination warehouse is missing."
          );
        }

        if (
          original.warehouse.toString() ===
          original.destinationWarehouse.toString()
        ) {
          throw new Error(
            "The original transfer contains identical source and destination warehouses."
          );
        }
      }

      const originalItems = await StockTransactionItem.find({
        transaction: original._id,
      }).session(session);

      if (!originalItems.length) {
        throw new Error(
          "This transaction has no items to reverse."
        );
      }

      const reversalItems = [];

      // --------------------------------------------------
      // PROCESS EACH ITEM
      // --------------------------------------------------

      for (const item of originalItems) {
        const quantity = Number(item.quantity);

        if (!Number.isFinite(quantity) || quantity <= 0) {
          throw new Error(
            "The original transaction contains an invalid item quantity."
          );
        }

        // ================================================
        // STOCK IN REVERSAL
        // Remove stock from the original receiving warehouse
        // ================================================

        if (original.transactionType === "STOCK_IN") {
          const balanceUpdate = await InventoryBalance.updateOne(
            {
              product: item.product,
              warehouse: original.warehouse,
              $expr: {
                $gte: [
                  {
                    $subtract: [
                      "$quantity",
                      { $ifNull: ["$reservedQuantity", 0] },
                    ],
                  },
                  quantity,
                ],
              },
            },
            {
              $inc: {
                quantity: -quantity,
              },
            },
            { session }
          );

          if (balanceUpdate.modifiedCount !== 1) {
            throw new Error(
              `Cannot reverse Stock IN. Insufficient available stock for product ${item.product}. Reserved stock cannot be deducted.`
            );
          }
        }

        // ================================================
        // STOCK OUT REVERSAL
        // Restore stock to the original issuing warehouse
        // ================================================

        else if (original.transactionType === "STOCK_OUT") {
          const balanceUpdate = await InventoryBalance.updateOne(
            {
              product: item.product,
              warehouse: original.warehouse,
            },
            {
              $inc: {
                quantity: quantity,
              },
            },
            { session }
          );

          if (balanceUpdate.matchedCount !== 1) {
            throw new Error(
              `Cannot restore Stock OUT. The original warehouse balance was not found for product ${item.product}.`
            );
          }
        }

        // ================================================
        // WAREHOUSE TRANSFER REVERSAL
        //
        // 1. Deduct from original destination warehouse.
        // 2. Restore to original source warehouse.
        // ================================================

        else if (
          original.transactionType === "WAREHOUSE_TRANSFER"
        ) {
          // Step 1: Remove stock from the original destination.
          // Reserved quantities cannot be deducted.

          const destinationUpdate = await InventoryBalance.updateOne(
            {
              product: item.product,
              warehouse: original.destinationWarehouse,
              $expr: {
                $gte: [
                  {
                    $subtract: [
                      "$quantity",
                      { $ifNull: ["$reservedQuantity", 0] },
                    ],
                  },
                  quantity,
                ],
              },
            },
            {
              $inc: {
                quantity: -quantity,
              },
            },
            { session }
          );

          if (destinationUpdate.modifiedCount !== 1) {
            throw new Error(
              `Cannot reverse Warehouse Transfer. Insufficient available stock in the original destination warehouse for product ${item.product}. Reserved stock cannot be deducted.`
            );
          }

          // Step 2: Restore stock to the original source warehouse.

          const sourceUpdate = await InventoryBalance.updateOne(
            {
              product: item.product,
              warehouse: original.warehouse,
            },
            {
              $inc: {
                quantity: quantity,
              },
            },
            { session }
          );

          if (sourceUpdate.matchedCount !== 1) {
            throw new Error(
              `Cannot restore stock to the original source warehouse. Balance not found for product ${item.product}.`
            );
          }
        }

        reversalItems.push({
          product: item.product,
          quantity,
          unitPrice: Number(item.unitPrice || 0),
          total: Number(item.total || 0),
          remarks: `Reversal of transaction ${original.transactionNumber}. ${reason.trim()}`,
        });
      }

      // --------------------------------------------------
      // CREATE REVERSAL TRANSACTION
      // --------------------------------------------------

      const reversalTransaction = await StockTransaction.create(
        [
          {
            transactionNumber: generateTransactionNumber(),

            transactionType: "REVERSAL",

            vendor: original.vendor || null,
            client: original.client || null,
            project: original.project || null,

            // Original source warehouse.
            warehouse: original.warehouse,

            // Preserve the destination for transfer reversals.
            destinationWarehouse:
              original.transactionType === "WAREHOUSE_TRANSFER"
                ? original.destinationWarehouse
                : null,

            // Preserve the original transfer reference.
            transferReference:
              original.transactionType === "WAREHOUSE_TRANSFER"
                ? original.transferReference || ""
                : "",

            receiverName: original.receiverName || "",
            receiverPhone: original.receiverPhone || "",
            issuedTo: original.issuedTo || "",
            destinationAddress: original.destinationAddress || "",
            deliveryNotes: original.deliveryNotes || "",

            transactionDate: new Date(),

            referenceNumber: original.transactionNumber,

            purpose: `Reversal of ${original.transactionType}`,

            totalAmount: Number(original.totalAmount || 0),

            paymentStatus: "not-applicable",

            remarks: reason.trim(),

            status: "POSTED",

            createdBy:
              auth.user?._id || auth.user?.id || null,

            reversalOf: original._id,

            reversalReason: reason.trim(),
          },
        ],
        { session }
      );

      const reversal = reversalTransaction[0];

      // --------------------------------------------------
      // CREATE REVERSAL ITEMS
      // --------------------------------------------------

      const reversalItemDocuments = reversalItems.map((item) => ({
        transaction: reversal._id,
        ...item,
      }));

      await StockTransactionItem.insertMany(
        reversalItemDocuments,
        { session }
      );

      // --------------------------------------------------
      // UPDATE ORIGINAL TRANSACTION
      // --------------------------------------------------

      original.status = "REVERSED";

      original.reversedByTransaction = reversal._id;

      original.reversalReason = reason.trim();

      original.reversedBy =
        auth.user?._id || auth.user?.id || null;

      original.reversedAt = new Date();

      await original.save({ session });

      // --------------------------------------------------
      // RESPONSE DATA
      // --------------------------------------------------

      reversalResult = {
        transactionNumber: reversal.transactionNumber,

        originalTransactionNumber: original.transactionNumber,

        transactionType: original.transactionType,

        warehouse: original.warehouse,

        destinationWarehouse:
          original.transactionType === "WAREHOUSE_TRANSFER"
            ? original.destinationWarehouse
            : null,

        transferReference:
          original.transferReference || "",

        reversedItems: reversalItems.length,
      };
    });

    return NextResponse.json({
      success: true,

      message:
        "Transaction reversed successfully. Stock balances have been updated.",

      reversal: reversalResult,
    });
  } catch (error) {
    console.error("Transaction reversal error:", error);

    return NextResponse.json(
      {
        success: false,
        message:
          error.message || "Unable to reverse transaction.",
      },
      { status: 400 }
    );
  } finally {
    if (session) {
      await session.endSession();
    }
  }
}