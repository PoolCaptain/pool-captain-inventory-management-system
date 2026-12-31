import { NextResponse } from "next/server";

import { requirePermission } from "@/lib/auth/authorization";

import {
  getProductImage,
  isValidProductImageKey,
  verifyProductImageSignature,
} from "@/lib/inventory/product-images";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);

    const key = searchParams.get("key");
    const expires = searchParams.get("expires");
    const signature = searchParams.get("signature");

    if (!isValidProductImageKey(key)) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid product image reference.",
        },
        { status: 400 }
      );
    }

    // ======================================
    // AUTHENTICATION
    // ======================================

    const isSignedRequest =
      expires !== null || signature !== null;

    if (isSignedRequest) {
      const validSignature =
        verifyProductImageSignature(
          key,
          expires,
          signature
        );

      if (!validSignature) {
        return NextResponse.json(
          {
            success: false,
            message: "Invalid or expired image authorization.",
          },
          { status: 403 }
        );
      }
    } else {
      const auth = await requirePermission(
        "products",
        "view"
      );

      if (!auth.authorized) {
        return auth.response;
      }
    }

    // ======================================
    // AWS IMAGE DELIVERY
    // ======================================

    const result = await getProductImage(key);

    if (!result.Body) {
      return NextResponse.json(
        {
          success: false,
          message: "Product image not found.",
        },
        { status: 404 }
      );
    }

    const contentType = result.ContentType || "";

    if (
      ![
        "image/jpeg",
        "image/png",
        "image/webp",
      ].includes(contentType)
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Unsupported image format.",
        },
        { status: 415 }
      );
    }

    return new Response(
      result.Body.transformToWebStream(),
      {
        status: 200,
        headers: {
          "Content-Type": contentType,

          "Cache-Control": isSignedRequest
            ? "public, max-age=3600, s-maxage=3600"
            : "private, max-age=3600",

          "X-Content-Type-Options": "nosniff",
        },
      }
    );
  } catch (error) {
    console.error(
      "PRODUCT IMAGE DELIVERY ERROR:",
      error
    );

    return NextResponse.json(
      {
        success: false,
        message: "Unable to load product image.",
      },
      { status: 500 }
    );
  }
}