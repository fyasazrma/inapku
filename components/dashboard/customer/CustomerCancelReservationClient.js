"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ModalDialog } from "../UiPrimitives";
import { StatusBadge } from "../StatusBadge";
import { formatDate, formatDateTime, formatRupiah } from "../Formatters";

const CANCELLABLE_STATUSES = ["PENDING", "CONFIRMED"];

function formatCancellationSourceLabel(source) {
  if (source === "CUSTOMER") return "Pelanggan";
  if (source === "RECEPTIONIST_ADMIN") return "Pihak Penginapan (Properti)";
  return "—";
}

function getRefundStatusDescription(p) {
  switch (p.verificationStatus) {
    case "PENDING_APPROVAL":
      return "Pengajuan refund telah dikirim oleh resepsionis dan sedang menunggu persetujuan Administrator. Dana belum dicairkan.";
    case "VERIFIED":
      return `Refund telah disetujui dan diproses melalui ${p.paymentMethod || "metode terpilih"}${p.paidAt ? ` pada ${formatDateTime(p.paidAt)}` : ""}.`;
    case "REJECTED":
      return p.rejectionReason
        ? `Pengajuan refund ditolak oleh Administrator. Alasan: ${p.rejectionReason}`
        : "Pengajuan refund ditolak oleh Administrator.";
    case "VOID":
      return p.voidReason
        ? `Transaksi refund dibatalkan (Void). Alasan: ${p.voidReason}`
        : "Transaksi refund dibatalkan (Void).";
    default:
      return "Status refund sedang diproses.";
  }
}

export function CustomerCancelReservationClient({
  reservationId,
  reservationCode,
  checkInDate,
  checkOutDate,
  status,
  paymentStatus,
  cancellationSource = null,
  cancelledAt = null,
  cancellationReason = null,
  verifiedPaidTotal = 0,
  hasPendingDpVerification = false,
  refundEligibility = null,
  previewEligibility = null,
  refundPayments = [],
}) {
  const router = useRouter();
  const [modalOpen, setModalOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const submittingRef = useRef(false);

  const isActiveCancellableStatus = CANCELLABLE_STATUSES.includes(status);
  const canOpenCancelModal =
    isActiveCancellableStatus && !hasPendingDpVerification && !successMessage;

  async function handleConfirmCancel(e) {
    e.preventDefault();
    if (submittingRef.current || submitting) return;

    const trimmed = reason.trim();
    if (trimmed.length < 5) {
      setReasonError("Alasan pembatalan wajib diisi minimal 5 karakter.");
      return;
    }

    setReasonError("");
    setSubmitError("");
    submittingRef.current = true;
    setSubmitting(true);

    try {
      const res = await fetch(`/api/customer/reservations/${reservationId}/cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ cancellationReason: trimmed }),
      });

      let data = null;
      try {
        data = await res.json();
      } catch {
        data = null;
      }

      if (!res.ok || !data?.success) {
        if (res.status === 401) {
          setSubmitError(
            data?.message || "Sesi Anda telah berakhir. Silakan login kembali."
          );
        } else if (res.status === 403) {
          setSubmitError(
            data?.message ||
              "Anda tidak memiliki izin membatalkan reservasi ini."
          );
        } else if (res.status === 409) {
          setSubmitError(
            data?.message ||
              "Reservasi tidak dapat dibatalkan pada status saat ini."
          );
          router.refresh();
        } else if (res.status >= 500) {
          setSubmitError(
            data?.message ||
              "Terjadi gangguan pada server. Alasan pembatalan tetap tersimpan; silakan coba lagi."
          );
        } else {
          setSubmitError(
            data?.message || `Gagal membatalkan reservasi (HTTP ${res.status}).`
          );
        }
        return;
      }

      setModalOpen(false);
      setSuccessMessage(
        data.message || `Reservasi ${reservationCode} berhasil dibatalkan.`
      );
      router.refresh();
    } catch {
      setSubmitError(
        "Koneksi ke server terganggu. Alasan pembatalan tidak dihapus; silakan coba lagi."
      );
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-5">
      {successMessage ? (
        <div
          role="status"
          className="rounded-2xl border p-4 text-sm font-medium"
          style={{
            backgroundColor: "var(--dash-success-soft)",
            borderColor: "var(--dash-success)",
            color: "var(--dash-success)",
          }}
        >
          {successMessage}
        </div>
      ) : null}

      {/* Panel Pembatalan untuk Reservasi Aktif (PENDING / CONFIRMED) */}
      {isActiveCancellableStatus ? (
        <div className="dash-card space-y-4 p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-1">
              <h2 className="text-base font-bold">Pembatalan Reservasi</h2>
              <p className="text-xs" style={{ color: "var(--dash-muted)" }}>
                Check-in{" "}
                <strong className="dash-tabular" style={{ color: "var(--dash-ink)" }}>
                  {formatDate(checkInDate)}
                </strong>{" "}
                — Check-out{" "}
                <strong className="dash-tabular" style={{ color: "var(--dash-ink)" }}>
                  {formatDate(checkOutDate)}
                </strong>{" "}
                · Pembayaran terverifikasi:{" "}
                <strong className="dash-tabular" style={{ color: "var(--dash-ink)" }}>
                  {formatRupiah(verifiedPaidTotal)}
                </strong>
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <StatusBadge type="reservation" value={status} />
              <StatusBadge type="payment_aggregate" value={paymentStatus} />
            </div>
          </div>

          {hasPendingDpVerification ? (
            <div
              role="note"
              className="rounded-xl border px-4 py-3 text-xs leading-relaxed"
              style={{
                backgroundColor: "var(--dash-accent-soft)",
                borderColor: "var(--dash-accent)",
                color: "var(--dash-ink)",
              }}
            >
              <p className="font-bold" style={{ color: "var(--dash-accent)" }}>
                Pembatalan Sementara Tidak Tersedia
              </p>
              <p className="mt-1">
                Bukti pembayaran DP 30% Anda sedang berstatus{" "}
                <strong>Menunggu Verifikasi (PENDING_VERIFICATION)</strong>. Verifikasi
                pembayaran oleh resepsionis harus diselesaikan terlebih dahulu sebelum
                pembatalan dapat diproses.
              </p>
            </div>
          ) : (
            <>
              <div className="dash-card-subtle space-y-1.5 p-4 text-xs leading-relaxed">
                <p className="font-semibold" style={{ color: "var(--dash-ink)" }}>
                  Evaluasi Kebijakan Refund (Acuan 00:00 WIB Tanggal Check-in)
                </p>
                {verifiedPaidTotal <= 0 ? (
                  <p style={{ color: "var(--dash-muted)" }}>
                    Belum ada pembayaran terverifikasi pada reservasi ini. Anda dapat
                    membatalkan reservasi tanpa pengajuan pengembalian dana.
                  </p>
                ) : previewEligibility?.eligible ? (
                  <p style={{ color: "var(--dash-success)" }}>
                    <strong>Memenuhi syarat refund 100%:</strong> Pembatalan saat ini
                    dilakukan minimal 24 jam sebelum pukul 00:00 WIB tanggal check-in
                    {previewEligibility.refundDeadlineAt
                      ? ` (batas akhir: ${formatDateTime(previewEligibility.refundDeadlineAt)})`
                      : ""}
                    . Seluruh pembayaran terverifikasi sebesar{" "}
                    <strong className="dash-tabular">
                      {formatRupiah(verifiedPaidTotal)}
                    </strong>{" "}
                    berhak diajukan pengembalian dana melalui resepsionis.
                  </p>
                ) : (
                  <p style={{ color: "var(--dash-danger)" }}>
                    <strong>Tidak memenuhi syarat refund:</strong> Pembatalan saat ini
                    kurang dari 24 jam sebelum pukul 00:00 WIB tanggal check-in
                    {previewEligibility?.refundDeadlineAt
                      ? ` (batas akhir: ${formatDateTime(previewEligibility.refundDeadlineAt)})`
                      : ""}
                    . Pembayaran terverifikasi sebesar{" "}
                    <strong className="dash-tabular">
                      {formatRupiah(verifiedPaidTotal)}
                    </strong>{" "}
                    tidak dapat dikembalikan apabila Anda membatalkan sekarang.
                  </p>
                )}
              </div>

              {canOpenCancelModal ? (
                <div>
                  <button
                    type="button"
                    onClick={() => {
                      setSubmitError("");
                      setReasonError("");
                      setModalOpen(true);
                    }}
                    className="dash-btn-danger !min-h-[40px] !text-xs"
                  >
                    Batalkan Reservasi
                  </button>
                </div>
              ) : null}
            </>
          )}
        </div>
      ) : null}

      {/* Panel Ringkasan Pembatalan untuk Reservasi CANCELLED */}
      {status === "CANCELLED" ? (
        <div
          className="dash-card space-y-3 p-6"
          style={{ borderLeft: "4px solid var(--dash-danger)" }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold">Informasi Pembatalan Reservasi</h2>
            <StatusBadge type="reservation" value="CANCELLED" />
          </div>
          <dl className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
            <div>
              <dt style={{ color: "var(--dash-muted)" }}>Dibatalkan Oleh</dt>
              <dd className="mt-0.5 font-semibold">
                {formatCancellationSourceLabel(cancellationSource)}
              </dd>
            </div>
            <div>
              <dt style={{ color: "var(--dash-muted)" }}>Waktu Pembatalan</dt>
              <dd className="dash-tabular mt-0.5 font-semibold">
                {formatDateTime(cancelledAt)}
              </dd>
            </div>
            <div>
              <dt style={{ color: "var(--dash-muted)" }}>
                Total Pembayaran Terverifikasi
              </dt>
              <dd className="dash-tabular mt-0.5 font-semibold">
                {formatRupiah(verifiedPaidTotal)}
              </dd>
            </div>
            <div>
              <dt style={{ color: "var(--dash-muted)" }}>Kelayakan Refund</dt>
              <dd
                className="mt-0.5 font-semibold"
                style={{
                  color: refundEligibility?.eligible
                    ? "var(--dash-success)"
                    : "var(--dash-muted)",
                }}
              >
                {refundEligibility?.eligible
                  ? `Berhak Refund 100% (${formatRupiah(refundEligibility.refundableAmount)})`
                  : verifiedPaidTotal <= 0
                    ? "Tidak ada pembayaran untuk direfund"
                    : "Tidak berhak refund (< 24 jam)"}
              </dd>
            </div>
            {cancellationReason ? (
              <div className="sm:col-span-2">
                <dt style={{ color: "var(--dash-muted)" }}>Alasan Pembatalan</dt>
                <dd className="mt-0.5 text-sm">{cancellationReason}</dd>
              </div>
            ) : null}
          </dl>
          {refundEligibility?.reason ? (
            <p className="text-xs" style={{ color: "var(--dash-muted)" }}>
              {refundEligibility.reason}
            </p>
          ) : null}
        </div>
      ) : null}

      {/* Panel Informasi NO_SHOW */}
      {status === "NO_SHOW" ? (
        <div
          className="dash-card space-y-2 p-6"
          style={{ borderLeft: "4px solid var(--dash-danger)" }}
        >
          <h2 className="text-base font-bold">Reservasi Ditandai Tidak Hadir (No-Show)</h2>
          <p className="text-xs leading-relaxed" style={{ color: "var(--dash-muted)" }}>
            Sesuai kebijakan InapKu, ketidakhadiran tamu (NO_SHOW) berbeda dari pembatalan.
            Pembayaran DP 30% yang telah terverifikasi hangus dan tidak dapat dikembalikan.
          </p>
        </div>
      ) : null}

      {/* Panel Status & Histori Refund Customer */}
      {refundPayments.length > 0 || (status === "CANCELLED" && refundEligibility?.eligible) ? (
        <div className="dash-card space-y-4 p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold">Status & Riwayat Pengembalian Dana (Refund)</h2>
              <p className="mt-0.5 text-xs" style={{ color: "var(--dash-muted)" }}>
                Refund diproses 2 tahap: pengajuan oleh resepsionis dan persetujuan oleh Administrator.
              </p>
            </div>
            <StatusBadge type="payment_aggregate" value={paymentStatus} />
          </div>

          {refundPayments.length === 0 ? (
            <div className="dash-card-subtle p-4 text-xs leading-relaxed" style={{ color: "var(--dash-muted)" }}>
              Reservasi Anda memenuhi syarat refund 100% sebesar{" "}
              <strong className="dash-tabular" style={{ color: "var(--dash-ink)" }}>
                {formatRupiah(refundEligibility?.refundableAmount)}
              </strong>
              . Pengajuan refund belum dicatat — tim resepsionis akan segera mengajukan
              permohonan refund ke Administrator. Dana belum dicairkan sebelum berstatus{" "}
              <strong>Terverifikasi (VERIFIED)</strong>.
            </div>
          ) : (
            <div className="space-y-3">
              {refundPayments.map((p) => (
                <div
                  key={p.id}
                  className="dash-card-subtle space-y-2 p-4 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge type="payment_type" value="REFUND" />
                      <StatusBadge type="payment_tx" value={p.verificationStatus} />
                    </div>
                    <span className="dash-tabular text-base font-bold">
                      {formatRupiah(p.amount)}
                    </span>
                  </div>

                  <p style={{ color: "var(--dash-ink)" }}>
                    {getRefundStatusDescription(p)}
                  </p>

                  <dl className="grid grid-cols-1 gap-2 pt-1 sm:grid-cols-2" style={{ color: "var(--dash-muted)" }}>
                    <div>
                      <dt className="text-[11px]">Waktu Pengajuan</dt>
                      <dd className="dash-tabular font-medium" style={{ color: "var(--dash-ink)" }}>
                        {formatDateTime(p.createdAt)}
                      </dd>
                    </div>
                    {p.approvedAt ? (
                      <div>
                        <dt className="text-[11px]">
                          {p.verificationStatus === "VERIFIED"
                            ? "Waktu Persetujuan & Pencairan"
                            : "Waktu Keputusan Admin"}
                        </dt>
                        <dd className="dash-tabular font-medium" style={{ color: "var(--dash-ink)" }}>
                          {formatDateTime(p.approvedAt)}
                        </dd>
                      </div>
                    ) : null}
                    {p.refundReason ? (
                      <div className="sm:col-span-2">
                        <dt className="text-[11px]">Alasan Pengajuan Refund</dt>
                        <dd style={{ color: "var(--dash-ink)" }}>{p.refundReason}</dd>
                      </div>
                    ) : null}
                    {p.verificationStatus === "REJECTED" && p.rejectionReason ? (
                      <div className="sm:col-span-2">
                        <dt className="text-[11px]" style={{ color: "var(--dash-danger)" }}>
                          Alasan Penolakan Admin
                        </dt>
                        <dd className="font-medium" style={{ color: "var(--dash-danger)" }}>
                          {p.rejectionReason}
                        </dd>
                      </div>
                    ) : null}
                  </dl>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : null}

      {/* Modal Konfirmasi Pembatalan Customer */}
      <ModalDialog
        open={modalOpen}
        title={`Konfirmasi Pembatalan (${reservationCode})`}
        description="Tindakan pembatalan bersifat permanen dan tidak dapat dibatalkan kembali."
        onClose={submitting ? undefined : () => setModalOpen(false)}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleConfirmCancel} noValidate className="space-y-4">
          <div
            className="rounded-xl border p-3.5 text-xs leading-relaxed"
            style={{
              backgroundColor: "var(--dash-danger-soft)",
              borderColor: "var(--dash-danger)",
              color: "var(--dash-danger)",
            }}
          >
            <strong>Peringatan Permanen:</strong> Setelah dibatalkan, reservasi tidak dapat
            diaktifkan kembali dan slot kamar akan dilepas.
          </div>

          <div className="dash-card-subtle space-y-1.5 p-3.5 text-xs">
            <div className="flex justify-between gap-2">
              <span style={{ color: "var(--dash-muted)" }}>Jadwal Menginap</span>
              <span className="dash-tabular font-semibold">
                {formatDate(checkInDate)} — {formatDate(checkOutDate)}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span style={{ color: "var(--dash-muted)" }}>Pembayaran Terverifikasi</span>
              <span className="dash-tabular font-semibold">
                {formatRupiah(verifiedPaidTotal)}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span style={{ color: "var(--dash-muted)" }}>Evaluasi Kebijakan 24 Jam</span>
              <span
                className="font-semibold"
                style={{
                  color:
                    verifiedPaidTotal <= 0
                      ? "var(--dash-muted)"
                      : previewEligibility?.eligible
                        ? "var(--dash-success)"
                        : "var(--dash-danger)",
                }}
              >
                {verifiedPaidTotal <= 0
                  ? "Tidak ada refund (Rp0)"
                  : previewEligibility?.eligible
                    ? `Eligible Refund 100% (${formatRupiah(verifiedPaidTotal)})`
                    : "Tidak Berhak Refund (< 24 jam)"}
              </span>
            </div>
          </div>

          {submitError ? (
            <div
              role="alert"
              className="rounded-xl border px-3.5 py-2.5 text-xs font-medium"
              style={{
                backgroundColor: "var(--dash-danger-soft)",
                borderColor: "var(--dash-danger)",
                color: "var(--dash-danger)",
              }}
            >
              {submitError}
            </div>
          ) : null}

          <div>
            <label htmlFor="customer-cancel-reason" className="block text-xs font-semibold">
              Alasan Pembatalan (Wajib, minimal 5 karakter) *
            </label>
            <textarea
              id="customer-cancel-reason"
              rows={3}
              required
              maxLength={500}
              disabled={submitting}
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                setReasonError("");
                setSubmitError("");
              }}
              placeholder="Jelaskan alasan pembatalan reservasi Anda..."
              className="dash-input mt-1 !min-h-[84px]"
            />
            {reasonError ? (
              <p className="mt-1 text-xs" style={{ color: "var(--dash-danger)" }}>
                {reasonError}
              </p>
            ) : null}
          </div>

          <div className="flex flex-wrap justify-end gap-2.5 pt-2">
            <button
              type="button"
              disabled={submitting}
              onClick={() => setModalOpen(false)}
              className="dash-btn-secondary"
            >
              Kembali
            </button>
            <button type="submit" disabled={submitting} className="dash-btn-danger">
              {submitting ? "Memproses Pembatalan..." : "Ya, Batalkan Reservasi"}
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
