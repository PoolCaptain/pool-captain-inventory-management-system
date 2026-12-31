import { NextResponse } from "next/server";

import connectDB from "@/lib/inventory/mongodb";

import User from "@/models/User";
import Role from "@/models/inventory/Role";

import { verifyPassword } from "@/lib/auth/auth";
import { createSession } from "@/lib/auth/session";

const MAX_FAILED_ATTEMPTS = 5;
const LOCK_DURATION_MINUTES = 15;

export async function POST(request) {
  try {
    await connectDB();

    const body = await request.json();

    const email = body.email?.trim().toLowerCase();
    const password = body.password;

    if (!email || !password || typeof password !== "string") {
      return NextResponse.json(
        {
          success: false,
          message: "Email and password are required.",
        },
        { status: 400 }
      );
    }

    const user = await User.findOne({ email })
      .select("+passwordHash")
      .populate({
        path: "role",
        model: Role,
      });

    if (!user) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid email or password.",
        },
        { status: 401 }
      );
    }

    if (user.status !== "ACTIVE") {
      return NextResponse.json(
        {
          success: false,
          message: "Your account is inactive or locked. Contact an administrator.",
        },
        { status: 403 }
      );
    }

    if (user.lockUntil && user.lockUntil > new Date()) {
      return NextResponse.json(
        {
          success: false,
          message: "Too many failed attempts. Please try again later.",
        },
        { status: 429 }
      );
    }

    const passwordMatches = await verifyPassword(
      password,
      user.passwordHash
    );

    if (!passwordMatches) {
      const failedAttempts = (user.failedLoginAttempts || 0) + 1;

      const update = {
        failedLoginAttempts: failedAttempts,
      };

      if (failedAttempts >= MAX_FAILED_ATTEMPTS) {
        update.failedLoginAttempts = 0;
        update.lockUntil = new Date(
          Date.now() + LOCK_DURATION_MINUTES * 60 * 1000
        );
      }

      await User.updateOne(
        { _id: user._id },
        { $set: update }
      );

      return NextResponse.json(
        {
          success: false,
          message:
            failedAttempts >= MAX_FAILED_ATTEMPTS
              ? "Too many failed attempts. Your account is temporarily locked."
              : "Invalid email or password.",
        },
        { status: 401 }
      );
    }

    await User.updateOne(
      { _id: user._id },
      {
        $set: {
          failedLoginAttempts: 0,
          lockUntil: null,
          lastLoginAt: new Date(),
        },
      }
    );

    await createSession(user, request);

    const mustChangePassword = user.mustChangePassword === true;

    return NextResponse.json(
      {
        success: true,
        message: mustChangePassword
          ? "You must change your password before continuing."
          : "Login successful.",
        mustChangePassword,
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role?.name || "",
          isSuperAdmin: user.isSuperAdmin,
          mustChangePassword,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Login API error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to process login. Please try again.",
      },
      { status: 500 }
    );
  }
}