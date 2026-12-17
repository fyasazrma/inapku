"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { StatusBadge } from "../StatusBadge";
import { ModalDialog, EmptyState } from "../UiPrimitives";
import { formatDate, formatDateTime, formatRupiah } from "../Formatters";

export function ReceptionistPaymentsClient({
  initialPayments = [],
  availableRoomsByType = {},
  settlementCandidates = [],
}) {
  const router = useRouter();
  const [payments, setPayments] = useState(initialPayments);
  const [candidates, setCandidates] = useState(settlementCandidates);
  const [tab, setTab] = useState("PENDING");

  const [verifyTarget, setVerifyTarget] = useState(null);
  const [selectedRoomId, setSelectedRoomId] = useState("");
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState("");

  const [settlementTarget, setSettlementTarget] = useState(null);
  const [settlementMethod, setSettlementMethod] = useState("CASH");
  const [settlementRef, setSettlementRef] = useState("");
  const [settlementNotes, setSettlementNotes] = useState("");

  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  const pendingQueue = payments.filter(
    (p) =>
      p.transactionType === "DP" &&
      p.verificationStatus === "PENDING_VERIFICATION"
  );

  const visibleList = tab === "PENDING" ? pendingQueue : payments;

  async function submitVerify(e) {
    e.preventDefault();
    if (!verifyTarget) return;
    setBusy(true);
    setFeedback({ type: "", text: "" });
    try {
      const res = await fetch(
        `/api/receptionist/payments/${verifyTarget.id}/verify`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify({
            roomUnitId: selectedRoomId ? Number(selectedRoomId) : null,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok || !data.success) {
        setFeedback({
          type: "error",
          text: data.message || "Gagal memverifikasi pembayaran DP.",
        });
        return;
      }
      setPayments((prev) =>
        prev.map((p) =>
          p.id === verifyTarget.id
            ? { ...p, verificationStatus: "VERIFIED" }
            : p
        )
      );
      setVerifyTarget(null);
      setSelectedRoomId("");
      setFeedback({
        type: "success",
        text: data.message || "Pembayaran DP berhasil diverifikasi.",
      });
      router.refresh();
    } catch {
      setFeedback({ type: "error", text: "Koneksi terganggu. Coba lagi." });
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
        text: "Alasan penolakan wajib diisi minimal 5 karakter.",
      });
      return;
    }
    setBusy(true);
    setFeedback({ type: "", text: "" });
    try {
      const res = await fetch(
        `/api/receptionist/payments/${rejectTarget.id}/reject`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify({ reason: rejectReason.trim() }),
        }
      );
      const data = await res.json();
      if (!res.ok || !data.success) {
        setFeedback({
          type: "error",
          text: data.message || "Gagal menolak pembayaran DP.",
        });
        return;
      }
      setPayments((prev) =>
        prev.map((p) =>
          p.id === rejectTarget.id
            ? {
                ...p,
                verificationStatus: "REJECTED",
                rejectionReason: rejectReason.trim(),
              }
            : p
        )
      );
      setRejectTarget(null);
      setRejectReason("");
      setFeedback({
        type: "success",
        text: data.message || "Bukti pembayaran DP telah ditolak.",
      });
      router.refresh();
    } catch {
      setFeedback({ type: "error", text: "Koneksi terganggu. Coba lagi." });
    } finally {
      setBusy(false);
    }
  }

  async function submitFinalSettlement(e) {
    e.preventDefault();
    if (!settlementTarget) return;
    setBusy(true);
    setFeedback({ type: "", text: "" });
    try {
      const res = await fetch(
        `/api/receptionist/reservations/${settlementTarget.id}/payments/final-settlement`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify({
            paymentMethod: settlementMethod,
            referenceNumber: settlementRef.trim() || null,
            notes: settlementNotes.trim() || null,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok || !data.success) {
        setFeedback({
          type: "error",
          text: data.message || "Gagal mencatat pelunasan 70%.",
        });
        return;
      }
      setCandidates((prev) => prev.filter((r) => r.id !== settlementTarget.id));
      if (data.payment) {
        setPayments((prev) => [data.payment, ...prev]);
      }
      setSettlementTarget(null);
      setSettlementRef("");
      setSettlementNotes("");
      setFeedback({
        type: "success",
        text: data.message || "Pelunasan sisa 70% berhasil dicatat.",
      });
      router.refresh();
    } catch {
      setFeedback({ type: "error", text: "Koneksi terganggu. Coba lagi." });
    } finally {
      setBusy(false);
    }
  }

  const candidateRooms = verifyTarget
    ? availableRoomsByType[verifyTarget.reservation?.roomTypeName] || []
    : [];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {[
          { key: "PENDING", label: `Antrean Verifikasi DP (${pendingQueue.length})` },
          { key: "SETTLEMENT", label: `Pelunasan 70% (${candidates.length})` },
          { key: "ALL", label: `Riwayat Transaksi (${payments.length})` },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className="inline-flex min-h-[40px] items-center rounded-full border px-4 text-xs font-semibold cursor-pointer"
            style={{
              backgroundColor:
                tab === t.key ? "var(--dash-accent)" : "var(--dash-surface)",
              color:
                tab === t.key
                  ? "var(--dash-accent-contrast)"
                  : "var(--dash-ink)",
              borderColor:
                tab === t.key
                  ? "var(--dash-accent)"
                  : "var(--dash-border-strong)",
            }}
          >
            {t.label}
          </button>
        ))}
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

      {/* Tab Pelunasan 70% */}
      {tab === "SETTLEMENT" ? (
        candidates.length === 0 ? (
          <EmptyState
            icon="creditCard"
            title="Tidak ada reservasi menunggu pelunasan 70%"
            description="Reservasi terkonfirmasi dengan DP 30% terverifikasi yang belum dilunasi akan muncul di sini."
          />
        ) : (
          <div className="space-y-3">
            {candidates.map((r) => (
              <div
                key={r.id}
                className="dash-card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/receptionist/reservations/${r.id}`}
                      className="dash-tabular text-sm font-bold hover:underline"
                      style={{ color: "var(--dash-accent)" }}
                    >
                      {r.reservationCode}
                    </Link>
                    <StatusBadge type="reservation" value={r.status} />
                    <StatusBadge type="payment_aggregate" value={r.paymentStatus} />
                  </div>
                  <p className="text-sm font-medium">
                    {r.guestName} · {r.roomType?.name}
                    {r.roomUnit ? ` · Unit ${r.roomUnit.roomNumber}` : ""}
                  </p>
                  <p className="dash-tabular text-xs" style={{ color: "var(--dash-muted)" }}>
                    {formatDate(r.checkInDate)} — {formatDate(r.checkOutDate)} · Total:{" "}
                    {formatRupiah(r.totalPrice)} (DP 30%: {formatRupiah(r.dpAmountSnapshot)})
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end">
                  <div className="text-left sm:text-right">
                    <p className="text-[11px]" style={{ color: "var(--dash-muted)" }}>
                      Sisa 70%
                    </p>
                    <p className="dash-tabular text-base font-bold">
                      {formatRupiah(r.remainingAmountSnapshot)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSettlementTarget(r);
                      setSettlementMethod("CASH");
                      setSettlementRef("");
                      setSettlementNotes("");
                    }}
                    className="dash-btn-primary !min-h-[38px] !px-4 !text-xs"
                  >
                    Catat Pelunasan 70%
                  </button>
                </div>
              </div>
            ))}
          </div>
        )
      ) : visibleList.length === 0 ? (
        <EmptyState
          icon="creditCard"
          title={
            tab === "PENDING"
              ? "Antrean verifikasi DP kosong"
              : "Belum ada transaksi pembayaran"
          }
          description="Transaksi DP 30% yang menunggu pemeriksaan manual resepsionis akan muncul di sini."
        />
      ) : (
        <div className="space-y-3">
          {visibleList.map((p) => (
            <div
              key={p.id}
              className="dash-card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/receptionist/reservations/${p.reservationId}`}
                    className="dash-tabular text-sm font-bold hover:underline"
                    style={{ color: "var(--dash-accent)" }}
                  >
                    {p.reservation?.reservationCode || `Res #${p.reservationId}`}
                  </Link>
                  <StatusBadge type="payment_type" value={p.transactionType} />
                  <StatusBadge type="payment_tx" value={p.verificationStatus} />
                </div>
                <p className="text-sm font-medium">
                  {p.reservation?.guestName || "Tamu"} ·{" "}
                  {p.reservation?.roomTypeName || "Tipe Kamar"}
                </p>
                <p className="text-xs" style={{ color: "var(--dash-muted)" }}>
                  Metode: {p.paymentMethod || "—"} · Ref:{" "}
                  {p.referenceNumber || "—"} · {formatDateTime(p.createdAt)}
                  {p.verifierName ? ` · Diverifikasi oleh ${p.verifierName}` : ""}
                </p>
                {p.rejectionReason ? (
                  <p className="text-xs" style={{ color: "var(--dash-danger)" }}>
                    Alasan penolakan: {p.rejectionReason}
                  </p>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2.5 sm:justify-end">
                <span className="dash-tabular text-lg font-bold">
                  {formatRupiah(p.amount)}
                </span>
                {p.proofViewUrl ? (
                  <a
                    href={p.proofViewUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="dash-btn-secondary !min-h-[36px] !px-3.5 !text-xs"
                  >
                    Lihat Bukti
                  </a>
                ) : null}
                {p.transactionType === "DP" &&
                p.verificationStatus === "PENDING_VERIFICATION" ? (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setVerifyTarget(p);
                        setSelectedRoomId("");
                      }}
                      className="dash-btn-primary !min-h-[36px] !px-3.5 !text-xs"
                    >
                      Verifikasi DP
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRejectTarget(p);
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

      {/* Modal Verifikasi DP */}
      <ModalDialog
        open={Boolean(verifyTarget)}
        title="Verifikasi Pembayaran DP 30%"
        description="Periksa bukti pembayaran sebelum menyetujui. Sesuai constraint database saat ini, status CONFIRMED memerlukan penetapan unit kamar."
        onClose={busy ? undefined : () => setVerifyTarget(null)}
      >
        <form onSubmit={submitVerify} className="space-y-4">
          <div className="dash-card-subtle space-y-2 p-3.5 text-sm">
            <p className="font-semibold">
              {verifyTarget?.reservation?.reservationCode} —{" "}
              {verifyTarget?.reservation?.guestName}
            </p>
            <p className="dash-tabular text-xs" style={{ color: "var(--dash-muted)" }}>
              Nominal DP: {formatRupiah(verifyTarget?.amount)} · Tipe:{" "}
              {verifyTarget?.reservation?.roomTypeName} · Metode:{" "}
              {verifyTarget?.paymentMethod || "—"}
            </p>
            {verifyTarget?.proofViewUrl ? (
              <div className="pt-1">
                <a
                  href={verifyTarget.proofViewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-semibold hover:underline"
                  style={{ color: "var(--dash-accent)" }}
                >
                  Buka Berkas Bukti Pembayaran di Tab Baru →
                </a>
              </div>
            ) : null}
          </div>
          <div>
            <label htmlFor="verify-room-unit" className="block text-xs font-semibold">
              Tetapkan Unit Kamar (Opsional — Diperlukan untuk Langsung CONFIRMED)
            </label>
            <select
              id="verify-room-unit"
              value={selectedRoomId}
              onChange={(e) => setSelectedRoomId(e.target.value)}
              className="dash-input mt-1.5"
            >
              <option value="">— Verifikasi DP saja (tetapkan unit di Phase 6) —</option>
              {candidateRooms.map((rm) => (
                <option key={rm.id} value={rm.id}>
                  Unit {rm.roomNumber} ({rm.status})
                </option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setVerifyTarget(null)}
              disabled={busy}
              className="dash-btn-secondary"
            >
              Batal
            </button>
            <button type="submit" disabled={busy} className="dash-btn-primary">
              {busy ? "Memproses..." : "Setujui & Verifikasi DP"}
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Modal Tolak DP */}
      <ModalDialog
        open={Boolean(rejectTarget)}
        title="Tolak Bukti Pembayaran DP"
        description="Alasan penolakan wajib diisi agar tercatat pada audit log dan disampaikan ke pelanggan."
        onClose={busy ? undefined : () => setRejectTarget(null)}
      >
        <form onSubmit={submitReject} className="space-y-4">
          <div>
            <label htmlFor="reject-dp-reason" className="block text-xs font-semibold">
              Alasan Penolakan (Wajib)
            </label>
            <textarea
              id="reject-dp-reason"
              rows={3}
              required
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Contoh: Nominal transfer tidak sesuai 30% DP atau bukti buram"
              className="dash-input mt-1.5 !min-h-[84px]"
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
              {busy ? "Menolak..." : "Tolak Bukti DP"}
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Modal Catat Pelunasan 70% (Tanpa Check-in) */}
      <ModalDialog
        open={Boolean(settlementTarget)}
        title={`Catat Pelunasan 70% (${settlementTarget?.reservationCode || ""})`}
        description="Transaksi pelunasan dicatat sebagai baris ledger terpisah (FINAL_SETTLEMENT) tanpa menimpa transaksi DP dan tanpa menjalankan check-in."
        onClose={busy ? undefined : () => setSettlementTarget(null)}
      >
        <form onSubmit={submitFinalSettlement} className="space-y-4">
          <div className="dash-card-subtle p-3.5 text-sm">
            <p className="font-semibold">{settlementTarget?.guestName}</p>
            <p className="dash-tabular mt-1 text-base font-bold">
              Nominal Sisa 70%: {formatRupiah(settlementTarget?.remainingAmountSnapshot)}
            </p>
          </div>
          <div>
            <label htmlFor="settle-method" className="block text-xs font-semibold">
              Metode Pelunasan
            </label>
            <select
              id="settle-method"
              value={settlementMethod}
              onChange={(e) => setSettlementMethod(e.target.value)}
              className="dash-input mt-1"
            >
              <option value="CASH">Tunai (CASH)</option>
              <option value="BANK_TRANSFER">Transfer Bank</option>
              <option value="QRIS">QRIS</option>
            </select>
          </div>
          <div>
            <label htmlFor="settle-ref" className="block text-xs font-semibold">
              Nomor Referensi (Opsional)
            </label>
            <input
              id="settle-ref"
              type="text"
              value={settlementRef}
              onChange={(e) => setSettlementRef(e.target.value)}
              placeholder="Nomor referensi pembayaran"
              className="dash-input mt-1"
            />
          </div>
          <div>
            <label htmlFor="settle-notes" className="block text-xs font-semibold">
              Catatan (Opsional)
            </label>
            <input
              id="settle-notes"
              type="text"
              value={settlementNotes}
              onChange={(e) => setSettlementNotes(e.target.value)}
              placeholder="Catatan pelunasan"
              className="dash-input mt-1"
            />
          </div>
          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setSettlementTarget(null)}
              disabled={busy}
              className="dash-btn-secondary"
            >
              Batal
            </button>
            <button type="submit" disabled={busy} className="dash-btn-primary">
              {busy ? "Menyimpan..." : "Catat Pelunasan 70%"}
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
