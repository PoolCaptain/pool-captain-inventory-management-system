import { NextResponse } from "next/server";

import connectInventoryDB from "@/lib/inventory/mongodb";
import { requirePermission } from "@/lib/auth/authorization";

import Product from "@/models/inventory/Product";
import InventoryBalance from "@/models/inventory/InventoryBalance";

import Category from "@/models/inventory/Category";
import Brand from "@/models/inventory/Brand";
import Series from "@/models/inventory/Series";
import Warehouse from "@/models/inventory/Warehouse";

export async function GET() {
  try {
    const auth = await requirePermission("stock", "view");

    if (!auth.authorized) return auth.response;

    await connectInventoryDB();

    const products = await Product.find({
      status: "ACTIVE",
    })
      .populate("category", "name slug")
      .populate("brand", "name slug")
      .populate("series", "name slug")
      .sort({ name: 1 })
      .lean();

    const balances = await InventoryBalance.find({})
      .populate("warehouse", "name")
      .lean();

    const warehouses = await Warehouse.find({})
      .sort({ name: 1 })
      .lean();

    const balanceMap = {};

    balances.forEach((balance) => {
      const productId = String(balance.product);

      if (!balanceMap[productId]) {
        balanceMap[productId] = [];
      }

      balanceMap[productId].push({
        warehouseId: balance.warehouse?._id || null,
        warehouseName: balance.warehouse?.name || "Unknown Warehouse",
        quantity: Number(balance.quantity || 0),
        reservedQuantity: Number(balance.reservedQuantity || 0),
        availableQuantity: Math.max(
          0,
          Number(balance.quantity || 0) -
            Number(balance.reservedQuantity || 0)
        ),
      });
    });

    const stockProducts = products.map((product) => {
      const productId = String(product._id);

      const productBalances = balanceMap[productId] || [];

      const totalQuantity = productBalances.reduce(
        (total, balance) => total + balance.quantity,
        0
      );

      const totalReserved = productBalances.reduce(
        (total, balance) => total + balance.reservedQuantity,
        0
      );

      const totalAvailable = productBalances.reduce(
        (total, balance) => total + balance.availableQuantity,
        0
      );

      const attributes =
        product.attributes instanceof Map
          ? Object.fromEntries(product.attributes)
          : product.attributes || {};

      return {
        _id: product._id,
        name: product.name,
        sku: product.sku,
        category: product.category || null,
        brand: product.brand || null,
        series: product.series || null,
        attributes,
        unit: product.unit || "PCS",
        image: product.image || {},
        images: product.images || [],
        purchasePrice: Number(product.purchasePrice || 0),
        sellingPrice: Number(product.sellingPrice || 0),
        minimumStock: Number(product.minimumStock || 0),
        totalQuantity,
        totalReserved,
        totalAvailable,
        warehouses: productBalances,
      };
    });

    return NextResponse.json({
      success: true,
      count: stockProducts.length,
      products: stockProducts,
      warehouses,
    });
  } catch (error) {
    console.error("ALL PRODUCT STOCK ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to fetch all product stock.",
        error: error.message,
      },
      { status: 500 }
    );
  }
}