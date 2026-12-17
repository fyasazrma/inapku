import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { requirePageAuth } from "@/lib/auth/rbac";
import { prisma } from "@/lib/prisma";
import { serializeReservation } from "@/lib/dashboard/queries";
import { expireOverduePendingReservations } from "@/lib/reservations/availability";
import {
  calculateVerifiedPaidTotal,
  evaluateRefundEligibility,
  hasPendingVerificationDp,
} from "@/lib/reservations/cancellation";
import { PageHeader } from "@/components/dashboard/UiPrimitives";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { DpProofUploadClient } from "@/components/dashboard/customer/DpProofUploadClient";
import { CustomerCancelReservationClient } from "@/components/dashboard/customer/CustomerCancelReservationClient";
import {
  formatDate,
  formatDateTime,
  formatRupiah,
} from "@/components/dashboard/Formatters";

export const metadata = {
  title: "Detail Reservasi — InapKu",
};

async function loadCustomerReservationDetail(reservationId, userId) {
  await expireOverduePendingReservations({ userId });

  // Strict anti-IDOR: hanya ambil jika userId cocok dengan akun pelanggan yang login
  const raw = await prisma.reservation.findFirst({
    where: { id: reservationId, userId },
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

  if (!raw) return null;

  const r = serializeReservation(raw);
  const now = new Date();
  const verifiedPaidTotal = calculateVerifiedPaidTotal(r.payments || []);
  const pendingDpVerification = hasPendingVerificationDp(r.payments || []);

  const serializeAssessment = (a) =>
    a
      ? {
          eligible: a.eligible,
          code: a.code,
          verifiedPaidTotal: a.verifiedPaidTotal,
          refundableAmount: a.refundableAmount,
          refundDeadlineAt: a.refundDeadlineAt ? a.refundDeadlineAt.toISOString() : null,
          reason: a.reason,
        }
      : null;

  const refundEligibility =
    r.status === "CANCELLED" || r.status === "NO_SHOW"
      ? serializeAssessment(
          evaluateRefundEligibility({
            status: r.status,
            cancellationSource: r.cancellationSource,
            checkInDate: r.checkInDate,
            cancelledAt: r.cancelledAt,
            payments: r.payments || [],
          })
        )
      : null;

  const previewEligibility =
    r.status === "PENDING" || r.status === "CONFIRMED"
      ? serializeAssessment(
          evaluateRefundEligibility({
            status: "CANCELLED",
            cancellationSource: "CUSTOMER",
            checkInDate: r.checkInDate,
            cancelledAt: now,
            payments: r.payments || [],
          })
        )
      : null;

  return {
    r,
    verifiedPaidTotal,
    pendingDpVerification,
    refundEligibility,
    previewEligibility,
  };
}

async function ReservationDetailContent({ params }) {
  const { id } = await params;
  const reservationId = Number(id);
  const { allowed, auth } = await requirePageAuth(
    ["CUSTOMER"],
    `/customer/reservations/${id}`
  );
  if (!allowed) return null;

  if (!Number.isInteger(reservationId) || reservationId <= 0) {
    notFound();
  }

  const loaded = await loadCustomerReservationDetail(reservationId, auth.user.id);
  if (!loaded) {
    notFound();
  }

  const {
    r,
    verifiedPaidTotal,
    pendingDpVerification,
    refundEligibility,
    previewEligibility,
  } = loaded;
  const refundPayments = (r.payments || []).filter(
    (p) => p.transactionType === "REFUND"
  );
  const lastRejectedDp = (r.payments || []).find(
    (p) => p.transactionType === "DP" && p.verificationStatus === "REJECTED"
  );
  const pendingDp = (r.payments || []).find(
    (p) =>
      p.transactionType === "DP" &&
      p.verificationStatus === "PENDING_VERIFICATION"
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Detail Reservasi"
        title={r.reservationCode}
        subtitle={`Tipe Kamar ${r.roomType?.name || "—"} · Dibuat ${formatDateTime(r.createdAt)}`}
        actions={
          <Link href="/customer/reservations" className="dash-btn-secondary">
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
        <div className="space-y-6 lg:col-span-2">
          {/* Info Menginap */}
          <div className="dash-card p-6">
            <h2 className="text-base font-bold">Informasi Menginap</h2>
            <dl className="mt-4 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs" style={{ color: "var(--dash-muted)" }}>
                  Nama Tamu
                </dt>
                <dd className="mt-0.5 font-semibold">{r.guestName}</dd>
              </div>
              <div>
                <dt className="text-xs" style={{ color: "var(--dash-muted)" }}>
                  Kontak Tamu
                </dt>
                <dd className="mt-0.5 font-medium">{r.guestPhone}</dd>
              </div>
              <div>
                <dt className="text-xs" style={{ color: "var(--dash-muted)" }}>
                  Check-in / Check-out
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
                  {r.roomUnit
                    ? `Unit ${r.roomUnit.roomNumber}`
                    : "Belum ditetapkan (menunggu konfirmasi resepsionis)"}
                </dd>
              </div>
              {r.dpDueAt ? (
                <div>
                  <dt className="text-xs" style={{ color: "var(--dash-muted)" }}>
                    Tenggat Pembayaran DP (6 jam)
                  </dt>
                  <dd className="dash-tabular mt-0.5 font-semibold">
                    {formatDateTime(r.dpDueAt)}
                  </dd>
                </div>
              ) : null}
              {r.rejectionReason ? (
                <div className="sm:col-span-2">
                  <dt className="text-xs" style={{ color: "var(--dash-danger)" }}>
                    Alasan Penolakan
                  </dt>
                  <dd className="mt-0.5 text-sm">{r.rejectionReason}</dd>
                </div>
              ) : null}
            </dl>
          </div>

          {/* Unggah / Status Bukti Pembayaran DP 30% */}
          <DpProofUploadClient
            reservationId={r.id}
            dpAmount={r.dpAmountSnapshot}
            dpDueAt={r.dpDueAt}
            status={r.status}
            paymentStatus={r.paymentStatus}
            lastRejectedReason={lastRejectedDp?.rejectionReason || null}
            pendingProofUrl={pendingDp?.proofViewUrl || null}
          />

          {/* Pembatalan Mandiri & Status Pengembalian Dana (Refund) */}
          <CustomerCancelReservationClient
            reservationId={r.id}
            reservationCode={r.reservationCode}
            checkInDate={r.checkInDate}
            checkOutDate={r.checkOutDate}
            status={r.status}
            paymentStatus={r.paymentStatus}
            cancellationSource={r.cancellationSource}
            cancelledAt={r.cancelledAt}
            cancellationReason={r.cancellationReason}
            verifiedPaidTotal={verifiedPaidTotal}
            hasPendingDpVerification={pendingDpVerification}
            refundEligibility={refundEligibility}
            previewEligibility={previewEligibility}
            refundPayments={refundPayments}
          />

          {/* Riwayat Transaksi Pembayaran */}
          <div className="dash-card p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold">Informasi & Riwayat Pembayaran</h2>
              <Link
                href="/customer/payments"
                className="text-xs font-semibold hover:underline"
                style={{ color: "var(--dash-accent)" }}
              >
                Lihat semua transaksi
              </Link>
            </div>
            {!r.payments || r.payments.length === 0 ? (
              <p className="mt-3 text-sm" style={{ color: "var(--dash-muted)" }}>
                Belum ada transaksi pembayaran tercatat untuk reservasi ini.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {r.payments.map((p) => (
                  <div
                    key={p.id}
                    className="dash-card-subtle flex flex-wrap items-center justify-between gap-3 p-4"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge type="payment_type" value={p.transactionType} />
                        <StatusBadge
                          type="payment_tx"
                          value={p.verificationStatus}
                        />
                      </div>
                      <p className="text-xs" style={{ color: "var(--dash-muted)" }}>
                        Metode: {p.paymentMethod || "Belum ditetapkan"} ·{" "}
                        {formatDateTime(p.createdAt)}
                      </p>
                      {p.rejectionReason ? (
                        <p className="text-xs" style={{ color: "var(--dash-danger)" }}>
                          Alasan penolakan: {p.rejectionReason}
                        </p>
                      ) : null}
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
                      <div className="dash-tabular text-base font-bold">
                        {formatRupiah(p.amount)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Timeline Status */}
          <div className="dash-card p-6">
            <h2 className="text-base font-bold">Riwayat Status Reservasi</h2>
            {!r.statusHistories || r.statusHistories.length === 0 ? (
              <p className="mt-3 text-sm" style={{ color: "var(--dash-muted)" }}>
                Belum ada catatan perubahan status.
              </p>
            ) : (
              <ol className="mt-4 space-y-3">
                {r.statusHistories.map((h) => (
                  <li
                    key={h.id}
                    className="flex items-start justify-between gap-3 border-l-2 pl-4"
                    style={{ borderColor: "var(--dash-accent)" }}
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge type="reservation" value={h.newStatus} />
                        <span className="text-xs" style={{ color: "var(--dash-muted)" }}>
                          oleh {h.actorName}
                        </span>
                      </div>
                      {h.notes ? (
                        <p className="mt-1 text-xs" style={{ color: "var(--dash-muted)" }}>
                          {h.notes}
                        </p>
                      ) : null}
                    </div>
                    <span className="dash-tabular shrink-0 text-xs" style={{ color: "var(--dash-muted)" }}>
                      {formatDateTime(h.createdAt)}
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>

        {/* Snapshot Harga & Kebijakan */}
        <div className="space-y-4">
          <div className="dash-card p-6">
            <h2 className="text-base font-bold">Snapshot Biaya</h2>
            <p className="mt-1 text-xs" style={{ color: "var(--dash-muted)" }}>
              Harga terkunci saat reservasi dibuat dan tidak terpengaruh pembaruan tarif di masa mendatang.
            </p>
            <dl className="mt-4 space-y-2.5 text-sm">
              <div className="flex justify-between">
                <dt style={{ color: "var(--dash-muted)" }}>Harga / Malam</dt>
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
                <dt style={{ color: "var(--dash-muted)" }}>Sisa 70% (Check-in)</dt>
                <dd className="dash-tabular font-semibold">
                  {formatRupiah(r.remainingAmountSnapshot)}
                </dd>
              </div>
              <div
                className="flex justify-between border-t pt-2.5 text-base font-bold"
                style={{ borderColor: "var(--dash-border)" }}
              >
                <dt>Total Harga</dt>
                <dd className="dash-tabular">{formatRupiah(r.totalPrice)}</dd>
              </div>
            </dl>
          </div>

          <div className="dash-card p-5 text-xs leading-relaxed" style={{ color: "var(--dash-muted)" }}>
            <p className="font-bold" style={{ color: "var(--dash-ink)" }}>
              Ringkasan Kebijakan Pembatalan & Refund
            </p>
            <ul className="mt-2 list-disc space-y-1 pl-4">
              <li>Pembatalan ≥ 24 jam sebelum check-in: refund 100% dari pembayaran terverifikasi.</li>
              <li>Pembatalan &lt; 24 jam sebelum check-in: tidak ada refund.</li>
              <li>Tidak hadir (no-show): DP 30% hangus dan tidak dikembalikan.</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function CustomerReservationDetailPage({ params }) {
  return (
    <Suspense fallback={<div className="py-12 text-center text-sm">Memuat detail reservasi...</div>}>
      <ReservationDetailContent params={params} />
    </Suspense>
  );
}
