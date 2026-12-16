"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { StatusBadge } from "../StatusBadge";
import { EmptyState, ModalDialog } from "../UiPrimitives";
import { formatDate, formatRupiah } from "../Formatters";

export function ReceptionistCheckInOutClient({
  mode = "check-in",
  reservations = [],
}) {
  const router = useRouter();
  const [target, setTarget] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState("CASH");
  const [referenceNumber, setReferenceNumber] = useState("");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  async function handleAction(e) {
    e.preventDefault();
    if (!target) return;
    setBusy(true);
    setFeedback({ type: "", text: "" });

    const endpoint =
      mode === "check-in"
        ? `/api/receptionist/reservations/${target.id}/check-in`
        : `/api/receptionist/reservations/${target.id}/check-out`;

    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(
          mode === "check-in"
            ? {
                paymentMethod,
                referenceNumber: referenceNumber.trim() || null,
              }
            : {}
        ),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setFeedback({
          type: "error",
          text: data.message || "Gagal memproses operasi.",
        });
        return;
      }
      setTarget(null);
      setReferenceNumber("");
      setFeedback({
        type: "success",
        text: data.message || "Operasi berhasil dicatat.",
      });
      router.refresh();
    } catch {
      setFeedback({ type: "error", text: "Koneksi terganggu. Coba lagi." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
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

      {reservations.length === 0 ? (
        <EmptyState
          icon={mode === "check-in" ? "arrowDownLeft" : "arrowUpRight"}
          title={
            mode === "check-in"
              ? "Belum ada tamu siap check-in"
              : "Belum ada tamu sedang menginap untuk check-out"
          }
          description={
            mode === "check-in"
              ? "Reservasi berstatus CONFIRMED dengan unit kamar ditetapkan akan muncul di sini."
              : "Reservasi berstatus CHECKED_IN yang siap menyelesaikan masa inap akan tampil di sini."
          }
        />
      ) : (
        <div className="space-y-3">
          {reservations.map((r) => (
            <div
              key={r.id}
              className="dash-card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="dash-tabular font-bold">
                    {r.reservationCode}
                  </span>
                  <StatusBadge type="reservation" value={r.status} />
                  <StatusBadge
                    type="payment_aggregate"
                    value={r.paymentStatus}
                  />
                </div>
                <p className="text-sm font-semibold">
                  {r.guestName} · {r.roomType?.name}{" "}
                  {r.roomUnit ? `· Unit ${r.roomUnit.roomNumber}` : ""}
                </p>
                <p className="dash-tabular text-xs" style={{ color: "var(--dash-muted)" }}>
                  {formatDate(r.checkInDate)} — {formatDate(r.checkOutDate)} · Sisa 70%:{" "}
                  {formatRupiah(r.remainingAmountSnapshot)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTarget(r)}
                className="dash-btn-primary !min-h-[40px] !text-xs"
              >
                {mode === "check-in"
                  ? "Proses Check-in & Pelunasan 70%"
                  : "Proses Check-out"}
              </button>
            </div>
          ))}
        </div>
      )}

      <ModalDialog
        open={Boolean(target)}
        title={
          mode === "check-in"
            ? `Konfirmasi Check-in (${target?.reservationCode || ""})`
            : `Konfirmasi Check-out (${target?.reservationCode || ""})`
        }
        description={
          mode === "check-in"
            ? "Jika pelunasan 70% belum tercatat, sistem akan mencatat transaksi FINAL_SETTLEMENT terverifikasi dan menandai kamar OCCUPIED."
            : "Check-out akan menandai reservasi selesai (CHECKED_OUT) dan memindahkan status fisik kamar ke CLEANING."
        }
        onClose={busy ? undefined : () => setTarget(null)}
      >
        <form onSubmit={handleAction} className="space-y-4">
          {mode === "check-in" && target?.paymentStatus !== "PAID" ? (
            <>
              <div className="dash-card-subtle p-3.5 text-sm">
                <p className="text-xs" style={{ color: "var(--dash-muted)" }}>
                  Nominal Pelunasan Sisa 70%
                </p>
                <p className="dash-tabular mt-1 text-lg font-bold">
                  {formatRupiah(target?.remainingAmountSnapshot)}
                </p>
              </div>
              <div>
                <label htmlFor="checkin-method" className="block text-xs font-semibold">
                  Metode Pelunasan 70%
                </label>
                <select
                  id="checkin-method"
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="dash-input mt-1.5"
                >
                  <option value="CASH">Tunai (CASH)</option>
                  <option value="BANK_TRANSFER">Transfer Bank</option>
                  <option value="QRIS">QRIS</option>
                </select>
              </div>
              {paymentMethod !== "CASH" ? (
                <div>
                  <label htmlFor="checkin-ref" className="block text-xs font-semibold">
                    Nomor Referensi Transaksi
                  </label>
                  <input
                    id="checkin-ref"
                    type="text"
                    value={referenceNumber}
                    onChange={(e) => setReferenceNumber(e.target.value)}
                    placeholder="Nomor referensi transfer / QRIS"
                    className="dash-input mt-1.5"
                  />
                </div>
              ) : null}
            </>
          ) : null}

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setTarget(null)}
              disabled={busy}
              className="dash-btn-secondary"
            >
              Batal
            </button>
            <button type="submit" disabled={busy} className="dash-btn-primary">
              {busy
                ? "Memproses..."
                : mode === "check-in"
                  ? "Konfirmasi Check-in"
                  : "Konfirmasi Check-out"}
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
