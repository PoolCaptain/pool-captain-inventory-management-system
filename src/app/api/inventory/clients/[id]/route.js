import { NextResponse } from "next/server";
import mongoose from "mongoose";

import connectInventoryDB from "@/lib/inventory/mongodb";
import Client from "@/models/inventory/Client";

import { requirePermission } from "@/lib/auth/authorization";

// Allowed fields for client updates
const allowedFields = [
  "clientCode",
  "clientType",
  "name",
  "contactPerson",
  "phone",
  "whatsapp",
  "email",
  "website",
  "taxNumber",
  "billingAddress",
  "city",
  "country",
  "notes",
  "status",
];

// GET: Fetch single client
export async function GET(request, { params }) {
  try {
    const auth = await requirePermission("clients", "view");

    if (!auth.authorized) {
      return auth.response;
    }

    await connectInventoryDB();

    const { id } = await params;

    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid client ID." },
        { status: 400 }
      );
    }

    const client = await Client.findById(id).lean();

    if (!client) {
      return NextResponse.json(
        { success: false, message: "Client not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      client,
    });
  } catch (error) {
    console.error("CLIENT GET ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to fetch client.",
        error: error.message,
      },
      { status: 500 }
    );
  }
}

// PUT: Update client
export async function PUT(request, { params }) {
  try {
    const auth = await requirePermission("clients", "edit");

    if (!auth.authorized) {
      return auth.response;
    }

    await connectInventoryDB();

    const { id } = await params;

    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid client ID." },
        { status: 400 }
      );
    }

    const body = await request.json();

    const updateData = {};

    allowedFields.forEach((field) => {
      if (body[field] !== undefined) {
        updateData[field] = body[field];
      }
    });

    if (
      updateData.name !== undefined &&
      !String(updateData.name).trim()
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Client or company name is required.",
        },
        { status: 400 }
      );
    }

    if (updateData.name !== undefined) {
      updateData.name = String(updateData.name).trim();
    }

    if (updateData.clientCode !== undefined) {
      updateData.clientCode = String(updateData.clientCode)
        .trim()
        .toUpperCase();
    }

    if (updateData.email !== undefined) {
      updateData.email = String(updateData.email)
        .trim()
        .toLowerCase();
    }

    const existingClient = await Client.findById(id);

    if (!existingClient) {
      return NextResponse.json(
        { success: false, message: "Client not found." },
        { status: 404 }
      );
    }

    if (updateData.clientCode || updateData.email) {
      const duplicateConditions = [];

      if (updateData.clientCode) {
        duplicateConditions.push({
          clientCode: updateData.clientCode,
        });
      }

      if (updateData.email) {
        duplicateConditions.push({
          email: updateData.email,
        });
      }

      const duplicate = await Client.findOne({
        _id: { $ne: id },
        $or: duplicateConditions,
      });

      if (duplicate) {
        return NextResponse.json(
          {
            success: false,
            message: "Another client already uses this code or email.",
          },
          { status: 409 }
        );
      }
    }

    const client = await Client.findByIdAndUpdate(
      id,
      { $set: updateData },
      {
        new: true,
        runValidators: true,
      }
    );

    return NextResponse.json({
      success: true,
      message: "Client updated successfully.",
      client,
    });
  } catch (error) {
    console.error("CLIENT UPDATE ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to update client.",
        error: error.message,
      },
      { status: 500 }
    );
  }
}

// DELETE: Delete client
export async function DELETE(request, { params }) {
  try {
    const auth = await requirePermission("clients", "delete");

    if (!auth.authorized) {
      return auth.response;
    }

    await connectInventoryDB();

    const { id } = await params;

    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid client ID." },
        { status: 400 }
      );
    }

    const client = await Client.findByIdAndDelete(id);

    if (!client) {
      return NextResponse.json(
        { success: false, message: "Client not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Client deleted successfully.",
    });
  } catch (error) {
    console.error("CLIENT DELETE ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to delete client.",
        error: error.message,
      },
      { status: 500 }
    );
  }
}