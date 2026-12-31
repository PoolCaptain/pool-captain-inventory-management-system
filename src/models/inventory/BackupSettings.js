
import mongoose from "mongoose";

const BackupSettingsSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: "POOL_CAPTAIN_BACKUP_SETTINGS",
      unique: true,
      required: true,
    },

    enabled: {
      type: Boolean,
      default: false,
    },

    frequency: {
      type: String,
      enum: ["daily", "weekly", "monthly"],
      default: "daily",
    },

    backupTime: {
      type: String,
      default: "23:00",
      match: /^([01]\d|2[0-3]):([0-5]\d)$/,
    },

    timezone: {
      type: String,
      default: "Asia/Karachi",
    },

    weeklyDay: {
      type: String,
      enum: [
        "Monday",
        "Tuesday",
        "Wednesday",
        "Thursday",
        "Friday",
        "Saturday",
        "Sunday",
      ],
      default: "Monday",
    },

    monthlyDate: {
      type: Number,
      default: 1,
      min: 1,
      max: 28,
    },

    retention: {
      type: Number,
      enum: [7, 15, 30, 90],
      default: 30,
    },

    destinations: {
      serverStorage: {
        type: Boolean,
        default: true,
      },

      googleDriveStorage: {
        type: Boolean,
        default: false,
      },

      localComputer: {
        type: Boolean,
        default: false,
      },
    },

    localComputer: {
      folderName: {
        type: String,
        default: "",
      },
    },

    googleDrive: {
      connected: {
        type: Boolean,
        default: false,
      },

      folderId: {
        type: String,
        default: "",
      },

      folderName: {
        type: String,
        default: "",
      },

      accountEmail: {
        type: String,
        default: "",
      },
    },

    lastBackupAt: {
      type: Date,
      default: null,
    },

    nextBackupAt: {
      type: Date,
      default: null,
    },

    lastBackupStatus: {
      type: String,
      enum: ["never", "success", "failed"],
      default: "never",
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

const BackupSettings =
  mongoose.models.InventoryBackupSettings ||
  mongoose.model("InventoryBackupSettings", BackupSettingsSchema);

export default BackupSettings;
