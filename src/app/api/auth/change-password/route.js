
import { NextResponse } from "next/server";

import connectDB from "@/lib/inventory/mongodb";

import User from "@/models/User";
import Session from "@/models/Session";

import {
  verifyPassword,
  hashPassword,
  validatePassword,
} from "@/lib/auth/auth";

import {
  getCurrentUser,
  destroySession,
} from "@/lib/auth/session";

export async function POST(request) {
  try {
    await connectDB();

    // Verify the currently logged-in user.
    const currentUser = await getCurrentUser();

    if (!currentUser) {
      return NextResponse.json(
        {
          success: false,
          message: "Your session has expired. Please log in again.",
        },
        { status: 401 }
      );
    }

    const body = await request.json();

    const { currentPassword, newPassword, confirmPassword } = body;

    if (!currentPassword || !newPassword || !confirmPassword) {
      return NextResponse.json(
        {
          success: false,
          message: "All password fields are required.",
        },
        { status: 400 }
      );
    }

    if (newPassword !== confirmPassword) {
      return NextResponse.json(
        {
          success: false,
          message: "New password and confirmation do not match.",
        },
        { status: 400 }
      );
    }

    const validation = validatePassword(newPassword);

    if (!validation.valid) {
      return NextResponse.json(
        {
          success: false,
          message: validation.message,
        },
        { status: 400 }
      );
    }

    const user = await User.findById(currentUser._id).select(
      "+passwordHash"
    );

    if (!user || user.status !== "ACTIVE") {
      return NextResponse.json(
        {
          success: false,
          message: "Your account is unavailable.",
        },
        { status: 403 }
      );
    }

    // Verify the existing password.
    const passwordMatches = await verifyPassword(
      currentPassword,
      user.passwordHash
    );

    if (!passwordMatches) {
      return NextResponse.json(
        {
          success: false,
          message: "Your current password is incorrect.",
        },
        { status: 400 }
      );
    }

    if (currentPassword === newPassword) {
      return NextResponse.json(
        {
          success: false,
          message: "Your new password must be different from your current password.",
        },
        { status: 400 }
      );
    }

    // Hash and save the new password.
    user.passwordHash = await hashPassword(newPassword);
    user.passwordChangedAt = new Date();
    user.mustChangePassword = false;
    user.failedLoginAttempts = 0;
    user.lockUntil = null;

    await user.save();

    // Revoke every existing session for security.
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

    // Clear the current browser's session cookie too.
    await destroySession();

    return NextResponse.json({
      success: true,
      message: "Password changed successfully. Please log in again with your new password.",
    });
  } catch (error) {
    console.error("Change Password API Error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to change your password.",
      },
      { status: 500 }
    );
  }
}
