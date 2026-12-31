import mongoose from "mongoose";

const BackupHistorySchema = new mongoose.Schema(
  {
    operation: {
      type: String,
      enum: [
        "BACKUP",
        "DOWNLOAD",
        "UPLOAD",
        "IMPORT",
        "RESTORE",
        "RESET",
      ],
      required: true,
    },

    backupName: {
      type: String,
      default: "",
    },

    backupFormat: {
      type: String,
      default: "ZIP",
    },

    destination: {
      type: String,
      enum: [
        "SERVER",
        "GOOGLE_DRIVE",
        "COMPUTER",
        "LOCAL_UPLOAD",
        "NONE",
      ],
      default: "NONE",
    },

    source: {
      type: String,
      enum: [
        "MANUAL",
        "SCHEDULED",
        "GOOGLE_DRIVE",
        "COMPUTER",
        "SYSTEM",
      ],
      default: "MANUAL",
    },

    collections: {
      type: [String],
      default: [],
    },

    documentCount: {
      type: Number,
      default: 0,
      min: 0,
    },

    fileSize: {
      type: Number,
      default: 0,
      min: 0,
    },

    filePath: {
      type: String,
      default: "",
    },

    googleDriveFileId: {
      type: String,
      default: "",
    },

    googleDriveUrl: {
      type: String,
      default: "",
    },

    status: {
      type: String,
      enum: ["PENDING", "RUNNING", "SUCCESS", "FAILED"],
      default: "PENDING",
    },

    affectedCollections: {
      type: [String],
      default: [],
    },

    affectedDocuments: {
      type: Number,
      default: 0,
      min: 0,
    },

    errorMessage: {
      type: String,
      default: "",
    },

    remarks: {
      type: String,
      default: "",
    },

    startedAt: {
      type: Date,
      default: Date.now,
    },

    completedAt: {
      type: Date,
      default: null,
    },

    performedBy: {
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

BackupHistorySchema.index({ createdAt: -1 });
BackupHistorySchema.index({ operation: 1, status: 1 });

const BackupHistory =
  mongoose.models.InventoryBackupHistory ||
  mongoose.model("InventoryBackupHistory", BackupHistorySchema);

export default BackupHistory;