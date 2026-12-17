import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { requirePageAuth } from "@/lib/auth/rbac";
import { prisma } from "@/lib/prisma";
import { serializeReservation } from "@/lib/dashboard/queries";
import { expireOverduePendingReservations } from "@/lib/reservations/availability";
import { getReservationPolicyConfig } from "@/lib/reservations/pricing";
import {
  calculateVerifiedPaidTotal,
  canMarkReservationNoShow,
  evaluateRefundEligibility,
  hasActiveRefund,
  hasPendingVerificationDp,
} from "@/lib/reservations/cancellation";
import { PageHeader } from "@/components/dashboard/UiPrimitives";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { WhatsAppDpRecordClient } from "@/components/dashboard/receptionist/WhatsAppDpRecordClient";
import { ReceptionistCancellationRefundClient } from "@/components/dashboard/receptionist/ReceptionistCancellationRefundClient";
import {
  daysBetween,
  formatDate,
  formatDateTime,
  formatRupiah,
} from "@/components/dashboard/Formatters";

export const metadata = {
  title: "Detail Reservasi — Resepsionis InapKu",
};

async function loadReservationDetail(reservationId) {
  // Jalankan lazy expiry agar reservasi WHATSAPP/ONLINE yang melewati tenggat 6 jam langsung berstatus EXPIRED
  await expireOverduePendingReservations();

  const [raw, policy] = await Promise.all([
    prisma.reservation.findUnique({
      where: { id: reservationId },
      include: {
        roomType: true,
        roomUnit: true,
        payments: {
          orderBy: { createdAt: "desc" },
          include: {
            refundRequester: { select: { name: true } },
            refundApprover: { select: { name: true } },
          },
        },
        statusHistories: {
          orderBy: { createdAt: "desc" },
          include: { actor: { select: { name: true } } },
        },
      },
    }),
    getReservationPolicyConfig(),
  ]);

  if (!raw) return null;
  const r = serializeReservation(raw);
  const nowMs = new Date().getTime();
  const isDeadlineActive = Boolean(
    r.dpDueAt && new Date(r.dpDueAt).getTime() > nowMs
  );

  const verifiedPaidTotal = calculateVerifiedPaidTotal(r.payments || []);
  const pendingDpVerification = hasPendingVerificationDp(r.payments || []);
  const activeRefund = hasActiveRefund(r.payments || []);
  const noShowCheck = canMarkReservationNoShow(r.checkInDate, policy.timeZone);

  const rawEligibility = evaluateRefundEligibility({
    status: r.status,
    cancellationSource: r.cancellationSource,
    checkInDate: r.checkInDate,
    cancelledAt: r.cancelledAt,
    payments: r.payments || [],
  });

  const refundEligibility = {
    eligible: rawEligibility.eligible,
    code: rawEligibility.code,
    verifiedPaidTotal: rawEligibility.verifiedPaidTotal,
    refundableAmount: rawEligibility.refundableAmount,
    reason: rawEligibility.reason,
  };

  return {
    r,
    isDeadlineActive,
    verifiedPaidTotal,
    pendingDpVerification,
    activeRefund,
    canMarkNoShow: noShowCheck.allowed,
    refundEligibility,
  };
}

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

  const loaded = await loadReservationDetail(reservationId);
  if (!loaded) notFound();
  const {
    r,
    isDeadlineActive,
    verifiedPaidTotal,
    pendingDpVerification,
    activeRefund,
    canMarkNoShow,
    refundEligibility,
  } = loaded;
  const nights = daysBetween(r.checkInDate, r.checkOutDate);

  const dpPayments = (r.payments || []).filter((p) => p.transactionType === "DP");
  const refundPayments = (r.payments || []).filter(
    (p) => p.transactionType === "REFUND"
  );
  const hasActiveOrVerifiedDp = dpPayments.some((p) =>
    ["PENDING_VERIFICATION", "VERIFIED"].includes(p.verificationStatus)
  );
  const pendingDp = dpPayments.find(
    (p) => p.verificationStatus === "PENDING_VERIFICATION"
  );
  const lastRejectedDp = dpPayments.find(
    (p) => p.verificationStatus === "REJECTED"
  );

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

      <WhatsAppDpRecordClient
        reservationId={r.id}
        reservationCode={r.reservationCode}
        guestName={r.guestName}
        bookingSource={r.bookingSource}
        status={r.status}
        paymentStatus={r.paymentStatus}
        dpAmountSnapshot={r.dpAmountSnapshot}
        dpDueAt={r.dpDueAt}
        hasActiveOrVerifiedDp={hasActiveOrVerifiedDp}
        isDeadlineActive={isDeadlineActive}
        hasRoomUnit={Boolean(r.roomUnit)}
        roomNumber={r.roomUnit?.roomNumber || null}
        lastRejectedReason={lastRejectedDp?.rejectionReason || null}
        pendingProofUrl={pendingDp?.proofViewUrl || null}
      />

      <ReceptionistCancellationRefundClient
        reservationId={r.id}
        reservationCode={r.reservationCode}
        guestName={r.guestName}
        status={r.status}
        cancellationSource={r.cancellationSource}
        cancelledAt={r.cancelledAt}
        cancellationReason={r.cancellationReason}
        verifiedPaidTotal={verifiedPaidTotal}
        hasPendingDpVerification={pendingDpVerification}
        hasActiveRefund={activeRefund}
        refundEligibility={refundEligibility}
        canMarkNoShow={canMarkNoShow}
        refundPayments={refundPayments}
      />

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
                  Tipe Kamar & Jumlah Tamu
                </dt>
                <dd className="mt-0.5 font-semibold">
                  {r.roomType?.name || "—"} · {r.guestCount} tamu
                </dd>
              </div>
              <div>
                <dt className="text-xs" style={{ color: "var(--dash-muted)" }}>
                  Jadwal Menginap
                </dt>
                <dd className="dash-tabular mt-0.5 font-semibold">
                  {formatDate(r.checkInDate)} — {formatDate(r.checkOutDate)}
                  {nights > 0 ? ` (${nights} malam)` : ""}
                </dd>
              </div>
              <div>
                <dt className="text-xs" style={{ color: "var(--dash-muted)" }}>
                  Unit Kamar Fisik
                </dt>
                <dd className="mt-0.5 flex flex-wrap items-center gap-2 font-semibold">
                  <span>
                    {r.roomUnit ? `Unit ${r.roomUnit.roomNumber}` : "Belum ditetapkan"}
                  </span>
                  {r.roomUnit?.status ? (
                    <StatusBadge type="room" value={r.roomUnit.status} />
                  ) : null}
                </dd>
              </div>
              <div>
                <dt className="text-xs" style={{ color: "var(--dash-muted)" }}>
                  Tenggat Pembayaran DP 30%
                </dt>
                <dd className="dash-tabular mt-0.5 font-medium">
                  {r.dpDueAt
                    ? formatDateTime(r.dpDueAt)
                    : r.bookingSource === "WALK_IN"
                      ? "Tanpa tenggat DP (Walk-in)"
                      : "—"}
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
