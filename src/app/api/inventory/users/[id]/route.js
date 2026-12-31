
import mongoose from "mongoose";
import { NextResponse } from "next/server";

import connectInventoryDB from "@/lib/inventory/mongodb";

import User from "@/models/User";
import Role from "@/models/inventory/Role";
import Session from "@/models/Session";

import { requireSuperAdmin } from "@/lib/auth/authorization";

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
        { success: false, message: "Invalid user ID." },
        { status: 400 }
      );
    }

    const user = await User.findById(id);

    if (!user) {
      return NextResponse.json(
        { success: false, message: "User not found." },
        { status: 404 }
      );
    }

    const body = await request.json();

    // Super Admin accounts cannot be modified here.
    if (user.isSuperAdmin) {
      return NextResponse.json(
        {
          success: false,
          message: "Super Admin accounts cannot be modified here.",
        },
        { status: 403 }
      );
    }

    // Explicit account unlock operation.
    if (body.action === "UNLOCK") {
      user.status = "ACTIVE";
      user.failedLoginAttempts = 0;
      user.lockUntil = null;

      await user.save();

      return NextResponse.json({
        success: true,
        message: "User account unlocked successfully.",
      });
    }

    const { name, email, phone, role, status } = body;

    if (name !== undefined) {
      if (typeof name !== "string" || !name.trim()) {
        return NextResponse.json(
          { success: false, message: "Name cannot be empty." },
          { status: 400 }
        );
      }

      user.name = name.trim();
    }

    if (email !== undefined) {
      if (typeof email !== "string" || !email.trim()) {
        return NextResponse.json(
          { success: false, message: "Email cannot be empty." },
          { status: 400 }
        );
      }

      const normalizedEmail = email.trim().toLowerCase();

      const existingUser = await User.findOne({
        email: normalizedEmail,
        _id: { $ne: user._id },
      });

      if (existingUser) {
        return NextResponse.json(
          {
            success: false,
            message: "This email address is already in use.",
          },
          { status: 409 }
        );
      }

      user.email = normalizedEmail;
    }

    if (phone !== undefined) {
      if (typeof phone !== "string") {
        return NextResponse.json(
          { success: false, message: "Invalid phone number." },
          { status: 400 }
        );
      }

      user.phone = phone.trim();
    }

    if (role !== undefined) {
      if (!mongoose.Types.ObjectId.isValid(role)) {
        return NextResponse.json(
          { success: false, message: "Invalid role selected." },
          { status: 400 }
        );
      }

      const selectedRole = await Role.findOne({
        _id: role,
        status: "ACTIVE",
      });

      if (!selectedRole) {
        return NextResponse.json(
          {
            success: false,
            message: "Selected role does not exist or is inactive.",
          },
          { status: 400 }
        );
      }

      user.role = selectedRole._id;
    }

    if (status !== undefined) {
      if (!["ACTIVE", "INACTIVE", "LOCKED"].includes(status)) {
        return NextResponse.json(
          { success: false, message: "Invalid account status." },
          { status: 400 }
        );
      }

      user.status = status;

      if (status === "ACTIVE") {
        user.failedLoginAttempts = 0;
        user.lockUntil = null;
      }
    }

    await user.save();

    // Revoke existing sessions when account is not active.
    if (user.status !== "ACTIVE") {
      await Session.updateMany(
        {
          user: user._id,
          revokedAt: null,
        },
        {
          $set: { revokedAt: new Date() },
        }
      );
    }

    const updatedUser = await User.findById(user._id)
      .select("-passwordHash -failedLoginAttempts -lockUntil")
      .populate("role", "name slug permissions")
      .lean();

    return NextResponse.json({
      success: true,
      message: "User updated successfully.",
      user: updatedUser,
    });
  } catch (error) {
    console.error("User PUT Error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to update user.",
      },
      { status: 500 }
    );
  }
}
