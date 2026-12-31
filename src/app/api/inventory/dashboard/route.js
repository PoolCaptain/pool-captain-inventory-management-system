import { NextResponse } from "next/server";

import connectInventoryDB from "@/lib/inventory/mongodb";

import { requirePermission } from "@/lib/auth/authorization";

import Warehouse from "@/models/inventory/Warehouse";
import Product from "@/models/inventory/Product";
import Category from "@/models/inventory/Category";
import InventoryBalance from "@/models/inventory/InventoryBalance";
import StockTransaction from "@/models/inventory/StockTransaction";
import StockTransactionItem from "@/models/inventory/StockTransactionItem";

function getPakistanDayRange() {
    const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Karachi",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).formatToParts(new Date());

    const values = {};

    parts.forEach((part) => {
        values[part.type] = part.value;
    });

    const year = Number(values.year);
    const month = Number(values.month);
    const day = Number(values.day);

    const start = new Date(
        Date.UTC(year, month - 1, day) - 5 * 60 * 60 * 1000
    );

    const end = new Date(
        start.getTime() + 24 * 60 * 60 * 1000 - 1
    );

    return { start, end };
}

function getAdjustmentDirection(remarks) {
    const value = String(remarks || "").toUpperCase();

    if (/\bINCREASE\b/.test(value)) return "IN";
    if (/\bDECREASE\b/.test(value)) return "OUT";

    return null;
}

function getEffectiveMovement(transaction, item) {
    const quantity = Number(item.quantity || 0);

    // A reversed original transaction has no effective movement.
    if (transaction.status === "REVERSED") {
        return { received: 0, issued: 0 };
    }

    const type = transaction.transactionType;

    if (type === "STOCK_IN" || type === "RETURN") {
        return { received: quantity, issued: 0 };
    }

    if (type === "STOCK_OUT") {
        return { received: 0, issued: quantity };
    }

    if (type === "REVERSAL") {
        const originalType =
            transaction.reversalOf?.transactionType;

        if (originalType === "STOCK_IN") {
            return { received: 0, issued: quantity };
        }

        if (originalType === "STOCK_OUT") {
            return { received: quantity, issued: 0 };
        }

        return { received: 0, issued: 0 };
    }

    if (type === "ADJUSTMENT") {
        const direction = getAdjustmentDirection(item.remarks);

        if (direction === "IN") {
            return { received: quantity, issued: 0 };
        }

        if (direction === "OUT") {
            return { received: 0, issued: quantity };
        }
    }

    return { received: 0, issued: 0 };
}

export async function GET() {
    try {
        // AUTHENTICATION & PERMISSION
        const auth = await requirePermission("dashboard", "view");

        if (!auth.authorized) {
            return auth.response;
        }

        // DATABASE CONNECTION
        await connectInventoryDB();

        const { start, end } = getPakistanDayRange();

        const transactionStatuses = ["POSTED", "REVERSED"];

        const [
            products,
            categories,
            balances,
            todayTransactions,
            recentTransactions,
        ] = await Promise.all([
            Product.find({ status: "ACTIVE" })
                .select("name sku purchasePrice minimumStock category unit")
                .populate("category", "name slug parentCategory")
                .lean(),

            Category.find({ status: "ACTIVE" })
                .select("name slug parentCategory sortOrder")
                .sort({ sortOrder: 1, name: 1 })
                .lean(),

            InventoryBalance.find({})
                .populate({
                    path: "product",
                    select: "name sku purchasePrice minimumStock category unit status",
                    populate: {
                        path: "category",
                        select: "name slug parentCategory",
                    },
                })
                .lean(),

            // Include reversal transactions in today's movements.
            StockTransaction.find({
                status: { $in: transactionStatuses },
                transactionDate: {
                    $gte: start,
                    $lte: end,
                },
            })
                .select(
                    "transactionNumber transactionType transactionDate status reversalReason"
                )
                .populate({
                    path: "reversalOf",
                    select: "transactionNumber transactionType",
                })
                .lean(),

            // Recent transactions include posted and reversed records.
            StockTransaction.find({
                status: { $in: transactionStatuses },
            })
                .populate("warehouse", "name code")
                .populate({
                    path: "reversalOf",
                    select: "transactionNumber transactionType",
                })
                .populate({
                    path: "reversedByTransaction",
                    select: "transactionNumber",
                })
                .sort({
                    transactionDate: -1,
                    createdAt: -1,
                })
                .limit(12)
                .lean(),
        ]);

        // PRODUCT STOCK BALANCES
        const productBalances = new Map();

        let totalStockQuantity = 0;
        let inventoryValue = 0;

        for (const balance of balances) {
            const product = balance.product;

            if (!product || product.status !== "ACTIVE") {
                continue;
            }

            const quantity = Number(balance.quantity || 0);
            const reserved = Number(balance.reservedQuantity || 0);
            const available = Math.max(0, quantity - reserved);

            const productId = product._id.toString();

            if (!productBalances.has(productId)) {
                productBalances.set(productId, {
                    productId,
                    name: product.name,
                    sku: product.sku,
                    minimumStock: Number(product.minimumStock || 0),
                    purchasePrice: Number(product.purchasePrice || 0),
                    categoryId: product.category?._id?.toString() || "",
                    quantity: 0,
                    reservedQuantity: 0,
                    availableQuantity: 0,
                    unit: product.unit || "PCS",
                });
            }

            const item = productBalances.get(productId);

            item.quantity += quantity;
            item.reservedQuantity += reserved;
            item.availableQuantity += available;
        }

        let lowStockItems = 0;
        let outOfStockItems = 0;

        for (const product of products) {
            const item = productBalances.get(
                product._id.toString()
            );

            const available = item?.availableQuantity || 0;
            const minimumStock = Number(product.minimumStock || 0);

            totalStockQuantity += item?.quantity || 0;

            inventoryValue +=
                (item?.quantity || 0) *
                Number(product.purchasePrice || 0);

            if (available <= 0) {
                outOfStockItems++;
            } else if (
                minimumStock > 0 &&
                available <= minimumStock
            ) {
                lowStockItems++;
            }
        }

        // CATEGORY QUANTITIES
        const categoryQuantities = new Map();

        for (const category of categories) {
            categoryQuantities.set(
                category._id.toString(),
                0
            );
        }

        for (const item of productBalances.values()) {
            const categoryId = item.categoryId;

            if (!categoryId) continue;

            const current =
                categoryQuantities.get(categoryId) || 0;

            categoryQuantities.set(
                categoryId,
                current + item.availableQuantity
            );
        }

        // Include subcategory quantities in parent cards.
        const getCategoryTotal = (categoryId) => {
            let total =
                categoryQuantities.get(categoryId) || 0;

            const children = categories.filter(
                (category) =>
                    category.parentCategory?.toString() === categoryId
            );

            for (const child of children) {
                total += getCategoryTotal(child._id.toString());
            }

            return total;
        };

        const mainCategories = categories.filter(
            (category) => !category.parentCategory
        );

        const categoryCards = mainCategories.map((category) => ({
            _id: category._id,
            name: category.name,
            slug: category.slug,
            quantity: getCategoryTotal(category._id.toString()),
            subcategoryCount: categories.filter(
                (child) =>
                    child.parentCategory?.toString() ===
                    category._id.toString()
            ).length,
        }));

        // TODAY'S EFFECTIVE STOCK MOVEMENTS
        let todayStockIn = 0;
        let todayStockOut = 0;

        const todayTransactionIds = todayTransactions.map(
            (transaction) => transaction._id
        );

        if (todayTransactionIds.length) {
            const todayItems = await StockTransactionItem.find({
                transaction: { $in: todayTransactionIds },
            })
                .select("transaction quantity remarks")
                .lean();

            const transactionMap = new Map();

            todayTransactions.forEach((transaction) => {
                transactionMap.set(
                    transaction._id.toString(),
                    transaction
                );
            });

            for (const item of todayItems) {
                const transaction = transactionMap.get(
                    item.transaction.toString()
                );

                if (!transaction) continue;

                const movement = getEffectiveMovement(
                    transaction,
                    item
                );

                todayStockIn += movement.received;
                todayStockOut += movement.issued;
            }
        }

        // RECENT TRANSACTION ITEMS
        const recentIds = recentTransactions.map(
            (transaction) => transaction._id
        );

        const recentItems = recentIds.length
            ? await StockTransactionItem.find({
                transaction: { $in: recentIds },
            })
                .populate({
                    path: "product",
                    select: "name sku unit",
                })
                .lean()
            : [];

        const recentItemsMap = new Map();

        for (const item of recentItems) {
            const transactionId = item.transaction.toString();

            if (!recentItemsMap.has(transactionId)) {
                recentItemsMap.set(transactionId, []);
            }

            recentItemsMap.get(transactionId).push(item);
        }

        // RECENT MOVEMENTS RESPONSE
        const recentMovements = recentTransactions.map(
            (transaction) => {
                const items =
                    recentItemsMap.get(
                        transaction._id.toString()
                    ) || [];

                const totalMovement = items.reduce(
                    (sum, item) => {
                        const movement = getEffectiveMovement(
                            transaction,
                            item
                        );

                        return sum +
                            movement.received +
                            movement.issued;
                    },
                    0
                );

                return {
                    _id: transaction._id,

                    transactionNumber:
                        transaction.transactionNumber || "",

                    transactionType:
                        transaction.transactionType || "",

                    status:
                        transaction.status || "",

                    transactionDate:
                        transaction.transactionDate,

                    warehouse:
                        transaction.warehouse?.name || "",

                    totalQuantity: totalMovement,

                    products: items
                        .filter((item) => item.product)
                        .map((item) => ({
                            name: item.product.name,
                            sku: item.product.sku,
                            quantity: Number(item.quantity || 0),
                            unit: item.product.unit || "PCS",
                        })),

                    originalTransactionNumber:
                        transaction.reversalOf?.transactionNumber || "",

                    originalTransactionType:
                        transaction.reversalOf?.transactionType || "",

                    reversalReason:
                        transaction.reversalReason || "",

                    reversedAt:
                        transaction.reversedAt || null,

                    reversalTransactionNumber:
                        transaction.reversedByTransaction?.transactionNumber || "",
                };
            }
        );

        // DASHBOARD RESPONSE
        return NextResponse.json({
            success: true,

            statistics: {
                totalProducts: products.length,
                totalCategories: categories.length,
                inventoryValue,
                totalStockQuantity,
                lowStockItems,
                outOfStockItems,
            },

            movements: {
                todayStockIn,
                todayStockOut,
            },

            categories: categoryCards,

            recentMovements,
        });
    } catch (error) {
        console.error("INVENTORY DASHBOARD ERROR:", error);

        return NextResponse.json(
            {
                success: false,
                message: "Unable to load inventory dashboard.",
                error: error.message,
            },
            { status: 500 }
        );
    }
}