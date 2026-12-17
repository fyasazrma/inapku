"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ModalDialog } from "../UiPrimitives";
import { StatusBadge } from "../StatusBadge";
import { formatDateTime, formatRupiah } from "../Formatters";

const CANCELLABLE_STATUSES = ["PENDING", "CONFIRMED"];

function formatSourceLabel(source) {
  if (source === "CUSTOMER") return "Pelanggan (CUSTOMER)";
  if (source === "RECEPTIONIST_ADMIN") return "Properti (RECEPTIONIST_ADMIN)";
  return "—";
}

export function ReceptionistCancellationRefundClient({
  reservationId,
  reservationCode,
  guestName,
  status,
  cancellationSource = null,
  cancelledAt = null,
  cancellationReason = null,
  verifiedPaidTotal = 0,
  hasPendingDpVerification = false,
  hasActiveRefund = false,
  refundEligibility = null,
  canMarkNoShow = false,
  refundPayments = [],
}) {
  const router = useRouter();
  const [activeModal, setActiveModal] = useState(null); // "cancel" | "no-show" | "refund" | null

  // Input state terpisah per modal agar tidak saling menimpa & tetap bertahan bila gagal
  const [cancelReason, setCancelReason] = useState("");
  const [noShowReason, setNoShowReason] = useState("");
  const [refundReason, setRefundReason] = useState("");
  const [refundNotes, setRefundNotes] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState("");
  const [banner, setBanner] = useState(null); // { type: "success" | "error", text: string }
  const submittingRef = useRef(false);

  const isCancellableStatus = CANCELLABLE_STATUSES.includes(status);
  const canPropertyCancel = isCancellableStatus && !hasPendingDpVerification;
  const canDoNoShow = status === "CONFIRMED" && canMarkNoShow;
  const canRequestRefund =
    status === "CANCELLED" &&
    Boolean(refundEligibility?.eligible) &&
    verifiedPaidTotal > 0 &&
    !hasActiveRefund;

  const pendingApprovalRefund = refundPayments.find(
    (p) => p.verificationStatus === "PENDING_APPROVAL"
  );
  const verifiedRefund = refundPayments.find(
    (p) => p.verificationStatus === "VERIFIED"
  );

  function openModal(kind) {
    if (submitting) return;
    setModalError("");
    setActiveModal(kind);
  }

  async function submitAction(e, kind) {
    e.preventDefault();
    if (submittingRef.current || submitting) return;

    setModalError("");
    let endpoint = "";
    let payload = {};

    if (kind === "cancel") {
      const trimmed = cancelReason.trim();
      if (trimmed.length < 5) {
        setModalError("Alasan pembatalan properti wajib diisi minimal 5 karakter.");
        return;
      }
      endpoint = `/api/receptionist/reservations/${reservationId}/cancel`;
      payload = { cancellationReason: trimmed };
    } else if (kind === "no-show") {
      const trimmed = noShowReason.trim();
      if (trimmed.length < 5) {
        setModalError("Alasan penandaan NO_SHOW wajib diisi minimal 5 karakter.");
        return;
      }
      endpoint = `/api/receptionist/reservations/${reservationId}/no-show`;
      payload = { reason: trimmed };
    } else if (kind === "refund") {
      const trimmed = refundReason.trim();
      if (trimmed.length < 5) {
        setModalError("Alasan pengajuan refund wajib diisi minimal 5 karakter.");
        return;
      }
      endpoint = `/api/receptionist/reservations/${reservationId}/refunds`;
      // Jangan pernah mengirim nominal/amount dari client; backend menghitung 100% dari ledger VERIFIED
      payload = {
        refundReason: trimmed,
        ...(refundNotes.trim() ? { notes: refundNotes.trim() } : {}),
      };
    } else {
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);

    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(payload),
      });

      let data = null;
      try {
        data = await res.json();
      } catch {
        data = null;
      }

      if (!res.ok || !data?.success) {
        if (res.status === 401) {
          setModalError(
            data?.message || "Sesi Anda telah berakhir. Silakan login kembali."
          );
        } else if (res.status === 403) {
          setModalError(
            data?.message || "Anda tidak memiliki izin melakukan tindakan ini."
          );
        } else if (res.status === 409) {
          setModalError(
            data?.message ||
              "Konflik status (409): tindakan tidak lagi diizinkan pada kondisi reservasi saat ini."
          );
          router.refresh();
        } else if (res.status >= 500) {
          setModalError(
            data?.message ||
              "Terjadi gangguan server. Input Anda dipertahankan; silakan coba lagi."
          );
        } else {
          setModalError(
            data?.message || `Gagal memproses permintaan (HTTP ${res.status}).`
          );
        }
        return;
      }

      setActiveModal(null);
      setBanner({
        type: "success",
        text: data.message || "Tindakan operasional berhasil dicatat.",
      });
      router.refresh();
    } catch {
      setModalError(
        "Koneksi ke server terganggu. Input tidak dikosongkan; silakan coba lagi."
      );
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  const showSection =
    isCancellableStatus ||
    status === "CANCELLED" ||
    status === "NO_SHOW" ||
    refundPayments.length > 0;

  if (!showSection) return null;

  return (
    <div className="space-y-4">
      {banner ? (
        <div
          role="status"
          className="rounded-2xl border p-4 text-sm font-medium"
          style={{
            backgroundColor:
              banner.type === "error"
                ? "var(--dash-danger-soft)"
                : "var(--dash-success-soft)",
            borderColor:
              banner.type === "error"
                ? "var(--dash-danger)"
                : "var(--dash-success)",
            color:
              banner.type === "error"
                ? "var(--dash-danger)"
                : "var(--dash-success)",
          }}
        >
          {banner.text}
        </div>
      ) : null}

      {/* Panel Aksi Pembatalan Properti & No-Show untuk Reservasi Aktif */}
      {isCancellableStatus ? (
        <div className="dash-card space-y-3 p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <h2 className="text-sm font-bold">
                Operasional Pembatalan & Ketidakhadiran (No-Show)
              </h2>
              <p className="text-xs" style={{ color: "var(--dash-muted)" }}>
                Pembayaran terverifikasi saat ini:{" "}
                <strong className="dash-tabular" style={{ color: "var(--dash-ink)" }}>
                  {formatRupiah(verifiedPaidTotal)}
                </strong>
                . Pembatalan oleh properti tidak otomatis membuat refund — pengajuan refund
                dilakukan melalui aksi terpisah.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {canPropertyCancel ? (
                <button
                  type="button"
                  onClick={() => openModal("cancel")}
                  className="dash-btn-danger !min-h-[38px] !px-3.5 !text-xs"
                >
                  Batalkan Reservasi (Properti)
                </button>
              ) : null}
              {canDoNoShow ? (
                <button
                  type="button"
                  onClick={() => openModal("no-show")}
                  className="dash-btn-secondary !min-h-[38px] !px-3.5 !text-xs"
                >
                  Tandai No-Show
                </button>
              ) : null}
            </div>
          </div>

          {hasPendingDpVerification ? (
            <div
              role="note"
              className="rounded-xl border px-3.5 py-2.5 text-xs"
              style={{
                backgroundColor: "var(--dash-accent-soft)",
                borderColor: "var(--dash-accent)",
                color: "var(--dash-ink)",
              }}
            >
              <strong>Pembatalan Ditahan:</strong> Terdapat bukti DP berstatus{" "}
              <strong>PENDING_VERIFICATION</strong>. Selesaikan verifikasi atau penolakan DP
              terlebih dahulu sebelum membatalkan reservasi.
            </div>
          ) : null}
        </div>
      ) : null}

      {/* Panel Status NO_SHOW */}
      {status === "NO_SHOW" ? (
        <div
          className="dash-card space-y-1.5 p-5"
          style={{ borderLeft: "4px solid var(--dash-danger)" }}
        >
          <h2 className="text-sm font-bold">Status: Tamu Tidak Hadir (NO_SHOW)</h2>
          <p className="text-xs" style={{ color: "var(--dash-muted)" }}>
            Sesuai kebijakan InapKu, DP 30% hangus dan tidak dikembalikan. Pengajuan refund
            dilarang untuk reservasi NO_SHOW.
          </p>
        </div>
      ) : null}

      {/* Panel Ringkasan Pembatalan & Pengajuan Refund (CANCELLED) */}
      {status === "CANCELLED" ? (
        <div
          className="dash-card space-y-4 p-5"
          style={{ borderLeft: "4px solid var(--dash-danger)" }}
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm font-bold">
                  Reservasi Dibatalkan & Pengelolaan Refund
                </h2>
                <StatusBadge type="reservation" value="CANCELLED" />
              </div>
              <p className="text-xs" style={{ color: "var(--dash-muted)" }}>
                Sumber: <strong style={{ color: "var(--dash-ink)" }}>{formatSourceLabel(cancellationSource)}</strong> ·{" "}
                Waktu: <strong className="dash-tabular" style={{ color: "var(--dash-ink)" }}>{formatDateTime(cancelledAt)}</strong> ·{" "}
                Terverifikasi: <strong className="dash-tabular" style={{ color: "var(--dash-ink)" }}>{formatRupiah(verifiedPaidTotal)}</strong>
              </p>
              {cancellationReason ? (
                <p className="text-xs" style={{ color: "var(--dash-ink)" }}>
                  Alasan pembatalan: {cancellationReason}
                </p>
              ) : null}
            </div>

            {canRequestRefund ? (
              <button
                type="button"
                onClick={() => openModal("refund")}
                className="dash-btn-primary shrink-0 !min-h-[38px] !px-4 !text-xs"
              >
                {refundPayments.length > 0 ? "Ajukan Ulang Refund" : "Ajukan Refund"}
              </button>
            ) : null}
          </div>

          {pendingApprovalRefund ? (
            <div
              className="rounded-xl border px-3.5 py-2.5 text-xs"
              style={{
                backgroundColor: "var(--dash-accent-soft)",
                borderColor: "var(--dash-accent)",
                color: "var(--dash-ink)",
              }}
            >
              <strong>Pengajuan Refund Aktif (PENDING_APPROVAL):</strong> Permohonan refund
              sebesar{" "}
              <strong className="dash-tabular">
                {formatRupiah(pendingApprovalRefund.amount)}
              </strong>{" "}
              sedang menunggu persetujuan Administrator di menu Persetujuan Refund.
            </div>
          ) : verifiedRefund ? (
            <div
              className="rounded-xl border px-3.5 py-2.5 text-xs"
              style={{
                backgroundColor: "var(--dash-success-soft)",
                borderColor: "var(--dash-success)",
                color: "var(--dash-success)",
              }}
            >
              <strong>Refund Disetujui (VERIFIED):</strong> Pengembalian dana sebesar{" "}
              <strong className="dash-tabular">
                {formatRupiah(verifiedRefund.amount)}
              </strong>{" "}
              telah disetujui Administrator ({verifiedRefund.paymentMethod || "—"}).
            </div>
          ) : !refundEligibility?.eligible ? (
            <div className="dash-card-subtle px-3.5 py-2.5 text-xs" style={{ color: "var(--dash-muted)" }}>
              <strong>Tidak Dapat Mengajukan Refund:</strong>{" "}
              {refundEligibility?.reason || "Reservasi tidak memenuhi syarat pengembalian dana."}
            </div>
          ) : (
            <div className="dash-card-subtle px-3.5 py-2.5 text-xs" style={{ color: "var(--dash-success)" }}>
              <strong>Eligible Refund 100%:</strong> {refundEligibility.reason} Klik{" "}
              <strong>Ajukan Refund</strong> untuk mengirim permohonan ke Administrator.
            </div>
          )}

          {refundPayments.length > 0 ? (
            <div className="space-y-2 pt-1">
              <p className="text-xs font-semibold" style={{ color: "var(--dash-muted)" }}>
                Riwayat Pengajuan Refund ({refundPayments.length})
              </p>
              {refundPayments.map((p) => (
                <div
                  key={p.id}
                  className="dash-card-subtle flex flex-col gap-1.5 p-3.5 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge type="payment_type" value="REFUND" />
                      <StatusBadge type="payment_tx" value={p.verificationStatus} />
                    </div>
                    <span className="dash-tabular font-bold">
                      {formatRupiah(p.amount)}
                    </span>
                  </div>
                  <p style={{ color: "var(--dash-muted)" }}>
                    Diajukan: {formatDateTime(p.createdAt)}
                    {p.requesterName ? ` oleh ${p.requesterName}` : ""}
                    {p.approvedAt
                      ? ` · Keputusan Admin: ${formatDateTime(p.approvedAt)}${p.approverName ? ` (${p.approverName})` : ""}`
                      : ""}
                  </p>
                  {p.refundReason ? (
                    <p style={{ color: "var(--dash-ink)" }}>
                      Alasan pengajuan: {p.refundReason}
                    </p>
                  ) : null}
                  {p.rejectionReason ? (
                    <p style={{ color: "var(--dash-danger)" }}>
                      Alasan penolakan Admin: {p.rejectionReason}
                    </p>
                  ) : null}
                </div>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}

      {/* Modal 1: Property Cancellation */}
      <ModalDialog
        open={activeModal === "cancel"}
        title={`Batalkan Reservasi Properti (${reservationCode})`}
        description="Pembatalan ini dicatat dengan sumber RECEPTIONIST_ADMIN dan melepaskan slot kamar."
        onClose={submitting ? undefined : () => setActiveModal(null)}
        maxWidth="max-w-lg"
      >
        <form onSubmit={(e) => submitAction(e, "cancel")} noValidate className="space-y-4">
          <div className="dash-card-subtle space-y-1.5 p-3.5 text-xs leading-relaxed">
            <p className="font-semibold" style={{ color: "var(--dash-ink)" }}>
              Tamu: {guestName} · Pembayaran Terverifikasi:{" "}
              <span className="dash-tabular">{formatRupiah(verifiedPaidTotal)}</span>
            </p>
            {verifiedPaidTotal > 0 ? (
              <p style={{ color: "var(--dash-success)" }}>
                Pembatalan oleh properti memberikan hak <strong>refund 100%</strong> atas
                pembayaran terverifikasi. Pengajuan refund tidak dibuat otomatis — lakukan
                pengajuan melalui tombol <strong>Ajukan Refund</strong> setelah pembatalan.
              </p>
            ) : (
              <p style={{ color: "var(--dash-muted)" }}>
                Belum ada pembayaran terverifikasi pada reservasi ini, sehingga tidak akan
                ada pengajuan refund otomatis.
              </p>
            )}
          </div>

          {modalError ? (
            <div
              role="alert"
              className="rounded-xl border px-3.5 py-2.5 text-xs font-medium"
              style={{
                backgroundColor: "var(--dash-danger-soft)",
                borderColor: "var(--dash-danger)",
                color: "var(--dash-danger)",
              }}
            >
              {modalError}
            </div>
          ) : null}

          <div>
            <label htmlFor="prop-cancel-reason" className="block text-xs font-semibold">
              Alasan Pembatalan Properti (Wajib, min. 5 karakter) *
            </label>
            <textarea
              id="prop-cancel-reason"
              rows={3}
              required
              maxLength={500}
              disabled={submitting}
              value={cancelReason}
              onChange={(e) => {
                setCancelReason(e.target.value);
                setModalError("");
              }}
              placeholder="Contoh: Perbaikan darurat fasilitas kamar atau kendala operasional properti"
              className="dash-input mt-1 !min-h-[84px]"
            />
          </div>

          <div className="flex flex-wrap justify-end gap-2.5 pt-2">
            <button
              type="button"
              disabled={submitting}
              onClick={() => setActiveModal(null)}
              className="dash-btn-secondary"
            >
              Batal
            </button>
            <button type="submit" disabled={submitting} className="dash-btn-danger">
              {submitting ? "Memproses..." : "Konfirmasi Pembatalan Properti"}
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Modal 2: Mark No-Show */}
      <ModalDialog
        open={activeModal === "no-show"}
        title={`Tandai Tidak Hadir / No-Show (${reservationCode})`}
        description="Gunakan tindakan ini apabila tamu terkonfirmasi tidak hadir pada atau setelah tanggal check-in."
        onClose={submitting ? undefined : () => setActiveModal(null)}
        maxWidth="max-w-lg"
      >
        <form onSubmit={(e) => submitAction(e, "no-show")} noValidate className="space-y-4">
          <div
            className="rounded-xl border p-3.5 text-xs leading-relaxed"
            style={{
              backgroundColor: "var(--dash-danger-soft)",
              borderColor: "var(--dash-danger)",
              color: "var(--dash-danger)",
            }}
          >
            <strong>Peringatan DP Hangus:</strong> Menandai reservasi sebagai{" "}
            <strong>NO_SHOW</strong> berarti DP 30% yang telah dibayarkan (
            <span className="dash-tabular font-bold">
              {formatRupiah(verifiedPaidTotal)}
            </span>
            ) <strong>hangus dan tidak dapat dikembalikan</strong>. Sistem tidak akan
            membuat transaksi refund.
          </div>

          {modalError ? (
            <div
              role="alert"
              className="rounded-xl border px-3.5 py-2.5 text-xs font-medium"
              style={{
                backgroundColor: "var(--dash-danger-soft)",
                borderColor: "var(--dash-danger)",
                color: "var(--dash-danger)",
              }}
            >
              {modalError}
            </div>
          ) : null}

          <div>
            <label htmlFor="noshow-reason" className="block text-xs font-semibold">
              Alasan / Keterangan No-Show (Wajib, min. 5 karakter) *
            </label>
            <textarea
              id="noshow-reason"
              rows={3}
              required
              maxLength={500}
              disabled={submitting}
              value={noShowReason}
              onChange={(e) => {
                setNoShowReason(e.target.value);
                setModalError("");
              }}
              placeholder="Contoh: Tamu tidak hadir hingga tanggal kedatangan dan tidak merespons kontak"
              className="dash-input mt-1 !min-h-[84px]"
            />
          </div>

          <div className="flex flex-wrap justify-end gap-2.5 pt-2">
            <button
              type="button"
              disabled={submitting}
              onClick={() => setActiveModal(null)}
              className="dash-btn-secondary"
            >
              Batal
            </button>
            <button type="submit" disabled={submitting} className="dash-btn-danger">
              {submitting ? "Menyimpan..." : "Konfirmasi Tandai NO_SHOW"}
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Modal 3: Refund Request */}
      <ModalDialog
        open={activeModal === "refund"}
        title={`Ajukan Permohonan Refund (${reservationCode})`}
        description="Permohonan refund akan berstatus PENDING_APPROVAL dan memerlukan persetujuan Administrator."
        onClose={submitting ? undefined : () => setActiveModal(null)}
        maxWidth="max-w-lg"
      >
        <form onSubmit={(e) => submitAction(e, "refund")} noValidate className="space-y-4">
          <div className="dash-card-subtle space-y-1.5 p-3.5 text-xs">
            <div className="flex justify-between gap-2">
              <span style={{ color: "var(--dash-muted)" }}>Kode Reservasi</span>
              <span className="dash-tabular font-bold">{reservationCode}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span style={{ color: "var(--dash-muted)" }}>Nama Tamu</span>
              <span className="font-semibold">{guestName}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span style={{ color: "var(--dash-muted)" }}>Sumber Pembatalan</span>
              <span className="font-semibold">{formatSourceLabel(cancellationSource)}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span style={{ color: "var(--dash-muted)" }}>Pembayaran Terverifikasi</span>
              <span className="dash-tabular font-semibold">
                {formatRupiah(verifiedPaidTotal)}
              </span>
            </div>
            <div
              className="flex justify-between gap-2 border-t pt-1.5 text-sm font-bold"
              style={{ borderColor: "var(--dash-border)" }}
            >
              <span>Nominal Refund Diajukan (100%)</span>
              <span className="dash-tabular" style={{ color: "var(--dash-accent)" }}>
                {formatRupiah(refundEligibility?.refundableAmount ?? verifiedPaidTotal)}
              </span>
            </div>
            <p className="pt-1 text-[11px]" style={{ color: "var(--dash-muted)" }}>
              Nominal final dihitung otomatis oleh server berdasarkan total pembayaran
              VERIFIED dan tidak dapat diubah dari browser.
            </p>
          </div>

          {modalError ? (
            <div
              role="alert"
              className="rounded-xl border px-3.5 py-2.5 text-xs font-medium"
              style={{
                backgroundColor: "var(--dash-danger-soft)",
                borderColor: "var(--dash-danger)",
                color: "var(--dash-danger)",
              }}
            >
              {modalError}
            </div>
          ) : null}

          <div>
            <label htmlFor="refund-req-reason" className="block text-xs font-semibold">
              Alasan Pengajuan Refund (Wajib, min. 5 karakter) *
            </label>
            <textarea
              id="refund-req-reason"
              rows={3}
              required
              maxLength={500}
              disabled={submitting}
              value={refundReason}
              onChange={(e) => {
                setRefundReason(e.target.value);
                setModalError("");
              }}
              placeholder="Contoh: Pembatalan memenuhi syarat refund 100%, mohon persetujuan pencairan ke rekening tamu"
              className="dash-input mt-1 !min-h-[84px]"
            />
          </div>

          <div>
            <label htmlFor="refund-req-notes" className="block text-xs font-semibold">
              Catatan Tambahan (Opsional)
            </label>
            <input
              id="refund-req-notes"
              type="text"
              maxLength={400}
              disabled={submitting}
              value={refundNotes}
              onChange={(e) => setRefundNotes(e.target.value)}
              placeholder="Contoh: Nomor rekening tujuan pengembalian tamu"
              className="dash-input mt-1"
            />
          </div>

          <div className="flex flex-wrap justify-end gap-2.5 pt-2">
            <button
              type="button"
              disabled={submitting}
              onClick={() => setActiveModal(null)}
              className="dash-btn-secondary"
            >
              Batal
            </button>
            <button type="submit" disabled={submitting} className="dash-btn-primary">
              {submitting ? "Mengajukan..." : "Kirim Pengajuan Refund"}
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
