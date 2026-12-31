import mongoose from "mongoose";

const ProjectSchema = new mongoose.Schema(
  {
    projectCode: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },

    projectName: {
      type: String,
      required: true,
      trim: true,
    },

    client: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "InventoryClient",
      required: true,
    },

    projectType: {
      type: String,
      enum: [
        "POOL_CONSTRUCTION",
        "POOL_MAINTENANCE",
        "POOL_REPAIR",
        "EQUIPMENT_SUPPLY",
        "RENOVATION",
        "OTHER",
      ],
      default: "OTHER",
    },

    siteContactPerson: {
      type: String,
      trim: true,
      default: "",
    },

    siteContactNumber: {
      type: String,
      trim: true,
      default: "",
    },

    siteAddress: {
      type: String,
      trim: true,
      default: "",
    },

    city: {
      type: String,
      trim: true,
      default: "Karachi",
    },

    startDate: {
      type: Date,
      default: null,
    },

    expectedCompletionDate: {
      type: Date,
      default: null,
    },

    actualCompletionDate: {
      type: Date,
      default: null,
    },

    status: {
      type: String,
      enum: [
        "PLANNING",
        "IN_PROGRESS",
        "ON_HOLD",
        "COMPLETED",
        "CANCELLED",
      ],
      default: "PLANNING",
    },

    description: {
      type: String,
      trim: true,
      default: "",
    },

    notes: {
      type: String,
      trim: true,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

ProjectSchema.index({
  projectName: "text",
  projectCode: "text",
  siteAddress: "text",
});

const Project =
  mongoose.models.InventoryProject ||
  mongoose.model("InventoryProject", ProjectSchema);

export default Project;