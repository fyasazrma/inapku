import crypto from "crypto";
import { prisma } from "@/lib/prisma";

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const DEFAULT_TIMEZONE = "Asia/Jakarta";
const DEFAULT_DP_PERCENTAGE = 30;
const DEFAULT_DP_DEADLINE_HOURS = 6;
const MAX_STAY_NIGHTS = 60;

/**
 * Mengembalikan tanggal hari ini (YYYY-MM-DD) dalam timezone properti (default Asia/Jakarta).
 */
export function getTodayIsoInTimezone(timeZone = DEFAULT_TIMEZONE) {
  try {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(new Date());
    const y = parts.find((p) => p.type === "year")?.value;
    const m = parts.find((p) => p.type === "month")?.value;
    const d = parts.find((p) => p.type === "day")?.value;
    if (y && m && d) return `${y}-${m}-${d}`;
  } catch {
    // fallback ke Asia/Jakarta
  }
  const now = new Date(Date.now() + 7 * 60 * 60 * 1000);
  return now.toISOString().slice(0, 10);
}

/**
 * Parse YYYY-MM-DD secara ketat menjadi Date UTC midnight (aman untuk kolom PostgreSQL @db.Date).
 */
export function parseIsoDateStrict(iso) {
  if (typeof iso !== "string" || !ISO_DATE_REGEX.test(iso.trim())) {
    return null;
  }
  const trimmed = iso.trim();
  const [y, m, d] = trimmed.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (
    dt.getUTCFullYear() !== y ||
    dt.getUTCMonth() !== m - 1 ||
    dt.getUTCDate() !== d
  ) {
    return null;
  }
  return dt;
}

export function validateStayDates(checkInStr, checkOutStr, timeZone = DEFAULT_TIMEZONE) {
  const checkInDate = parseIsoDateStrict(checkInStr);
  const checkOutDate = parseIsoDateStrict(checkOutStr);

  if (!checkInDate || !checkOutDate) {
    return {
      ok: false,
      message: "Tanggal check-in dan check-out harus menggunakan format tanggal yang valid.",
    };
  }

  const todayIso = getTodayIsoInTimezone(timeZone);
  const todayDate = parseIsoDateStrict(todayIso);

  if (checkInDate.getTime() < todayDate.getTime()) {
    return {
      ok: false,
      message: "Tanggal check-in tidak boleh sebelum hari ini.",
    };
  }

  const diffMs = checkOutDate.getTime() - checkInDate.getTime();
  const nights = Math.round(diffMs / (24 * 60 * 60 * 1000));

  if (nights < 1) {
    return {
      ok: false,
      message: "Tanggal check-out harus setelah check-in (durasi menginap minimal 1 malam).",
    };
  }

  if (nights > MAX_STAY_NIGHTS) {
    return {
      ok: false,
      message: `Durasi menginap maksimal ${MAX_STAY_NIGHTS} malam per reservasi.`,
    };
  }

  return {
    ok: true,
    checkInIso: checkInStr.trim(),
    checkOutIso: checkOutStr.trim(),
    checkInDate,
    checkOutDate,
    nights,
  };
}

/**
 * Membaca konfigurasi pembayaran & timezone dari tabel property_settings (dengan fallback aman).
 */
export async function getReservationPolicyConfig(dbClient = prisma) {
  const rows = await dbClient.propertySetting.findMany({
    where: {
      key: {
        in: [
          "dp_percentage",
          "dp_deadline_hours",
          "pricing_mode",
          "currency",
          "timezone",
        ],
      },
    },
  });

  const map = {};
  for (const r of rows) {
    map[r.key] = r.value;
  }

  const dpPercentage = Number(map.dp_percentage);
  const dpDeadlineHours = Number(map.dp_deadline_hours);

  return {
    currency: map.currency || "IDR",
    pricingMode: map.pricing_mode || "NETT",
    dpPercentage:
      Number.isFinite(dpPercentage) && dpPercentage > 0 && dpPercentage < 100
        ? dpPercentage
        : DEFAULT_DP_PERCENTAGE,
    dpDeadlineHours:
      Number.isFinite(dpDeadlineHours) && dpDeadlineHours > 0
        ? dpDeadlineHours
        : DEFAULT_DP_DEADLINE_HOURS,
    timeZone: map.timezone || DEFAULT_TIMEZONE,
  };
}

/**
 * Menghitung snapshot harga NETT (tanpa pajak/biaya tambahan) & pecahan DP 30% + sisa 70%.
 * Dijamin dpAmountSnapshot + remainingAmountSnapshot === totalPrice.
 */
export function calculatePriceSnapshot(
  pricePerNight,
  nights,
  dpPercentage = DEFAULT_DP_PERCENTAGE
) {
  const unitPrice = Math.round(Number(pricePerNight));
  const totalPrice = unitPrice * nights;
  const dpAmountSnapshot = Math.round((totalPrice * dpPercentage) / 100);
  const remainingAmountSnapshot = totalPrice - dpAmountSnapshot;

  return {
    pricePerNightSnapshot: unitPrice,
    nights,
    totalPrice,
    dpAmountSnapshot,
    remainingAmountSnapshot,
  };
}

export function generateReservationCode(now = new Date()) {
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, "0");
  const d = String(now.getUTCDate()).padStart(2, "0");
  const rand = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `INK-${y}${m}${d}-${rand}`;
}
