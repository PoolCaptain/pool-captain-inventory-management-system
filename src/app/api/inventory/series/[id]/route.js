import mongoose from "mongoose";
import { NextResponse } from "next/server";

import connectInventoryDB from "@/lib/inventory/mongodb";

import Series from "@/models/inventory/Series";
import Category from "@/models/inventory/Category";
import Brand from "@/models/inventory/Brand";

import { requirePermission } from "@/lib/auth/authorization";

// GET: Fetch one series
export async function GET(request, { params }) {
  try {
    const auth = await requirePermission("series", "view");

    if (!auth.authorized) {
      return auth.response;
    }

    await connectInventoryDB();

    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid series ID.",
        },
        { status: 400 }
      );
    }

    const series = await Series.findById(id)
      .populate("category", "name slug")
      .populate("brand", "name slug")
      .lean();

    if (!series) {
      return NextResponse.json(
        {
          success: false,
          message: "Series not found.",
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      series,
    });
  } catch (error) {
    console.error("Series GET Error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to fetch series.",
      },
      { status: 500 }
    );
  }
}

// PUT: Update series
export async function PUT(request, { params }) {
  try {
    const auth = await requirePermission("series", "edit");

    if (!auth.authorized) {
      return auth.response;
    }

    await connectInventoryDB();

    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid series ID.",
        },
        { status: 400 }
      );
    }

    const series = await Series.findById(id);

    if (!series) {
      return NextResponse.json(
        {
          success: false,
          message: "Series not found.",
        },
        { status: 404 }
      );
    }

    const body = await request.json();

    if (body.name !== undefined) {
      if (
        typeof body.name !== "string" ||
        !body.name.trim()
      ) {
        return NextResponse.json(
          {
            success: false,
            message: "Series name is required.",
          },
          { status: 400 }
        );
      }

      const name = body.name.trim();

      const slug = name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");

      series.name = name;
      series.slug = slug;
    }

    if (body.category !== undefined) {
      if (!mongoose.Types.ObjectId.isValid(body.category)) {
        return NextResponse.json(
          {
            success: false,
            message: "Invalid category ID.",
          },
          { status: 400 }
        );
      }

      const category = await Category.findById(body.category);

      if (!category) {
        return NextResponse.json(
          {
            success: false,
            message: "Selected category does not exist.",
          },
          { status: 400 }
        );
      }

      series.category = body.category;
    }

    if (body.brand !== undefined) {
      if (!mongoose.Types.ObjectId.isValid(body.brand)) {
        return NextResponse.json(
          {
            success: false,
            message: "Invalid brand ID.",
          },
          { status: 400 }
        );
      }

      const brand = await Brand.findById(body.brand);

      if (!brand) {
        return NextResponse.json(
          {
            success: false,
            message: "Selected brand does not exist.",
          },
          { status: 400 }
        );
      }

      series.brand = body.brand;
    }

    if (body.image !== undefined) {
      series.image = body.image;
    }

    if (body.description !== undefined) {
      series.description = body.description;
    }

    if (body.status !== undefined) {
      if (!["ACTIVE", "INACTIVE"].includes(body.status)) {
        return NextResponse.json(
          {
            success: false,
            message: "Invalid series status.",
          },
          { status: 400 }
        );
      }

      series.status = body.status;
    }

    await series.save();

    const updatedSeries = await Series.findById(series._id)
      .populate("category", "name slug")
      .populate("brand", "name slug")
      .lean();

    return NextResponse.json({
      success: true,
      message: "Series updated successfully.",
      series: updatedSeries,
    });
  } catch (error) {
    console.error("Series PUT Error:", error);

    return NextResponse.json(
      {
        success: false,
        message:
          error.code === 11000
            ? "This series already exists for the selected brand and category."
            : "Unable to update series.",
      },
      {
        status: error.code === 11000 ? 409 : 500,
      }
    );
  }
}

// DELETE: Deactivate series
export async function DELETE(request, { params }) {
  try {
    const auth = await requirePermission("series", "delete");

    if (!auth.authorized) {
      return auth.response;
    }

    await connectInventoryDB();

    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid series ID.",
        },
        { status: 400 }
      );
    }

    const series = await Series.findById(id);

    if (!series) {
      return NextResponse.json(
        {
          success: false,
          message: "Series not found.",
        },
        { status: 404 }
      );
    }

    if (series.status === "INACTIVE") {
      return NextResponse.json(
        {
          success: false,
          message: "This series is already inactive.",
        },
        { status: 400 }
      );
    }

    series.status = "INACTIVE";

    await series.save();

    return NextResponse.json({
      success: true,
      message: "Series deactivated successfully.",
    });
  } catch (error) {
    console.error("Series DELETE Error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to deactivate series.",
      },
      { status: 500 }
    );
  }
}