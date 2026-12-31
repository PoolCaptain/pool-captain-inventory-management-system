import { NextResponse } from "next/server";
import mongoose from "mongoose";

import connectInventoryDB from "@/lib/inventory/mongodb";
import { requirePermission } from "@/lib/auth/authorization";

import Product from "@/models/inventory/Product";
import Category from "@/models/inventory/Category";
import Brand from "@/models/inventory/Brand";
import Series from "@/models/inventory/Series";

import {
  uploadProductImage,
  deleteProductImage,
} from "@/lib/inventory/product-images";

function validId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

async function readProductRequest(request) {
  const contentType = request.headers.get("content-type") || "";

  if (contentType.includes("multipart/form-data")) {
    const formData = await request.formData();

    const payload = formData.get("payload");

    if (!payload || typeof payload !== "string") {
      throw new Error("Product information is missing.");
    }

    const body = JSON.parse(payload);

    const image = formData.get("image");
    const removeImage = formData.get("removeImage") === "true";

    return {
      body,
      image:
        image && typeof image.arrayBuffer === "function" && image.size > 0
          ? image
          : null,
      removeImage,
      multipart: true,
    };
  }

  return {
    body: await request.json(),
    image: null,
    removeImage: false,
    multipart: false,
  };
}

function validateProductData(body) {
  const {
    name,
    sku,
    category,
    brand,
    series,
    minimumStock,
    attributes,
    status,
  } = body;

  if (!name?.trim()) {
    return "Product name is required.";
  }

  if (!sku?.trim()) {
    return "Product SKU is required.";
  }

  if (!category || !validId(category)) {
    return "Please select a valid category.";
  }

  if (!brand || !validId(brand)) {
    return "Please select a valid brand.";
  }

  if (series && !validId(series)) {
    return "Invalid product series.";
  }

  if (
    minimumStock !== undefined &&
    (!Number.isFinite(Number(minimumStock)) ||
      Number(minimumStock) < 0)
  ) {
    return "Minimum stock must be a valid non-negative number.";
  }

  if (
    status !== undefined &&
    !["ACTIVE", "INACTIVE"].includes(status)
  ) {
    return "Invalid product status.";
  }

  if (
    attributes !== undefined &&
    (typeof attributes !== "object" ||
      attributes === null ||
      Array.isArray(attributes))
  ) {
    return "Invalid product attributes.";
  }

  return null;
}

async function validateReferences({ category, brand, series }) {
  const categoryRecord = await Category.findById(category);

  if (!categoryRecord) {
    return {
      error: "Selected category does not exist.",
    };
  }

  const brandRecord = await Brand.findById(brand);

  if (!brandRecord) {
    return {
      error: "Selected brand does not exist.",
    };
  }

  if (series) {
    const seriesRecord = await Series.findOne({
      _id: series,
      category,
      brand,
    });

    if (!seriesRecord) {
      return {
        error: "Selected series does not belong to this category and brand.",
      };
    }
  }

  return {
    categoryRecord,
    brandRecord,
  };
}

function prepareProductData(body) {
  return {
    name: body.name.trim(),
    sku: body.sku.trim().toUpperCase(),
    category: body.category,
    brand: body.brand,
    series: body.series || null,
    attributes: body.attributes || {},
    unit: body.unit || "PCS",
    minimumStock: Number(body.minimumStock || 0),
    description: body.description || "",
    status: body.status || "ACTIVE",
  };
}

function getExistingImage(product) {
  return {
    url: product.image?.url || "",
    key: product.image?.key || "",
  };
}

// ======================================
// GET PRODUCTS
// Permission: products.view
// ======================================

export async function GET(request) {
  try {
    const auth = await requirePermission("products", "view");

    if (!auth.authorized) {
      return auth.response;
    }

    await connectInventoryDB();

    const { searchParams } = new URL(request.url);

    const category = searchParams.get("category");
    const brand = searchParams.get("brand");
    const series = searchParams.get("series");
    const status = searchParams.get("status");
    const search = searchParams.get("search");

    const filter = {};

    if (category) {
      if (!validId(category)) {
        return NextResponse.json(
          { success: false, message: "Invalid category ID." },
          { status: 400 }
        );
      }

      filter.category = category;
    }

    if (brand) {
      if (!validId(brand)) {
        return NextResponse.json(
          { success: false, message: "Invalid brand ID." },
          { status: 400 }
        );
      }

      filter.brand = brand;
    }

    if (series) {
      if (!validId(series)) {
        return NextResponse.json(
          { success: false, message: "Invalid series ID." },
          { status: 400 }
        );
      }

      filter.series = series;
    }

    if (status) {
      filter.status = status;
    }

    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: "i" } },
        { sku: { $regex: search, $options: "i" } },
      ];
    }

    const products = await Product.find(filter)
      .populate("category", "name slug parentCategory")
      .populate("brand", "name slug")
      .populate("series", "name slug")
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json({
      success: true,
      count: products.length,
      products,
    });
  } catch (error) {
    console.error("GET PRODUCTS ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: error.message || "Unable to load products.",
      },
      { status: 500 }
    );
  }
}

// ======================================
// CREATE PRODUCT
// Permission: products.create
// ======================================

export async function POST(request) {
  let uploadedImage = null;

  try {
    const auth = await requirePermission("products", "create");

    if (!auth.authorized) {
      return auth.response;
    }

    await connectInventoryDB();

    const { body, image } = await readProductRequest(request);

    const validationError = validateProductData(body);

    if (validationError) {
      return NextResponse.json(
        { success: false, message: validationError },
        { status: 400 }
      );
    }

    const references = await validateReferences(body);

    if (references.error) {
      return NextResponse.json(
        { success: false, message: references.error },
        { status: 400 }
      );
    }

    const normalizedSku = body.sku.trim().toUpperCase();

    const existingProduct = await Product.findOne({
      sku: normalizedSku,
    });

    if (existingProduct) {
      return NextResponse.json(
        {
          success: false,
          message:
            "This SKU already exists. Please change the product specifications.",
        },
        { status: 409 }
      );
    }

    if (image) {
      uploadedImage = await uploadProductImage(image);
    }

    const productData = prepareProductData(body);

    productData.image = uploadedImage || {
      url: "",
      key: "",
    };

    const product = await Product.create(productData);

    const savedProduct = await Product.findById(product._id)
      .populate("category", "name slug parentCategory")
      .populate("brand", "name slug")
      .populate("series", "name slug");

    return NextResponse.json(
      {
        success: true,
        message: "Product created successfully.",
        product: savedProduct,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("CREATE PRODUCT ERROR:", error);

    if (uploadedImage?.key) {
      try {
        await deleteProductImage(uploadedImage.key);
      } catch (cleanupError) {
        console.error("PRODUCT IMAGE CLEANUP ERROR:", cleanupError);
      }
    }

    if (error.code === 11000) {
      return NextResponse.json(
        {
          success: false,
          message: "This product SKU already exists.",
        },
        { status: 409 }
      );
    }

    return NextResponse.json(
      {
        success: false,
        message: error.message || "Unable to create product.",
      },
      { status: 500 }
    );
  }
}

// ======================================
// UPDATE PRODUCT
// Permission: products.edit
// ======================================

export async function PUT(request) {
  let uploadedImage = null;

  try {
    const auth = await requirePermission("products", "edit");

    if (!auth.authorized) {
      return auth.response;
    }

    await connectInventoryDB();

    const {
      body,
      image,
      removeImage,
      multipart,
    } = await readProductRequest(request);

    const { id } = body;

    if (!id || !validId(id)) {
      return NextResponse.json(
        {
          success: false,
          message: "Valid product ID is required.",
        },
        { status: 400 }
      );
    }

    const existingProduct = await Product.findById(id);

    if (!existingProduct) {
      return NextResponse.json(
        {
          success: false,
          message: "Product not found.",
        },
        { status: 404 }
      );
    }

    const validationError = validateProductData(body);

    if (validationError) {
      return NextResponse.json(
        { success: false, message: validationError },
        { status: 400 }
      );
    }

    const references = await validateReferences(body);

    if (references.error) {
      return NextResponse.json(
        { success: false, message: references.error },
        { status: 400 }
      );
    }

    const normalizedSku = body.sku.trim().toUpperCase();

    const duplicateSku = await Product.findOne({
      sku: normalizedSku,
      _id: { $ne: id },
    });

    if (duplicateSku) {
      return NextResponse.json(
        {
          success: false,
          message: "This SKU is already assigned to another product.",
        },
        { status: 409 }
      );
    }

    const oldImage = getExistingImage(existingProduct);

    if (image) {
      uploadedImage = await uploadProductImage(image);
    }

    const updateData = prepareProductData(body);

    // Preserve the existing image unless the user replaces or removes it.
    if (uploadedImage) {
      updateData.image = uploadedImage;
    } else if (removeImage && multipart) {
      updateData.image = {
        url: "",
        key: "",
      };
    } else if (multipart) {
      updateData.image = oldImage;
    } else {
      // Legacy JSON requests cannot erase an existing S3 image accidentally.
      updateData.image = oldImage;
    }

    // Preserve existing purchase and selling prices.
    const updatedProduct = await Product.findByIdAndUpdate(
      id,
      {
        $set: updateData,
      },
      {
        new: true,
        runValidators: true,
      }
    )
      .populate("category", "name slug parentCategory")
      .populate("brand", "name slug")
      .populate("series", "name slug");

    // Delete the old S3 image only after the database update succeeds.
    const imageWasChanged =
      uploadedImage || (removeImage && multipart);

    if (imageWasChanged && oldImage.key) {
      try {
        await deleteProductImage(oldImage.key);
      } catch (cleanupError) {
        console.error(
          "OLD PRODUCT IMAGE CLEANUP ERROR:",
          cleanupError
        );
      }
    }

    return NextResponse.json({
      success: true,
      message: "Product updated successfully.",
      product: updatedProduct,
    });
  } catch (error) {
    console.error("UPDATE PRODUCT ERROR:", error);

    // If the database update failed, remove the newly uploaded image.
    if (uploadedImage?.key) {
      try {
        await deleteProductImage(uploadedImage.key);
      } catch (cleanupError) {
        console.error("NEW PRODUCT IMAGE CLEANUP ERROR:", cleanupError);
      }
    }

    if (error.code === 11000) {
      return NextResponse.json(
        {
          success: false,
          message: "This product SKU already exists.",
        },
        { status: 409 }
      );
    }

    return NextResponse.json(
      {
        success: false,
        message: error.message || "Unable to update product.",
      },
      { status: 500 }
    );
  }
}

// ======================================
// DELETE / ARCHIVE PRODUCT
// Permission: products.delete
// ======================================

export async function DELETE(request) {
  try {
    const auth = await requirePermission("products", "delete");

    if (!auth.authorized) {
      return auth.response;
    }

    await connectInventoryDB();

    const body = await request.json();

    const { id } = body;

    if (!id || !validId(id)) {
      return NextResponse.json(
        {
          success: false,
          message: "Valid product ID is required.",
        },
        { status: 400 }
      );
    }

    const product = await Product.findById(id);

    if (!product) {
      return NextResponse.json(
        {
          success: false,
          message: "Product not found.",
        },
        { status: 404 }
      );
    }

    product.status = "INACTIVE";

    await product.save();

    // Archiving does not delete the product image or stock history.

    return NextResponse.json({
      success: true,
      message:
        "Product archived successfully. Stock history and product image have been preserved.",
    });
  } catch (error) {
    console.error("ARCHIVE PRODUCT ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: error.message || "Unable to archive product.",
      },
      { status: 500 }
    );
  }
}