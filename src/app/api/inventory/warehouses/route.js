import { NextResponse } from "next/server";

import connectInventoryDB from "@/lib/inventory/mongodb";
import Warehouse from "@/models/inventory/Warehouse";

export async function GET() {
  try {
    await connectInventoryDB();

    const warehouses = await Warehouse.find({})
      .sort({ isDefault: -1, name: 1 })
      .lean();

    return NextResponse.json({
      success: true,
      count: warehouses.length,
      warehouses,
    });
  } catch (error) {
    console.error("WAREHOUSE GET ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to load warehouses.",
        error: error.message,
      },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    await connectInventoryDB();

    const body = await request.json();

    const name = body.name?.trim();
    const code = body.code?.trim().toUpperCase();

    if (!name || !code) {
      return NextResponse.json(
        {
          success: false,
          message: "Warehouse name and code are required.",
        },
        { status: 400 }
      );
    }

    const existing = await Warehouse.findOne({ code });

    if (existing) {
      return NextResponse.json(
        {
          success: false,
          message: "This warehouse code already exists.",
        },
        { status: 409 }
      );
    }

    const isDefault = Boolean(body.isDefault);

    if (isDefault) {
      await Warehouse.updateMany({}, { $set: { isDefault: false } });
    }

    const warehouse = await Warehouse.create({
      name,
      code,
      address: body.address || "",
      city: body.city || "Karachi",
      description: body.description || "",
      isDefault,
      status: body.status || "active",
    });

    return NextResponse.json(
      {
        success: true,
        message: "Warehouse created successfully.",
        warehouse,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("WAREHOUSE POST ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to create warehouse.",
        error: error.message,
      },
      { status: 500 }
    );
  }
}

export async function PUT(request) {
  try {
    await connectInventoryDB();

    const body = await request.json();

    if (!body.id) {
      return NextResponse.json(
        {
          success: false,
          message: "Warehouse ID is required.",
        },
        { status: 400 }
      );
    }

    const warehouse = await Warehouse.findById(body.id);

    if (!warehouse) {
      return NextResponse.json(
        {
          success: false,
          message: "Warehouse not found.",
        },
        { status: 404 }
      );
    }

    const code = body.code?.trim().toUpperCase();

    if (code) {
      const duplicate = await Warehouse.findOne({
        code,
        _id: { $ne: warehouse._id },
      });

      if (duplicate) {
        return NextResponse.json(
          {
            success: false,
            message: "This warehouse code already exists.",
          },
          { status: 409 }
        );
      }
    }

    if (body.isDefault === true) {
      await Warehouse.updateMany(
        { _id: { $ne: warehouse._id } },
        { $set: { isDefault: false } }
      );
    }

    if (body.name !== undefined) {
      warehouse.name = body.name.trim();
    }

    if (code) {
      warehouse.code = code;
    }

    if (body.address !== undefined) {
      warehouse.address = body.address;
    }

    if (body.city !== undefined) {
      warehouse.city = body.city;
    }

    if (body.description !== undefined) {
      warehouse.description = body.description;
    }

    if (body.isDefault !== undefined) {
      warehouse.isDefault = Boolean(body.isDefault);
    }

    if (body.status !== undefined) {
      warehouse.status = body.status.toLowerCase();
    }

    await warehouse.save();

    return NextResponse.json({
      success: true,
      message: "Warehouse updated successfully.",
      warehouse,
    });
  } catch (error) {
    console.error("WAREHOUSE PUT ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to update warehouse.",
        error: error.message,
      },
      { status: 500 }
    );
  }
}