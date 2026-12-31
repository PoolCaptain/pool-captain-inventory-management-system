import mongoose from "mongoose";

const StockTransactionSchema = new mongoose.Schema(
  {
    transactionNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    transactionType: {
      type: String,
      enum: [
        "STOCK_IN",
        "STOCK_OUT",
        "ADJUSTMENT",
        "RETURN",
        "REVERSAL",
        "WAREHOUSE_TRANSFER",
      ],
      required: true,
    },

    vendor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "InventoryVendor",
      default: null,
    },

    client: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "InventoryClient",
      default: null,
    },

    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "InventoryProject",
      default: null,
    },

    // Source warehouse
    warehouse: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "InventoryWarehouse",
      required: true,
    },

    // Destination warehouse (used for warehouse transfers)
    destinationWarehouse: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "InventoryWarehouse",
      default: null,
    },

    receiverName: {
      type: String,
      trim: true,
      default: "",
    },

    receiverPhone: {
      type: String,
      trim: true,
      default: "",
    },

    issuedTo: {
      type: String,
      trim: true,
      default: "",
    },

    destinationAddress: {
      type: String,
      trim: true,
      default: "",
    },

    deliveryNotes: {
      type: String,
      trim: true,
      default: "",
    },

    transactionDate: {
      type: Date,
      default: Date.now,
    },

    referenceNumber: {
      type: String,
      trim: true,
      default: "",
    },

    // Shared transfer reference
    transferReference: {
      type: String,
      trim: true,
      default: "",
    },

    purpose: {
      type: String,
      trim: true,
      default: "",
    },

    totalAmount: {
      type: Number,
      default: 0,
      min: 0,
    },

    paymentStatus: {
      type: String,
      enum: ["unpaid", "paid", "partial", "not-applicable"],
      default: "not-applicable",
    },

    remarks: {
      type: String,
      trim: true,
      default: "",
    },

    status: {
      type: String,
      enum: ["DRAFT", "POSTED", "REVERSED"],
      default: "DRAFT",
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    // Reversal audit information
    reversalOf: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "StockTransaction",
    },

    reversedByTransaction: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "StockTransaction",
      default: null,
    },

    reversalReason: {
      type: String,
      trim: true,
      default: "",
    },

    reversedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    reversedAt: {
      type: Date,
      default: null,
    },

    // Correction linkage
    correctionOf: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "StockTransaction",
      default: null,
    },

    correctedByTransaction: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "StockTransaction",
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

StockTransactionSchema.index(
  { reversalOf: 1 },
  {
    unique: true,
    sparse: true,
  }
);

StockTransactionSchema.index({ correctionOf: 1 });

StockTransactionSchema.index({
  status: 1,
  transactionDate: -1,
});

StockTransactionSchema.index({
  transactionType: 1,
  transferReference: 1,
});

StockTransactionSchema.index({
  warehouse: 1,
  destinationWarehouse: 1,
  transactionDate: -1,
});

const StockTransaction =
  mongoose.models.StockTransaction ||
  mongoose.model("StockTransaction", StockTransactionSchema);

export default StockTransaction;