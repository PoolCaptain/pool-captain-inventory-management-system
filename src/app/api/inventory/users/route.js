import { NextResponse } from "next/server";

import connectInventoryDB from "@/lib/inventory/mongodb";

import User from "@/models/User";
import Role from "@/models/inventory/Role";

import {
  hashPassword,
  validatePassword,
} from "@/lib/auth/auth";

import { requireSuperAdmin } from "@/lib/auth/authorization";

export async function GET() {
  try {
    const auth = await requireSuperAdmin();

    if (!auth.authorized) {
      return auth.response;
    }

    await connectInventoryDB();

    const users = await User.find({})
      .select("-passwordHash -failedLoginAttempts")
      .populate("role", "name slug permissions")
      .populate("createdBy", "name email")
      .sort({ createdAt: -1 })
      .lean();

    const now = new Date();

    const safeUsers = users.map((user) => ({
      ...user,
      isTemporarilyLocked:
        Boolean(user.lockUntil) &&
        new Date(user.lockUntil) > now,
    }));

    return NextResponse.json({
      success: true,
      users: safeUsers,
    });
  } catch (error) {
    console.error("Users GET Error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to load users.",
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

    const {
      name,
      email,
      password,
      phone,
      role,
    } = body;

    if (
      !name?.trim() ||
      !email?.trim() ||
      !password ||
      !role
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Name, email, password and role are required.",
        },
        { status: 400 }
      );
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {
      return NextResponse.json(
        {
          success: false,
          message: "A user with this email already exists.",
        },
        { status: 409 }
      );
    }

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

    const passwordHash = await hashPassword(password);

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
      phone: phone?.trim() || "",
      role: selectedRole._id,
      isSuperAdmin: false,
      status: "ACTIVE",

      // Require employees to change their initial password.
      mustChangePassword: true,

      createdBy: auth.user._id,
    });

    const createdUser = await User.findById(user._id)
      .select("-passwordHash -failedLoginAttempts")
      .populate("role", "name slug permissions")
      .lean();

    return NextResponse.json(
      {
        success: true,
        message: "User created successfully. They must change their password at first login.",
        user: createdUser,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Users POST Error:", error);

    return NextResponse.json(
      {
        success: false,
        message: error.message || "Unable to create user.",
      },
      { status: 500 }
    );
  }
}