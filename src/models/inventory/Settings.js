import mongoose from "mongoose";

const SettingsSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: "POOL_CAPTAIN_SETTINGS",
      unique: true,
      required: true,
    },

    company: {
      companyName: { type: String, default: "Pool Captain" },
      legalName: { type: String, default: "" },
      email: { type: String, default: "" },
      phone: { type: String, default: "" },
      whatsapp: { type: String, default: "" },
      website: { type: String, default: "" },
      address: { type: String, default: "" },
      city: { type: String, default: "Karachi" },
      country: { type: String, default: "Pakistan" },
      taxNumber: { type: String, default: "" },
      logo: { type: String, default: "" },
    },

    inventory: {
      defaultWarehouse: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "InventoryWarehouse",
        default: null,
      },
      allowNegativeStock: { type: Boolean, default: false },
      enableLowStockAlerts: { type: Boolean, default: true },
      defaultMinimumStock: { type: Number, default: 1, min: 0 },
      allowZeroStockProducts: { type: Boolean, default: true },
    },

    numbering: {
      stockInPrefix: { type: String, default: "SIN" },
      stockOutPrefix: { type: String, default: "SOUT" },
      adjustmentPrefix: { type: String, default: "ADJ" },
      returnPrefix: { type: String, default: "RET" },
      purchasePrefix: { type: String, default: "PUR" },
      transactionYearFormat: {
        type: String,
        enum: ["YY", "YYYY"],
        default: "YY",
      },
      nextStockInNumber: { type: Number, default: 1, min: 1 },
      nextStockOutNumber: { type: Number, default: 1, min: 1 },
      nextAdjustmentNumber: { type: Number, default: 1, min: 1 },
      nextReturnNumber: { type: Number, default: 1, min: 1 },
      nextPurchaseNumber: { type: Number, default: 1, min: 1 },
      paddingLength: { type: Number, default: 4, min: 1, max: 10 },
    },

    finance: {
      currency: { type: String, default: "PKR" },
      currencySymbol: { type: String, default: "Rs." },
      decimalPlaces: { type: Number, default: 2, min: 0, max: 4 },
      taxEnabled: { type: Boolean, default: true },
      defaultTaxRate: { type: Number, default: 0, min: 0, max: 100 },
      pricesIncludeTax: { type: Boolean, default: false },
    },

    security: {
      minimumPasswordLength: { type: Number, default: 10, min: 8, max: 72 },
      requireUppercase: { type: Boolean, default: true },
      requireLowercase: { type: Boolean, default: true },
      requireNumber: { type: Boolean, default: true },
      requireSpecialCharacter: { type: Boolean, default: true },
      sessionDurationDays: { type: Number, default: 7, min: 1, max: 90 },
      maximumLoginAttempts: { type: Number, default: 5, min: 1, max: 20 },
      lockoutDurationMinutes: { type: Number, default: 15, min: 1, max: 1440 },
    },

    notifications: {
      lowStockNotifications: { type: Boolean, default: true },
      stockInNotifications: { type: Boolean, default: true },
      stockOutNotifications: { type: Boolean, default: true },
      emailNotifications: { type: Boolean, default: false },
      notificationEmail: { type: String, default: "" },
    },

    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  {
    timestamps: true,
    minimize: false,
  }
);

const Settings =
  mongoose.models.InventorySettings ||
  mongoose.model("InventorySettings", SettingsSchema);

export default Settings;