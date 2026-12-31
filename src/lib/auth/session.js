import crypto from "crypto";
import { cookies } from "next/headers";
import { unstable_noStore as noStore } from "next/cache";

import connectDB from "@/lib/inventory/mongodb";

import User from "@/models/User";
import Role from "@/models/inventory/Role";
import Session from "@/models/Session";

import {
  generateSessionToken,
  hashSessionToken,
} from "@/lib/auth/auth";

const COOKIE_NAME = "poolcaptain_session";
const SESSION_DURATION_DAYS = 7;

const SESSION_DURATION_MS =
  SESSION_DURATION_DAYS * 24 * 60 * 60 * 1000;

function getCurrentTimestamp() {
  return new Date();
}

// CREATE SESSION
export async function createSession(user, request) {
  noStore();

  await connectDB();

  const token = generateSessionToken();
  const tokenHash = hashSessionToken(token);

  const currentTime = getCurrentTimestamp();

  const expiresAt = new Date(
    currentTime.getTime() + SESSION_DURATION_MS
  );

  const forwardedFor = request?.headers?.get("x-forwarded-for");

  const ipAddress = forwardedFor
    ? forwardedFor.split(",")[0].trim()
    : request?.headers?.get("x-real-ip") || "";

  const userAgent = request?.headers?.get("user-agent") || "";

  await Session.create({
    user: user._id,
    tokenHash,
    expiresAt,
    ipAddress,
    userAgent,
    lastActivityAt: currentTime,
  });

  const cookieStore = await cookies();

  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });

  return true;
}

// GET CURRENT USER
export async function getCurrentUser() {
  noStore();

  const cookieStore = await cookies();

  const token = cookieStore.get(COOKIE_NAME)?.value;

  if (!token) {
    return null;
  }

  await connectDB();

  const tokenHash = hashSessionToken(token);

  const currentTime = getCurrentTimestamp();

  const session = await Session.findOne({
    tokenHash,
    expiresAt: { $gt: currentTime },
    revokedAt: null,
  }).select("+tokenHash");

  if (!session) {
    return null;
  }

  const user = await User.findOne({
    _id: session.user,
    status: "ACTIVE",
  })
    .select("-passwordHash")
    .populate({
      path: "role",
      model: Role,
    });

  if (!user) {
    return null;
  }

  await Session.updateOne(
    { _id: session._id },
    {
      $set: {
        lastActivityAt: getCurrentTimestamp(),
      },
    }
  );

  return user;
}

// DESTROY SESSION
export async function destroySession() {
  noStore();

  const cookieStore = await cookies();

  const token = cookieStore.get(COOKIE_NAME)?.value;

  if (token) {
    await connectDB();

    const tokenHash = hashSessionToken(token);

    await Session.updateOne(
      { tokenHash },
      {
        $set: {
          revokedAt: getCurrentTimestamp(),
        },
      }
    );
  }

  cookieStore.set(COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: new Date(0),
  });
}

// SECURITY TOKEN
export function generateSecurityToken() {
  return crypto.randomBytes(32).toString("hex");
}