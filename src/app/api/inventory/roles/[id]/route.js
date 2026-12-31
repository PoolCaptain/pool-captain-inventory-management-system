import mongoose from "mongoose";
import { NextResponse } from "next/server";

import connectInventoryDB from "@/lib/inventory/mongodb";

import Role from "@/models/inventory/Role";

import { requireSuperAdmin } from "@/lib/auth/authorization";

const ALLOWED_RESOURCES = [
  "dashboard",
  "products",
  "categories",
  "brands",
  "series",
  "warehouses",
  "stock",
  "transactions",
  "vendors",
  "clients",
  "projects",
  "reports",
];

const ALLOWED_ACTIONS = [
  "view",
  "create",
  "edit",
  "delete",
  "approve",
  "export",
  "reverse",
  "manage",
];

export async function PUT(request, { params }) {
  try {
    const auth = await requireSuperAdmin();

    if (!auth.authorized) {
      return auth.response;
    }

    await connectInventoryDB();

    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid role ID." },
        { status: 400 }
      );
    }

    const role = await Role.findById(id);

    if (!role) {
      return NextResponse.json(
        { success: false, message: "Role not found." },
        { status: 404 }
      );
    }

    if (role.isSystem) {
      return NextResponse.json(
        {
          success: false,
          message: "System roles cannot be modified.",
        },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { name, description, permissions, status } = body;

    if (name !== undefined) {
      if (!name.trim()) {
        return NextResponse.json(
          { success: false, message: "Role name is required." },
          { status: 400 }
        );
      }

      const normalizedName = name.trim();

      const slug = normalizedName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");

      const duplicate = await Role.findOne({
        _id: { $ne: role._id },
        slug,
      });

      if (duplicate) {
        return NextResponse.json(
          {
            success: false,
            message: "Another role already uses this name.",
          },
          { status: 409 }
        );
      }

      role.name = normalizedName;
      role.slug = slug;
    }

    if (description !== undefined) {
      role.description = description.trim();
    }

    if (permissions !== undefined) {
      if (!Array.isArray(permissions) || permissions.length === 0) {
        return NextResponse.json(
          {
            success: false,
            message: "At least one permission is required.",
          },
          { status: 400 }
        );
      }

      const cleanedPermissions = [];

      for (const permission of permissions) {
        const resource = String(permission.resource || "").trim();

        if (!ALLOWED_RESOURCES.includes(resource)) {
          return NextResponse.json(
            {
              success: false,
              message: `Invalid permission resource: ${resource}`,
            },
            { status: 400 }
          );
        }

        if (
          !Array.isArray(permission.actions) ||
          permission.actions.length === 0
        ) {
          return NextResponse.json(
            {
              success: false,
              message: `Select at least one action for ${resource}.`,
            },
            { status: 400 }
          );
        }

        const actions = [...new Set(permission.actions)];

        if (actions.some((action) => !ALLOWED_ACTIONS.includes(action))) {
          return NextResponse.json(
            {
              success: false,
              message: `Invalid action selected for ${resource}.`,
            },
            { status: 400 }
          );
        }

        cleanedPermissions.push({
          resource,
          actions,
        });
      }

      const uniqueResources = new Set(
        cleanedPermissions.map((permission) => permission.resource)
      );

      if (uniqueResources.size !== cleanedPermissions.length) {
        return NextResponse.json(
          {
            success: false,
            message: "Each resource can only appear once in a role.",
          },
          { status: 400 }
        );
      }

      role.permissions = cleanedPermissions;
    }

    if (status !== undefined) {
      if (!["ACTIVE", "INACTIVE"].includes(status)) {
        return NextResponse.json(
          { success: false, message: "Invalid role status." },
          { status: 400 }
        );
      }

      role.status = status;
    }

    await role.save();

    return NextResponse.json({
      success: true,
      message: "Role updated successfully.",
      role,
    });
  } catch (error) {
    console.error("Role PUT Error:", error);

    return NextResponse.json(
      {
        success: false,
        message: error.message || "Unable to update role.",
      },
      { status: 500 }
    );
  }
}