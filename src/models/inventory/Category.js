import mongoose from "mongoose";

const CategorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    // Parent category for subcategories
    parentCategory: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "InventoryCategory",
      default: null,
    },

    description: {
      type: String,
      default: "",
    },

    image: {
      url: { type: String, default: "" },
      key: { type: String, default: "" },
    },

    hierarchy: [
      {
        key: {
          type: String,
          required: true,
        },

        label: {
          type: String,
          required: true,
        },

        displayType: {
          type: String,
          enum: ["ATTRIBUTE", "BRAND", "SERIES", "PRODUCT"],
          default: "ATTRIBUTE",
        },

        sortOrder: {
          type: Number,
          default: 0,
        },
      },
    ],

    sortOrder: {
      type: Number,
      default: 0,
    },

    status: {
      type: String,
      enum: ["ACTIVE", "INACTIVE"],
      default: "ACTIVE",
    },
  },
  { timestamps: true }
);

CategorySchema.index({ parentCategory: 1 });

export default mongoose.models.InventoryCategory ||
  mongoose.model("InventoryCategory", CategorySchema);