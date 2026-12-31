import mongoose from "mongoose";

const MONGODB_URI = process.env.INVENTORY_MONGODB_URI;

if (!MONGODB_URI) {
  throw new Error("Missing INVENTORY_MONGODB_URI in .env.local");
}

let cached = global.inventoryMongoose;

if (!cached) {
  cached = global.inventoryMongoose = {
    conn: null,
    promise: null,
  };
}

async function connectInventoryDB() {
  if (cached.conn) return cached.conn;

  if (!cached.promise) {
    cached.promise = mongoose.connect(MONGODB_URI, {
      dbName: "poolcaptain_inventory",
      bufferCommands: false,
    });
  }

  try {
    cached.conn = await cached.promise;
  } catch (error) {
    cached.promise = null;
    throw error;
  }

  return cached.conn;
}

export default connectInventoryDB;