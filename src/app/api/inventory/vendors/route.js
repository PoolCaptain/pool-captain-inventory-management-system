import { NextResponse } from "next/server";

import connectInventoryDB from "@/lib/inventory/mongodb";
import Vendor from "@/models/inventory/Vendor";

function generateSlug(value) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

// GET: Fetch all vendors
export async function GET() {
  try {
    await connectInventoryDB();

    const vendors = await Vendor.find()
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json({
      success: true,
      count: vendors.length,
      vendors,
    });
  } catch (error) {
    console.error("VENDOR GET ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to fetch vendors.",
        error: error.message,
      },
      { status: 500 }
    );
  }
}

// POST: Create a new vendor
export async function POST(request) {
  try {
    await connectInventoryDB();

    const body = await request.json();

    const {
      name,
      companyName,
      contactPerson,
      phone,
      whatsapp,
      email,
      address,
      city,
      ntn,
      strn,
      openingBalance,
      remarks,
      status,
    } = body;

    if (!name || !name.trim()) {
      return NextResponse.json(
        {
          success: false,
          message: "Vendor name is required.",
        },
        { status: 400 }
      );
    }

    const balance = Number(openingBalance ?? 0);

    if (!Number.isFinite(balance) || balance < 0) {
      return NextResponse.json(
        {
          success: false,
          message: "Opening balance must be a valid non-negative number.",
        },
        { status: 400 }
      );
    }

    const vendor = await Vendor.create({
      name: name.trim(),
      companyName,
      contactPerson,
      phone,
      whatsapp,
      email,
      address,
      city: city || "Karachi",
      ntn,
      strn,
      openingBalance: balance,
      remarks,
      status: status || "active",
    });

    return NextResponse.json(
      {
        success: true,
        message: "Vendor created successfully.",
        vendor,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("VENDOR POST ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to create vendor.",
        error: error.message,
      },
      { status: 500 }
    );
  }
}

// PUT: Update an existing vendor
export async function PUT(request) {
  try {
    await connectInventoryDB();

    const body = await request.json();

    const { id, ...updateData } = body;

    if (!id) {
      return NextResponse.json(
        {
          success: false,
          message: "Vendor ID is required.",
        },
        { status: 400 }
      );
    }

    if (
      updateData.openingBalance !== undefined &&
      (!Number.isFinite(Number(updateData.openingBalance)) ||
        Number(updateData.openingBalance) < 0)
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Opening balance must be a valid non-negative number.",
        },
        { status: 400 }
      );
    }

    const vendor = await Vendor.findByIdAndUpdate(
      id,
      updateData,
      {
        new: true,
        runValidators: true,
      }
    );

    if (!vendor) {
      return NextResponse.json(
        {
          success: false,
          message: "Vendor not found.",
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Vendor updated successfully.",
      vendor,
    });
  } catch (error) {
    console.error("VENDOR PUT ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to update vendor.",
        error: error.message,
      },
      { status: 500 }
    );
  }
}