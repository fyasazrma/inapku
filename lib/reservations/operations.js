import { prisma } from "@/lib/prisma";
import {
  getReservationPolicyConfig,
  getTodayIsoInTimezone,
  parseIsoDateStrict,
} from "./pricing";

export function toUtcDateIso(value) {
  if (!value) return "";
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (/^\d{4}-\d{2}-\d{2}/.test(trimmed)) return trimmed.slice(0, 10);
  }
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
}

export function isDateTodayInTimezone(dateValue, timeZone = "Asia/Jakarta") {
  const iso = toUtcDateIso(dateValue);
  if (!iso) return false;
  return iso === getTodayIsoInTimezone(timeZone);
}

function normalizeDateInput(val) {
  if (val instanceof Date) return val;
  if (typeof val === "string") {
    const parsed = parseIsoDateStrict(val.slice(0, 10));
    if (parsed) return parsed;
    const fallback = new Date(val);
    if (!Number.isNaN(fallback.getTime())) return fallback;
  }
  return null;
}

/**
 * Mengambil daftar unit kamar yang sah ditetapkan untuk satu reservasi berdasarkan:
 * - Kesesuaian `room_type_id`
 * - Pengecualian unit `MAINTENANCE` dan `INACTIVE`
 * - Jika `requireAvailableNow = true` (check-in hari ini), hanya `AVAILABLE` yang diizinkan
 *   (unit `CLEANING` & `OCCUPIED` tidak dianggap siap huni hari ini)
 * - Tidak memiliki reservasi `CONFIRMED`/`CHECKED_IN` yang overlap pada interval `[check_in_date, check_out_date)`
 * - Mendukung `excludeReservationId` saat mengganti unit reservasi yang sudah ada
 *
 * Menggunakan 1 query Prisma efisien (tanpa N+1).
 */
export async function getAssignableRoomsForReservation(
  roomTypeId,
  checkInDate,
  checkOutDate,
  options = {}
) {
  const {
    excludeReservationId = null,
    requireAvailableNow = false,
    dbClient = prisma,
  } = options;

  const start = normalizeDateInput(checkInDate);
  const end = normalizeDateInput(checkOutDate);
  if (!roomTypeId || !start || !end || end <= start) {
    return [];
  }

  const statusFilter = requireAvailableNow
    ? { equals: "AVAILABLE" }
    : { notIn: ["MAINTENANCE", "INACTIVE"] };

  const overlapWhere = {
    status: { in: ["CONFIRMED", "CHECKED_IN"] },
    checkInDate: { lt: end },
    checkOutDate: { gt: start },
    ...(excludeReservationId
      ? { id: { not: Number(excludeReservationId) } }
      : {}),
  };

  return dbClient.room.findMany({
    where: {
      roomTypeId: Number(roomTypeId),
      status: statusFilter,
      reservations: {
        none: overlapWhere,
      },
    },
    orderBy: { roomNumber: "asc" },
    select: {
      id: true,
      roomNumber: true,
      roomTypeId: true,
      status: true,
    },
  });
}

/**
 * Batch helper anti-N+1 untuk halaman daftar (assignments & payments):
 * Hanya menjalankan tepat 2 query (semua unit non-maintenance/inactive + seluruh reservasi aktif yang relevan)
 * lalu menghitung daftar kandidat unit per `reservation.id`.
 */
export async function getAssignableRoomsByReservationMap(
  reservations = [],
  options = {}
) {
  const { dbClient = prisma } = options;
  if (!reservations || reservations.length === 0) return {};

  const policy = await getReservationPolicyConfig(dbClient);
  const todayIso = getTodayIsoInTimezone(policy.timeZone);

  const roomTypeIds = Array.from(
    new Set(reservations.map((r) => Number(r.roomTypeId)).filter(Boolean))
  );
  if (roomTypeIds.length === 0) return {};

  // Rentang tanggal minimum & maksimum seluruh reservasi untuk query overlap tunggal
  let minCheckIn = null;
  let maxCheckOut = null;
  for (const r of reservations) {
    const s = normalizeDateInput(r.checkInDate);
    const e = normalizeDateInput(r.checkOutDate);
    if (!s || !e) continue;
    if (!minCheckIn || s < minCheckIn) minCheckIn = s;
    if (!maxCheckOut || e > maxCheckOut) maxCheckOut = e;
  }

  const [rooms, activeUnitReservations] = await Promise.all([
    dbClient.room.findMany({
      where: {
        roomTypeId: { in: roomTypeIds },
        status: { notIn: ["MAINTENANCE", "INACTIVE"] },
      },
      orderBy: { roomNumber: "asc" },
      select: {
        id: true,
        roomNumber: true,
        roomTypeId: true,
        status: true,
      },
    }),
    minCheckIn && maxCheckOut
      ? dbClient.reservation.findMany({
          where: {
            roomTypeId: { in: roomTypeIds },
            roomUnitId: { not: null },
            status: { in: ["CONFIRMED", "CHECKED_IN"] },
            checkInDate: { lt: maxCheckOut },
            checkOutDate: { gt: minCheckIn },
          },
          select: {
            id: true,
            roomUnitId: true,
            checkInDate: true,
            checkOutDate: true,
          },
        })
      : Promise.resolve([]),
  ]);

  const mapByResId = {};
  for (const resv of reservations) {
    const start = normalizeDateInput(resv.checkInDate);
    const end = normalizeDateInput(resv.checkOutDate);
    if (!start || !end) {
      mapByResId[resv.id] = [];
      continue;
    }

    const requireAvailableNow = toUtcDateIso(start) === todayIso;
    const blockedUnitIds = new Set();
    for (const active of activeUnitReservations) {
      if (Number(active.id) === Number(resv.id)) continue;
      if (active.checkInDate < end && active.checkOutDate > start) {
        blockedUnitIds.add(active.roomUnitId);
      }
    }

    mapByResId[resv.id] = rooms.filter((rm) => {
      if (rm.roomTypeId !== Number(resv.roomTypeId)) return false;
      if (blockedUnitIds.has(rm.id)) return false;
      if (requireAvailableNow && rm.status !== "AVAILABLE") return false;
      return true;
    });
  }

  return mapByResId;
}
