import { prisma } from "@/lib/prisma";
import { serializeDecimal } from "@/lib/dashboard/queries";
import { writeDashboardAuditLog } from "@/lib/dashboard/audit";
import {
  calculatePriceSnapshot,
  getReservationPolicyConfig,
  getTodayIsoInTimezone,
} from "./pricing";
import { toUtcDateIso } from "./operations";

/**
 * Lazy expiry aman untuk reservasi ONLINE/WHATSAPP berstatus PENDING + UNPAID
 * yang telah melewati tenggat pembayaran DP 6 jam (dp_due_at < NOW()).
 * Reservasi dengan payment_status = AWAITING_VERIFICATION atau DP_PAID TIDAK akan kedaluwarsa.
 */
export async function expireOverduePendingReservations(
  { roomTypeId = null, userId = null } = {},
  txClient = null
) {
  const now = new Date();

  const runExpiry = async (tx) => {
    const overdue = await tx.reservation.findMany({
      where: {
        status: "PENDING",
        paymentStatus: "UNPAID",
        bookingSource: { in: ["ONLINE", "WHATSAPP"] },
        dpDueAt: { lt: now },
        ...(roomTypeId ? { roomTypeId } : {}),
        ...(userId ? { userId } : {}),
      },
      select: {
        id: true,
        reservationCode: true,
        userId: true,
        dpDueAt: true,
      },
      take: 50,
    });

    let expiredCount = 0;
    for (const r of overdue) {
      const locked = await tx.$queryRaw`
        SELECT id, status, payment_status
        FROM reservations
        WHERE id = ${r.id}
          AND status = 'PENDING'
          AND payment_status = 'UNPAID'
          AND dp_due_at < ${now}
        FOR UPDATE SKIP LOCKED
      `;
      if (!locked || locked.length === 0) continue;

      const dpExists = await tx.payment.findFirst({
        where: {
          reservationId: r.id,
          transactionType: "DP",
          verificationStatus: { in: ["PENDING_VERIFICATION", "VERIFIED"] },
        },
        select: { id: true },
      });
      if (dpExists) continue;

      await tx.reservation.update({
        where: { id: r.id },
        data: { status: "EXPIRED" },
      });

      await tx.reservationStatusHistory.create({
        data: {
          reservationId: r.id,
          actorType: "SYSTEM",
          changedBy: null,
          oldStatus: "PENDING",
          newStatus: "EXPIRED",
          notes: "Tenggat pembayaran DP 6 jam telah terlewati tanpa pengiriman bukti pembayaran.",
        },
      });

      await writeDashboardAuditLog(
        {
          actorType: "SYSTEM",
          actorUserId: null,
          entityType: "RESERVATION",
          entityId: r.id,
          reservationId: r.id,
          action: "RESERVATION_AUTO_EXPIRED",
          oldValues: { status: "PENDING" },
          newValues: { status: "EXPIRED" },
          reason: "Melewati batas pembayaran DP 6 jam (dp_due_at).",
        },
        tx
      );

      if (r.userId) {
        await tx.notification.create({
          data: {
            userId: r.userId,
            reservationId: r.id,
            type: "RESERVATION_EXPIRED",
            title: "Reservasi Kedaluwarsa",
            message: `Reservasi ${r.reservationCode} berakhir karena bukti pembayaran DP 30% belum dikirim dalam batas waktu 6 jam.`,
          },
        });
      }

      expiredCount += 1;
    }

    return expiredCount;
  };

  if (txClient) {
    return runExpiry(txClient);
  }
  return prisma.$transaction(runExpiry);
}

/**
 * Menghitung ketersediaan kuota satu tipe kamar di dalam transaksi terkunci.
 * WAJIB dipanggil setelah `SELECT ... FROM room_types WHERE id = $1 FOR UPDATE`
 * agar anti-overselling pada reservasi bersamaan (concurrency-safe, urutan lock FR-12).
 *
 * Aturan status fisik:
 * - MAINTENANCE dan INACTIVE tidak pernah dihitung sebagai kapasitas jual.
 * - Untuk check-in hari ini (checkInDate === today), unit CLEANING juga TIDAK dianggap siap huni
 *   sebelum Receptionist mengubahnya kembali menjadi AVAILABLE.
 * - Untuk tanggal mendatang (checkInDate > today), unit OCCUPIED/CLEANING hari ini tetap dihitung
 *   sebagai kapasitas jual jika tidak ada reservasi aktif yang overlap pada rentang [checkInDate, checkOutDate).
 */
export async function computeRoomTypeAvailabilityInTx(
  tx,
  roomTypeId,
  checkInDate,
  checkOutDate,
  { timeZone = null } = {}
) {
  await expireOverduePendingReservations({ roomTypeId }, tx);

  const tz =
    timeZone || (await getReservationPolicyConfig(tx)).timeZone;
  const isCheckInToday =
    toUtcDateIso(checkInDate) === getTodayIsoInTimezone(tz);

  const excludedStatuses = isCheckInToday
    ? ["MAINTENANCE", "INACTIVE", "CLEANING"]
    : ["MAINTENANCE", "INACTIVE"];

  const [sellableUnitsCount, overlappingReservationsCount] = await Promise.all([
    tx.room.count({
      where: {
        roomTypeId,
        status: { notIn: excludedStatuses },
      },
    }),
    tx.reservation.count({
      where: {
        roomTypeId,
        status: { in: ["PENDING", "CONFIRMED", "CHECKED_IN"] },
        checkInDate: { lt: checkOutDate },
        checkOutDate: { gt: checkInDate },
      },
    }),
  ]);

  const availableUnits = Math.max(
    0,
    sellableUnitsCount - overlappingReservationsCount
  );

  return {
    isCheckInToday,
    sellableUnitsCount,
    overlappingReservationsCount,
    availableUnits,
    isAvailable: availableUnits > 0,
  };
}

/**
 * Pencarian ketersediaan seluruh tipe kamar aktif untuk rentang tanggal [checkInDate, checkOutDate).
 */
export async function searchAvailableRoomTypes({
  checkInDate,
  checkOutDate,
  nights,
  guestCount = 1,
}) {
  await expireOverduePendingReservations();

  const policy = await getReservationPolicyConfig();
  const isCheckInToday =
    toUtcDateIso(checkInDate) === getTodayIsoInTimezone(policy.timeZone);
  const excludedStatuses = isCheckInToday
    ? ["MAINTENANCE", "INACTIVE", "CLEANING"]
    : ["MAINTENANCE", "INACTIVE"];

  const [roomTypes, rooms, overlappingReservations] = await Promise.all([
    prisma.roomType.findMany({
      where: { isActive: true },
      orderBy: { pricePerNight: "asc" },
      include: {
        images: { orderBy: { sortOrder: "asc" } },
        facilities: {
          where: { facility: { isActive: true } },
          include: { facility: true },
        },
      },
    }),
    prisma.room.findMany({
      where: { status: { notIn: excludedStatuses } },
      select: { id: true, roomTypeId: true },
    }),
    prisma.reservation.findMany({
      where: {
        status: { in: ["PENDING", "CONFIRMED", "CHECKED_IN"] },
        checkInDate: { lt: checkOutDate },
        checkOutDate: { gt: checkInDate },
      },
      select: { id: true, roomTypeId: true },
    }),
  ]);

  const unitsByType = {};
  for (const rm of rooms) {
    unitsByType[rm.roomTypeId] = (unitsByType[rm.roomTypeId] || 0) + 1;
  }

  const bookedByType = {};
  for (const r of overlappingReservations) {
    bookedByType[r.roomTypeId] = (bookedByType[r.roomTypeId] || 0) + 1;
  }

  return {
    policy,
    isCheckInToday,
    roomTypes: roomTypes.map((rt) => {
      const sellableUnits = unitsByType[rt.id] || 0;
      const bookedUnits = bookedByType[rt.id] || 0;
      const availableUnits = Math.max(0, sellableUnits - bookedUnits);
      const pricePerNight = serializeDecimal(rt.pricePerNight);
      const pricing = calculatePriceSnapshot(
        pricePerNight,
        nights,
        policy.dpPercentage
      );
      const fitsGuests = guestCount <= rt.capacity;

      return {
        id: rt.id,
        name: rt.name,
        description: rt.description,
        capacity: rt.capacity,
        pricePerNight,
        sellableUnits,
        bookedUnits,
        availableUnits,
        fitsGuests,
        isAvailable: availableUnits > 0 && fitsGuests,
        pricing,
        images: rt.images.map((i) => ({
          id: i.id,
          imageUrl: i.imageUrl,
          altText: i.altText,
        })),
        facilities: rt.facilities.map((f) => ({
          id: f.facility.id,
          name: f.facility.name,
        })),
      };
    }),
  };
}
