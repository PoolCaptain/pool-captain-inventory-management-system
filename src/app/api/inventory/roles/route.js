import { NextResponse } from "next/server";

import connectInventoryDB from "@/lib/inventory/mongodb";
import Role from "@/models/inventory/Role";

import { requireSuperAdmin } from "@/lib/auth/authorization";

const allowedActions = [
  "view",
  "create",
  "edit",
  "delete",
  "approve",
  "export",
  "reverse",
  "manage",
];

export async function GET() {
  try {
    const auth = await requireSuperAdmin();

    if (!auth.authorized) {
      return auth.response;
    }

    await connectInventoryDB();

    const roles = await Role.find({})
      .populate("createdBy", "name email")
      .sort({ isSystem: -1, name: 1 })
      .lean();

    return NextResponse.json({
      success: true,
      roles,
    });
  } catch (error) {
    console.error("Roles GET Error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to load roles.",
      },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const auth = await requireSuperAdmin();

    if (!auth.authorized) {
      return auth.response;
    }

    await connectInventoryDB();

    const body = await request.json();

    const { name, description, permissions } = body;

    if (!name?.trim()) {
      return NextResponse.json(
        {
          success: false,
          message: "Role name is required.",
        },
        { status: 400 }
      );
    }

    if (!Array.isArray(permissions) || permissions.length === 0) {
      return NextResponse.json(
        {
          success: false,
          message: "At least one permission is required.",
        },
        { status: 400 }
      );
    }

    const normalizedName = name.trim();

    const slug = normalizedName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

    if (!slug) {
      return NextResponse.json(
        {
          success: false,
          message: "Please provide a valid role name.",
        },
        { status: 400 }
      );
    }

    const existingRole = await Role.findOne({ slug });

    if (existingRole) {
      return NextResponse.json(
        {
          success: false,
          message: "A role with this name already exists.",
        },
        { status: 409 }
      );
    }

    const cleanedPermissions = [];

    for (const permission of permissions) {
      const resource = String(permission.resource || "").trim();

      if (!resource || resource === "*") {
        return NextResponse.json(
          {
            success: false,
            message:
              "A valid specific resource is required for each permission.",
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

      const invalidActions = actions.filter(
        (action) => !allowedActions.includes(action)
      );

      if (invalidActions.length > 0) {
        return NextResponse.json(
          {
            success: false,
            message: `Invalid permission action for ${resource}.`,
          },
          { status: 400 }
        );
      }

      if (actions.includes("manage") && actions.length > 1) {
        return NextResponse.json(
          {
            success: false,
            message: `Use manage by itself for ${resource}, or select individual actions.`,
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

    const role = await Role.create({
      name: normalizedName,
      slug,
      description: description?.trim() || "",
      permissions: cleanedPermissions,
      isSystem: false,
      isDefault: false,
      status: "ACTIVE",
      createdBy: auth.user._id,
    });

    return NextResponse.json(
      {
        success: true,
        message: "Role created successfully.",
        role,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Roles POST Error:", error);

    return NextResponse.json(
      {
        success: false,
        message: error.message || "Unable to create role.",
      },
      { status: 500 }
    );
  }
}