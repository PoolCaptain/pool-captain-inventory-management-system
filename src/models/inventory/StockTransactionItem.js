import mongoose from "mongoose";

const StockTransactionItemSchema = new mongoose.Schema(
  {
    transaction: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "StockTransaction",
      required: true,
    },

    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "InventoryProduct",
      required: true,
    },

    quantity: {
      type: Number,
      required: true,
      min: 0.001,
    },

    unitPrice: {
      type: Number,
      default: 0,
    },

    total: {
      type: Number,
      default: 0,
    },

    remarks: String,
  },
  { timestamps: true }
);

StockTransactionItemSchema.index({ transaction: 1 });
StockTransactionItemSchema.index({ product: 1 });

export default mongoose.models.StockTransactionItem ||
  mongoose.model(
    "StockTransactionItem",
    StockTransactionItemSchema
  );