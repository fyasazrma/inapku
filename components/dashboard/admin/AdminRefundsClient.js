"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { StatusBadge } from "../StatusBadge";
import { EmptyState, ModalDialog } from "../UiPrimitives";
import { formatDateTime, formatRupiah } from "../Formatters";

export function AdminRefundsClient({ initialRefunds = [] }) {
  const router = useRouter();
  const [refunds, setRefunds] = useState(initialRefunds);
  const [approveTarget, setApproveTarget] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState("BANK_TRANSFER");
  const [referenceNumber, setReferenceNumber] = useState("");
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  async function submitApprove(e) {
    e.preventDefault();
    if (!approveTarget) return;
    setBusy(true);
    setFeedback({ type: "", text: "" });
    try {
      const res = await fetch(`/api/admin/refunds/${approveTarget.id}/approve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          paymentMethod,
          referenceNumber: referenceNumber.trim() || null,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setFeedback({
          type: "error",
          text: data.message || "Gagal menyetujui permohonan refund.",
        });
        return;
      }
      setRefunds((prev) =>
        prev.map((r) =>
          r.id === approveTarget.id
            ? {
                ...r,
                verificationStatus: "VERIFIED",
                paymentMethod,
                referenceNumber: referenceNumber.trim() || null,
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
      setFeedback({ type: "error", text: "Koneksi terganggu." });
    } finally {
      setBusy(false);
    }
  }

  async function submitReject(e) {
    e.preventDefault();
    if (!rejectTarget) return;
    if (rejectReason.trim().length < 5) {
      setFeedback({
        type: "error",
        text: "Alasan penolakan refund wajib diisi minimal 5 karakter.",
      });
      return;
    }
    setBusy(true);
    setFeedback({ type: "", text: "" });
    try {
      const res = await fetch(`/api/admin/refunds/${rejectTarget.id}/reject`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ reason: rejectReason.trim() }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setFeedback({
          type: "error",
          text: data.message || "Gagal menolak permohonan refund.",
        });
        return;
      }
      setRefunds((prev) =>
        prev.map((r) =>
          r.id === rejectTarget.id
            ? {
                ...r,
                verificationStatus: "REJECTED",
                rejectionReason: rejectReason.trim(),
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
      setFeedback({ type: "error", text: "Koneksi terganggu." });
    } finally {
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
        Receptionist mengajukan permohonan refund, sedangkan Administrator menyetujui atau menolak. Refund 100% berlaku untuk pembatalan Customer ≥ 24 jam sebelum check-in atau pembatalan oleh properti. Refund <strong>dilarang</strong> untuk reservasi <code className="font-mono">NO_SHOW</code> (DP 30% hangus). SLA pemrosesan dana refund masih berstatus <strong>TBD</strong>.
      </div>

      {feedback.text ? (
        <div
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

      {refunds.length === 0 ? (
        <EmptyState
          icon="refund"
          title="Belum ada permohonan refund"
          description="Permohonan refund yang diajukan oleh Resepsionis akan masuk ke antrean persetujuan Administrator di sini."
        />
      ) : (
        <div className="space-y-3">
          {refunds.map((r) => (
            <div
              key={r.id}
              className="dash-card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="dash-tabular font-bold">
                    {r.reservation?.reservationCode || `Res #${r.reservationId}`}
                  </span>
                  <StatusBadge type="payment_tx" value={r.verificationStatus} />
                  {r.reservation?.status ? (
                    <StatusBadge
                      type="reservation"
                      value={r.reservation.status}
                    />
                  ) : null}
                </div>
                <p className="text-sm font-medium">
                  {r.reservation?.guestName || "Tamu"} · Pengaju:{" "}
                  {r.requesterName || "Resepsionis"}
                </p>
                <p className="text-xs" style={{ color: "var(--dash-muted)" }}>
                  Alasan: {r.refundReason || "—"} · {formatDateTime(r.createdAt)}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end">
                <span className="dash-tabular text-lg font-bold">
                  {formatRupiah(r.amount)}
                </span>
                {r.verificationStatus === "PENDING_APPROVAL" ? (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setApproveTarget(r);
                        setPaymentMethod("BANK_TRANSFER");
                        setReferenceNumber("");
                      }}
                      className="dash-btn-primary !min-h-[36px] !px-3.5 !text-xs"
                    >
                      Setujui Refund
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRejectTarget(r);
                        setRejectReason("");
                      }}
                      className="dash-btn-danger !min-h-[36px] !px-3.5 !text-xs"
                    >
                      Tolak
                    </button>
                  </div>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      )}

      <ModalDialog
        open={Boolean(approveTarget)}
        title="Setujui Permohonan Refund"
        description="Metode pengembalian wajib ditetapkan saat refund disetujui (VERIFIED)."
        onClose={busy ? undefined : () => setApproveTarget(null)}
      >
        <form onSubmit={submitApprove} className="space-y-4">
          <div className="dash-card-subtle p-3.5 text-sm">
            <p className="font-semibold">
              {approveTarget?.reservation?.reservationCode} —{" "}
              {formatRupiah(approveTarget?.amount)}
            </p>
            <p className="mt-1 text-xs" style={{ color: "var(--dash-muted)" }}>
              Alasan: {approveTarget?.refundReason}
            </p>
          </div>
          <div>
            <label htmlFor="ref-method" className="block text-xs font-semibold">
              Metode Pengembalian Dana
            </label>
            <select
              id="ref-method"
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              className="dash-input mt-1"
            >
              <option value="BANK_TRANSFER">Transfer Bank</option>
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
              value={referenceNumber}
              onChange={(e) => setReferenceNumber(e.target.value)}
              placeholder="Nomor bukti transfer refund"
              className="dash-input mt-1"
            />
          </div>
          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setApproveTarget(null)}
              disabled={busy}
              className="dash-btn-secondary"
            >
              Batal
            </button>
            <button type="submit" disabled={busy} className="dash-btn-primary">
              {busy ? "Menyetujui..." : "Setujui Refund"}
            </button>
          </div>
        </form>
      </ModalDialog>

      <ModalDialog
        open={Boolean(rejectTarget)}
        title="Tolak Permohonan Refund"
        onClose={busy ? undefined : () => setRejectTarget(null)}
      >
        <form onSubmit={submitReject} className="space-y-4">
          <div>
            <label htmlFor="ref-rej-reason" className="block text-xs font-semibold">
              Alasan Penolakan (Wajib)
            </label>
            <textarea
              id="ref-rej-reason"
              rows={3}
              required
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Jelaskan alasan penolakan permohonan refund"
              className="dash-input mt-1 !min-h-[80px]"
            />
          </div>
          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setRejectTarget(null)}
              disabled={busy}
              className="dash-btn-secondary"
            >
              Batal
            </button>
            <button type="submit" disabled={busy} className="dash-btn-danger">
              {busy ? "Menolak..." : "Tolak Permohonan"}
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
