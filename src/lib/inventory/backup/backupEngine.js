import mongoose from "mongoose";
import { EJSON } from "bson";
import { deflateRawSync } from "node:zlib";

import connectInventoryDB from "@/lib/inventory/mongodb";
import BackupHistory from "@/models/inventory/BackupHistory";

// --------------------------------------------------
// CRC32
// --------------------------------------------------

const CRC_TABLE = new Uint32Array(256);

for (let i = 0; i < 256; i++) {
  let value = i;

  for (let j = 0; j < 8; j++) {
    value =
      value & 1
        ? 0xedb88320 ^ (value >>> 1)
        : value >>> 1;
  }

  CRC_TABLE[i] = value >>> 0;
}

function calculateCRC32(buffer) {
  let crc = 0xffffffff;

  for (let i = 0; i < buffer.length; i++) {
    crc = CRC_TABLE[(crc ^ buffer[i]) & 0xff] ^ (crc >>> 8);
  }

  return (crc ^ 0xffffffff) >>> 0;
}

// --------------------------------------------------
// ZIP HELPERS
// --------------------------------------------------

function getDosDateTime(date = new Date()) {
  const year = Math.max(1980, date.getFullYear());

  const dosTime =
    (date.getHours() << 11) |
    (date.getMinutes() << 5) |
    Math.floor(date.getSeconds() / 2);

  const dosDate =
    ((year - 1980) << 9) |
    ((date.getMonth() + 1) << 5) |
    date.getDate();

  return { dosTime, dosDate };
}

function createZip(files) {
  const localHeaders = [];
  const centralHeaders = [];

  let offset = 0;

  const { dosTime, dosDate } = getDosDateTime();

  for (const file of files) {
    const filename = Buffer.from(file.name, "utf8");
    const originalData = Buffer.isBuffer(file.data)
      ? file.data
      : Buffer.from(file.data, "utf8");

    const compressedData = deflateRawSync(originalData);

    const crc = calculateCRC32(originalData);

    // Local file header
    const localHeader = Buffer.alloc(30);

    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4);
    localHeader.writeUInt16LE(0x0800, 6);
    localHeader.writeUInt16LE(8, 8);
    localHeader.writeUInt16LE(dosTime, 10);
    localHeader.writeUInt16LE(dosDate, 12);
    localHeader.writeUInt32LE(crc, 14);
    localHeader.writeUInt32LE(compressedData.length, 18);
    localHeader.writeUInt32LE(originalData.length, 22);
    localHeader.writeUInt16LE(filename.length, 26);
    localHeader.writeUInt16LE(0, 28);

    const localEntry = Buffer.concat([
      localHeader,
      filename,
      compressedData,
    ]);

    localHeaders.push(localEntry);

    // Central directory header
    const centralHeader = Buffer.alloc(46);

    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(20, 4);
    centralHeader.writeUInt16LE(20, 6);
    centralHeader.writeUInt16LE(0x0800, 8);
    centralHeader.writeUInt16LE(8, 10);
    centralHeader.writeUInt16LE(dosTime, 12);
    centralHeader.writeUInt16LE(dosDate, 14);
    centralHeader.writeUInt32LE(crc, 16);
    centralHeader.writeUInt32LE(compressedData.length, 20);
    centralHeader.writeUInt32LE(originalData.length, 24);
    centralHeader.writeUInt16LE(filename.length, 28);
    centralHeader.writeUInt16LE(0, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt16LE(0, 34);
    centralHeader.writeUInt16LE(0, 36);
    centralHeader.writeUInt32LE(0, 38);
    centralHeader.writeUInt32LE(offset, 42);

    centralHeaders.push(
      Buffer.concat([centralHeader, filename])
    );

    offset += localEntry.length;
  }

  const centralDirectory = Buffer.concat(centralHeaders);
  const localData = Buffer.concat(localHeaders);

  // End of central directory
  const endRecord = Buffer.alloc(22);

  endRecord.writeUInt32LE(0x06054b50, 0);
  endRecord.writeUInt16LE(0, 4);
  endRecord.writeUInt16LE(0, 6);
  endRecord.writeUInt16LE(files.length, 8);
  endRecord.writeUInt16LE(files.length, 10);
  endRecord.writeUInt32LE(centralDirectory.length, 12);
  endRecord.writeUInt32LE(localData.length, 16);
  endRecord.writeUInt16LE(0, 20);

  return Buffer.concat([
    localData,
    centralDirectory,
    endRecord,
  ]);
}

// --------------------------------------------------
// DATABASE BACKUP ENGINE
// --------------------------------------------------

export async function createDatabaseBackup({
  performedBy = null,
  source = "MANUAL",
  destination = "COMPUTER",
} = {}) {
  let history = null;

  const startedAt = new Date();

  const timestamp = startedAt
    .toISOString()
    .replace(/[:.]/g, "-");

  const backupName = `pool-captain-backup-${timestamp}.zip`;

  try {
    // Connect to inventory database
    await connectInventoryDB();

    const db = mongoose.connection.db;

    if (!db) {
      throw new Error("MongoDB database connection is unavailable.");
    }

    // Create backup history record
    history = await BackupHistory.create({
      operation: "BACKUP",
      backupName,
      backupFormat: "ZIP",
      destination,
      source,
      status: "RUNNING",
      startedAt,
      performedBy,
    });

    // Get database collections
    const collectionList = await db
      .listCollections({}, { nameOnly: true })
      .toArray();

    const files = [];

    const exportedCollections = [];
    let totalDocuments = 0;

    // Database manifest
    const manifest = {
      application: "Pool Captain Inventory Management System",
      backupVersion: 1,
      database: db.databaseName,
      backupDate: startedAt.toISOString(),
      format: "MongoDB Extended JSON",
      collections: [],
    };

    // Export every non-system collection
    for (const collectionInfo of collectionList) {
      const collectionName = collectionInfo.name;

      if (
        collectionName.startsWith("system.") ||
        collectionName.startsWith("system.buckets.")
      ) {
        continue;
      }

      const collection = db.collection(collectionName);

      const documents = await collection.find({}).toArray();

      // Preserve BSON types using Canonical Extended JSON
      const jsonData = EJSON.stringify(
        documents,
        {
          relaxed: false,
        }
      );

      const fileName = `collections/${collectionName}.json`;

      files.push({
        name: fileName,
        data: jsonData,
      });

      exportedCollections.push(collectionName);

      totalDocuments += documents.length;

      manifest.collections.push({
        name: collectionName,
        documentCount: documents.length,
        file: fileName,
      });
    }

    manifest.totalCollections = exportedCollections.length;
    manifest.totalDocuments = totalDocuments;

    files.push({
      name: "manifest.json",
      data: JSON.stringify(manifest, null, 2),
    });

    // Generate ZIP archive
    const zipBuffer = createZip(files);

    // Update successful backup history
    await BackupHistory.findByIdAndUpdate(history._id, {
      $set: {
        status: "SUCCESS",
        collections: exportedCollections,
        documentCount: totalDocuments,
        fileSize: zipBuffer.length,
        completedAt: new Date(),
        remarks: "Database backup generated successfully.",
      },
    });

    return {
      success: true,
      backupName,
      buffer: zipBuffer,
      fileSize: zipBuffer.length,
      documentCount: totalDocuments,
      collectionCount: exportedCollections.length,
      collections: exportedCollections,
      historyId: history._id,
    };
  } catch (error) {
    console.error("DATABASE BACKUP ENGINE ERROR:", error);

    if (history?._id) {
      try {
        await BackupHistory.findByIdAndUpdate(history._id, {
          $set: {
            status: "FAILED",
            errorMessage: error.message,
            completedAt: new Date(),
          },
        });
      } catch (historyError) {
        console.error(
          "BACKUP HISTORY UPDATE ERROR:",
          historyError
        );
      }
    }

    throw error;
  }
}