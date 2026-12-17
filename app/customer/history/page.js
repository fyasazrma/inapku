import Link from "next/link";
import { Suspense } from "react";
import { requirePageAuth } from "@/lib/auth/rbac";
import { prisma } from "@/lib/prisma";
import { serializeReservation } from "@/lib/dashboard/queries";
import { expireOverduePendingReservations } from "@/lib/reservations/availability";
import { PageHeader, EmptyState } from "@/components/dashboard/UiPrimitives";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { formatDate, formatRupiah } from "@/components/dashboard/Formatters";

export const metadata = {
  title: "Riwayat Reservasi — InapKu",
};

async function CustomerHistoryContent() {
  const { allowed, auth } = await requirePageAuth(
    ["CUSTOMER"],
    "/customer/history"
  );
  if (!allowed) return null;

  await expireOverduePendingReservations({ userId: auth.user.id });

  const rowsRaw = await prisma.reservation.findMany({
    where: {
      userId: auth.user.id,
      status: { in: ["CHECKED_OUT", "CANCELLED", "REJECTED", "EXPIRED", "NO_SHOW"] },
    },
    orderBy: { createdAt: "desc" },
    include: { roomType: true, roomUnit: true },
  });

  const rows = rowsRaw.map(serializeReservation);

  return (
    <div>
      <PageHeader
        eyebrow="Arsip Menginap"
        title="Riwayat Reservasi"
        subtitle="Daftar reservasi yang telah selesai, dibatalkan, ditolak, kedaluwarsa, atau tidak hadir."
      />

      {rows.length === 0 ? (
        <EmptyState
          icon="history"
          title="Belum ada riwayat reservasi"
          description="Reservasi yang telah selesai atau berakhir akan tercatat rapi di halaman ini."
        />
      ) : (
        <div className="space-y-3">
          {rows.map((r) => (
            <div
              key={r.id}
              className="dash-card flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="dash-tabular font-bold">{r.reservationCode}</span>
                  <StatusBadge type="reservation" value={r.status} />
                  <StatusBadge type="payment_aggregate" value={r.paymentStatus} />
                </div>
                <p className="text-sm font-medium">{r.roomType?.name || "—"}</p>
                <p className="dash-tabular text-xs" style={{ color: "var(--dash-muted)" }}>
                  {formatDate(r.checkInDate)} — {formatDate(r.checkOutDate)}
                </p>
              </div>
              <div className="flex items-center justify-between gap-4 sm:justify-end">
                <span className="dash-tabular font-bold">
                  {formatRupiah(r.totalPrice)}
                </span>
                <Link
                  href={`/customer/reservations/${r.id}`}
                  className="dash-btn-secondary !min-h-[36px] !text-xs"
                >
                  Detail
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function CustomerHistoryPage() {
  return (
    <Suspense fallback={<div className="py-12 text-center text-sm">Memuat riwayat reservasi...</div>}>
      <CustomerHistoryContent />
    </Suspense>
  );
}
