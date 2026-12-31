import { NextResponse } from "next/server";

import { requireSuperAdmin } from "@/lib/auth/authorization";
import connectInventoryDB from "@/lib/inventory/mongodb";

import { createDatabaseBackup } from "@/lib/inventory/backup/backupEngine";
import BackupSettings from "@/models/inventory/BackupSettings";

export async function POST() {
  try {
    const auth = await requireSuperAdmin();

    if (!auth.authorized) {
      return auth.response;
    }

    await connectInventoryDB();

    const result = await createDatabaseBackup({
      performedBy: auth.user?._id || null,
      source: "MANUAL",
      destination: "COMPUTER",
    });

    if (!result.success || !result.buffer) {
      throw new Error("Backup generation failed.");
    }

    await BackupSettings.findOneAndUpdate(
      { key: "POOL_CAPTAIN_BACKUP_SETTINGS" },
      {
        $set: {
          lastBackupAt: new Date(),
          lastBackupStatus: "success",
        },
      }
    );

    return new NextResponse(result.buffer, {
      status: 200,
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": `attachment; filename="${result.backupName}"`,
        "Content-Length": String(result.fileSize),
        "Cache-Control": "no-store, no-cache, must-revalidate",
      },
    });
  } catch (error) {
    console.error("MANUAL DATABASE BACKUP API ERROR:", error);

    try {
      await BackupSettings.findOneAndUpdate(
        { key: "POOL_CAPTAIN_BACKUP_SETTINGS" },
        {
          $set: {
            lastBackupStatus: "failed",
          },
        }
      );
    } catch (settingsError) {
      console.error("BACKUP SETTINGS UPDATE ERROR:", settingsError);
    }

    return NextResponse.json(
      {
        success: false,
        message: "Unable to generate database backup.",
        error: error.message,
      },
      { status: 500 }
    );
  }
}