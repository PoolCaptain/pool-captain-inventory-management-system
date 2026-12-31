import mongoose from "mongoose";

const VendorSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    companyName: String,

    contactPerson: String,

    phone: String,

    whatsapp: String,

    email: String,

    address: String,

    city: {
      type: String,
      default: "Karachi",
    },

    ntn: String,

    strn: String,

    openingBalance: {
      type: Number,
      default: 0,
    },

    remarks: String,

    status: {
      type: String,
      enum: ["active", "inactive"],
      default: "active",
    },
  },
  { timestamps: true }
);

export default mongoose.models.InventoryVendor ||
  mongoose.model("InventoryVendor", VendorSchema);