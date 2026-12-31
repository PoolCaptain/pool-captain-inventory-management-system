import { NextResponse } from "next/server";

import connectInventoryDB from "@/lib/inventory/mongodb";
import Brand from "@/models/inventory/Brand";
import { requirePermission } from "@/lib/auth/authorization";

function createSlug(text) {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

// GET: Fetch brands
export async function GET() {
  try {
    const auth = await requirePermission("brands", "view");

    if (!auth.authorized) {
      return auth.response;
    }

    await connectInventoryDB();

    const brands = await Brand.find()
      .sort({ name: 1 })
      .lean();

    return NextResponse.json({
      success: true,
      count: brands.length,
      brands,
    });
  } catch (error) {
    console.error("Brand GET Error:", error);

    return NextResponse.json(
      { success: false, message: error.message },
      { status: 500 }
    );
  }
}

// POST: Create brand
export async function POST(request) {
  try {
    const auth = await requirePermission("brands", "create");

    if (!auth.authorized) {
      return auth.response;
    }

    await connectInventoryDB();

    const body = await request.json();

    if (!body.name?.trim()) {
      return NextResponse.json(
        { success: false, message: "Brand name is required." },
        { status: 400 }
      );
    }

    const brand = await Brand.create({
      name: body.name.trim(),
      slug: createSlug(body.name),
      image: body.image || {},
      description: body.description || "",
      status: body.status || "ACTIVE",
    });

    return NextResponse.json(
      {
        success: true,
        message: "Brand created successfully.",
        brand,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Brand POST Error:", error);

    return NextResponse.json(
      {
        success: false,
        message:
          error.code === 11000
            ? "This brand already exists."
            : error.message,
      },
      { status: error.code === 11000 ? 409 : 500 }
    );
  }
}