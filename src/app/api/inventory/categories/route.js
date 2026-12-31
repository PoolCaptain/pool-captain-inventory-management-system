import { NextResponse } from "next/server";
import mongoose from "mongoose";

import connectInventoryDB from "@/lib/inventory/mongodb";
import Category from "@/models/inventory/Category";
import { requirePermission } from "@/lib/auth/authorization";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function createSlug(text) {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function prepareHierarchy(hierarchy = []) {
  return hierarchy.map((item, index) => ({
    key:
      item.displayType === "ATTRIBUTE"
        ? item.key
        : item.displayType.toLowerCase(),

    label: item.label.trim(),

    displayType: item.displayType,

    sortOrder: index,
  }));
}

async function validateParentCategory(
  parentCategoryId,
  currentCategoryId = null
) {
  if (!parentCategoryId) {
    return {
      valid: true,
      parentCategory: null,
    };
  }

  if (!mongoose.Types.ObjectId.isValid(parentCategoryId)) {
    return {
      valid: false,
      message: "Invalid parent category ID.",
    };
  }

  if (
    currentCategoryId &&
    String(parentCategoryId) === String(currentCategoryId)
  ) {
    return {
      valid: false,
      message: "A category cannot be its own parent.",
    };
  }

  const parentCategory = await Category.findById(
    parentCategoryId
  );

  if (!parentCategory) {
    return {
      valid: false,
      message: "Parent category not found.",
    };
  }

  if (parentCategory.parentCategory) {
    return {
      valid: false,
      message: "A subcategory cannot have another subcategory.",
    };
  }

  if (currentCategoryId) {
    const hasChildren = await Category.exists({
      parentCategory: currentCategoryId,
    });

    if (hasChildren) {
      return {
        valid: false,
        message:
          "This category already has subcategories and cannot become a subcategory.",
      };
    }
  }

  return {
    valid: true,
    parentCategory: parentCategory._id,
  };
}

// ======================================
// GET: FETCH CATEGORIES
// ======================================

export async function GET(request) {
  try {
    const auth = await requirePermission(
      "categories",
      "view"
    );

    if (!auth.authorized) {
      return auth.response;
    }

    await connectInventoryDB();

    const { searchParams } = new URL(request.url);

    const browseMode =
      searchParams.get("view") === "browse";

    let query = Category.find();

    // Lightweight response for product browsing.
    // The normal category management response remains unchanged.

    if (browseMode) {
      query = query
        .select(
          "_id name slug parentCategory hierarchy sortOrder status"
        )
        .lean();
    } else {
      query = query.lean();
    }

    const categories = await query.sort({
      sortOrder: 1,
      name: 1,
    });

    return NextResponse.json({
      success: true,
      count: categories.length,
      categories,
    });
  } catch (error) {
    console.error("Category GET Error:", error);

    return NextResponse.json(
      {
        success: false,
        message: error.message,
      },
      { status: 500 }
    );
  }
}

// ======================================
// POST: CREATE CATEGORY OR SUBCATEGORY
// ======================================

export async function POST(request) {
  try {
    const auth = await requirePermission(
      "categories",
      "create"
    );

    if (!auth.authorized) {
      return auth.response;
    }

    await connectInventoryDB();

    const body = await request.json();

    if (!body.name?.trim()) {
      return NextResponse.json(
        {
          success: false,
          message: "Category name is required.",
        },
        { status: 400 }
      );
    }

    const slug = createSlug(body.name);

    const existingCategory = await Category.findOne({
      slug,
    });

    if (existingCategory) {
      return NextResponse.json(
        {
          success: false,
          message: "A category with this name already exists.",
        },
        { status: 409 }
      );
    }

    const parentValidation = await validateParentCategory(
      body.parentCategory || null
    );

    if (!parentValidation.valid) {
      return NextResponse.json(
        {
          success: false,
          message: parentValidation.message,
        },
        { status: 400 }
      );
    }

    const hierarchy = prepareHierarchy(
      body.hierarchy || []
    );

    if (
      hierarchy.some(
        (item) => !item.label || !item.key
      )
    ) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Every hierarchy level must have a valid label and key.",
        },
        { status: 400 }
      );
    }

    const category = await Category.create({
      name: body.name.trim(),
      slug,
      parentCategory: parentValidation.parentCategory,
      description: body.description || "",
      image: body.image || {},
      hierarchy,
      sortOrder: Number(body.sortOrder) || 0,
      status: body.status || "ACTIVE",
    });

    return NextResponse.json(
      {
        success: true,
        message: "Category created successfully.",
        category,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Category POST Error:", error);

    return NextResponse.json(
      {
        success: false,
        message:
          error.code === 11000
            ? "A category with this name already exists."
            : error.message,
      },
      { status: error.code === 11000 ? 409 : 500 }
    );
  }
}

// ======================================
// PUT: UPDATE EXISTING CATEGORY
// ======================================

export async function PUT(request) {
  try {
    const auth = await requirePermission(
      "categories",
      "edit"
    );

    if (!auth.authorized) {
      return auth.response;
    }

    await connectInventoryDB();

    const body = await request.json();

    if (!body._id) {
      return NextResponse.json(
        {
          success: false,
          message: "Category ID is required.",
        },
        { status: 400 }
      );
    }

    if (!mongoose.Types.ObjectId.isValid(body._id)) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid category ID.",
        },
        { status: 400 }
      );
    }

    if (!body.name?.trim()) {
      return NextResponse.json(
        {
          success: false,
          message: "Category name is required.",
        },
        { status: 400 }
      );
    }

    const currentCategory = await Category.findById(
      body._id
    );

    if (!currentCategory) {
      return NextResponse.json(
        {
          success: false,
          message: "Category not found.",
        },
        { status: 404 }
      );
    }

    const slug = createSlug(body.name);

    const existingCategory = await Category.findOne({
      slug,
      _id: { $ne: body._id },
    });

    if (existingCategory) {
      return NextResponse.json(
        {
          success: false,
          message: "Another category already uses this name.",
        },
        { status: 409 }
      );
    }

    const parentValidation = await validateParentCategory(
      body.parentCategory || null,
      body._id
    );

    if (!parentValidation.valid) {
      return NextResponse.json(
        {
          success: false,
          message: parentValidation.message,
        },
        { status: 400 }
      );
    }

    const hierarchy = prepareHierarchy(
      body.hierarchy || []
    );

    if (
      hierarchy.some(
        (item) => !item.label || !item.key
      )
    ) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Every hierarchy level must have a valid label and key.",
        },
        { status: 400 }
      );
    }

    const category = await Category.findByIdAndUpdate(
      body._id,
      {
        $set: {
          name: body.name.trim(),
          slug,
          parentCategory: parentValidation.parentCategory,
          description: body.description || "",
          hierarchy,
          sortOrder: Number(body.sortOrder) || 0,
          status: body.status || "ACTIVE",
        },
      },
      {
        new: true,
        runValidators: true,
      }
    );

    return NextResponse.json({
      success: true,
      message: "Category updated successfully.",
      category,
    });
  } catch (error) {
    console.error("Category PUT Error:", error);

    return NextResponse.json(
      {
        success: false,
        message:
          error.code === 11000
            ? "A category with this name already exists."
            : error.message,
      },
      { status: error.code === 11000 ? 409 : 500 }
    );
  }
}