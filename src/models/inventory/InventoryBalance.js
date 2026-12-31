import mongoose from "mongoose";

const InventoryBalanceSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "InventoryProduct",
      required: true,
    },

    warehouse: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "InventoryWarehouse",
      required: true,
    },

    quantity: {
      type: Number,
      default: 0,
      min: 0,
    },

    reservedQuantity: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  { timestamps: true }
);

InventoryBalanceSchema.index(
  { product: 1, warehouse: 1 },
  { unique: true }
);

export default mongoose.models.InventoryBalance ||
  mongoose.model("InventoryBalance", InventoryBalanceSchema);