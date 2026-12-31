import { NextResponse } from "next/server";

import { getCurrentUser } from "@/lib/auth/session";

export async function GET() {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        {
          success: false,
          authenticated: false,
          message: "Not authenticated.",
        },
        { status: 401 }
      );
    }

    return NextResponse.json({
      success: true,
      authenticated: true,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role?.name || "",
        roleSlug: user.role?.slug || "",
        isSuperAdmin: user.isSuperAdmin,
        permissions: user.role?.permissions || [],
      },
    });
  } catch (error) {
    console.error("Current user API error:", error);

    return NextResponse.json(
      {
        success: false,
        authenticated: false,
        message: "Unable to verify authentication.",
      },
      { status: 500 }
    );
  }
}