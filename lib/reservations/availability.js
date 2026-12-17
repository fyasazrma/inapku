import { prisma } from "@/lib/prisma";
import { serializeDecimal } from "@/lib/dashboard/queries";
import { writeDashboardAuditLog } from "@/lib/dashboard/audit";
import {
  calculatePriceSnapshot,
  getReservationPolicyConfig,
} from "./pricing";

/**
 * Lazy expiry aman untuk reservasi ONLINE/WHATSAPP berstatus PENDING + UNPAID
 * yang telah melewati tenggat pembayaran DP 6 jam (dp_due_at < NOW()).
 * Reservasi dengan payment_status = AWAITING_VERIFICATION TIDAK akan kedaluwarsa (verification hold).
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
      // Kunci baris & pastikan masih PENDING + UNPAID (SKIP LOCKED mencegah contention)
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

      // Pastikan belum ada transaksi DP PENDING_VERIFICATION / VERIFIED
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
 * Interval overlap menggunakan half-open [check_in_date, check_out_date):
 * overlap terjadi HANYA jika existing.check_in_date < requestedCheckOut
 * DAN existing.check_out_date > requestedCheckIn.
 * (Checkout pada hari yang sama dengan check-in baru TIDAK dianggap overlap.)
 */
export async function computeRoomTypeAvailabilityInTx(
  tx,
  roomTypeId,
  checkInDate,
  checkOutDate
) {
  await expireOverduePendingReservations({ roomTypeId }, tx);

  const [sellableUnitsCount, overlappingReservationsCount] = await Promise.all([
    tx.room.count({
      where: {
        roomTypeId,
        status: { notIn: ["MAINTENANCE", "INACTIVE"] },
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

  const [policy, roomTypes, rooms, overlappingReservations] = await Promise.all([
    getReservationPolicyConfig(),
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
      where: { status: { notIn: ["MAINTENANCE", "INACTIVE"] } },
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
