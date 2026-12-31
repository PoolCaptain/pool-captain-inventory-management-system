import { NextResponse } from "next/server";

import connectDB from "@/lib/inventory/mongodb";

import User from "@/models/User";
import Role from "@/models/inventory/Role";

import {
  hashPassword,
  validatePassword,
} from "@/lib/auth/auth";

export async function POST(request) {
  let setupLockCreated = false;

  try {
    await connectDB();

    const body = await request.json();

    const { setupKey, name, email, password, phone } = body;

    // Verify setup secret.
    if (
      !process.env.INITIAL_ADMIN_SETUP_KEY ||
      typeof setupKey !== "string" ||
      setupKey !== process.env.INITIAL_ADMIN_SETUP_KEY
    ) {
      return NextResponse.json(
        { success: false, message: "Unauthorized setup request." },
        { status: 403 }
      );
    }

    if (
      typeof name !== "string" ||
      typeof email !== "string" ||
      !password ||
      !name.trim() ||
      !email.trim()
    ) {
      return NextResponse.json(
        { success: false, message: "Name, email and password are required." },
        { status: 400 }
      );
    }

    const normalizedEmail = email.trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return NextResponse.json(
        { success: false, message: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    const passwordValidation = validatePassword(password);

    if (!passwordValidation.valid) {
      return NextResponse.json(
        { success: false, message: passwordValidation.message },
        { status: 400 }
      );
    }

    // Check whether any user already exists.
    if (await User.countDocuments()) {
      return NextResponse.json(
        {
          success: false,
          message: "Initial administrator setup has already been completed.",
        },
        { status: 403 }
      );
    }

    // Atomic setup lock: only one request can acquire this unique ID.
    const locks = User.db.collection("auth_setup_locks");

    try {
      await locks.insertOne({
        _id: "initial-super-admin",
        createdAt: new Date(),
      });

      setupLockCreated = true;
    } catch (error) {
      if (error.code === 11000) {
        return NextResponse.json(
          {
            success: false,
            message: "Setup is already in progress or has been completed.",
          },
          { status: 403 }
        );
      }

      throw error;
    }

    // Check again after acquiring the lock.
    if (await User.countDocuments()) {
      return NextResponse.json(
        {
          success: false,
          message: "An administrator account already exists.",
        },
        { status: 403 }
      );
    }

    // Reuse the role if a previous interrupted attempt created it.
    const role = await Role.findOneAndUpdate(
      { slug: "super-admin" },
      {
        $setOnInsert: {
          name: "Super Admin",
          slug: "super-admin",
          description: "Full system access and administration.",
          permissions: [
            {
              resource: "*",
              actions: [
                "view",
                "create",
                "edit",
                "delete",
                "approve",
                "export",
                "manage",
              ],
            },
          ],
          isSystem: true,
          isDefault: false,
          status: "ACTIVE",
        },
      },
      {
        new: true,
        upsert: true,
        setDefaultsOnInsert: true,
      }
    );

    if (role.status !== "ACTIVE") {
      throw new Error("Super Admin role is inactive.");
    }

    const passwordHash = await hashPassword(password);

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
      role: role._id,
      isSuperAdmin: true,
      phone: typeof phone === "string" ? phone.trim() : "",
      status: "ACTIVE",
      passwordChangedAt: new Date(),
    });

    return NextResponse.json(
      {
        success: true,
        message: "Super Admin account created successfully.",
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: "Super Admin",
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Super Admin setup error:", error);

    if (setupLockCreated) {
      try {
        await User.db.collection("auth_setup_locks").deleteOne({
          _id: "initial-super-admin",
        });
      } catch (cleanupError) {
        console.error("Setup lock cleanup error:", cleanupError);
      }
    }

    return NextResponse.json(
      {
        success: false,
        message: "Unable to create the initial administrator.",
      },
      { status: 500 }
    );
  }
}