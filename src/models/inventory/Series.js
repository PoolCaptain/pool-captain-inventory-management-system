import mongoose from "mongoose";

const SeriesSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    slug: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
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

    image: {
      url: { type: String, default: "" },
      key: { type: String, default: "" },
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

SeriesSchema.index(
  { category: 1, brand: 1, slug: 1 },
  { unique: true }
);

export default mongoose.models.InventorySeries ||
  mongoose.model("InventorySeries", SeriesSchema);