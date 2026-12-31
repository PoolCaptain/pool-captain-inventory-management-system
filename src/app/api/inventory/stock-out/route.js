import { NextResponse } from "next/server";
import mongoose from "mongoose";

import connectInventoryDB from "@/lib/inventory/mongodb";
import { requirePermission } from "@/lib/auth/authorization";

import Product from "@/models/inventory/Product";
import Brand from "@/models/inventory/Brand";
import Category from "@/models/inventory/Category";

import Client from "@/models/inventory/Client";
import Project from "@/models/inventory/Project";
import Warehouse from "@/models/inventory/Warehouse";

import InventoryBalance from "@/models/inventory/InventoryBalance";
import StockTransaction from "@/models/inventory/StockTransaction";
import StockTransactionItem from "@/models/inventory/StockTransactionItem";

// ======================================================
// GET STOCK OUT DATA
// ======================================================

export async function GET() {
  try {
    const auth = await requirePermission("transactions", "view");

    if (!auth.authorized) {
      return auth.response;
    }

    await connectInventoryDB();

    // Register referenced models before populate.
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

    return NextResponse.json({
      success: true,

      products,
      categories,

      clients,
      projects,
      warehouses,

      balances: formattedBalances,
    });
  } catch (error) {
    console.error("STOCK OUT GET ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to load Stock Out data.",
        error: error.message,
      },
      { status: 500 }
    );
  }
}

// ======================================================
// POST STOCK OUT
// ======================================================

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
      warehouse,
      client,
      project,

      receiverName,
      receiverPhone,
      issuedTo,
      destinationAddress,
      deliveryNotes,

      transactionDate,
      referenceNumber,
      purpose,
      remarks,

      items,
      correctionOf,
    } = body;

    // --------------------------------------------------
    // REQUIRED FIELDS
    // --------------------------------------------------

    if (!warehouse || !transactionDate || !purpose) {
      return NextResponse.json(
        {
          success: false,
          message: "Warehouse, date and purpose are required.",
        },
        { status: 400 }
      );
    }

    if (!mongoose.Types.ObjectId.isValid(warehouse)) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid warehouse.",
        },
        { status: 400 }
      );
    }

    if (
      correctionOf &&
      !mongoose.Types.ObjectId.isValid(correctionOf)
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid original transaction reference.",
        },
        { status: 400 }
      );
    }

    if (client && !mongoose.Types.ObjectId.isValid(client)) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid client.",
        },
        { status: 400 }
      );
    }

    if (project && !mongoose.Types.ObjectId.isValid(project)) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid project.",
        },
        { status: 400 }
      );
    }

    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        {
          success: false,
          message: "Add at least one product.",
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

    // --------------------------------------------------
    // VALIDATE WAREHOUSE, CLIENT AND PROJECT
    // --------------------------------------------------

    const selectedWarehouse = await Warehouse.findOne({
      _id: warehouse,
      status: "active",
    });

    if (!selectedWarehouse) {
      return NextResponse.json(
        {
          success: false,
          message: "Selected warehouse was not found or is inactive.",
        },
        { status: 400 }
      );
    }

    if (client && !(await Client.findById(client))) {
      return NextResponse.json(
        {
          success: false,
          message: "Selected client was not found.",
        },
        { status: 400 }
      );
    }

    if (project && !(await Project.findById(project))) {
      return NextResponse.json(
        {
          success: false,
          message: "Selected project was not found.",
        },
        { status: 400 }
      );
    }

    // --------------------------------------------------
    // VALIDATE PRODUCTS AND QUANTITIES
    // --------------------------------------------------

    const normalizedItems = [];

    for (const item of items) {
      if (
        !item.product ||
        !mongoose.Types.ObjectId.isValid(item.product)
      ) {
        return NextResponse.json(
          {
            success: false,
            message: "Invalid product in transaction.",
          },
          { status: 400 }
        );
      }

      const quantity = Number(item.quantity);
      const unitPrice = Number(item.unitPrice || 0);

      if (!Number.isFinite(quantity) || quantity <= 0) {
        return NextResponse.json(
          {
            success: false,
            message: "Product quantity must be greater than zero.",
          },
          { status: 400 }
        );
      }

      if (!Number.isFinite(unitPrice) || unitPrice < 0) {
        return NextResponse.json(
          {
            success: false,
            message: "Invalid product unit price.",
          },
          { status: 400 }
        );
      }

      const product = await Product.findOne({
        _id: item.product,
        status: "ACTIVE",
      });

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
        remarks: String(item.remarks || "").trim(),
      });
    }

    // --------------------------------------------------
    // TRANSACTION INFORMATION
    // --------------------------------------------------

    const transactionNumber =
      `STO-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;

    const totalAmount = normalizedItems.reduce(
      (total, item) => total + item.total,
      0
    );

    let savedTransaction = null;
    let originalTransaction = null;

    session = await mongoose.startSession();

    await session.withTransaction(async () => {
      // ------------------------------------------------
      // VERIFY ORIGINAL TRANSACTION FOR CORRECTION
      // ------------------------------------------------

      if (correctionOf) {
        originalTransaction = await StockTransaction.findOne({
          _id: correctionOf,
          transactionType: "STOCK_OUT",
          status: "REVERSED",
        })
          .select(
            "_id transactionNumber transactionType status warehouse correctedByTransaction"
          )
          .session(session);

        if (!originalTransaction) {
          const error = new Error(
            "The original transaction must be a reversed Stock Out transaction."
          );

          error.statusCode = 400;
          throw error;
        }

        if (originalTransaction.correctedByTransaction) {
          const error = new Error(
            "This transaction has already been corrected."
          );

          error.statusCode = 409;
          throw error;
        }

        if (
          originalTransaction.warehouse.toString() !==
          warehouse.toString()
        ) {
          const error = new Error(
            "The corrected Stock Out must use the original transaction warehouse."
          );

          error.statusCode = 400;
          throw error;
        }
      }

      // ------------------------------------------------
      // CREATE STOCK OUT TRANSACTION
      // ------------------------------------------------

      const transaction = await StockTransaction.create(
        [
          {
            transactionNumber,
            transactionType: "STOCK_OUT",

            client: client || undefined,
            project: project || undefined,
            warehouse,

            receiverName: String(receiverName || "").trim(),
            receiverPhone: String(receiverPhone || "").trim(),
            issuedTo: String(issuedTo || "").trim(),

            destinationAddress: String(
              destinationAddress || ""
            ).trim(),

            deliveryNotes: String(
              deliveryNotes || ""
            ).trim(),

            transactionDate: parsedTransactionDate,

            referenceNumber: String(
              referenceNumber || ""
            ).trim(),

            purpose,
            totalAmount,

            paymentStatus: "not-applicable",

            remarks: String(remarks || "").trim(),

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

      // ------------------------------------------------
      // CREATE TRANSACTION ITEMS
      // ------------------------------------------------

      await StockTransactionItem.insertMany(
        normalizedItems.map((item) => ({
          transaction: savedTransaction._id,
          product: item.product,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          total: item.total,
          remarks: item.remarks,
        })),
        { session }
      );

      // ------------------------------------------------
      // DEDUCT AVAILABLE STOCK
      // ------------------------------------------------

      for (const item of normalizedItems) {
        const updatedBalance = await InventoryBalance.updateOne(
          {
            product: item.product,
            warehouse,

            $expr: {
              $gte: [
                {
                  $subtract: [
                    "$quantity",
                    {
                      $ifNull: ["$reservedQuantity", 0],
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
          const product = await Product.findById(item.product)
            .select("name sku")
            .session(session);

          throw new Error(
            `Insufficient available stock for ${
              product?.name || "selected product"
            }. Please check the warehouse stock.`
          );
        }
      }

      // ------------------------------------------------
      // LINK CORRECTED TRANSACTION TO ORIGINAL
      // ------------------------------------------------

      if (correctionOf) {
        const correctionUpdate =
          await StockTransaction.updateOne(
            {
              _id: originalTransaction._id,
              transactionType: "STOCK_OUT",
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

    // --------------------------------------------------
    // SUCCESS RESPONSE
    // --------------------------------------------------

    return NextResponse.json(
      {
        success: true,

        message: correctionOf
          ? "Corrected Stock Out transaction posted successfully."
          : "Stock Out posted successfully.",

        transaction: {
          _id: savedTransaction._id,

          transactionNumber: savedTransaction.transactionNumber,

          receiverName: savedTransaction.receiverName,
          receiverPhone: savedTransaction.receiverPhone,
          issuedTo: savedTransaction.issuedTo,

          destinationAddress: savedTransaction.destinationAddress,
          deliveryNotes: savedTransaction.deliveryNotes,

          status: savedTransaction.status,

          correctionOf: correctionOf || null,

          originalTransactionNumber:
            originalTransaction?.transactionNumber || null,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("STOCK OUT POST ERROR:", error);

    const insufficientStock = error.message?.includes(
      "Insufficient available stock"
    );

    return NextResponse.json(
      {
        success: false,
        message: error.message || "Unable to post Stock Out.",
      },
      {
        status:
          error.statusCode ||
          (insufficientStock ? 400 : 500),
      }
    );
  } finally {
    if (session) {
      await session.endSession();
    }
  }
}