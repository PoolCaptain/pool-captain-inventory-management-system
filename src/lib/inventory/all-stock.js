import "server-only";

import { unstable_noStore as noStore } from "next/cache";

import connectInventoryDB from "@/lib/inventory/mongodb";

import Product from "@/models/inventory/Product";
import InventoryBalance from "@/models/inventory/InventoryBalance";

import Category from "@/models/inventory/Category";
import Brand from "@/models/inventory/Brand";
import Series from "@/models/inventory/Series";
import Warehouse from "@/models/inventory/Warehouse";

export async function getAllStockData() {
  noStore();

  await connectInventoryDB();

  const [products, balances, warehouses] = await Promise.all([
    Product.find({
      status: "ACTIVE",
    })
      .populate("category", "name slug")
      .populate("brand", "name slug")
      .populate("series", "name slug")
      .sort({ name: 1 })
      .lean(),

    InventoryBalance.find({})
      .populate("warehouse", "name")
      .lean(),

    Warehouse.find({})
      .sort({ name: 1 })
      .lean(),
  ]);

  const balanceMap = new Map();

  balances.forEach((balance) => {
    const productId = String(balance.product);

    if (!balanceMap.has(productId)) {
      balanceMap.set(productId, []);
    }

    const quantity = Number(balance.quantity || 0);
    const reservedQuantity = Number(
      balance.reservedQuantity || 0
    );

    balanceMap.get(productId).push({
      warehouseId: balance.warehouse?._id
        ? String(balance.warehouse._id)
        : null,

      warehouseName:
        balance.warehouse?.name || "Unknown Warehouse",

      quantity,

      reservedQuantity,

      availableQuantity: Math.max(
        0,
        quantity - reservedQuantity
      ),
    });
  });

  const stockProducts = products.map((product) => {
    const productId = String(product._id);

    const productBalances = balanceMap.get(productId) || [];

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
      _id: productId,

      name: product.name || "",
      sku: product.sku || "",

      category: product.category
        ? {
            _id: String(product.category._id),
            name: product.category.name || "",
            slug: product.category.slug || "",
          }
        : null,

      brand: product.brand
        ? {
            _id: String(product.brand._id),
            name: product.brand.name || "",
            slug: product.brand.slug || "",
          }
        : null,

      series: product.series
        ? {
            _id: String(product.series._id),
            name: product.series.name || "",
            slug: product.series.slug || "",
          }
        : null,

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

  const formattedWarehouses = warehouses.map((warehouse) => ({
    _id: String(warehouse._id),
    name: warehouse.name || "",
  }));

  return {
    success: true,
    count: stockProducts.length,
    products: stockProducts,
    warehouses: formattedWarehouses,
  };
}