import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth/rbac";
import { serializeDecimal } from "@/lib/dashboard/queries";

export async function GET(request) {
  const guard = await requireApiAuth(["ADMIN"]);
  if (!guard.ok) return guard.response;

  const { searchParams } = new URL(request.url);
  const fromStr = searchParams.get("from");
  const toStr = searchParams.get("to");

  const fromDate = fromStr ? new Date(`${fromStr}T00:00:00`) : new Date(Date.now() - 30 * 86400000);
  const toDate = toStr ? new Date(`${toStr}T23:59:59.999`) : new Date();

  if (Number.isNaN(fromDate.getTime()) || Number.isNaN(toDate.getTime()) || fromDate > toDate) {
    return NextResponse.json(
      { success: false, message: "Rentang tanggal laporan tidak valid." },
      { status: 400 }
    );
  }

  const [reservations, verifiedPay, verifiedRef] = await Promise.all([
    prisma.reservation.findMany({
      where: { createdAt: { gte: fromDate, lte: toDate } },
      select: { status: true, bookingSource: true },
    }),
    prisma.payment.aggregate({
      where: {
        transactionType: { in: ["DP", "FINAL_SETTLEMENT"] },
        verificationStatus: "VERIFIED",
        createdAt: { gte: fromDate, lte: toDate },
      },
      _sum: { amount: true },
    }),
    prisma.payment.aggregate({
      where: {
        transactionType: "REFUND",
        verificationStatus: "VERIFIED",
        createdAt: { gte: fromDate, lte: toDate },
      },
      _sum: { amount: true },
    }),
  ]);

  const bySource = { ONLINE: 0, WALK_IN: 0, WHATSAPP: 0 };
  const byStatus = {};
  for (const r of reservations) {
    bySource[r.bookingSource] = (bySource[r.bookingSource] || 0) + 1;
    byStatus[r.status] = (byStatus[r.status] || 0) + 1;
  }

  return NextResponse.json(
    {
      success: true,
      report: {
        from: fromStr || fromDate.toISOString().slice(0, 10),
        to: toStr || toDate.toISOString().slice(0, 10),
        totalReservations: reservations.length,
        verifiedPaymentsSum: serializeDecimal(verifiedPay._sum.amount),
        verifiedRefundsSum: serializeDecimal(verifiedRef._sum.amount),
        bySource,
        byStatus,
      },
    },
    { status: 200 }
  );
}
