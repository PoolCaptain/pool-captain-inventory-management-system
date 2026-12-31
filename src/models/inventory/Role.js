import mongoose from "mongoose";

const RolePermissionSchema = new mongoose.Schema(
  {
    resource: {
      type: String,
      required: true,
      trim: true,
    },

    actions: {
      type: [String],
      enum: [
        "view",
        "create",
        "edit",
        "delete",
        "approve",
        "export",
        "reverse",
        "manage",
      ],
      default: ["view"],
    },
  },
  {
    _id: false,
  }
);

const RoleSchema = new mongoose.Schema(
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

    description: {
      type: String,
      default: "",
      trim: true,
    },

    permissions: {
      type: [RolePermissionSchema],
      default: [],
    },

    isSystem: {
      type: Boolean,
      default: false,
    },

    isDefault: {
      type: Boolean,
      default: false,
    },

    status: {
      type: String,
      enum: ["ACTIVE", "INACTIVE"],
      default: "ACTIVE",
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

RoleSchema.index({ name: 1 });

RoleSchema.index({ status: 1 });

export default mongoose.models.InventoryRole ||
  mongoose.model("InventoryRole", RoleSchema);