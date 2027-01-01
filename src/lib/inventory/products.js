import "server-only";

import connectInventoryDB from "@/lib/inventory/mongodb";

import Product from "@/models/inventory/Product";
import Category from "@/models/inventory/Category";
import Brand from "@/models/inventory/Brand";

export default async function getProductsPageData() {
  await connectInventoryDB();

  const [products, categories, brands] = await Promise.all([
    Product.find({})
      .populate("category", "name slug parentCategory")
      .populate("brand", "name slug")
      .populate("series", "name slug")
      .sort({ createdAt: -1 })
      .lean(),

    Category.find()
      .lean()
      .sort({
        sortOrder: 1,
        name: 1,
      }),

    Brand.find()
      .sort({ name: 1 })
      .lean(),
  ]);

  // Convert MongoDB ObjectIds and dates into serializable values
  // suitable for passing to a Next.js Client Component.
  return JSON.parse(
    JSON.stringify({
      products,
      categories,
      brands,
    })
  );
}