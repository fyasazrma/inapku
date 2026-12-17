import Link from "next/link";
import { Suspense } from "react";
import { requirePageAuth } from "@/lib/auth/rbac";
import { prisma } from "@/lib/prisma";
import { serializeReservation } from "@/lib/dashboard/queries";
import { expireOverduePendingReservations } from "@/lib/reservations/availability";
import { PageHeader, EmptyState } from "@/components/dashboard/UiPrimitives";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { formatDate, formatDateTime, formatRupiah } from "@/components/dashboard/Formatters";

export const metadata = {
  title: "Reservasi Saya — InapKu",
};

async function CustomerReservationsContent() {
  const { allowed, auth } = await requirePageAuth(
    ["CUSTOMER"],
    "/customer/reservations"
  );
  if (!allowed) return null;

  await expireOverduePendingReservations({ userId: auth.user.id });

  const rowsRaw = await prisma.reservation.findMany({
    where: {
      userId: auth.user.id,
      status: { in: ["PENDING", "CONFIRMED", "CHECKED_IN"] },
    },
    orderBy: { createdAt: "desc" },
    include: {
      roomType: true,
      roomUnit: true,
    },
  });

  const rows = rowsRaw.map(serializeReservation);

  return (
    <div>
      <PageHeader
        eyebrow="Reservasi Pelanggan"
        title="Reservasi Aktif & Mendatang"
        subtitle="Daftar reservasi yang sedang menunggu konfirmasi, terkonfirmasi, atau sedang berlangsung milik akun Anda."
        actions={
          <Link href="/customer/explore" className="dash-btn-primary">
            Cari Kamar
          </Link>
        }
      />

      {rows.length === 0 ? (
        <EmptyState
          icon="calendar"
          title="Belum ada reservasi aktif"
          description="Saat Anda memiliki reservasi berstatus menunggu konfirmasi, terkonfirmasi, atau check-in, seluruh rinciannya akan tampil di sini."
          action={
            <Link href="/customer/explore" className="dash-btn-secondary">
              Lihat Pilihan Tipe Kamar
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {rows.map((r) => (
            <div
              key={r.id}
              className="dash-card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="dash-tabular text-base font-bold">
                    {r.reservationCode}
                  </span>
                  <StatusBadge type="reservation" value={r.status} />
                  <StatusBadge type="payment_aggregate" value={r.paymentStatus} />
                </div>
                <p className="text-sm font-medium">
                  {r.roomType?.name || "—"}
                  {r.roomUnit ? ` · Unit ${r.roomUnit.roomNumber}` : " · Unit belum ditetapkan"}
                </p>
                <p className="dash-tabular text-xs" style={{ color: "var(--dash-muted)" }}>
                  {formatDate(r.checkInDate)} — {formatDate(r.checkOutDate)} ·{" "}
                  {r.guestCount} tamu
                </p>
                {r.status === "PENDING" && r.dpDueAt ? (
                  <p className="dash-tabular text-xs font-medium" style={{ color: "var(--dash-accent)" }}>
                    Batas pembayaran uang muka: {formatDateTime(r.dpDueAt)}
                  </p>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 sm:justify-end">
                <div className="text-left sm:text-right">
                  <p className="dash-tabular text-base font-bold">
                    {formatRupiah(r.totalPrice)}
                  </p>
                  <p className="dash-tabular text-xs" style={{ color: "var(--dash-muted)" }}>
                    DP 30%: {formatRupiah(r.dpAmountSnapshot)}
                  </p>
                </div>
                <Link
                  href={`/customer/reservations/${r.id}`}
                  className="dash-btn-secondary !min-h-[38px] !text-xs"
                >
                  Detail & Pembayaran
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function CustomerReservationsPage() {
  return (
    <Suspense fallback={<div className="py-12 text-center text-sm">Memuat daftar reservasi...</div>}>
      <CustomerReservationsContent />
    </Suspense>
  );
}
