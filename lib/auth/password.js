import bcrypt from "bcryptjs";
import { BCRYPT_ROUNDS } from "./constants";

// Hash dummy pra-hitung untuk mencegah perbedaan waktu respons (timing side-channel)
// saat email tidak ditemukan pada proses login.
const DUMMY_BCRYPT_HASH =
  "$2b$12$C6UzMDM.H6dfI/f/IKxGhu6p3I8J6Y5v6l8c6e/4V1G6p5Q3s5t5W";

export async function hashPassword(plainPassword) {
  return bcrypt.hash(plainPassword, BCRYPT_ROUNDS);
}

export async function verifyPassword(plainPassword, passwordHash) {
  if (!plainPassword || !passwordHash) {
    await bcrypt.compare(plainPassword || "invalid", DUMMY_BCRYPT_HASH);
    return false;
  }
  return bcrypt.compare(plainPassword, passwordHash);
}

export async function dummyVerifyPassword(plainPassword) {
  await bcrypt.compare(plainPassword || "invalid", DUMMY_BCRYPT_HASH);
}

export function validatePasswordPolicy(password) {
  if (typeof password !== "string") {
    return "Kata sandi wajib diisi.";
  }
  if (password.length < 8) {
    return "Kata sandi minimal terdiri dari 8 karakter.";
  }
  if (password.length > 128) {
    return "Kata sandi maksimal 128 karakter.";
  }
  if (!/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/\d/.test(password)) {
    return "Kata sandi harus mengandung huruf besar, huruf kecil, dan angka.";
  }
  return null;
}
