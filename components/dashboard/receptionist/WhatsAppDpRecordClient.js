"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ModalDialog } from "../UiPrimitives";
import { StatusBadge } from "../StatusBadge";
import { formatDateTime, formatRupiah } from "../Formatters";

const ALLOWED_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
];
const ALLOWED_EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp", ".pdf"];
const MIN_FILE_BYTES = 100;
const MAX_FILE_BYTES = 5 * 1024 * 1024;

function validateClientFile(file) {
  if (!file) return "";
  const mime = String(file.type || "").toLowerCase();
  const nameLower = String(file.name || "").toLowerCase();
  const hasValidExt = ALLOWED_EXTENSIONS.some((ext) => nameLower.endsWith(ext));

  if (!ALLOWED_MIME_TYPES.includes(mime) || !hasValidExt) {
    return "Format file tidak didukung. Gunakan JPG, PNG, WebP, atau PDF.";
  }
  if (file.size < MIN_FILE_BYTES) {
    return "File bukti pembayaran terlalu kecil atau kosong.";
  }
  if (file.size > MAX_FILE_BYTES) {
    return "Ukuran file bukti pembayaran maksimal 5 MB.";
  }
  return "";
}

export function WhatsAppDpRecordClient({
  reservationId,
  reservationCode,
  guestName,
  bookingSource,
  status,
  paymentStatus,
  dpAmountSnapshot,
  dpDueAt,
  hasActiveOrVerifiedDp = false,
  isDeadlineActive = false,
  hasRoomUnit = false,
  roomNumber = null,
  lastRejectedReason = null,
  pendingProofUrl = null,
}) {
  const router = useRouter();
  const [modalOpen, setModalOpen] = useState(false);

  const [paymentMethod, setPaymentMethod] = useState("BANK_TRANSFER");
  const [referenceNumber, setReferenceNumber] = useState("");
  const [notes, setNotes] = useState("");
  const [file, setFile] = useState(null);
  const [fileError, setFileError] = useState("");
  const [refError, setRefError] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [successInfo, setSuccessInfo] = useState(null);
  const submittingRef = useRef(false);

  // Entry point pencatatan DP WhatsApp HANYA muncul untuk WHATSAPP + PENDING + UNPAID + belum ada DP aktif/verified + tenggat masih berlaku
  const canRecordWhatsAppDp =
    bookingSource === "WHATSAPP" &&
    status === "PENDING" &&
    paymentStatus === "UNPAID" &&
    !hasActiveOrVerifiedDp &&
    isDeadlineActive &&
    !successInfo;

  const isAwaitingVerification =
    (status === "PENDING" && paymentStatus === "AWAITING_VERIFICATION") ||
    Boolean(successInfo);

  const isReadyForAssignment =
    status === "PENDING" && paymentStatus === "DP_PAID" && !hasRoomUnit;

  const isConfirmedWaitingCheckIn =
    status === "CONFIRMED" && paymentStatus === "DP_PAID" && hasRoomUnit;

  function handleFileChange(e) {
    const picked = e.target.files?.[0] || null;
    setFile(picked);
    setSubmitError("");
    if (picked) {
      setFileError(validateClientFile(picked));
      setRefError("");
    } else {
      setFileError("");
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (submittingRef.current || submitting) return;

    setSubmitError("");
    const trimmedRef = referenceNumber.trim();
    const trimmedNotes = notes.trim();

    let nextFileErr = "";
    let nextRefErr = "";

    if (file) {
      nextFileErr = validateClientFile(file);
    } else if (trimmedRef.length < 4) {
      nextRefErr =
        "Unggah file bukti gambar/PDF atau isi nomor referensi transaksi minimal 4 karakter.";
    }

    setFileError(nextFileErr);
    setRefError(nextRefErr);
    if (nextFileErr || nextRefErr) return;

    submittingRef.current = true;
    setSubmitting(true);

    try {
      let res;
      if (file) {
        // Kontrak aktual: multipart/form-data saat menyertakan file bukti
        const fd = new FormData();
        fd.append("paymentMethod", paymentMethod);
        if (trimmedRef) fd.append("referenceNumber", trimmedRef);
        if (trimmedNotes) fd.append("notes", trimmedNotes);
        fd.append("proofFile", file);

        res = await fetch(
          `/api/receptionist/reservations/${reservationId}/payments/whatsapp-dp`,
          {
            method: "POST",
            credentials: "same-origin",
            body: fd,
          }
        );
      } else {
        // Kontrak aktual: application/json saat mencatat menggunakan nomor referensi
        res = await fetch(
          `/api/receptionist/reservations/${reservationId}/payments/whatsapp-dp`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "same-origin",
            body: JSON.stringify({
              paymentMethod,
              referenceNumber: trimmedRef,
              ...(trimmedNotes ? { notes: trimmedNotes } : {}),
            }),
          }
        );
      }

      let data = null;
      try {
        data = await res.json();
      } catch {
        data = null;
      }

      if (!res.ok || !data?.success) {
        if (res.status === 401) {
          setSubmitError(
            data?.message || "Sesi Anda telah berakhir. Silakan masuk kembali."
          );
        } else if (res.status === 403) {
          setSubmitError(
            data?.message || "Anda tidak memiliki izin mencatat DP WhatsApp."
          );
        } else if (res.status === 409) {
          setSubmitError(
            data?.message ||
              "Konflik status (409): bukti DP sudah tercatat atau tenggat reservasi telah berakhir."
          );
          router.refresh();
        } else if (res.status >= 500) {
          setSubmitError(
            data?.message ||
              "Terjadi kesalahan server. Data formulir dipertahankan; silakan coba lagi."
          );
        } else {
          setSubmitError(
            data?.message ||
              `Gagal mencatat bukti DP WhatsApp (HTTP ${res.status}).`
          );
        }
        return;
      }

      setModalOpen(false);
      setSuccessInfo({
        message:
          data.message ||
          "Bukti DP 30% berhasil dicatat sebagai PENDING_VERIFICATION.",
        payment: data.payment || null,
      });
      router.refresh();
    } catch {
      setSubmitError(
        "Koneksi ke server terganggu. Isi formulir tidak dihapus; silakan coba kembali."
      );
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Banner Sukses Pasca Pencatatan DP WhatsApp */}
      {successInfo ? (
        <div
          role="status"
          className="rounded-2xl border p-4"
          style={{
            backgroundColor: "var(--dash-success-soft)",
            borderColor: "var(--dash-success)",
            color: "var(--dash-success)",
          }}
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-bold">
                  Bukti DP WhatsApp Tercatat (Menunggu Verifikasi)
                </p>
                <StatusBadge type="payment_tx" value="PENDING_VERIFICATION" />
              </div>
              <p className="text-xs opacity-95">{successInfo.message}</p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              {successInfo.payment?.proofViewUrl ? (
                <a
                  href={successInfo.payment.proofViewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="dash-btn-secondary !min-h-[36px] !px-3 !text-xs"
                >
                  Lihat Bukti
                </a>
              ) : null}
              <Link
                href="/receptionist/payments"
                className="dash-btn-primary !min-h-[36px] !px-3.5 !text-xs"
              >
                Lanjut Verifikasi DP →
              </Link>
            </div>
          </div>
        </div>
      ) : null}

      {/* State 1: Aksi Pencatatan Bukti DP khusus WHATSAPP PENDING + UNPAID + Tenggat Aktif */}
      {canRecordWhatsAppDp ? (
        <div
          className="dash-card space-y-3 p-5"
          style={{ borderLeft: "4px solid var(--dash-accent)" }}
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <h2 className="text-sm font-bold">
                Pencatatan Bukti DP 30% (Kanal WhatsApp)
              </h2>
              <p className="text-xs" style={{ color: "var(--dash-muted)" }}>
                Catat bukti transfer atau nomor referensi DP sebesar{" "}
                <strong className="dash-tabular" style={{ color: "var(--dash-ink)" }}>
                  {formatRupiah(dpAmountSnapshot)}
                </strong>{" "}
                yang dikirim tamu melalui WhatsApp sebelum{" "}
                <strong className="dash-tabular" style={{ color: "var(--dash-accent)" }}>
                  {formatDateTime(dpDueAt)}
                </strong>
                . Status akan masuk antrean verifikasi manual (tidak otomatis VERIFIED).
              </p>
              {lastRejectedReason ? (
                <p className="text-xs font-medium" style={{ color: "var(--dash-danger)" }}>
                  Percobaan bukti DP sebelumnya ditolak: {lastRejectedReason}
                </p>
              ) : null}
            </div>
            <button
              type="button"
              onClick={() => {
                setSubmitError("");
                setFileError("");
                setRefError("");
                setModalOpen(true);
              }}
              className="dash-btn-primary shrink-0 !min-h-[40px] !text-xs"
            >
              Catat Bukti DP WhatsApp
            </button>
          </div>
        </div>
      ) : null}

      {/* State 2: Menunggu Verifikasi DP */}
      {isAwaitingVerification && !successInfo ? (
        <div
          className="dash-card flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between"
          style={{ borderLeft: "4px solid var(--dash-accent)" }}
        >
          <div className="space-y-1">
            <h2 className="text-sm font-bold">DP 30% Menunggu Verifikasi Manual</h2>
            <p className="text-xs" style={{ color: "var(--dash-muted)" }}>
              Bukti/referensi DP 30% berstatus <strong>PENDING_VERIFICATION</strong>.
              Lakukan pemeriksaan dan persetujuan pada halaman Verifikasi DP sebelum
              menetapkan unit kamar.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            {pendingProofUrl ? (
              <a
                href={pendingProofUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="dash-btn-secondary !min-h-[36px] !px-3 !text-xs"
              >
                Lihat Bukti
              </a>
            ) : null}
            <Link
              href="/receptionist/payments"
              className="dash-btn-primary !min-h-[36px] !px-3.5 !text-xs"
            >
              Verifikasi di Halaman Pembayaran →
            </Link>
          </div>
        </div>
      ) : null}

      {/* State 3: DP VERIFIED — Siap Penetapan Unit Kamar */}
      {isReadyForAssignment ? (
        <div
          className="dash-card flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between"
          style={{ borderLeft: "4px solid var(--dash-success)" }}
        >
          <div className="space-y-1">
            <h2 className="text-sm font-bold">
              DP 30% Terverifikasi — Siap Penetapan Unit Kamar
            </h2>
            <p className="text-xs" style={{ color: "var(--dash-muted)" }}>
              Pembayaran DP 30% telah berstatus <strong>VERIFIED</strong>. Lanjutkan
              penetapan unit kamar yang sesuai tipe dan jadwal menginap agar status
              reservasi menjadi <strong>CONFIRMED</strong>. Pelunasan 70% diproses saat
              tamu check-in.
            </p>
          </div>
          <Link
            href="/receptionist/assignments"
            className="dash-btn-primary shrink-0 !min-h-[38px] !px-4 !text-xs"
          >
            Tetapkan Unit Kamar →
          </Link>
        </div>
      ) : null}

      {/* State 4: CONFIRMED + DP_PAID — Menunggu Kedatangan / Check-in */}
      {isConfirmedWaitingCheckIn ? (
        <div className="dash-card-subtle flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs" style={{ color: "var(--dash-muted)" }}>
            Reservasi telah dikonfirmasi pada{" "}
            <strong style={{ color: "var(--dash-ink)" }}>Unit {roomNumber}</strong>.
            Pelunasan sisa 70% akan diproses secara atomik pada tanggal kedatangan
            melalui menu Daftar Check-in.
          </p>
          <Link
            href="/receptionist/check-in"
            className="dash-btn-secondary shrink-0 !min-h-[34px] !px-3 !text-xs"
          >
            Buka Daftar Check-in →
          </Link>
        </div>
      ) : null}

      {/* Modal Pencatatan Bukti DP WhatsApp */}
      <ModalDialog
        open={modalOpen}
        title="Catat Bukti Pembayaran DP 30% (WhatsApp)"
        description="Unggah tangkapan layar/PDF bukti transfer dari WhatsApp atau masukkan nomor referensi transaksi. Status akan dicatat sebagai PENDING_VERIFICATION untuk diperiksa pada antrean verifikasi."
        onClose={submitting ? undefined : () => setModalOpen(false)}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="dash-card-subtle space-y-1.5 p-3.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="dash-tabular font-bold" style={{ color: "var(--dash-ink)" }}>
                {reservationCode}
              </span>
              <span className="font-semibold">{guestName}</span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span style={{ color: "var(--dash-muted)" }}>Nominal DP 30%</span>
              <span className="dash-tabular font-bold" style={{ color: "var(--dash-accent)" }}>
                {formatRupiah(dpAmountSnapshot)}
              </span>
            </div>
            {dpDueAt ? (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span style={{ color: "var(--dash-muted)" }}>Tenggat Pembayaran</span>
                <span className="dash-tabular font-medium">
                  {formatDateTime(dpDueAt)}
                </span>
              </div>
            ) : null}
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
            <label htmlFor="wa-dp-method" className="block text-xs font-semibold">
              Metode Pembayaran DP *
            </label>
            <select
              id="wa-dp-method"
              value={paymentMethod}
              disabled={submitting}
              onChange={(e) => setPaymentMethod(e.target.value)}
              className="dash-input mt-1"
            >
              <option value="BANK_TRANSFER">Transfer Bank (BANK_TRANSFER)</option>
              <option value="QRIS">QRIS</option>
            </select>
          </div>

          <div>
            <label htmlFor="wa-dp-file" className="block text-xs font-semibold">
              Unggah Bukti Gambar / PDF (JPG, PNG, WebP, PDF · Maks. 5 MB)
            </label>
            <input
              id="wa-dp-file"
              type="file"
              disabled={submitting}
              accept="image/jpeg,image/png,image/webp,application/pdf"
              onChange={handleFileChange}
              className="dash-input mt-1 !py-2"
            />
            {file ? (
              <p className="mt-1 text-[11px]" style={{ color: "var(--dash-muted)" }}>
                File dipilih: <strong>{file.name}</strong> (
                {(file.size / 1024).toFixed(1)} KB) — dikirim via{" "}
                <code>multipart/form-data</code>.
              </p>
            ) : null}
            {fileError ? (
              <p className="mt-1 text-xs" style={{ color: "var(--dash-danger)" }}>
                {fileError}
              </p>
            ) : null}
          </div>

          <div>
            <label htmlFor="wa-dp-ref" className="block text-xs font-semibold">
              Nomor Referensi Transaksi {file ? "(Opsional)" : "(Wajib min. 4 karakter jika tanpa file)"}
            </label>
            <input
              id="wa-dp-ref"
              type="text"
              maxLength={120}
              disabled={submitting}
              value={referenceNumber}
              onChange={(e) => {
                setReferenceNumber(e.target.value);
                setRefError("");
                setSubmitError("");
              }}
              placeholder="Contoh: TRF-BCA-882910 atau QRIS-20261217"
              className="dash-input mt-1"
            />
            {refError ? (
              <p className="mt-1 text-xs" style={{ color: "var(--dash-danger)" }}>
                {refError}
              </p>
            ) : null}
          </div>

          <div>
            <label htmlFor="wa-dp-notes" className="block text-xs font-semibold">
              Catatan Tambahan (Opsional)
            </label>
            <input
              id="wa-dp-notes"
              type="text"
              maxLength={400}
              disabled={submitting}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Contoh: Bukti diterima via chat WhatsApp resepsionis"
              className="dash-input mt-1"
            />
          </div>

          <p
            className="rounded-xl border px-3 py-2 text-[11px] leading-relaxed"
            style={{
              backgroundColor: "var(--dash-surface-2)",
              borderColor: "var(--dash-border)",
              color: "var(--dash-muted)",
            }}
          >
            <strong>Penting:</strong> Mengunggah bukti atau memasukkan nomor referensi{" "}
            <strong>belum</strong> berarti pembayaran terverifikasi. Transaksi akan
            disimpan sebagai <strong>PENDING_VERIFICATION</strong> dan wajib diverifikasi
            secara manual melalui halaman Verifikasi DP.
          </p>

          <div className="flex justify-end gap-2.5 pt-1">
            <button
              type="button"
              disabled={submitting}
              onClick={() => setModalOpen(false)}
              className="dash-btn-secondary"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting || Boolean(fileError)}
              className="dash-btn-primary"
            >
              {submitting ? "Menyimpan Bukti DP..." : "Simpan Bukti DP (Pending Verifikasi)"}
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
