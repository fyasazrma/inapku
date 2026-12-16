import "dotenv/config";
import bcrypt from "bcryptjs";
import { prisma } from "../lib/prisma.js";

/**
 * Utilitas CLI aman untuk membuat akun pengguna InapKu (Development/Pengujian).
 * TIDAK menyimpan password hardcoded di kode maupun Git.
 *
 * Cara penggunaan (PowerShell):
 *   $env:INAPKU_USER_PASSWORD="PasswordKuat123"
 *   npx tsx scripts/create-user.mjs --name="Admin Dev" --email="admin@inapku.local" --role="ADMIN"
 *   Remove-Item Env:INAPKU_USER_PASSWORD
 */

const VALID_ROLES = new Set(["CUSTOMER", "RECEPTIONIST", "ADMIN"]);

function parseArgs(argv) {
  const args = {};
  for (const item of argv) {
    if (!item.startsWith("--")) continue;
    const eqIdx = item.indexOf("=");
    if (eqIdx === -1) continue;
    const key = item.slice(2, eqIdx).trim();
    const val = item.slice(eqIdx + 1).trim();
    args[key] = val;
  }
  return args;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const name = args.name || "";
  const email = (args.email || "").trim().toLowerCase();
  const role = (args.role || "").trim().toUpperCase();
  const phone = args.phone || null;
  const password = process.env.INAPKU_USER_PASSWORD || "";

  if (!name || !email || !VALID_ROLES.has(role)) {
    console.error(
      'Penggunaan: $env:INAPKU_USER_PASSWORD="..."; npx tsx scripts/create-user.mjs --name="Nama" --email="user@contoh.com" --role="CUSTOMER|RECEPTIONIST|ADMIN" [--phone="08..."]'
    );
    process.exit(1);
  }

  if (
    password.length < 8 ||
    password.length > 128 ||
    !/[a-z]/.test(password) ||
    !/[A-Z]/.test(password) ||
    !/\d/.test(password)
  ) {
    console.error(
      "Error: INAPKU_USER_PASSWORD minimal 8 karakter dan wajib mengandung huruf besar, huruf kecil, serta angka."
    );
    process.exit(1);
  }

  const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } });
  if (existing) {
    console.error(`Error: Akun dengan email ${email} sudah terdaftar (id=${existing.id}).`);
    process.exit(1);
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const created = await prisma.user.create({
    data: {
      name,
      email,
      password: passwordHash,
      phone,
      role,
      isActive: true,
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
    },
  });

  await prisma.auditLog.create({
    data: {
      actorType: "SYSTEM",
      entityType: "USER",
      entityId: String(created.id),
      action: "USER_PROVISIONED_CLI",
      newValues: { email: created.email, role: created.role },
    },
  });

  console.log("Akun berhasil dibuat (password di-hash bcrypt):", JSON.stringify(created));
}

main()
  .catch((err) => {
    console.error("Gagal membuat akun:", err?.message || err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
