import { NextResponse } from "next/server";
import mongoose from "mongoose";

import connectInventoryDB from "@/lib/inventory/mongodb";
import { requirePermission } from "@/lib/auth/authorization";

import Product from "@/models/inventory/Product";
import Brand from "@/models/inventory/Brand";
import Category from "@/models/inventory/Category";
import Warehouse from "@/models/inventory/Warehouse";

import InventoryBalance from "@/models/inventory/InventoryBalance";
import StockTransaction from "@/models/inventory/StockTransaction";
import StockTransactionItem from "@/models/inventory/StockTransactionItem";

// ======================================================
// HELPERS
// ======================================================

function generateTransferNumber() {
  return `WTR-${Date.now()}-${Math.floor(
    1000 + Math.random() * 9000
  )}`;
}

function getAvailableQuantity(balance) {
  if (!balance) return 0;

  return Math.max(
    0,
    Number(balance.quantity || 0) -
      Number(balance.reservedQuantity || 0)
  );
}

// ======================================================
// GET WAREHOUSE TRANSFER DATA
// ======================================================

export async function GET() {
  try {
    const auth = await requirePermission("transactions", "view");

    if (!auth.authorized) {
      return auth.response;
    }

    await connectInventoryDB();

    // Register referenced models.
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

    return NextResponse.json({
      success: true,

      products,
      categories,
      warehouses,
      balances: formattedBalances,
    });
  } catch (error) {
    console.error("WAREHOUSE TRANSFER GET ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to load Warehouse Transfer data.",
        error: error.message,
      },
      { status: 500 }
    );
  }
}

// ======================================================
// POST WAREHOUSE TRANSFER
// ======================================================

export async function POST(request) {
  let session;

  try {
    const auth = await requirePermission(
      "transactions",
      "create"
    );

    if (!auth.authorized) {
      return auth.response;
    }

    await connectInventoryDB();

    const body = await request.json();

    const {
      warehouse,
      sourceWarehouse,
      destinationWarehouse,

      transactionDate,
      referenceNumber,
      purpose,
      remarks,

      items,
    } = body;

    const sourceId = sourceWarehouse || warehouse;
    const destinationId = destinationWarehouse;

    // --------------------------------------------------
    // REQUIRED FIELDS
    // --------------------------------------------------

    if (
      !sourceId ||
      !destinationId ||
      !transactionDate ||
      !purpose
    ) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Source warehouse, destination warehouse, date and purpose are required.",
        },
        { status: 400 }
      );
    }

    if (
      !mongoose.Types.ObjectId.isValid(sourceId) ||
      !mongoose.Types.ObjectId.isValid(destinationId)
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid warehouse selection.",
        },
        { status: 400 }
      );
    }

    if (sourceId.toString() === destinationId.toString()) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Source and destination warehouses must be different.",
        },
        { status: 400 }
      );
    }

    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        {
          success: false,
          message: "Add at least one product to transfer.",
        },
        { status: 400 }
      );
    }

    const parsedTransactionDate = new Date(transactionDate);

    if (
      Number.isNaN(parsedTransactionDate.getTime())
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid transfer date.",
        },
        { status: 400 }
      );
    }

    // --------------------------------------------------
    // VALIDATE WAREHOUSES
    // --------------------------------------------------

    const [selectedSource, selectedDestination] =
      await Promise.all([
        Warehouse.findOne({
          _id: sourceId,
          status: "active",
        }),

        Warehouse.findOne({
          _id: destinationId,
          status: "active",
        }),
      ]);

    if (!selectedSource) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Source warehouse was not found or is inactive.",
        },
        { status: 400 }
      );
    }

    if (!selectedDestination) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Destination warehouse was not found or is inactive.",
        },
        { status: 400 }
      );
    }

    // --------------------------------------------------
    // VALIDATE AND NORMALIZE PRODUCTS
    // --------------------------------------------------

    const quantityMap = new Map();

    for (const item of items) {
      if (
        !item.product ||
        !mongoose.Types.ObjectId.isValid(item.product)
      ) {
        return NextResponse.json(
          {
            success: false,
            message: "Invalid product in transfer.",
          },
          { status: 400 }
        );
      }

      const quantity = Number(item.quantity);

      const unitPrice = Number(item.unitPrice || 0);

      if (
        !Number.isFinite(quantity) ||
        quantity <= 0
      ) {
        return NextResponse.json(
          {
            success: false,
            message:
              "Transfer quantity must be greater than zero.",
          },
          { status: 400 }
        );
      }

      if (
        !Number.isFinite(unitPrice) ||
        unitPrice < 0
      ) {
        return NextResponse.json(
          {
            success: false,
            message: "Invalid product unit price.",
          },
          { status: 400 }
        );
      }

      const productId = item.product.toString();

      const existing = quantityMap.get(productId);

      if (existing) {
        existing.quantity += quantity;

        // Keep the first entered unit price.
        existing.remarks = [
          existing.remarks,
          String(item.remarks || "").trim(),
        ]
          .filter(Boolean)
          .join(" | ");
      } else {
        quantityMap.set(productId, {
          product: item.product,
          quantity,
          unitPrice,
          remarks: String(item.remarks || "").trim(),
        });
      }
    }

    const normalizedItems = Array.from(
      quantityMap.values()
    );

    // --------------------------------------------------
    // VALIDATE ACTIVE PRODUCTS
    // --------------------------------------------------

    const productIds = normalizedItems.map(
      (item) => item.product
    );

    const activeProducts = await Product.find({
      _id: { $in: productIds },
      status: "ACTIVE",
    })
      .select("_id name sku")
      .lean();

    if (activeProducts.length !== normalizedItems.length) {
      return NextResponse.json(
        {
          success: false,
          message:
            "One or more selected products are unavailable or inactive.",
        },
        { status: 400 }
      );
    }

    const productMap = new Map(
      activeProducts.map((product) => [
        product._id.toString(),
        product,
      ])
    );

    // --------------------------------------------------
    // TRANSACTION INFORMATION
    // --------------------------------------------------

    const transactionNumber = generateTransferNumber();

    const transferReference = transactionNumber;

    const totalAmount = normalizedItems.reduce(
      (total, item) =>
        total + item.quantity * item.unitPrice,
      0
    );

    let savedTransaction = null;

    // --------------------------------------------------
    // START MONGODB TRANSACTION
    // --------------------------------------------------

    session = await mongoose.startSession();

    await session.withTransaction(async () => {
      // ----------------------------------------------
      // CREATE TRANSFER TRANSACTION
      // ----------------------------------------------

      const transaction = await StockTransaction.create(
        [
          {
            transactionNumber,

            transactionType: "WAREHOUSE_TRANSFER",

            warehouse: sourceId,

            destinationWarehouse: destinationId,

            transactionDate: parsedTransactionDate,

            referenceNumber: String(
              referenceNumber || ""
            ).trim(),

            transferReference,

            purpose: String(purpose).trim(),

            totalAmount,

            paymentStatus: "not-applicable",

            remarks: String(remarks || "").trim(),

            status: "POSTED",

            createdBy: auth.user._id,
          },
        ],
        { session }
      );

      savedTransaction = transaction[0];

      // ----------------------------------------------
      // CREATE TRANSFER ITEMS
      // ----------------------------------------------

      await StockTransactionItem.insertMany(
        normalizedItems.map((item) => ({
          transaction: savedTransaction._id,

          product: item.product,

          quantity: item.quantity,

          unitPrice: item.unitPrice,

          total: item.quantity * item.unitPrice,

          remarks: item.remarks,
        })),
        { session }
      );

      // ----------------------------------------------
      // DEDUCT SOURCE WAREHOUSE STOCK
      // ----------------------------------------------

      for (const item of normalizedItems) {
        const updatedBalance =
          await InventoryBalance.updateOne(
            {
              product: item.product,

              warehouse: sourceId,

              $expr: {
                $gte: [
                  {
                    $subtract: [
                      "$quantity",
                      {
                        $ifNull: [
                          "$reservedQuantity",
                          0,
                        ],
                      },
                    ],
                  },

                  item.quantity,
                ],
              },
            },
            {
              $inc: {
                quantity: -item.quantity,
              },
            },
            { session }
          );

        if (updatedBalance.modifiedCount !== 1) {
          const product = productMap.get(
            item.product.toString()
          );

          const error = new Error(
            `Insufficient available stock for ${
              product?.name || "selected product"
            } in ${selectedSource.name}.`
          );

          error.statusCode = 400;

          throw error;
        }
      }

      // ----------------------------------------------
      // ADD DESTINATION WAREHOUSE STOCK
      // ----------------------------------------------

      for (const item of normalizedItems) {
        await InventoryBalance.updateOne(
          {
            product: item.product,

            warehouse: destinationId,
          },
          {
            $inc: {
              quantity: item.quantity,
            },

            $setOnInsert: {
              product: item.product,

              warehouse: destinationId,

              reservedQuantity: 0,
            },
          },
          {
            upsert: true,
            session,
          }
        );
      }
    });

    // --------------------------------------------------
    // SUCCESS RESPONSE
    // --------------------------------------------------

    return NextResponse.json(
      {
        success: true,

        message: "Warehouse transfer posted successfully.",

        transaction: {
          _id: savedTransaction._id,

          transactionNumber:
            savedTransaction.transactionNumber,

          transferReference:
            savedTransaction.transferReference,

          transactionType:
            savedTransaction.transactionType,

          sourceWarehouse: {
            _id: selectedSource._id,
            name: selectedSource.name,
            code: selectedSource.code,
          },

          destinationWarehouse: {
            _id: selectedDestination._id,
            name: selectedDestination.name,
            code: selectedDestination.code,
          },

          transactionDate:
            savedTransaction.transactionDate,

          status: savedTransaction.status,

          totalAmount,

          itemCount: normalizedItems.length,

          totalQuantity: normalizedItems.reduce(
            (sum, item) => sum + item.quantity,
            0
          ),
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error(
      "WAREHOUSE TRANSFER POST ERROR:",
      error
    );

    return NextResponse.json(
      {
        success: false,

        message:
          error.message ||
          "Unable to complete warehouse transfer.",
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