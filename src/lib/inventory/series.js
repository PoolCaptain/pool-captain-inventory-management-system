import "server-only";

import connectInventoryDB from "@/lib/inventory/mongodb";

import Series from "@/models/inventory/Series";
import Category from "@/models/inventory/Category";
import Brand from "@/models/inventory/Brand";

export default async function getSeriesPageData() {
  await connectInventoryDB();

  const [series, categories, brands] = await Promise.all([
    Series.find({})
      .populate("category", "name slug")
      .populate("brand", "name slug")
      .sort({ name: 1 })
      .lean(),

    Category.find({})
      .sort({ name: 1 })
      .lean(),

    Brand.find({})
      .sort({ name: 1 })
      .lean(),
  ]);

  return JSON.parse(
    JSON.stringify({
      series,
      categories,
      brands,
    })
  );
}