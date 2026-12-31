import { NextResponse } from "next/server";

import connectInventoryDB from "@/lib/inventory/mongodb";
import { requireSuperAdmin } from "@/lib/auth/authorization";

import BackupSettings from "@/models/inventory/BackupSettings";

const SETTINGS_KEY = "POOL_CAPTAIN_BACKUP_SETTINGS";

const DEFAULT_SETTINGS = {
  key: SETTINGS_KEY,
  enabled: false,
  frequency: "daily",
  backupTime: "23:00",
  timezone: "Asia/Karachi",
  weeklyDay: "Monday",
  monthlyDate: 1,
  retention: 30,

  destinations: {
    serverStorage: true,
    googleDriveStorage: false,
    localComputer: false,
  },

  localComputer: {
    folderName: "",
  },

  googleDrive: {
    connected: false,
    folderId: "",
    folderName: "",
    accountEmail: "",
  },

  lastBackupAt: null,
  nextBackupAt: null,
  lastBackupStatus: "never",
};

const ALLOWED_FREQUENCIES = ["daily", "weekly", "monthly"];

const ALLOWED_DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

const ALLOWED_RETENTION = [7, 15, 30, 90];

function validateSettings(data) {
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return "Invalid settings data.";
  }

  if (
    data.frequency !== undefined &&
    !ALLOWED_FREQUENCIES.includes(data.frequency)
  ) {
    return "Invalid backup frequency.";
  }

  if (
    data.backupTime !== undefined &&
    !/^([01]\d|2[0-3]):([0-5]\d)$/.test(data.backupTime)
  ) {
    return "Invalid backup time.";
  }

  if (
    data.weeklyDay !== undefined &&
    !ALLOWED_DAYS.includes(data.weeklyDay)
  ) {
    return "Invalid weekly backup day.";
  }

  if (
    data.monthlyDate !== undefined &&
    (
      !Number.isInteger(Number(data.monthlyDate)) ||
      Number(data.monthlyDate) < 1 ||
      Number(data.monthlyDate) > 28
    )
  ) {
    return "Monthly backup date must be between 1 and 28.";
  }

  if (
    data.retention !== undefined &&
    !ALLOWED_RETENTION.includes(Number(data.retention))
  ) {
    return "Invalid backup retention period.";
  }

  if (
    data.destinations !== undefined &&
    (
      typeof data.destinations !== "object" ||
      data.destinations === null ||
      Array.isArray(data.destinations)
    )
  ) {
    return "Invalid backup destinations.";
  }

  if (
    data.googleDrive !== undefined &&
    (
      typeof data.googleDrive !== "object" ||
      data.googleDrive === null ||
      Array.isArray(data.googleDrive)
    )
  ) {
    return "Invalid Google Drive settings.";
  }

  if (
    data.localComputer !== undefined &&
    (
      typeof data.localComputer !== "object" ||
      data.localComputer === null ||
      Array.isArray(data.localComputer)
    )
  ) {
    return "Invalid local computer settings.";
  }

  if (
    data.localComputer?.folderName !== undefined &&
    (
      typeof data.localComputer.folderName !== "string" ||
      data.localComputer.folderName.length > 255
    )
  ) {
    return "Invalid local folder name.";
  }

  if (
    data.googleDrive?.folderId !== undefined &&
    typeof data.googleDrive.folderId !== "string"
  ) {
    return "Invalid Google Drive folder ID.";
  }

  if (
    data.googleDrive?.folderName !== undefined &&
    typeof data.googleDrive.folderName !== "string"
  ) {
    return "Invalid Google Drive folder name.";
  }

  return null;
}

async function ensureSettingsExist() {
  let settings = await BackupSettings.findOne({
    key: SETTINGS_KEY,
  });

  if (!settings) {
    try {
      settings = await BackupSettings.create(DEFAULT_SETTINGS);
    } catch (error) {
      if (error.code !== 11000) {
        throw error;
      }

      settings = await BackupSettings.findOne({
        key: SETTINGS_KEY,
      });
    }
  }

  return settings;
}

export async function GET() {
  try {
    const auth = await requireSuperAdmin();

    if (!auth.authorized) {
      return auth.response;
    }

    await connectInventoryDB();

    const settings = await ensureSettingsExist();

    return NextResponse.json({
      success: true,
      settings: settings.toObject(),
    });
  } catch (error) {
    console.error("GET BACKUP SETTINGS ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to load backup settings.",
        error: error.message,
      },
      { status: 500 }
    );
  }
}

export async function PUT(request) {
  try {
    const auth = await requireSuperAdmin();

    if (!auth.authorized) {
      return auth.response;
    }

    await connectInventoryDB();

    const body = await request.json();

    const validationError = validateSettings(body);

    if (validationError) {
      return NextResponse.json(
        {
          success: false,
          message: validationError,
        },
        { status: 400 }
      );
    }

    await ensureSettingsExist();

    const update = {};

    if (typeof body.enabled === "boolean") {
      update.enabled = body.enabled;
    }

    if (body.frequency !== undefined) {
      update.frequency = body.frequency;
    }

    if (body.backupTime !== undefined) {
      update.backupTime = body.backupTime;
    }

    if (body.timezone !== undefined) {
      if (
        typeof body.timezone !== "string" ||
        !body.timezone.trim()
      ) {
        return NextResponse.json(
          {
            success: false,
            message: "Invalid timezone.",
          },
          { status: 400 }
        );
      }

      update.timezone = body.timezone.trim();
    }

    if (body.weeklyDay !== undefined) {
      update.weeklyDay = body.weeklyDay;
    }

    if (body.monthlyDate !== undefined) {
      update.monthlyDate = Number(body.monthlyDate);
    }

    if (body.retention !== undefined) {
      update.retention = Number(body.retention);
    }

    // Backup destinations
    if (body.destinations !== undefined) {
      if (typeof body.destinations.serverStorage === "boolean") {
        update["destinations.serverStorage"] =
          body.destinations.serverStorage;
      }

      if (typeof body.destinations.googleDriveStorage === "boolean") {
        update["destinations.googleDriveStorage"] =
          body.destinations.googleDriveStorage;
      }

      if (typeof body.destinations.localComputer === "boolean") {
        update["destinations.localComputer"] =
          body.destinations.localComputer;
      }
    }

    // Local computer folder information.
    if (body.localComputer !== undefined) {
      if (body.localComputer.folderName !== undefined) {
        update["localComputer.folderName"] =
          body.localComputer.folderName.trim();
      }
    }

    // Google Drive folder settings.
    // Connection status remains controlled by the server.
    if (body.googleDrive !== undefined) {
      if (body.googleDrive.folderId !== undefined) {
        update["googleDrive.folderId"] =
          body.googleDrive.folderId.trim();
      }

      if (body.googleDrive.folderName !== undefined) {
        update["googleDrive.folderName"] =
          body.googleDrive.folderName.trim();
      }
    }

    if (auth.user?._id) {
      update.updatedBy = auth.user._id;
    }

    const settings = await BackupSettings.findOneAndUpdate(
      {
        key: SETTINGS_KEY,
      },
      {
        $set: update,
      },
      {
        new: true,
        runValidators: true,
      }
    ).lean();

    if (!settings) {
      throw new Error("Backup settings document was not found.");
    }

    return NextResponse.json({
      success: true,
      message: "Backup settings saved successfully.",
      settings,
    });
  } catch (error) {
    console.error("SAVE BACKUP SETTINGS ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to save backup settings.",
        error: error.message,
      },
      { status: 500 }
    );
  }
}