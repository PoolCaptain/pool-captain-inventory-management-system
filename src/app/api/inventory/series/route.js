import { NextResponse } from "next/server";

import connectInventoryDB from "@/lib/inventory/mongodb";

import Series from "@/models/inventory/Series";
import Category from "@/models/inventory/Category";
import Brand from "@/models/inventory/Brand";

import { requirePermission } from "@/lib/auth/authorization";

function createSlug(text) {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

// GET: Fetch series
export async function GET(request) {
  try {
    const auth = await requirePermission("series", "view");

    if (!auth.authorized) {
      return auth.response;
    }

    await connectInventoryDB();

    const { searchParams } = new URL(request.url);

    const filter = {};

    if (searchParams.get("category")) {
      filter.category = searchParams.get("category");
    }

    if (searchParams.get("brand")) {
      filter.brand = searchParams.get("brand");
    }

    const series = await Series.find(filter)
      .populate("category", "name slug")
      .populate("brand", "name slug")
      .sort({ name: 1 })
      .lean();

    return NextResponse.json({
      success: true,
      count: series.length,
      series,
    });
  } catch (error) {
    console.error("Series GET Error:", error);

    return NextResponse.json(
      { success: false, message: error.message },
      { status: 500 }
    );
  }
}

// POST: Create series
export async function POST(request) {
  try {
    const auth = await requirePermission("series", "create");

    if (!auth.authorized) {
      return auth.response;
    }

    await connectInventoryDB();

    const body = await request.json();

    if (!body.name?.trim() || !body.category || !body.brand) {
      return NextResponse.json(
        {
          success: false,
          message: "Series name, category and brand are required.",
        },
        { status: 400 }
      );
    }

    const [category, brand] = await Promise.all([
      Category.findById(body.category),
      Brand.findById(body.brand),
    ]);

    if (!category || !brand) {
      return NextResponse.json(
        {
          success: false,
          message: "Selected category or brand does not exist.",
        },
        { status: 400 }
      );
    }

    const series = await Series.create({
      name: body.name.trim(),
      slug: createSlug(body.name),
      category: body.category,
      brand: body.brand,
      image: body.image || {},
      description: body.description || "",
      status: body.status || "ACTIVE",
    });

    return NextResponse.json(
      {
        success: true,
        message: "Series created successfully.",
        series,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Series POST Error:", error);

    return NextResponse.json(
      {
        success: false,
        message:
          error.code === 11000
            ? "This series already exists for the selected brand and category."
            : error.message,
      },
      { status: error.code === 11000 ? 409 : 500 }
    );
  }
}