
import mongoose from "mongoose";
import { NextResponse } from "next/server";

import connectInventoryDB from "@/lib/inventory/mongodb";

import User from "@/models/User";
import Session from "@/models/Session";

import {
  hashPassword,
  validatePassword,
} from "@/lib/auth/auth";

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
        {
          success: false,
          message: "Invalid user ID.",
        },
        { status: 400 }
      );
    }

    const user = await User.findById(id);

    if (!user) {
      return NextResponse.json(
        {
          success: false,
          message: "User not found.",
        },
        { status: 404 }
      );
    }

    // Super Admin accounts cannot be reset through User Management.
    if (user.isSuperAdmin) {
      return NextResponse.json(
        {
          success: false,
          message: "Super Admin passwords cannot be reset here.",
        },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { password } = body;

    const validation = validatePassword(password);

    if (!validation.valid) {
      return NextResponse.json(
        {
          success: false,
          message: validation.message,
        },
        { status: 400 }
      );
    }

    const passwordHash = await hashPassword(password);

    user.passwordHash = passwordHash;
    user.passwordChangedAt = new Date();
    user.mustChangePassword = true;

    // Clear previous login failures and temporary locks.
    user.failedLoginAttempts = 0;
    user.lockUntil = null;

    await user.save();

    // Revoke all existing sessions for this user.
    await Session.updateMany(
      {
        user: user._id,
        revokedAt: null,
      },
      {
        $set: {
          revokedAt: new Date(),
        },
      }
    );

    return NextResponse.json({
      success: true,
      message:
        "Password reset successfully. The user must change this password at the next login.",
    });
  } catch (error) {
    console.error("Admin Password Reset Error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to reset user password.",
      },
      { status: 500 }
    );
  }
}
