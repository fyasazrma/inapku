import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { writeAuthAuditLog } from "@/lib/auth/audit";
import {
  extractClientMeta,
  isValidEmail,
  normalizeEmail,
  verifySameOrigin,
} from "@/lib/auth/csrf";
import { hashPassword, validatePasswordPolicy } from "@/lib/auth/password";
import { checkRateLimit } from "@/lib/auth/rate-limit";
import { sanitizeUser } from "@/lib/auth/session";

const PHONE_CHAR_REGEX = /^\+?[0-9\s\-()]{8,20}$/;

function validatePhone(raw) {
  if (typeof raw !== "string") {
    return { valid: false, message: "Nomor telepon wajib diisi." };
  }
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: false, message: "Nomor telepon wajib diisi." };
  }
  if (!PHONE_CHAR_REGEX.test(trimmed)) {
    return {
      valid: false,
      message: "Format nomor telepon tidak valid. Gunakan angka 8–15 digit.",
    };
  }
  const digits = trimmed.replace(/\D/g, "");
  if (digits.length < 8 || digits.length > 15) {
    return {
      valid: false,
      message: "Nomor telepon harus terdiri dari 8 sampai 15 digit angka.",
    };
  }
  return { valid: true, normalized: trimmed };
}

export async function POST(request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json(
      { success: false, message: "Permintaan lintas asal tidak diizinkan." },
      { status: 403 }
    );
  }

  // Tolak jika klien mencoba menyisipkan parameter role melalui query string
  const { searchParams } = new URL(request.url);
  if (searchParams.has("role")) {
    return NextResponse.json(
      {
        success: false,
        message: "Pendaftaran publik hanya tersedia untuk pelanggan dan tidak menerima pengaturan role.",
      },
      { status: 403 }
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { success: false, message: "Format permintaan tidak valid." },
      { status: 400 }
    );
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json(
      { success: false, message: "Format permintaan tidak valid." },
      { status: 400 }
    );
  }

  // Tolak eksplisit bila klien mencoba menentukan role atau status akun
  if (
    Object.prototype.hasOwnProperty.call(body, "role") ||
    Object.prototype.hasOwnProperty.call(body, "isActive") ||
    Object.prototype.hasOwnProperty.call(body, "is_active")
  ) {
    return NextResponse.json(
      {
        success: false,
        message:
          "Pendaftaran publik hanya tersedia untuk pelanggan dan tidak menerima pengaturan role.",
      },
      { status: 403 }
    );
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email = normalizeEmail(body.email);
  const phoneCheck = validatePhone(body.phone);
  const password = typeof body.password === "string" ? body.password : "";
  const confirmPassword =
    typeof body.confirmPassword === "string" ? body.confirmPassword : "";

  if (!name || name.length < 2 || name.length > 120) {
    return NextResponse.json(
      {
        success: false,
        message: "Nama lengkap wajib diisi (minimal 2 dan maksimal 120 karakter).",
      },
      { status: 400 }
    );
  }

  if (!isValidEmail(email)) {
    return NextResponse.json(
      { success: false, message: "Masukkan alamat email yang valid." },
      { status: 400 }
    );
  }

  if (!phoneCheck.valid) {
    return NextResponse.json(
      { success: false, message: phoneCheck.message },
      { status: 400 }
    );
  }

  const passwordError = validatePasswordPolicy(password);
  if (passwordError) {
    return NextResponse.json(
      { success: false, message: passwordError },
      { status: 400 }
    );
  }

  if (!confirmPassword || password !== confirmPassword) {
    return NextResponse.json(
      {
        success: false,
        message: "Konfirmasi kata sandi tidak cocok dengan kata sandi.",
      },
      { status: 400 }
    );
  }

  // Rate limiting per IP dan per email (selaras pola login)
  const { ipAddress } = extractClientMeta(request);
  const ipKey = `register:ip:${ipAddress || "unknown"}`;
  const emailKey = `register:email:${email}`;

  const ipLimit = checkRateLimit(ipKey, { limit: 25, windowMs: 15 * 60 * 1000 });
  const emailLimit = checkRateLimit(emailKey, { limit: 5, windowMs: 15 * 60 * 1000 });
  if (!ipLimit.allowed || !emailLimit.allowed) {
    const retryAfter = Math.max(
      ipLimit.retryAfterSeconds,
      emailLimit.retryAfterSeconds
    );
    return NextResponse.json(
      {
        success: false,
        message:
          "Terlalu banyak percobaan pendaftaran. Silakan coba lagi beberapa menit lagi.",
      },
      {
        status: 429,
        headers: { "Retry-After": String(retryAfter) },
      }
    );
  }

  try {
    const existing = await prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });
    if (existing) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Email sudah terdaftar. Silakan gunakan email lain atau masuk ke akun Anda.",
        },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(password);

    // Role ditetapkan eksplisit di server sebagai CUSTOMER — tidak pernah dari input klien
    const created = await prisma.user.create({
      data: {
        name,
        email,
        phone: phoneCheck.normalized,
        password: passwordHash,
        role: "CUSTOMER",
        isActive: true,
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        address: true,
        role: true,
        isActive: true,
      },
    });

    await writeAuthAuditLog({
      actorType: "USER",
      actorUserId: created.id,
      entityId: created.id,
      action: "AUTH_CUSTOMER_REGISTERED",
      newValues: {
        email: created.email,
        role: "CUSTOMER",
        registrationChannel: "PUBLIC_SELF_REGISTER",
      },
    });

    // Tidak membuat session otomatis; arahkan pengguna untuk login di /login
    return NextResponse.json(
      {
        success: true,
        message: "Pendaftaran berhasil. Silakan masuk menggunakan akun Anda.",
        user: sanitizeUser(created),
        redirectTo: "/login?registered=1",
      },
      { status: 201 }
    );
  } catch (err) {
    // Tangani race condition email duplikat bersamaan secara aman tanpa membocorkan detail DB
    if (err?.code === "P2002") {
      return NextResponse.json(
        {
          success: false,
          message:
            "Email sudah terdaftar. Silakan gunakan email lain atau masuk ke akun Anda.",
        },
        { status: 409 }
      );
    }

    console.error("[InapKu Register Error]", err?.message || err);
    return NextResponse.json(
      {
        success: false,
        message: "Terjadi gangguan saat memproses pendaftaran. Silakan coba lagi.",
      },
      { status: 500 }
    );
  }
}
