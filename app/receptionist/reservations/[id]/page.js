import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { requirePageAuth } from "@/lib/auth/rbac";
import { prisma } from "@/lib/prisma";
import { serializeReservation } from "@/lib/dashboard/queries";
import { PageHeader } from "@/components/dashboard/UiPrimitives";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import {
  formatDate,
  formatDateTime,
  formatRupiah,
} from "@/components/dashboard/Formatters";

export const metadata = {
  title: "Detail Reservasi — Resepsionis InapKu",
};

async function ReceptionistReservationDetailContent({ params }) {
  const { id } = await params;
  const reservationId = Number(id);
  const { allowed } = await requirePageAuth(
    ["RECEPTIONIST"],
    `/receptionist/reservations/${id}`
  );
  if (!allowed) return null;

  if (!Number.isInteger(reservationId) || reservationId <= 0) {
    notFound();
  }

  const raw = await prisma.reservation.findUnique({
    where: { id: reservationId },
    include: {
      roomType: true,
      roomUnit: true,
      payments: { orderBy: { createdAt: "desc" } },
      statusHistories: {
        orderBy: { createdAt: "desc" },
        include: { actor: { select: { name: true } } },
      },
    },
  });

  if (!raw) notFound();
  const r = serializeReservation(raw);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Detail Operasional Reservasi"
        title={r.reservationCode}
        subtitle={`${r.guestName} · ${r.roomType?.name || "—"}`}
        actions={
          <Link href="/receptionist/reservations" className="dash-btn-secondary">
            Kembali ke Daftar
          </Link>
        }
      />

      <div className="flex flex-wrap gap-2">
        <StatusBadge type="reservation" value={r.status} />
        <StatusBadge type="payment_aggregate" value={r.paymentStatus} />
        <StatusBadge type="booking_source" value={r.bookingSource} />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <div className="dash-card p-6">
            <h2 className="text-base font-bold">Identitas Tamu & Jadwal</h2>
            <dl className="mt-4 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs" style={{ color: "var(--dash-muted)" }}>
                  Nama Tamu
                </dt>
                <dd className="mt-0.5 font-semibold">{r.guestName}</dd>
              </div>
              <div>
                <dt className="text-xs" style={{ color: "var(--dash-muted)" }}>
                  Telepon / Email
                </dt>
                <dd className="mt-0.5 font-medium">
                  {r.guestPhone} {r.guestEmail ? `· ${r.guestEmail}` : ""}
                </dd>
              </div>
              <div>
                <dt className="text-xs" style={{ color: "var(--dash-muted)" }}>
                  Jadwal Menginap
                </dt>
                <dd className="dash-tabular mt-0.5 font-semibold">
                  {formatDate(r.checkInDate)} — {formatDate(r.checkOutDate)}
                </dd>
              </div>
              <div>
                <dt className="text-xs" style={{ color: "var(--dash-muted)" }}>
                  Unit Kamar
                </dt>
                <dd className="mt-0.5 font-semibold">
                  {r.roomUnit ? `Unit ${r.roomUnit.roomNumber}` : "Belum ditetapkan"}
                </dd>
              </div>
            </dl>
          </div>

          <div className="dash-card p-6">
            <h2 className="text-base font-bold">Ledger Transaksi Pembayaran</h2>
            {!r.payments || r.payments.length === 0 ? (
              <p className="mt-3 text-sm" style={{ color: "var(--dash-muted)" }}>
                Belum ada transaksi pembayaran tercatat.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {r.payments.map((p) => (
                  <div
                    key={p.id}
                    className="dash-card-subtle flex flex-wrap items-center justify-between gap-3 p-4"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge type="payment_type" value={p.transactionType} />
                        <StatusBadge type="payment_tx" value={p.verificationStatus} />
                      </div>
                      <p className="mt-1 text-xs" style={{ color: "var(--dash-muted)" }}>
                        Metode: {p.paymentMethod || "—"} · Ref: {p.referenceNumber || "—"} ·{" "}
                        {formatDateTime(p.createdAt)}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      {p.proofViewUrl ? (
                        <a
                          href={p.proofViewUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="dash-btn-secondary !min-h-[34px] !px-3 !text-xs"
                        >
                          Lihat Bukti
                        </a>
                      ) : null}
                      <span className="dash-tabular font-bold">
                        {formatRupiah(p.amount)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="dash-card h-fit space-y-3 p-6">
          <h2 className="text-base font-bold">Snapshot Harga</h2>
          <dl className="space-y-2.5 text-sm">
            <div className="flex justify-between">
              <dt style={{ color: "var(--dash-muted)" }}>Tarif / Malam</dt>
              <dd className="dash-tabular font-semibold">
                {formatRupiah(r.pricePerNightSnapshot)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt style={{ color: "var(--dash-muted)" }}>DP 30%</dt>
              <dd className="dash-tabular font-semibold">
                {formatRupiah(r.dpAmountSnapshot)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt style={{ color: "var(--dash-muted)" }}>Sisa 70%</dt>
              <dd className="dash-tabular font-semibold">
                {formatRupiah(r.remainingAmountSnapshot)}
              </dd>
            </div>
            <div
              className="flex justify-between border-t pt-2.5 text-base font-bold"
              style={{ borderColor: "var(--dash-border)" }}
            >
              <dt>Total</dt>
              <dd className="dash-tabular">{formatRupiah(r.totalPrice)}</dd>
            </div>
          </dl>
          <div className="pt-3 flex flex-col gap-2">
            <Link href="/receptionist/payments" className="dash-btn-secondary w-full !text-xs">
              Buka Antrean Verifikasi DP
            </Link>
            <Link href="/receptionist/assignments" className="dash-btn-secondary w-full !text-xs">
              Buka Penempatan Unit Kamar
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ReceptionistReservationDetailPage({ params }) {
  return (
    <Suspense fallback={<div className="py-12 text-center text-sm">Memuat detail reservasi...</div>}>
      <ReceptionistReservationDetailContent params={params} />
    </Suspense>
  );
}
