import bcrypt from "bcryptjs";
import crypto from "crypto";

/**
 * Password security
 */

// Hash a password before saving it in MongoDB.
export async function hashPassword(password) {
  if (!password || typeof password !== "string") {
    throw new Error("A valid password is required.");
  }

  if (password.length < 10) {
    throw new Error("Password must contain at least 10 characters.");
  }

  if (password.length > 72) {
    throw new Error("Password cannot exceed 72 characters.");
  }

  return bcrypt.hash(password, 12);
}

// Verify a password against its stored hash.
export async function verifyPassword(password, passwordHash) {
  if (
    typeof password !== "string" ||
    typeof passwordHash !== "string" ||
    !passwordHash
  ) {
    return false;
  }

  return bcrypt.compare(password, passwordHash);
}

/**
 * Session security
 */

// Generate a cryptographically secure random session token.
export function generateSessionToken() {
  return crypto.randomBytes(48).toString("hex");
}

// Store only the SHA-256 hash of the session token in MongoDB.
export function hashSessionToken(token) {
  if (!token || typeof token !== "string") {
    throw new Error("A valid session token is required.");
  }

  return crypto.createHash("sha256").update(token).digest("hex");
}

/**
 * Password validation
 */

export function validatePassword(password) {
  if (!password || typeof password !== "string") {
    return {
      valid: false,
      message: "Password is required.",
    };
  }

  if (password.length < 10) {
    return {
      valid: false,
      message: "Password must contain at least 10 characters.",
    };
  }

  if (password.length > 72) {
    return {
      valid: false,
      message: "Password cannot exceed 72 characters.",
    };
  }

  if (!/[A-Z]/.test(password)) {
    return {
      valid: false,
      message: "Password must contain at least one uppercase letter.",
    };
  }

  if (!/[a-z]/.test(password)) {
    return {
      valid: false,
      message: "Password must contain at least one lowercase letter.",
    };
  }

  if (!/[0-9]/.test(password)) {
    return {
      valid: false,
      message: "Password must contain at least one number.",
    };
  }

  if (!/[^A-Za-z0-9]/.test(password)) {
    return {
      valid: false,
      message: "Password must contain at least one special character.",
    };
  }

  return {
    valid: true,
    message: "Password is valid.",
  };
}