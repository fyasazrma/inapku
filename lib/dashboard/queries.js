import { prisma } from "@/lib/prisma";

export function serializeDecimal(val) {
  if (val === null || val === undefined) return 0;
  return Number(val);
}

export function startOfToday() {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

export function addDays(date, days) {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

export function isoDateOnly(date) {
  if (!date) return "";
  const d = new Date(date);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function serializeReservation(r) {
  if (!r) return null;
  return {
    id: r.id,
    reservationCode: r.reservationCode,
    userId: r.userId,
    createdBy: r.createdBy,
    bookingSource: r.bookingSource,
    roomTypeId: r.roomTypeId,
    roomUnitId: r.roomUnitId,
    guestName: r.guestName,
    guestPhone: r.guestPhone,
    guestEmail: r.guestEmail,
    checkInDate: r.checkInDate ? r.checkInDate.toISOString() : null,
    checkOutDate: r.checkOutDate ? r.checkOutDate.toISOString() : null,
    guestCount: r.guestCount,
    pricePerNightSnapshot: serializeDecimal(r.pricePerNightSnapshot),
    totalPrice: serializeDecimal(r.totalPrice),
    dpAmountSnapshot: serializeDecimal(r.dpAmountSnapshot),
    remainingAmountSnapshot: serializeDecimal(r.remainingAmountSnapshot),
    status: r.status,
    paymentStatus: r.paymentStatus,
    dpDueAt: r.dpDueAt ? r.dpDueAt.toISOString() : null,
    verificationHoldStartedAt: r.verificationHoldStartedAt
      ? r.verificationHoldStartedAt.toISOString()
      : null,
    arrivalDeadlineAt: r.arrivalDeadlineAt
      ? r.arrivalDeadlineAt.toISOString()
      : null,
    checkedInAt: r.checkedInAt ? r.checkedInAt.toISOString() : null,
    checkedOutAt: r.checkedOutAt ? r.checkedOutAt.toISOString() : null,
    cancellationSource: r.cancellationSource,
    cancelledAt: r.cancelledAt ? r.cancelledAt.toISOString() : null,
    cancellationReason: r.cancellationReason,
    rejectionReason: r.rejectionReason,
    needsPaymentReconciliation: r.needsPaymentReconciliation,
    notes: r.notes,
    createdAt: r.createdAt ? r.createdAt.toISOString() : null,
    roomType: r.roomType
      ? {
          id: r.roomType.id,
          name: r.roomType.name,
          pricePerNight: serializeDecimal(r.roomType.pricePerNight),
          capacity: r.roomType.capacity,
          images: r.roomType.images
            ? r.roomType.images.map((img) => ({
                id: img.id,
                imageUrl: img.imageUrl,
                altText: img.altText,
              }))
            : [],
        }
      : null,
    roomUnit: r.roomUnit
      ? {
          id: r.roomUnit.id,
          roomNumber: r.roomUnit.roomNumber,
          status: r.roomUnit.status,
        }
      : null,
    payments: r.payments ? r.payments.map(serializePayment) : undefined,
    statusHistories: r.statusHistories
      ? r.statusHistories.map((h) => ({
          id: h.id,
          actorType: h.actorType,
          oldStatus: h.oldStatus,
          newStatus: h.newStatus,
          notes: h.notes,
          createdAt: h.createdAt ? h.createdAt.toISOString() : null,
          actorName: h.actor?.name || (h.actorType === "SYSTEM" ? "Sistem" : "Petugas"),
        }))
      : undefined,
  };
}

export function serializePayment(p) {
  if (!p) return null;
  return {
    id: p.id,
    reservationId: p.reservationId,
    transactionType: p.transactionType,
    verificationStatus: p.verificationStatus,
    amount: serializeDecimal(p.amount),
    paymentMethod: p.paymentMethod,
    referenceNumber: p.referenceNumber,
    hasProof: Boolean(p.proofImageUrl),
    proofViewUrl: p.proofImageUrl ? `/api/payments/${p.id}/proof` : null,
    submittedAt: p.submittedAt ? p.submittedAt.toISOString() : null,
    verifiedAt: p.verifiedAt ? p.verifiedAt.toISOString() : null,
    approvedAt: p.approvedAt ? p.approvedAt.toISOString() : null,
    paidAt: p.paidAt ? p.paidAt.toISOString() : null,
    rejectionReason: p.rejectionReason,
    refundReason: p.refundReason,
    voidReason: p.voidReason,
    notes: p.notes,
    createdAt: p.createdAt ? p.createdAt.toISOString() : null,
    reservation: p.reservation
      ? {
          id: p.reservation.id,
          reservationCode: p.reservation.reservationCode,
          guestName: p.reservation.guestName,
          status: p.reservation.status,
          paymentStatus: p.reservation.paymentStatus,
          bookingSource: p.reservation.bookingSource,
          totalPrice: serializeDecimal(p.reservation.totalPrice),
          dpAmountSnapshot: serializeDecimal(p.reservation.dpAmountSnapshot),
          roomTypeName: p.reservation.roomType?.name || null,
          roomNumber: p.reservation.roomUnit?.roomNumber || null,
        }
      : undefined,
    requesterName: p.refundRequester?.name || null,
    verifierName: p.verifier?.name || null,
    approverName: p.refundApprover?.name || null,
  };
}

const DAY_LABELS_ID = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

export async function getStaffOperationalOverview() {
  const today = startOfToday();
  const tomorrow = addDays(today, 1);
  const sevenDaysAgo = addDays(today, -6);

  const [
    totalReservations,
    pendingReservations,
    confirmedReservations,
    checkedInToday,
    checkedOutToday,
    dpAwaitingCount,
    pendingRefundCount,
    rooms,
    recentReservationsRaw,
    last7DaysReservations,
    calendarReservations,
    totalCustomers,
    totalReceptionists,
    verifiedPaymentsAgg,
    verifiedTxCount,
  ] = await Promise.all([
    prisma.reservation.count(),
    prisma.reservation.count({ where: { status: "PENDING" } }),
    prisma.reservation.count({ where: { status: "CONFIRMED" } }),
    prisma.reservation.count({
      where: {
        checkInDate: { gte: today, lt: tomorrow },
        status: { in: ["CONFIRMED", "CHECKED_IN"] },
      },
    }),
    prisma.reservation.count({
      where: {
        checkOutDate: { gte: today, lt: tomorrow },
        status: { in: ["CHECKED_IN", "CHECKED_OUT"] },
      },
    }),
    prisma.payment.count({
      where: {
        transactionType: "DP",
        verificationStatus: "PENDING_VERIFICATION",
      },
    }),
    prisma.payment.count({
      where: {
        transactionType: "REFUND",
        verificationStatus: "PENDING_APPROVAL",
      },
    }),
    prisma.room.findMany({
      select: { id: true, status: true },
    }),
    prisma.reservation.findMany({
      take: 6,
      orderBy: { createdAt: "desc" },
      include: {
        roomType: {
          include: {
            images: { orderBy: { sortOrder: "asc" }, take: 1 },
          },
        },
        roomUnit: true,
      },
    }),
    prisma.reservation.findMany({
      where: {
        OR: [
          { checkInDate: { gte: sevenDaysAgo, lt: tomorrow } },
          { checkOutDate: { gte: sevenDaysAgo, lt: tomorrow } },
        ],
      },
      select: { checkInDate: true, checkOutDate: true, status: true },
    }),
    prisma.reservation.findMany({
      where: {
        status: { in: ["PENDING", "CONFIRMED", "CHECKED_IN", "CHECKED_OUT"] },
      },
      take: 100,
      orderBy: { checkInDate: "asc" },
      select: {
        reservationCode: true,
        guestName: true,
        checkInDate: true,
        checkOutDate: true,
        status: true,
      },
    }),
    prisma.user.count({ where: { role: "CUSTOMER" } }),
    prisma.user.count({ where: { role: "RECEPTIONIST" } }),
    prisma.payment.aggregate({
      where: {
        transactionType: { in: ["DP", "FINAL_SETTLEMENT"] },
        verificationStatus: "VERIFIED",
      },
      _sum: { amount: true },
    }),
    prisma.payment.count({
      where: { verificationStatus: "VERIFIED" },
    }),
  ]);

  const roomStatusCounts = {
    AVAILABLE: 0,
    OCCUPIED: 0,
    CLEANING: 0,
    MAINTENANCE: 0,
    INACTIVE: 0,
  };
  for (const r of rooms) {
    if (roomStatusCounts[r.status] !== undefined) {
      roomStatusCounts[r.status] += 1;
    }
  }

  // Build 7-day chart series from real reservations
  const series = [];
  let primaryTotal = 0;
  let secondaryTotal = 0;
  for (let i = 0; i < 7; i += 1) {
    const day = addDays(sevenDaysAgo, i);
    const iso = isoDateOnly(day);
    let checkIns = 0;
    let checkOuts = 0;
    for (const r of last7DaysReservations) {
      if (isoDateOnly(r.checkInDate) === iso) checkIns += 1;
      if (isoDateOnly(r.checkOutDate) === iso) checkOuts += 1;
    }
    primaryTotal += checkIns;
    secondaryTotal += checkOuts;
    series.push({
      label: DAY_LABELS_ID[day.getDay()],
      iso,
      primary: checkIns,
      secondary: checkOuts,
    });
  }

  const calendarEvents = [];
  for (const r of calendarReservations) {
    calendarEvents.push({
      date: isoDateOnly(r.checkInDate),
      code: r.reservationCode,
      label: `${r.guestName} (${r.reservationCode})`,
      kind: "Check-in",
    });
    calendarEvents.push({
      date: isoDateOnly(r.checkOutDate),
      code: r.reservationCode,
      label: `${r.guestName} (${r.reservationCode})`,
      kind: "Check-out",
    });
  }

  return {
    totalReservations,
    pendingReservations,
    confirmedReservations,
    checkedInToday,
    checkedOutToday,
    dpAwaitingCount,
    pendingRefundCount,
    totalRooms: rooms.length,
    roomStatusCounts,
    totalCustomers,
    totalReceptionists,
    verifiedRevenue: serializeDecimal(verifiedPaymentsAgg._sum.amount),
    verifiedTxCount,
    recentReservations: recentReservationsRaw.map(serializeReservation),
    chartSeries: series,
    chartPrimaryTotal: primaryTotal,
    chartSecondaryTotal: secondaryTotal,
    calendarEvents,
  };
}
