import { NextResponse } from "next/server";

import connectInventoryDB from "@/lib/inventory/mongodb";
import Settings from "@/models/inventory/Settings";
import Warehouse from "@/models/inventory/Warehouse";
import { requireSuperAdmin } from "@/lib/auth/authorization";

// GET: Retrieve settings (Super Admin only)
export async function GET() {
  try {
    const auth = await requireSuperAdmin();

    if (!auth.authorized) {
      return auth.response;
    }

    await connectInventoryDB();

    // Register Warehouse model for populate.
    void Warehouse;

    let settings = await Settings.findOne({
      key: "POOL_CAPTAIN_SETTINGS",
    }).populate("inventory.defaultWarehouse", "name code");

    if (!settings) {
      settings = await Settings.create({
        key: "POOL_CAPTAIN_SETTINGS",
        updatedBy: auth.user._id,
      });

      settings = await Settings.findById(settings._id).populate(
        "inventory.defaultWarehouse",
        "name code"
      );
    }

    return NextResponse.json({
      success: true,
      settings,
    });
  } catch (error) {
    console.error("Settings GET Error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to load settings.",
        error: error.message,
      },
      { status: 500 }
    );
  }
}

// PUT: Update settings (Super Admin only)
export async function PUT(request) {
  try {
    const auth = await requireSuperAdmin();

    if (!auth.authorized) {
      return auth.response;
    }

    await connectInventoryDB();

    const body = await request.json();

    const allowedSections = [
      "company",
      "inventory",
      "numbering",
      "finance",
      "security",
      "notifications",
    ];

    const updateData = {};

    for (const section of allowedSections) {
      if (Object.prototype.hasOwnProperty.call(body, section)) {
        if (
          !body[section] ||
          typeof body[section] !== "object" ||
          Array.isArray(body[section])
        ) {
          return NextResponse.json(
            {
              success: false,
              message: `Invalid ${section} settings.`,
            },
            { status: 400 }
          );
        }

        updateData[section] = body[section];
      }
    }

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json(
        {
          success: false,
          message: "No valid settings sections were provided.",
        },
        { status: 400 }
      );
    }

    updateData.updatedBy = auth.user._id;

    const settings = await Settings.findOneAndUpdate(
      {
        key: "POOL_CAPTAIN_SETTINGS",
      },
      {
        $set: updateData,
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      }
    ).populate("inventory.defaultWarehouse", "name code");

    return NextResponse.json({
      success: true,
      message: "Settings saved successfully.",
      settings,
    });
  } catch (error) {
    console.error("Settings PUT Error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to save settings.",
        error: error.message,
      },
      { status: 500 }
    );
  }
}