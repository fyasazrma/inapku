"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { StatusBadge } from "../StatusBadge";
import { EmptyState, ModalDialog } from "../UiPrimitives";
import { formatDate, formatDateTime, formatRupiah } from "../Formatters";

const STATUS_TABS = [
  { key: "ALL", label: "Semua" },
  { key: "PENDING_APPROVAL", label: "Menunggu Keputusan" },
  { key: "VERIFIED", label: "Disetujui" },
  { key: "REJECTED", label: "Ditolak" },
  { key: "VOID", label: "Void" },
];

function formatCancellationSource(source) {
  if (source === "CUSTOMER") return "Pelanggan (CUSTOMER)";
  if (source === "RECEPTIONIST_ADMIN") return "Properti (RECEPTIONIST_ADMIN)";
  return "—";
}

function getStatusNote(r) {
  switch (r.verificationStatus) {
    case "PENDING_APPROVAL":
      return {
        tone: "accent",
        label: "Menunggu keputusan Admin — dana belum dicairkan.",
      };
    case "VERIFIED":
      return {
        tone: "success",
        label: `Disetujui & diproses via ${r.paymentMethod || "—"}${r.referenceNumber ? ` (Ref: ${r.referenceNumber})` : ""}${r.paidAt ? ` pada ${formatDateTime(r.paidAt)}` : ""}.`,
      };
    case "REJECTED":
      return {
        tone: "danger",
        label: r.rejectionReason
          ? `Ditolak oleh Admin — Alasan: ${r.rejectionReason}`
          : "Ditolak oleh Admin.",
      };
    case "VOID":
      return {
        tone: "neutral",
        label: r.voidReason
          ? `Dibatalkan (Void) / tidak berlaku — Alasan: ${r.voidReason}`
          : "Dibatalkan (Void) / tidak berlaku.",
      };
    default:
      return { tone: "neutral", label: "—" };
  }
}

export function AdminRefundsClient({ initialRefunds = [] }) {
  const router = useRouter();
  const [refunds, setRefunds] = useState(initialRefunds);
  const [activeTab, setActiveTab] = useState("ALL");

  const [approveTarget, setApproveTarget] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState("BANK_TRANSFER");
  const [referenceNumber, setReferenceNumber] = useState("");
  const [approveError, setApproveError] = useState("");

  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState("");
  const [rejectError, setRejectError] = useState("");

  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", text: "" });
  const submittingRef = useRef(false);

  const counts = useMemo(() => {
    const map = { ALL: refunds.length, PENDING_APPROVAL: 0, VERIFIED: 0, REJECTED: 0, VOID: 0 };
    for (const item of refunds) {
      if (map[item.verificationStatus] !== undefined) {
        map[item.verificationStatus] += 1;
      }
    }
    return map;
  }, [refunds]);

  const visibleRefunds = useMemo(() => {
    if (activeTab === "ALL") return refunds;
    return refunds.filter((r) => r.verificationStatus === activeTab);
  }, [refunds, activeTab]);

  async function submitApprove(e) {
    e.preventDefault();
    if (!approveTarget || submittingRef.current || busy) return;

    submittingRef.current = true;
    setBusy(true);
    setApproveError("");
    setFeedback({ type: "", text: "" });

    const trimmedRef = referenceNumber.trim() || null;

    try {
      const res = await fetch(`/api/admin/refunds/${approveTarget.id}/approve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          paymentMethod,
          referenceNumber: trimmedRef,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success) {
        setApproveError(
          data?.message || `Gagal menyetujui permohonan refund (HTTP ${res.status}).`
        );
        if (res.status === 409) router.refresh();
        return;
      }

      const nowIso = new Date().toISOString();
      setRefunds((prev) =>
        prev.map((r) =>
          r.id === approveTarget.id
            ? {
                ...r,
                verificationStatus: "VERIFIED",
                paymentMethod,
                referenceNumber: trimmedRef,
                approvedAt: nowIso,
                paidAt: nowIso,
                reservation: r.reservation
                  ? { ...r.reservation, paymentStatus: data.paymentStatus || "REFUNDED" }
                  : r.reservation,
              }
            : r
        )
      );
      setApproveTarget(null);
      setReferenceNumber("");
      setFeedback({
        type: "success",
        text: data.message || "Refund berhasil disetujui dan tercatat di audit log.",
      });
      router.refresh();
    } catch {
      setApproveError("Koneksi terganggu. Silakan coba lagi.");
    } finally {
      submittingRef.current = false;
      setBusy(false);
    }
  }

  async function submitReject(e) {
    e.preventDefault();
    if (!rejectTarget || submittingRef.current || busy) return;

    const trimmedReason = rejectReason.trim();
    if (trimmedReason.length < 5) {
      setRejectError("Alasan penolakan refund wajib diisi minimal 5 karakter.");
      return;
    }

    submittingRef.current = true;
    setBusy(true);
    setRejectError("");
    setFeedback({ type: "", text: "" });

    try {
      const res = await fetch(`/api/admin/refunds/${rejectTarget.id}/reject`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ reason: trimmedReason }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success) {
        // Pertahankan rejectReason bila API gagal
        setRejectError(
          data?.message || `Gagal menolak permohonan refund (HTTP ${res.status}).`
        );
        if (res.status === 409) router.refresh();
        return;
      }

      const nowIso = new Date().toISOString();
      setRefunds((prev) =>
        prev.map((r) =>
          r.id === rejectTarget.id
            ? {
                ...r,
                verificationStatus: "REJECTED",
                rejectionReason: trimmedReason,
                approvedAt: nowIso,
              }
            : r
        )
      );
      setRejectTarget(null);
      setRejectReason("");
      setFeedback({
        type: "success",
        text: data.message || "Permohonan refund ditolak dan tercatat di audit log.",
      });
      router.refresh();
    } catch {
      // Pertahankan rejectReason bila terjadi network error
      setRejectError("Koneksi terganggu. Alasan penolakan tetap tersimpan; silakan coba lagi.");
    } finally {
      submittingRef.current = false;
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <div
        className="rounded-2xl border p-4 text-xs leading-relaxed"
        style={{
          borderColor: "var(--dash-border-strong)",
          backgroundColor: "var(--dash-surface)",
          color: "var(--dash-muted)",
        }}
      >
        <strong style={{ color: "var(--dash-ink)" }}>
          Kebijakan Refund 2-Tahap (CONFIRMED):
        </strong>{" "}
        Receptionist mengajukan permohonan refund, sedangkan Administrator menyetujui atau
        menolak. Refund 100% dari pembayaran <strong>VERIFIED</strong> berlaku untuk
        pembatalan Customer ≥ 24 jam sebelum pukul 00:00 WIB tanggal check-in atau
        pembatalan oleh properti. Refund <strong>dilarang</strong> untuk reservasi{" "}
        <code className="font-mono">NO_SHOW</code> (DP 30% hangus). SLA pemrosesan dana
        refund masih berstatus <strong>TBD</strong>.
      </div>

      {/* Filter Tabs Status Refund */}
      <div className="flex flex-wrap gap-2">
        {STATUS_TABS.map((t) => {
          const active = activeTab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setActiveTab(t.key)}
              className="inline-flex min-h-[38px] items-center rounded-full border px-3.5 text-xs font-semibold cursor-pointer"
              style={{
                backgroundColor: active ? "var(--dash-accent)" : "var(--dash-surface)",
                color: active ? "var(--dash-accent-contrast)" : "var(--dash-ink)",
                borderColor: active ? "var(--dash-accent)" : "var(--dash-border-strong)",
              }}
            >
              {t.label} ({counts[t.key] ?? 0})
            </button>
          );
        })}
      </div>

      {feedback.text ? (
        <div
          role="status"
          className="rounded-xl border px-4 py-3 text-sm font-medium"
          style={{
            backgroundColor:
              feedback.type === "error"
                ? "var(--dash-danger-soft)"
                : "var(--dash-success-soft)",
            borderColor:
              feedback.type === "error"
                ? "var(--dash-danger)"
                : "var(--dash-success)",
            color:
              feedback.type === "error"
                ? "var(--dash-danger)"
                : "var(--dash-success)",
          }}
        >
          {feedback.text}
        </div>
      ) : null}

      {visibleRefunds.length === 0 ? (
        <EmptyState
          icon="refund"
          title="Tidak ada permohonan refund pada filter ini"
          description="Permohonan refund yang diajukan oleh Resepsionis akan masuk ke antrean persetujuan Administrator di sini."
        />
      ) : (
        <div className="space-y-4">
          {visibleRefunds.map((r) => {
            const statusNote = getStatusNote(r);
            const isAmountExact = Number(r.amount) === Number(r.verifiedPaidTotal);
            return (
              <div key={r.id} className="dash-card space-y-4 p-5">
                {/* Baris Atas: Identitas Reservasi, Status, & Nominal */}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/admin/reservations/${r.reservationId}`}
                        className="dash-tabular text-sm font-bold hover:underline"
                        style={{ color: "var(--dash-accent)" }}
                      >
                        {r.reservation?.reservationCode || `Res #${r.reservationId}`}
                      </Link>
                      <StatusBadge type="payment_tx" value={r.verificationStatus} />
                      {r.reservation?.status ? (
                        <StatusBadge type="reservation" value={r.reservation.status} />
                      ) : null}
                      {r.reservation?.bookingSource ? (
                        <StatusBadge
                          type="booking_source"
                          value={r.reservation.bookingSource}
                        />
                      ) : null}
                    </div>
                    <p className="text-sm font-semibold">
                      {r.reservation?.guestName || "Tamu"}
                      {r.reservation?.guestPhone ? ` · ${r.reservation.guestPhone}` : ""}
                      {r.reservation?.guestEmail ? ` · ${r.reservation.guestEmail}` : ""}
                    </p>
                    <p className="dash-tabular text-xs" style={{ color: "var(--dash-muted)" }}>
                      {r.reservation?.roomTypeName || "Tipe Kamar"}
                      {r.reservation?.roomNumber ? ` · Unit ${r.reservation.roomNumber}` : ""}
                      {r.reservation?.checkInDate
                        ? ` · ${formatDate(r.reservation.checkInDate)} — ${formatDate(r.reservation.checkOutDate)}`
                        : ""}
                    </p>
                  </div>

                  <div className="flex flex-col items-start gap-2 sm:items-end">
                    <div className="text-left sm:text-right">
                      <p className="text-[11px]" style={{ color: "var(--dash-muted)" }}>
                        Nominal Refund Diajukan (Read-only)
                      </p>
                      <p className="dash-tabular text-xl font-bold">
                        {formatRupiah(r.amount)}
                      </p>
                      <p className="dash-tabular text-[11px]" style={{ color: "var(--dash-muted)" }}>
                        Total Pembayaran VERIFIED: <strong>{formatRupiah(r.verifiedPaidTotal)}</strong>
                        {!isAmountExact ? " (Tidak cocok!)" : " (100% sesuai)"}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Status Banner Spesifik (PENDING_APPROVAL / VERIFIED / REJECTED / VOID) */}
                <div
                  className="rounded-xl border px-3.5 py-2.5 text-xs font-medium"
                  style={{
                    backgroundColor:
                      statusNote.tone === "success"
                        ? "var(--dash-success-soft)"
                        : statusNote.tone === "danger"
                          ? "var(--dash-danger-soft)"
                          : statusNote.tone === "accent"
                            ? "var(--dash-accent-soft)"
                            : "var(--dash-surface-2)",
                    borderColor:
                      statusNote.tone === "success"
                        ? "var(--dash-success)"
                        : statusNote.tone === "danger"
                          ? "var(--dash-danger)"
                          : statusNote.tone === "accent"
                            ? "var(--dash-accent)"
                            : "var(--dash-border)",
                    color:
                      statusNote.tone === "success"
                        ? "var(--dash-success)"
                        : statusNote.tone === "danger"
                          ? "var(--dash-danger)"
                          : statusNote.tone === "accent"
                            ? "var(--dash-ink)"
                            : "var(--dash-muted)",
                  }}
                >
                  {statusNote.label}
                </div>

                {/* Detail Pembatalan, Kelayakan 24 Jam, & Pengajuan Refund */}
                <dl className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2 lg:grid-cols-3">
                  <div className="dash-card-subtle p-3">
                    <dt style={{ color: "var(--dash-muted)" }}>Sumber & Waktu Pembatalan</dt>
                    <dd className="mt-1 font-semibold">
                      {formatCancellationSource(r.reservation?.cancellationSource)}
                    </dd>
                    <dd className="dash-tabular mt-0.5" style={{ color: "var(--dash-muted)" }}>
                      {formatDateTime(r.reservation?.cancelledAt)}
                    </dd>
                    {r.reservation?.cancellationReason ? (
                      <dd className="mt-1" style={{ color: "var(--dash-ink)" }}>
                        Alasan: {r.reservation.cancellationReason}
                      </dd>
                    ) : null}
                  </div>

                  <div className="dash-card-subtle p-3">
                    <dt style={{ color: "var(--dash-muted)" }}>
                      Evaluasi Kelayakan (Aturan 24 Jam)
                    </dt>
                    <dd
                      className="mt-1 font-semibold"
                      style={{
                        color: r.eligibility?.eligible
                          ? "var(--dash-success)"
                          : "var(--dash-danger)",
                      }}
                    >
                      {r.eligibility?.eligible ? "Memenuhi Syarat (Eligible)" : "Tidak Memenuhi Syarat"}
                    </dd>
                    <dd className="mt-0.5 leading-relaxed" style={{ color: "var(--dash-muted)" }}>
                      {r.eligibility?.reason || "—"}
                    </dd>
                    {r.eligibility?.refundDeadlineAt ? (
                      <dd className="dash-tabular mt-1 text-[11px]" style={{ color: "var(--dash-muted)" }}>
                        Batas 24 jam: {formatDateTime(r.eligibility.refundDeadlineAt)}
                      </dd>
                    ) : null}
                  </div>

                  <div className="dash-card-subtle p-3">
                    <dt style={{ color: "var(--dash-muted)" }}>Pengajuan & Keputusan</dt>
                    <dd className="mt-1 font-semibold">
                      Pengaju: {r.requesterName || "Resepsionis"}
                    </dd>
                    <dd className="dash-tabular mt-0.5" style={{ color: "var(--dash-muted)" }}>
                      Diajukan: {formatDateTime(r.createdAt)}
                    </dd>
                    <dd className="mt-1" style={{ color: "var(--dash-ink)" }}>
                      Alasan refund: {r.refundReason || "—"}
                    </dd>
                    {r.approvedAt ? (
                      <dd className="dash-tabular mt-1 text-[11px]" style={{ color: "var(--dash-muted)" }}>
                        Diputuskan: {formatDateTime(r.approvedAt)}
                        {r.approverName ? ` (${r.approverName})` : ""}
                      </dd>
                    ) : null}
                  </div>
                </dl>

                {/* Tombol Aksi Khusus PENDING_APPROVAL */}
                {r.verificationStatus === "PENDING_APPROVAL" ? (
                  <div
                    className="flex flex-wrap items-center justify-end gap-2.5 border-t pt-3"
                    style={{ borderColor: "var(--dash-border)" }}
                  >
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        setRejectTarget(r);
                        setRejectReason("");
                        setRejectError("");
                      }}
                      className="dash-btn-danger !min-h-[38px] !px-4 !text-xs"
                    >
                      Tolak Refund
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        setApproveTarget(r);
                        setPaymentMethod("BANK_TRANSFER");
                        setReferenceNumber("");
                        setApproveError("");
                      }}
                      className="dash-btn-primary !min-h-[38px] !px-4 !text-xs"
                    >
                      Setujui Refund
                    </button>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Setujui Refund */}
      <ModalDialog
        open={Boolean(approveTarget)}
        title="Setujui Permohonan Refund"
        description="Metode pengembalian wajib ditetapkan saat refund disetujui (VERIFIED). Nominal refund bersifat tetap sesuai perhitungan server."
        onClose={busy ? undefined : () => setApproveTarget(null)}
        maxWidth="max-w-lg"
      >
        <form onSubmit={submitApprove} noValidate className="space-y-4">
          <div className="dash-card-subtle space-y-1.5 p-3.5 text-xs">
            <div className="flex justify-between gap-2">
              <span style={{ color: "var(--dash-muted)" }}>Kode Reservasi</span>
              <span className="dash-tabular font-bold">
                {approveTarget?.reservation?.reservationCode}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span style={{ color: "var(--dash-muted)" }}>Nama Tamu</span>
              <span className="font-semibold">{approveTarget?.reservation?.guestName}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span style={{ color: "var(--dash-muted)" }}>Sumber Pembatalan</span>
              <span className="font-semibold">
                {formatCancellationSource(approveTarget?.reservation?.cancellationSource)}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span style={{ color: "var(--dash-muted)" }}>Pembayaran VERIFIED</span>
              <span className="dash-tabular font-semibold">
                {formatRupiah(approveTarget?.verifiedPaidTotal)}
              </span>
            </div>
            <div
              className="flex justify-between gap-2 border-t pt-1.5 text-sm font-bold"
              style={{ borderColor: "var(--dash-border)" }}
            >
              <span>Nominal Refund (Tetap)</span>
              <span className="dash-tabular" style={{ color: "var(--dash-accent)" }}>
                {formatRupiah(approveTarget?.amount)}
              </span>
            </div>
            <p className="pt-1" style={{ color: "var(--dash-muted)" }}>
              Alasan pengajuan: {approveTarget?.refundReason}
            </p>
          </div>

          {approveError ? (
            <div
              role="alert"
              className="rounded-xl border px-3.5 py-2.5 text-xs font-medium"
              style={{
                backgroundColor: "var(--dash-danger-soft)",
                borderColor: "var(--dash-danger)",
                color: "var(--dash-danger)",
              }}
            >
              {approveError}
            </div>
          ) : null}

          <div>
            <label htmlFor="ref-method" className="block text-xs font-semibold">
              Metode Pengembalian Dana *
            </label>
            <select
              id="ref-method"
              value={paymentMethod}
              disabled={busy}
              onChange={(e) => setPaymentMethod(e.target.value)}
              className="dash-input mt-1"
            >
              <option value="BANK_TRANSFER">Transfer Bank (BANK_TRANSFER)</option>
              <option value="CASH">Tunai (CASH)</option>
              <option value="QRIS">QRIS</option>
            </select>
          </div>

          <div>
            <label htmlFor="ref-no" className="block text-xs font-semibold">
              Nomor Referensi Pengembalian (Opsional)
            </label>
            <input
              id="ref-no"
              type="text"
              maxLength={120}
              disabled={busy}
              value={referenceNumber}
              onChange={(e) => setReferenceNumber(e.target.value)}
              placeholder="Nomor bukti transfer / transaksi refund"
              className="dash-input mt-1"
            />
          </div>

          <div className="flex flex-wrap justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setApproveTarget(null)}
              disabled={busy}
              className="dash-btn-secondary"
            >
              Batal
            </button>
            <button type="submit" disabled={busy} className="dash-btn-primary">
              {busy ? "Menyetujui..." : "Konfirmasi Setujui Refund"}
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Modal Tolak Refund */}
      <ModalDialog
        open={Boolean(rejectTarget)}
        title={`Tolak Permohonan Refund (${rejectTarget?.reservation?.reservationCode || ""})`}
        description="Penolakan akan mencatat alasan secara permanen pada transaksi refund dan audit log."
        onClose={busy ? undefined : () => setRejectTarget(null)}
        maxWidth="max-w-lg"
      >
        <form onSubmit={submitReject} noValidate className="space-y-4">
          <div className="dash-card-subtle space-y-1 p-3.5 text-xs">
            <p className="font-semibold">
              {rejectTarget?.reservation?.guestName} —{" "}
              <span className="dash-tabular">{formatRupiah(rejectTarget?.amount)}</span>
            </p>
            <p style={{ color: "var(--dash-muted)" }}>
              Alasan pengajuan: {rejectTarget?.refundReason}
            </p>
          </div>

          {rejectError ? (
            <div
              role="alert"
              className="rounded-xl border px-3.5 py-2.5 text-xs font-medium"
              style={{
                backgroundColor: "var(--dash-danger-soft)",
                borderColor: "var(--dash-danger)",
                color: "var(--dash-danger)",
              }}
            >
              {rejectError}
            </div>
          ) : null}

          <div>
            <label htmlFor="ref-rej-reason" className="block text-xs font-semibold">
              Alasan Penolakan (Wajib, minimal 5 karakter) *
            </label>
            <textarea
              id="ref-rej-reason"
              rows={3}
              required
              maxLength={500}
              disabled={busy}
              value={rejectReason}
              onChange={(e) => {
                setRejectReason(e.target.value);
                setRejectError("");
              }}
              placeholder="Jelaskan alasan penolakan permohonan refund"
              className="dash-input mt-1 !min-h-[84px]"
            />
          </div>

          <div className="flex flex-wrap justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setRejectTarget(null)}
              disabled={busy}
              className="dash-btn-secondary"
            >
              Batal
            </button>
            <button type="submit" disabled={busy} className="dash-btn-danger">
              {busy ? "Menolak..." : "Konfirmasi Tolak Refund"}
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
