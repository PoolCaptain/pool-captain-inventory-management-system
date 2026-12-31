import mongoose from "mongoose";

const ProductSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    sku: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },

    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "InventoryCategory",
      required: true,
    },

    brand: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "InventoryBrand",
      required: true,
    },

    series: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "InventorySeries",
      default: null,
    },

    // Category-specific specifications.
    attributes: {
      type: Map,
      of: String,
      default: {},
    },

    image: {
      url: { type: String, default: "" },
      key: { type: String, default: "" },
    },

    images: [
      {
        url: { type: String, default: "" },
        key: { type: String, default: "" },
      },
    ],

    unit: {
      type: String,
      default: "PCS",
    },

    purchasePrice: {
      type: Number,
      default: 0,
      min: 0,
    },

    sellingPrice: {
      type: Number,
      default: 0,
      min: 0,
    },

    minimumStock: {
      type: Number,
      default: 0,
      min: 0,
    },

    description: {
      type: String,
      default: "",
    },

    status: {
      type: String,
      enum: ["ACTIVE", "INACTIVE"],
      default: "ACTIVE",
    },
  },
  { timestamps: true }
);

ProductSchema.index({ category: 1, brand: 1 });
ProductSchema.index({ category: 1, series: 1 });

export default mongoose.models.InventoryProduct ||
  mongoose.model("InventoryProduct", ProductSchema);