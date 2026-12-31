import mongoose from "mongoose";

const ClientSchema = new mongoose.Schema(
  {
    clientCode: {
      type: String,
      unique: true,
      sparse: true,
      uppercase: true,
      trim: true,
    },

    clientType: {
      type: String,
      enum: ["INDIVIDUAL", "COMPANY"],
      default: "COMPANY",
      required: true,
    },

    name: {
      type: String,
      required: true,
      trim: true,
    },

    contactPerson: {
      type: String,
      trim: true,
      default: "",
    },

    phone: {
      type: String,
      trim: true,
      default: "",
    },

    whatsapp: {
      type: String,
      trim: true,
      default: "",
    },

    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: "",
    },

    website: {
      type: String,
      trim: true,
      default: "",
    },

    taxNumber: {
      type: String,
      trim: true,
      default: "",
    },

    billingAddress: {
      type: String,
      trim: true,
      default: "",
    },

    city: {
      type: String,
      trim: true,
      default: "Karachi",
    },

    country: {
      type: String,
      trim: true,
      default: "Pakistan",
    },

    notes: {
      type: String,
      trim: true,
      default: "",
    },

    status: {
      type: String,
      enum: ["ACTIVE", "INACTIVE"],
      default: "ACTIVE",
    },
  },
  {
    timestamps: true,
  }
);

ClientSchema.index({
  name: "text",
  contactPerson: "text",
  phone: "text",
  email: "text",
});

const Client =
  mongoose.models.InventoryClient ||
  mongoose.model("InventoryClient", ClientSchema);

export default Client;