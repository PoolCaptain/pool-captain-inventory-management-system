import Category from "@/models/inventory/Category";
import mongoose from "mongoose";
import { NextResponse } from "next/server";

import Series from "@/models/inventory/Series";
import Product from "@/models/inventory/Product";
import InventoryBalance from "@/models/inventory/InventoryBalance";
import connectInventoryDB from "@/lib/inventory/mongodb";
import { requirePermission } from "@/lib/auth/authorization";

import {
  createSignedProductImageUrl,
} from "@/lib/inventory/product-images";



export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// ======================================
// GET CATEGORY BROWSE DATA
// ======================================

export async function GET(request) {
  try {
    const auth = await requirePermission("products", "view");

    if (!auth.authorized) {
      return auth.response;
    }

    await connectInventoryDB();

    const { searchParams } = new URL(request.url);

    const categoryId = searchParams.get("category");
    const parentCategoryId = searchParams.get("parentCategory");

    const includeImages =
      searchParams.get("includeImages") === "1";

    // ======================================
    // BATCH SUBCATEGORY SUMMARY
    // ======================================

    if (parentCategoryId) {
      if (!mongoose.Types.ObjectId.isValid(parentCategoryId)) {
        return NextResponse.json(
          {
            success: false,
            message: "Invalid parent category ID.",
          },
          { status: 400 }
        );
      }

      const parentCategory = await Category.findById(
        parentCategoryId
      )
        .select("_id")
        .lean();

      if (!parentCategory) {
        return NextResponse.json(
          {
            success: false,
            message: "Parent category not found.",
          },
          { status: 404 }
        );
      }

      // Fetch only direct children instead of every category.

      const children = await Category.find({
        parentCategory: parentCategoryId,
        status: "ACTIVE",
      })
        .select("_id name slug parentCategory hierarchy sortOrder")
        .sort({ sortOrder: 1, name: 1 })
        .lean();

      if (children.length === 0) {
        return NextResponse.json({
          success: true,
          categories: [],
        });
      }

      // The category hierarchy supports direct subcategories.
      // Keep a mapping from product category to its direct child.

      const categoryToChildMap = new Map();

      const categoryIds = children.map((child) => {
        const childId = child._id.toString();

        categoryToChildMap.set(childId, childId);

        return child._id;
      });

      // ======================================
      // AGGREGATE PRODUCT STOCK
      // ======================================

      const productStockRows = await Product.aggregate([
        {
          $match: {
            category: {
              $in: categoryIds,
            },
            status: "ACTIVE",
          },
        },
        {
          $lookup: {
            from: InventoryBalance.collection.name,
            localField: "_id",
            foreignField: "product",
            as: "balances",
          },
        },
        {
          $unwind: {
            path: "$balances",
            preserveNullAndEmptyArrays: true,
          },
        },
        {
          $group: {
            _id: {
              product: "$_id",
              category: "$category",
            },
            totalStock: {
              $sum: {
                $ifNull: ["$balances.quantity", 0],
              },
            },
            reservedStock: {
              $sum: {
                $ifNull: [
                  "$balances.reservedQuantity",
                  0,
                ],
              },
            },
          },
        },
      ]);

      // ======================================
      // GROUP RESULTS BY SUBCATEGORY
      // ======================================

      const summaryMap = new Map();

      children.forEach((child) => {
        summaryMap.set(child._id.toString(), {
          productCount: 0,
          totalStock: 0,
          reservedStock: 0,
          availableStock: 0,
        });
      });

      productStockRows.forEach((row) => {
        const productCategoryId =
          row._id.category.toString();

        const rootChildId =
          categoryToChildMap.get(productCategoryId);

        if (!rootChildId) return;

        const summary = summaryMap.get(rootChildId);

        if (!summary) return;

        const totalStock = Number(row.totalStock || 0);

        const reservedStock = Number(
          row.reservedStock || 0
        );

        summary.productCount += 1;
        summary.totalStock += totalStock;
        summary.reservedStock += reservedStock;

        summary.availableStock += Math.max(
          0,
          totalStock - reservedStock
        );
      });

      const finalCategories = children.map((child) => ({
        ...child,
        ...summaryMap.get(child._id.toString()),
      }));

      return NextResponse.json({
        success: true,
        categories: finalCategories,
      });
    }

    // ======================================
    // NORMAL CATEGORY PRODUCT BROWSING
    // ======================================

    if (!categoryId) {
      return NextResponse.json(
        {
          success: false,
          message: "Category ID is required.",
        },
        { status: 400 }
      );
    }

    if (!mongoose.Types.ObjectId.isValid(categoryId)) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid category ID.",
        },
        { status: 400 }
      );
    }

    const category = await Category.findById(categoryId).lean();

    if (!category) {
      return NextResponse.json(
        {
          success: false,
          message: "Category not found.",
        },
        { status: 404 }
      );
    }

    // ======================================
    // FIND DESCENDANT CATEGORIES
    // ======================================

    let selectedCategories = [category];
    let categoryIds = [category._id];

    // A subcategory cannot have further children in the
    // current category hierarchy, so skip the all-category
    // query when browsing a subcategory.

    if (!category.parentCategory) {
      const children = await Category.find({
        parentCategory: category._id,
        status: "ACTIVE",
      })
        .select("_id name slug parentCategory hierarchy sortOrder")
        .sort({ sortOrder: 1, name: 1 })
        .lean();

      selectedCategories = [
        category,
        ...children,
      ];

      categoryIds = selectedCategories.map(
        (item) => item._id
      );
    }

    // ======================================
    // FETCH PRODUCTS
    // ======================================

    const products = await Product.find({
      category: {
        $in: categoryIds,
      },
      status: "ACTIVE",
    })
      .select(
        "name sku category brand series attributes image status unit minimumStock description"
      )
      .populate(
        "category",
        "name slug parentCategory hierarchy"
      )
      .populate("brand", "name slug")
      .populate("series", "name slug")
      .sort({ name: 1 })
      .lean();

    const productIds = products.map(
      (product) => product._id
    );

    // ======================================
    // FETCH STOCK BALANCES
    // ======================================

    let balances = [];

    if (productIds.length > 0) {
      balances = await InventoryBalance.find({
        product: {
          $in: productIds,
        },
      })
        .select("product warehouse quantity reservedQuantity")
        .populate("warehouse", "name code")
        .lean();
    }

    // ======================================
    // GROUP STOCK BY PRODUCT
    // ======================================

    const balanceMap = new Map();

    balances.forEach((balance) => {
      const productId = balance.product.toString();

      let item = balanceMap.get(productId);

      if (!item) {
        item = {
          totalQuantity: 0,
          reservedQuantity: 0,
          warehouses: [],
        };

        balanceMap.set(productId, item);
      }

      const quantity = Number(balance.quantity || 0);
      const reserved = Number(balance.reservedQuantity || 0);

      item.totalQuantity += quantity;
      item.reservedQuantity += reserved;

      item.warehouses.push({
        warehouseId: balance.warehouse?._id || null,

        warehouseName:
          balance.warehouse?.name || "Unknown Warehouse",

        warehouseCode:
          balance.warehouse?.code || "",

        quantity,

        reservedQuantity: reserved,

        availableQuantity: Math.max(
          0,
          quantity - reserved
        ),
      });
    });

    // ======================================
    // PREPARE PRODUCT DATA
    // ======================================

    const finalProducts = products.map((product) => {
      const balance = balanceMap.get(
        product._id.toString()
      );

      const stockQuantity =
        balance?.totalQuantity || 0;

      const reservedQuantity =
        balance?.reservedQuantity || 0;

      const attributes =
        product.attributes instanceof Map
          ? Object.fromEntries(product.attributes)
          : product.attributes || {};

      let image = product.image || null;

      if (includeImages && image?.key) {
        image = {
          ...image,
          url: createSignedProductImageUrl(image.key),
        };
      } else if (!includeImages) {
        image = null;
      }

      return {
        ...product,
        image,
        attributes,

        stockQuantity,
        reservedQuantity,

        availableQuantity: Math.max(
          0,
          stockQuantity - reservedQuantity
        ),

        warehouses: balance?.warehouses || [],
      };
    });

    // ======================================
    // CATEGORY SUMMARY
    // ======================================

    const categoryProductMap = new Map();

    selectedCategories.forEach((item) => {
      categoryProductMap.set(item._id.toString(), {
        productCount: 0,
        totalQuantity: 0,
        availableQuantity: 0,
      });
    });

    finalProducts.forEach((product) => {
      const productCategoryId =
        product.category?._id?.toString();

      const summary = categoryProductMap.get(
        productCategoryId
      );

      if (!summary) return;

      summary.productCount += 1;
      summary.totalQuantity += product.stockQuantity;
      summary.availableQuantity += product.availableQuantity;
    });

    const categorySummary = selectedCategories.map(
      (item) => ({
        _id: item._id,
        name: item.name,
        slug: item.slug,
        parentCategory: item.parentCategory,
        hierarchy: item.hierarchy || {},

        ...categoryProductMap.get(
          item._id.toString()
        ),
      })
    );

    // ======================================
    // FINAL SUMMARY
    // ======================================

    const summary = {
      totalProducts: finalProducts.length,

      totalStock: finalProducts.reduce(
        (total, product) =>
          total + product.stockQuantity,
        0
      ),

      totalReserved: finalProducts.reduce(
        (total, product) =>
          total + product.reservedQuantity,
        0
      ),

      totalAvailable: finalProducts.reduce(
        (total, product) =>
          total + product.availableQuantity,
        0
      ),
    };

    return NextResponse.json({
      success: true,
      category,
      categories: categorySummary,
      summary,
      count: finalProducts.length,
      products: finalProducts,
    });
  } catch (error) {
    console.error("CATEGORY BROWSE ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to load category products.",
        error: error.message,
      },
      { status: 500 }
    );
  }
}