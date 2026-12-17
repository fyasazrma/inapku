import crypto from "crypto";
import fs from "fs/promises";
import os from "os";
import path from "path";

export const MAX_PROOF_FILE_BYTES = 5 * 1024 * 1024; // 5 MB
export const MIN_PROOF_FILE_BYTES = 100; // Cegah file kosong / korup

const ALLOWED_PROOF_TYPES = Object.freeze({
  "image/jpeg": { ext: "jpg", exts: [".jpg", ".jpeg"] },
  "image/png": { ext: "png", exts: [".png"] },
  "image/webp": { ext: "webp", exts: [".webp"] },
  "application/pdf": { ext: "pdf", exts: [".pdf"] },
});

const LOCAL_PRIVATE_ROOT = path.join(os.tmpdir(), "inapku-private-storage");

export function getPaymentProofStorageStatus() {
  const accountId = process.env.R2_ACCOUNT_ID?.trim() || "";
  const accessKeyId = process.env.R2_ACCESS_KEY_ID?.trim() || "";
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY?.trim() || "";
  const bucketName = process.env.R2_BUCKET_NAME?.trim() || "";
  const r2Configured = Boolean(
    accountId && accessKeyId && secretAccessKey && bucketName
  );

  return {
    r2Configured,
    provider: r2Configured ? "r2" : "local-private",
    requiredEnvVars: [
      "R2_ACCOUNT_ID",
      "R2_ACCESS_KEY_ID",
      "R2_SECRET_ACCESS_KEY",
      "R2_BUCKET_NAME",
    ],
  };
}

function verifyMagicBytes(mimeType, buffer) {
  if (!buffer || buffer.length < 12) return false;
  switch (mimeType) {
    case "image/jpeg":
      return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    case "image/png":
      return (
        buffer[0] === 0x89 &&
        buffer[1] === 0x50 &&
        buffer[2] === 0x4e &&
        buffer[3] === 0x47
      );
    case "image/webp":
      return (
        buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
        buffer.subarray(8, 12).toString("ascii") === "WEBP"
      );
    case "application/pdf":
      return buffer.subarray(0, 5).toString("ascii") === "%PDF-";
    default:
      return false;
  }
}

export function validateProofFile({ fileName, mimeType, buffer }) {
  const normalizedMime = String(mimeType || "").toLowerCase().trim();
  const typeInfo = ALLOWED_PROOF_TYPES[normalizedMime];
  if (!typeInfo) {
    return {
      ok: false,
      message:
        "Format file tidak didukung. Gunakan JPG, PNG, WebP, atau PDF.",
    };
  }

  const ext = path.extname(String(fileName || "")).toLowerCase();
  if (ext && !typeInfo.exts.includes(ext)) {
    return {
      ok: false,
      message:
        "Ekstensi file tidak cocok dengan jenis file bukti pembayaran.",
    };
  }

  if (!buffer || buffer.length < MIN_PROOF_FILE_BYTES) {
    return {
      ok: false,
      message: "File bukti pembayaran kosong atau terlalu kecil.",
    };
  }

  if (buffer.length > MAX_PROOF_FILE_BYTES) {
    return {
      ok: false,
      message: "Ukuran file bukti pembayaran maksimal 5 MB.",
    };
  }

  if (!verifyMagicBytes(normalizedMime, buffer)) {
    return {
      ok: false,
      message:
        "Isi file tidak sesuai dengan format gambar/PDF yang diizinkan.",
    };
  }

  return {
    ok: true,
    mimeType: normalizedMime,
    ext: typeInfo.ext,
  };
}

// ============================================================================
// S3 / Cloudflare R2 SigV4 Helper (tanpa dependency SDK tambahan)
// ============================================================================
function sha256Hex(data) {
  return crypto.createHash("sha256").update(data).digest("hex");
}

function hmacSha256(key, data) {
  return crypto.createHmac("sha256", key).update(data).digest();
}

function signR2Request({ method, objectKey, payloadHash, contentType = null }) {
  const accountId = process.env.R2_ACCOUNT_ID.trim();
  const accessKeyId = process.env.R2_ACCESS_KEY_ID.trim();
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY.trim();
  const bucketName = process.env.R2_BUCKET_NAME.trim();
  const host = `${accountId}.r2.cloudflarestorage.com`;
  const canonicalUri = `/${encodeURIComponent(bucketName)}/${objectKey
    .split("/")
    .map(encodeURIComponent)
    .join("/")}`;

  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, "");
  const dateStamp = amzDate.slice(0, 8);
  const region = "auto";
  const service = "s3";

  const headers = {
    host,
    "x-amz-content-sha256": payloadHash,
    "x-amz-date": amzDate,
  };
  if (contentType) headers["content-type"] = contentType;

  const sortedKeys = Object.keys(headers).sort();
  const canonicalHeaders = sortedKeys
    .map((k) => `${k}:${headers[k]}\n`)
    .join("");
  const signedHeaders = sortedKeys.join(";");

  const canonicalRequest = [
    method,
    canonicalUri,
    "",
    canonicalHeaders,
    signedHeaders,
    payloadHash,
  ].join("\n");

  const credentialScope = `${dateStamp}/${region}/${service}/aws4_request`;
  const stringToSign = [
    "AWS4-HMAC-SHA256",
    amzDate,
    credentialScope,
    sha256Hex(canonicalRequest),
  ].join("\n");

  const kDate = hmacSha256(`AWS4${secretAccessKey}`, dateStamp);
  const kRegion = hmacSha256(kDate, region);
  const kService = hmacSha256(kRegion, service);
  const kSigning = hmacSha256(kService, "aws4_request");
  const signature = crypto
    .createHmac("sha256", kSigning)
    .update(stringToSign)
    .digest("hex");

  const authorization = `AWS4-HMAC-SHA256 Credential=${accessKeyId}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;

  return {
    url: `https://${host}${canonicalUri}`,
    headers: {
      ...headers,
      Authorization: authorization,
    },
  };
}

function getSafeLocalPath(objectKey) {
  const normalized = path.posix.normalize(objectKey).replace(/^\/+/, "");
  if (normalized.includes("..")) {
    throw new Error("Invalid storage object key");
  }
  const fullPath = path.resolve(LOCAL_PRIVATE_ROOT, normalized);
  if (!fullPath.startsWith(path.resolve(LOCAL_PRIVATE_ROOT))) {
    throw new Error("Path traversal blocked");
  }
  return fullPath;
}

export async function savePrivatePaymentProof({
  reservationId,
  buffer,
  mimeType,
  ext,
}) {
  const status = getPaymentProofStorageStatus();
  const objectKey = `proofs/res-${Number(reservationId)}/${crypto.randomUUID()}.${ext}`;

  if (status.r2Configured) {
    const payloadHash = sha256Hex(buffer);
    const signed = signR2Request({
      method: "PUT",
      objectKey,
      payloadHash,
      contentType: mimeType,
    });
    const res = await fetch(signed.url, {
      method: "PUT",
      headers: signed.headers,
      body: buffer,
    });
    if (!res.ok) {
      throw new Error(`R2 upload failed with HTTP ${res.status}`);
    }
    return {
      storageKey: `storage://r2/${objectKey}`,
      provider: "r2",
    };
  }

  // Fallback privat di luar repository (os.tmpdir) bila kredensial R2 belum dikonfigurasi
  const filePath = getSafeLocalPath(objectKey);
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, buffer, { mode: 0o600 });

  return {
    storageKey: `storage://local-private/${objectKey}`,
    provider: "local-private",
  };
}

export async function deletePrivatePaymentProof(storageKey) {
  if (!storageKey || typeof storageKey !== "string") return;
  try {
    if (storageKey.startsWith("storage://local-private/")) {
      const objectKey = storageKey.slice("storage://local-private/".length);
      const filePath = getSafeLocalPath(objectKey);
      await fs.unlink(filePath);
    } else if (storageKey.startsWith("storage://r2/")) {
      const status = getPaymentProofStorageStatus();
      if (!status.r2Configured) return;
      const objectKey = storageKey.slice("storage://r2/".length);
      const signed = signR2Request({
        method: "DELETE",
        objectKey,
        payloadHash: sha256Hex(""),
      });
      await fetch(signed.url, { method: "DELETE", headers: signed.headers });
    }
  } catch {
    // Cleanup best-effort
  }
}

export async function readPrivatePaymentProof(storageKey) {
  if (!storageKey || typeof storageKey !== "string") {
    return null;
  }

  let ext = path.extname(storageKey).toLowerCase();
  const mimeByExt = {
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".webp": "image/webp",
    ".pdf": "application/pdf",
  };
  const contentType = mimeByExt[ext] || "application/octet-stream";

  if (storageKey.startsWith("storage://r2/")) {
    const status = getPaymentProofStorageStatus();
    if (!status.r2Configured) {
      return null;
    }
    const objectKey = storageKey.slice("storage://r2/".length);
    const signed = signR2Request({
      method: "GET",
      objectKey,
      payloadHash: sha256Hex(""),
    });
    const res = await fetch(signed.url, {
      method: "GET",
      headers: signed.headers,
    });
    if (!res.ok) return null;
    const arrayBuf = await res.arrayBuffer();
    return {
      buffer: Buffer.from(arrayBuf),
      contentType: res.headers.get("content-type") || contentType,
      fileName: path.basename(objectKey),
    };
  }

  if (storageKey.startsWith("storage://local-private/")) {
    const objectKey = storageKey.slice("storage://local-private/".length);
    const filePath = getSafeLocalPath(objectKey);
    try {
      const buffer = await fs.readFile(filePath);
      return {
        buffer,
        contentType,
        fileName: path.basename(objectKey),
      };
    } catch {
      return null;
    }
  }

  return null;
}
