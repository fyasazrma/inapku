import { Suspense } from "react";
import { requirePageAuth } from "@/lib/auth/rbac";
import { prisma } from "@/lib/prisma";
import { serializeDecimal, isoDateOnly, addDays, startOfToday } from "@/lib/dashboard/queries";
import { PageHeader } from "@/components/dashboard/UiPrimitives";
import { AdminReportsClient } from "@/components/dashboard/admin/AdminReportsClient";

export const metadata = {
  title: "Laporan Manajemen — Admin InapKu",
};

async function AdminReportsContent() {
  const { allowed } = await requirePageAuth(["ADMIN"], "/admin/reports");
  if (!allowed) return null;

  const today = startOfToday();
  const fromDate = addDays(today, -30);
  const toDateEnd = addDays(today, 1);

  const [reservations, verifiedPay, verifiedRef] = await Promise.all([
    prisma.reservation.findMany({
      where: { createdAt: { gte: fromDate, lt: toDateEnd } },
      select: { status: true, bookingSource: true },
    }),
    prisma.payment.aggregate({
      where: {
        transactionType: { in: ["DP", "FINAL_SETTLEMENT"] },
        verificationStatus: "VERIFIED",
        createdAt: { gte: fromDate, lt: toDateEnd },
      },
      _sum: { amount: true },
    }),
    prisma.payment.aggregate({
      where: {
        transactionType: "REFUND",
        verificationStatus: "VERIFIED",
        createdAt: { gte: fromDate, lt: toDateEnd },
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

  return (
    <div>
      <PageHeader
        eyebrow="Ringkasan Eksekutif"
        title="Laporan Reservasi & Keuangan"
        subtitle="Seluruh angka dihitung langsung dari database PostgreSQL sesuai rentang tanggal yang dipilih."
      />
      <AdminReportsClient
        initialReport={{
          from: isoDateOnly(fromDate),
          to: isoDateOnly(today),
          totalReservations: reservations.length,
          verifiedPaymentsSum: serializeDecimal(verifiedPay._sum.amount),
          verifiedRefundsSum: serializeDecimal(verifiedRef._sum.amount),
          bySource,
          byStatus,
        }}
      />
    </div>
  );
}

export default function AdminReportsPage() {
  return (
    <Suspense fallback={<div className="py-12 text-center text-sm">Memuat laporan...</div>}>
      <AdminReportsContent />
    </Suspense>
  );
}
