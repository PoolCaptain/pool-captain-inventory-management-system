import "server-only";

import connectInventoryDB from "@/lib/inventory/mongodb";

import Product from "@/models/inventory/Product";
import Category from "@/models/inventory/Category";
import Brand from "@/models/inventory/Brand";
import Series from "@/models/inventory/Series";
import Warehouse from "@/models/inventory/Warehouse";
import InventoryBalance from "@/models/inventory/InventoryBalance";

import {
  createSignedProductImageUrl,
} from "@/lib/inventory/product-images";

export default async function getCategoryBrowseData(slug) {
  await connectInventoryDB();

  const normalizedSlug = String(slug || "")
    .trim()
    .toLowerCase();

  if (!normalizedSlug) {
    throw new Error("Category slug is required.");
  }

  // ======================================
  // LOAD ACTIVE CATEGORIES
  // ======================================

  const allCategories = await Category.find({
    status: "ACTIVE",
  })
    .select(
      "_id name slug parentCategory hierarchy sortOrder status"
    )
    .sort({
      sortOrder: 1,
      name: 1,
    })
    .lean();

  const category = allCategories.find(
    (item) =>
      String(item.slug || "").trim().toLowerCase() ===
      normalizedSlug
  );

  if (!category) {
    console.error("CATEGORY BROWSE: Category not found", {
      requestedSlug: normalizedSlug,
      availableSlugs: allCategories.map(
        (item) => item.slug
      ),
    });

    throw new Error("Category not found.");
  }

  const categoryId = String(category._id);

  const children = allCategories.filter(
    (item) =>
      String(item.parentCategory || "") === categoryId
  );

  // ======================================
  // PARENT CATEGORY
  // ======================================

  if (children.length > 0) {
    const categoryIds = children.map(
      (child) => child._id
    );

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
              $ifNull: [
                "$balances.quantity",
                0,
              ],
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

    const summaryMap = new Map();

    children.forEach((child) => {
      summaryMap.set(String(child._id), {
        productCount: 0,
        totalStock: 0,
        reservedStock: 0,
        availableStock: 0,
      });
    });

    productStockRows.forEach((row) => {
      const childId = String(row._id.category);

      const summary = summaryMap.get(childId);

      if (!summary) return;

      const totalStock = Number(
        row.totalStock || 0
      );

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

    const subcategories = children.map((child) => ({
      ...child,
      ...summaryMap.get(String(child._id)),
    }));

    return serialize({
      category,
      isParentCategory: true,
      subcategories,
      products: [],
      hierarchy: [],
    });
  }

  // ======================================
  // NORMAL CATEGORY
  // ======================================

  const categoryIds = [category._id];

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
    .populate(
      "brand",
      "name slug"
    )
    .populate(
      "series",
      "name slug"
    )
    .sort({
      name: 1,
    })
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
      .select(
        "product warehouse quantity reservedQuantity"
      )
      .populate(
        "warehouse",
        "name code"
      )
      .lean();
  }

  // ======================================
  // GROUP STOCK BY PRODUCT
  // ======================================

  const balanceMap = new Map();

  balances.forEach((balance) => {
    const productId = String(balance.product);

    let item = balanceMap.get(productId);

    if (!item) {
      item = {
        totalQuantity: 0,
        reservedQuantity: 0,
        warehouses: [],
      };

      balanceMap.set(productId, item);
    }

    const quantity = Number(
      balance.quantity || 0
    );

    const reserved = Number(
      balance.reservedQuantity || 0
    );

    item.totalQuantity += quantity;
    item.reservedQuantity += reserved;

    item.warehouses.push({
      warehouseId: balance.warehouse?._id || null,

      warehouseName:
        balance.warehouse?.name ||
        "Unknown Warehouse",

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
  // PREPARE PRODUCTS
  // ======================================

  const finalProducts = products.map((product) => {
    const balance = balanceMap.get(
      String(product._id)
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

    if (image?.key) {
      image = {
        ...image,
        url: createSignedProductImageUrl(
          image.key
        ),
      };
    } else {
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
  // HIERARCHY
  // ======================================

  const hierarchy = (
    category.hierarchy || []
  )
    .filter(
      (item) =>
        String(item.displayType || "").toUpperCase() !==
        "PRODUCT"
    )
    .sort(
      (a, b) =>
        Number(a.sortOrder || 0) -
        Number(b.sortOrder || 0)
    );

  return serialize({
    category,
    isParentCategory: false,
    subcategories: [],
    products: finalProducts,
    hierarchy,
  });
}

// ======================================
// SERIALIZE MONGOOSE DATA
// ======================================

function serialize(data) {
  return JSON.parse(JSON.stringify(data));
}