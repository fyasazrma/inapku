"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { DashIcon } from "../Icons";
import { formatDateTime, formatRupiah } from "../Formatters";

export function DpProofUploadClient({
  reservationId,
  dpAmount,
  dpDueAt,
  status,
  paymentStatus,
  lastRejectedReason = null,
  pendingProofUrl = null,
}) {
  const router = useRouter();
  const [paymentMethod, setPaymentMethod] = useState("BANK_TRANSFER");
  const [referenceNumber, setReferenceNumber] = useState("");
  const [notes, setNotes] = useState("");
  const [file, setFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  if (status !== "PENDING") {
    return null;
  }

  // Sedang menunggu verifikasi manual resepsionis
  if (paymentStatus === "AWAITING_VERIFICATION") {
    return (
      <div
        className="dash-card space-y-3 p-6"
        style={{ borderLeft: "4px solid var(--dash-accent)" }}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-bold">
              Bukti Uang Muka Sedang Diperiksa
            </h2>
            <p className="mt-1 text-sm" style={{ color: "var(--dash-muted)" }}>
              Terima kasih! Bukti pembayaran uang muka 30% Anda telah kami terima dan sedang menunggu verifikasi manual oleh resepsionis. Reservasi Anda tidak akan kedaluwarsa selama proses pemeriksaan berlangsung.
            </p>
          </div>
          <span
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
            style={{
              backgroundColor: "var(--dash-accent-soft)",
              color: "var(--dash-accent)",
            }}
          >
            <DashIcon name="clock" size={18} />
          </span>
        </div>
        {pendingProofUrl ? (
          <div>
            <a
              href={pendingProofUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="dash-btn-secondary !min-h-[36px] !text-xs"
            >
              Lihat Bukti yang Diunggah
            </a>
          </div>
        ) : null}
      </div>
    );
  }

  if (paymentStatus !== "UNPAID") {
    return null;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!file) {
      setError("Silakan pilih file bukti pembayaran (JPG, PNG, WebP, atau PDF).");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Ukuran file maksimal 5 MB.");
      return;
    }

    const fd = new FormData();
    fd.append("paymentMethod", paymentMethod);
    if (referenceNumber.trim()) {
      fd.append("referenceNumber", referenceNumber.trim());
    }
    if (notes.trim()) {
      fd.append("notes", notes.trim());
    }
    fd.append("proofFile", file);

    setSubmitting(true);
    try {
      const res = await fetch(
        `/api/customer/reservations/${reservationId}/payments/dp`,
        {
          method: "POST",
          credentials: "same-origin",
          body: fd,
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        setError(data.message || "Gagal mengunggah bukti pembayaran.");
        setSubmitting(false);
        return;
      }
      setSuccess(
        data.message ||
          "Bukti pembayaran berhasil dikirim dan menunggu verifikasi resepsionis."
      );
      setFile(null);
      setReferenceNumber("");
      setNotes("");
      router.refresh();
    } catch {
      setError("Koneksi terganggu. Silakan coba lagi.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="dash-card space-y-5 p-6">
      <div>
        <h2 className="text-base font-bold">
          Pembayaran Uang Muka 30% & Unggah Bukti
        </h2>
        <p className="mt-1 text-sm" style={{ color: "var(--dash-muted)" }}>
          Silakan transfer uang muka tepat sebesar{" "}
          <strong className="dash-tabular" style={{ color: "var(--dash-ink)" }}>
            {formatRupiah(dpAmount)}
          </strong>
          {dpDueAt ? (
            <>
              {" "}
              sebelum{" "}
              <strong className="dash-tabular" style={{ color: "var(--dash-accent)" }}>
                {formatDateTime(dpDueAt)}
              </strong>
            </>
          ) : null}
          .
        </p>
      </div>

      {/* Instruksi Transfer Manual */}
      <div className="dash-card-subtle space-y-2 p-4 text-xs leading-relaxed">
        <p className="font-bold" style={{ color: "var(--dash-ink)" }}>
          Informasi Pembayaran Manual InapKu
        </p>
        <p style={{ color: "var(--dash-muted)" }}>
          • Transfer Bank: [ISI Nomor Rekening & Nama Bank Resmi InapKu]
          <br />• QRIS: [ISI QRIS Resmi InapKu di lokasi / WhatsApp resmi]
          <br />• Sisa pembayaran 70% dibayarkan saat Anda check-in.
        </p>
      </div>

      {lastRejectedReason ? (
        <div
          role="alert"
          className="rounded-xl border px-4 py-3 text-xs leading-relaxed"
          style={{
            backgroundColor: "var(--dash-danger-soft)",
            borderColor: "var(--dash-danger)",
            color: "var(--dash-danger)",
          }}
        >
          <p className="font-bold">Bukti Pembayaran Sebelumnya Ditolak</p>
          <p className="mt-0.5">Alasan: {lastRejectedReason}</p>
          <p className="mt-1 opacity-90">
            Anda dapat mengunggah ulang bukti pembayaran yang benar di bawah ini.
          </p>
        </div>
      ) : null}

      {error ? (
        <div
          role="alert"
          className="rounded-xl border px-4 py-3 text-sm font-medium"
          style={{
            backgroundColor: "var(--dash-danger-soft)",
            borderColor: "var(--dash-danger)",
            color: "var(--dash-danger)",
          }}
        >
          {error}
        </div>
      ) : null}

      {success ? (
        <div
          role="status"
          className="rounded-xl border px-4 py-3 text-sm font-medium"
          style={{
            backgroundColor: "var(--dash-success-soft)",
            borderColor: "var(--dash-success)",
            color: "var(--dash-success)",
          }}
        >
          {success}
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="dp-method" className="block text-xs font-semibold">
              Metode Pembayaran
            </label>
            <select
              id="dp-method"
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              className="dash-input mt-1"
            >
              <option value="BANK_TRANSFER">Transfer Bank</option>
              <option value="QRIS">QRIS</option>
            </select>
          </div>
          <div>
            <label htmlFor="dp-ref" className="block text-xs font-semibold">
              Nomor Referensi / Pengirim (Opsional)
            </label>
            <input
              id="dp-ref"
              type="text"
              value={referenceNumber}
              onChange={(e) => setReferenceNumber(e.target.value)}
              placeholder="Contoh: TRF-123456"
              maxLength={120}
              className="dash-input mt-1"
            />
          </div>
        </div>

        <div>
          <label htmlFor="dp-proof-file" className="block text-xs font-semibold">
            Unggah Bukti Pembayaran (JPG, PNG, WebP, atau PDF · Maks. 5 MB)
          </label>
          <input
            id="dp-proof-file"
            type="file"
            accept="image/jpeg,image/png,image/webp,application/pdf"
            required
            onChange={(e) => setFile(e.target.files?.[0] || null)}
            className="dash-input mt-1 !py-2"
          />
        </div>

        <div>
          <label htmlFor="dp-notes" className="block text-xs font-semibold">
            Catatan Tambahan (Opsional)
          </label>
          <input
            id="dp-notes"
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Contoh: Transfer a.n. Budi Santoso"
            maxLength={300}
            className="dash-input mt-1"
          />
        </div>

        <p className="text-xs leading-relaxed" style={{ color: "var(--dash-muted)" }}>
          Catatan: Mengunggah bukti pembayaran <strong>belum</strong> otomatis mengonfirmasi reservasi. Pembayaran akan diverifikasi secara manual oleh resepsionis InapKu.
        </p>

        <button
          type="submit"
          disabled={submitting}
          className="dash-btn-primary"
        >
          {submitting ? "Mengunggah Bukti..." : "Kirim Bukti Pembayaran DP"}
        </button>
      </form>
    </div>
  );
}
