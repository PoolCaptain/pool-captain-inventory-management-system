import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3";

import {
  createHmac,
  randomUUID,
  timingSafeEqual,
} from "crypto";

const region = process.env.AWS_REGION;
const bucket = process.env.AWS_PRODUCT_IMAGES_BUCKET;

if (!region || !bucket) {
  throw new Error(
    "AWS_REGION and AWS_PRODUCT_IMAGES_BUCKET must be configured."
  );
}

const s3 = new S3Client({
  region,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  },
});

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const ALLOWED_TYPES = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

const SIGNED_URL_LIFETIME = 60 * 60;

function getSigningSecret() {
  const secret = process.env.PRODUCT_IMAGE_SIGNING_SECRET;

  if (!secret || secret.length < 32) {
    throw new Error(
      "PRODUCT_IMAGE_SIGNING_SECRET must contain at least 32 characters."
    );
  }

  return secret;
}

export async function uploadProductImage(file) {
  if (!file || typeof file.arrayBuffer !== "function") {
    throw new Error("Please select a valid product image.");
  }

  if (!ALLOWED_TYPES[file.type]) {
    throw new Error("Only JPG, PNG and WEBP images are allowed.");
  }

  if (file.size <= 0 || file.size > MAX_IMAGE_SIZE) {
    throw new Error("Product image must be smaller than 5 MB.");
  }

  const key = `products/${randomUUID()}.${ALLOWED_TYPES[file.type]}`;

  const buffer = Buffer.from(await file.arrayBuffer());

  await s3.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: buffer,
      ContentType: file.type,
      ContentLength: buffer.length,
    })
  );

  return {
    key,
    url: `/api/inventory/products/image?key=${encodeURIComponent(key)}`,
  };
}

export async function getProductImage(key) {
  return s3.send(
    new GetObjectCommand({
      Bucket: bucket,
      Key: key,
    })
  );
}

export async function deleteProductImage(key) {
  if (!key || !key.startsWith("products/")) {
    return;
  }

  await s3.send(
    new DeleteObjectCommand({
      Bucket: bucket,
      Key: key,
    })
  );
}

export function isValidProductImageKey(key) {
  return (
    typeof key === "string" &&
    /^products\/[a-f0-9-]+\.(jpg|png|webp)$/i.test(key)
  );
}

// ======================================
// SIGNED IMAGE URL
// ======================================

export function createProductImageSignature(key, expires) {
  const payload = `${key}:${expires}`;

  return createHmac("sha256", getSigningSecret())
    .update(payload)
    .digest("hex");
}

export function createSignedProductImageUrl(key) {
  if (!isValidProductImageKey(key)) {
    return null;
  }

  const expires =
    Math.floor(Date.now() / 1000) + SIGNED_URL_LIFETIME;

  const signature = createProductImageSignature(
    key,
    expires
  );

  return (
    `/api/inventory/products/image?` +
    `key=${encodeURIComponent(key)}` +
    `&expires=${expires}` +
    `&signature=${signature}`
  );
}

// ======================================
// VERIFY SIGNED IMAGE URL
// ======================================

export function verifyProductImageSignature(
  key,
  expires,
  signature
) {
  try {
    if (!isValidProductImageKey(key)) {
      return false;
    }

    const expiry = Number(expires);

    if (!Number.isSafeInteger(expiry)) {
      return false;
    }

    const now = Math.floor(Date.now() / 1000);

    if (
      expiry <= now ||
      expiry > now + SIGNED_URL_LIFETIME + 60
    ) {
      return false;
    }

    if (
      typeof signature !== "string" ||
      !/^[a-f0-9]{64}$/i.test(signature)
    ) {
      return false;
    }

    const expected = createProductImageSignature(
      key,
      expiry
    );

    return timingSafeEqual(
      Buffer.from(expected, "hex"),
      Buffer.from(signature, "hex")
    );
  } catch {
    return false;
  }
}