import { NextResponse } from "next/server";

import connectInventoryDB from "@/lib/inventory/mongodb";

import Product from "@/models/inventory/Product";
import Category from "@/models/inventory/Category";
import Brand from "@/models/inventory/Brand";
import Warehouse from "@/models/inventory/Warehouse";
import InventoryBalance from "@/models/inventory/InventoryBalance";
import StockTransaction from "@/models/inventory/StockTransaction";
import StockTransactionItem from "@/models/inventory/StockTransactionItem";

export async function GET() {
    try {
        await connectInventoryDB();

        const [
            totalProducts,
            totalCategories,
            totalBrands,
            totalWarehouses,
            stockSummary,
            categoryStock,
            warehouseStock,
            products,
            recentTransactions,
        ] = await Promise.all([
            Product.countDocuments({ status: "ACTIVE" }),

            Category.countDocuments({ status: "ACTIVE" }),

            Brand.countDocuments({ status: "ACTIVE" }),

            Warehouse.countDocuments({ status: "active" }),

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
                        from: "inventoryproducts",
                        localField: "product",
                        foreignField: "_id",
                        as: "product",
                    },
                },
                { $unwind: "$product" },
                {
                    $lookup: {
                        from: "inventorycategories",
                        localField: "product.category",
                        foreignField: "_id",
                        as: "category",
                    },
                },
                { $unwind: "$category" },
                {
                    $group: {
                        _id: "$category._id",
                        name: { $first: "$category.name" },
                        quantity: { $sum: "$quantity" },
                        reserved: { $sum: "$reservedQuantity" },
                    },
                },
                { $sort: { quantity: -1 } },
            ]),

            InventoryBalance.aggregate([
                {
                    $lookup: {
                        from: "inventorywarehouses",
                        localField: "warehouse",
                        foreignField: "_id",
                        as: "warehouse",
                    },
                },
                { $unwind: "$warehouse" },
                {
                    $group: {
                        _id: "$warehouse._id",
                        name: { $first: "$warehouse.name" },
                        code: { $first: "$warehouse.code" },
                        quantity: { $sum: "$quantity" },
                        reserved: { $sum: "$reservedQuantity" },
                    },
                },
                { $sort: { quantity: -1 } },
            ]),

            Product.find({ status: "ACTIVE" })
                .populate("category", "name")
                .populate("brand", "name")
                .sort({ name: 1 })
                .lean(),

            // Include posted transactions, reversed originals,
            // and their separate reversal transactions.
            StockTransaction.find({
                status: { $in: ["POSTED", "REVERSED"] },
            })
                .populate("warehouse", "name")
                .populate("vendor", "name companyName")
                .populate({
                    path: "reversalOf",
                    select: "transactionNumber transactionType",
                })
                .sort({ createdAt: -1 })
                .limit(12)
                .lean(),
        ]);

        const summary = stockSummary[0] || {
            totalStock: 0,
            reservedStock: 0,
        };

        // CURRENT PRODUCT BALANCES
        const balanceDetails = await InventoryBalance.aggregate([
            {
                $group: {
                    _id: "$product",
                    quantity: { $sum: "$quantity" },
                    reserved: { $sum: "$reservedQuantity" },
                },
            },
        ]);

        const balanceMap = new Map(
            balanceDetails.map((item) => [
                item._id.toString(),
                item,
            ])
        );

        // LOW STOCK PRODUCTS
        const lowStockProducts = products
            .map((product) => {
                const balance = balanceMap.get(
                    product._id.toString()
                );

                const quantity = Number(balance?.quantity || 0);
                const reserved = Number(balance?.reserved || 0);

                return {
                    _id: product._id,
                    name: product.name,
                    sku: product.sku,
                    category: product.category?.name || "-",
                    brand: product.brand?.name || "-",
                    quantity,
                    reserved,
                    available: Math.max(0, quantity - reserved),
                    minimumStock: product.minimumStock || 0,
                };
            })
            .filter(
                (product) =>
                    product.minimumStock > 0 &&
                    product.available <= product.minimumStock
            )
            .sort((a, b) => a.available - b.available)
            .slice(0, 10);

        // TRANSACTION ITEM COUNTS
        const transactionIds = recentTransactions.map(
            (transaction) => transaction._id
        );

        const transactionItems = transactionIds.length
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

        const itemMap = new Map(
            transactionItems.map((item) => [
                item._id.toString(),
                item,
            ])
        );

        // RECENT TRANSACTIONS
        const finalTransactions = recentTransactions.map(
            (transaction) => {
                const item = itemMap.get(
                    transaction._id.toString()
                );

                return {
                    _id: transaction._id,

                    transactionNumber:
                        transaction.transactionNumber || "",

                    transactionType:
                        transaction.transactionType || "",

                    status: transaction.status || "",

                    transactionDate:
                        transaction.transactionDate,

                    warehouse:
                        transaction.warehouse?.name || "-",

                    vendor:
                        transaction.vendor?.companyName ||
                        transaction.vendor?.name ||
                        "-",

                    totalAmount:
                        transaction.totalAmount || 0,

                    itemCount:
                        item?.itemCount || 0,

                    totalQuantity:
                        Number(item?.totalQuantity || 0),

                    // Reversal information
                    originalTransactionNumber:
                        transaction.reversalOf?.transactionNumber || "",

                    originalTransactionType:
                        transaction.reversalOf?.transactionType || "",

                    reversalReason:
                        transaction.reversalReason || "",

                    reversalOf:
                        transaction.reversalOf?._id || null,

                    reversedAt:
                        transaction.reversedAt || null,
                };
            }
        );

        return NextResponse.json({
            success: true,

            summary: {
                totalProducts,
                totalCategories,
                totalBrands,
                totalWarehouses,

                totalStock: Number(summary.totalStock || 0),

                reservedStock: Number(summary.reservedStock || 0),

                availableStock: Math.max(
                    0,
                    Number(summary.totalStock || 0) -
                    Number(summary.reservedStock || 0)
                ),

                lowStockCount: lowStockProducts.length,
            },

            categoryStock,
            warehouseStock,
            lowStockProducts,

            recentTransactions: finalTransactions,
        });
    } catch (error) {
        console.error("STOCK OVERVIEW ERROR:", error);

        return NextResponse.json(
            {
                success: false,
                message: "Unable to load stock overview.",
                error: error.message,
            },
            { status: 500 }
        );
    }
}