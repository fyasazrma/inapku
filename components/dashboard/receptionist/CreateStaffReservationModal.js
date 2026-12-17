"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ModalDialog } from "../UiPrimitives";
import { daysBetween, formatRupiah } from "../Formatters";

const PHONE_CHAR_REGEX = /^\+?[0-9\s\-()]{8,20}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_STAY_NIGHTS = 60;
const PAYMENT_METHODS = [
  { value: "CASH", label: "Tunai (CASH)" },
  { value: "BANK_TRANSFER", label: "Transfer Bank (BANK_TRANSFER)" },
  { value: "QRIS", label: "QRIS" },
];

function addDaysIso(iso, deltaDays) {
  if (!iso) return "";
  const d = new Date(`${iso}T00:00:00.000Z`);
  if (Number.isNaN(d.getTime())) return "";
  d.setUTCDate(d.getUTCDate() + deltaDays);
  return d.toISOString().slice(0, 10);
}

export function CreateStaffReservationModal({
  open,
  initialChannel = "WALK_IN",
  todayIso,
  tomorrowIso,
  dpPercentage = 30,
  dpDeadlineHours = 6,
  timeZone = "Asia/Jakarta",
  onClose,
  onSuccess,
}) {
  const [channel, setChannel] = useState(
    initialChannel === "WHATSAPP" ? "WHATSAPP" : "WALK_IN"
  );
  const [checkInDate, setCheckInDate] = useState(todayIso);
  const [checkOutDate, setCheckOutDate] = useState(tomorrowIso);
  const [guestCount, setGuestCount] = useState("1");
  const [roomTypeId, setRoomTypeId] = useState("");

  const [guestName, setGuestName] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [notes, setNotes] = useState("");

  // Khusus WALK_IN: mendukung metode pembayaran DP & pelunasan terpisah (default CASH)
  const [dpPaymentMethod, setDpPaymentMethod] = useState("CASH");
  const [finalPaymentMethod, setFinalPaymentMethod] = useState("CASH");
  const [dpReferenceNumber, setDpReferenceNumber] = useState("");
  const [finalReferenceNumber, setFinalReferenceNumber] = useState("");
  const [walkInConfirmed, setWalkInConfirmed] = useState(false);

  // Ketersediaan & harga dari GET /api/rooms/availability
  const [roomTypes, setRoomTypes] = useState([]);
  const [availError, setAvailError] = useState("");
  const [availTick, setAvailTick] = useState(0);
  const [settledAvailKey, setSettledAvailKey] = useState("");

  // Submission state + ref guard anti double-submit
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const submittingRef = useRef(false);

  function switchChannel(nextChannel) {
    if (submitting) return;
    const normalized = nextChannel === "WHATSAPP" ? "WHATSAPP" : "WALK_IN";
    setChannel(normalized);
    setFieldErrors({});
    setSubmitError("");
    setWalkInConfirmed(false);
    if (normalized === "WALK_IN") {
      setCheckInDate(todayIso);
      if (!checkOutDate || checkOutDate <= todayIso) {
        setCheckOutDate(tomorrowIso);
      }
    }
  }

  const parsedGuestCount = Number.parseInt(guestCount, 10);
  const guestCountValid =
    Number.isInteger(parsedGuestCount) &&
    parsedGuestCount >= 1 &&
    parsedGuestCount <= 20;

  const nights = useMemo(
    () => daysBetween(checkInDate, checkOutDate),
    [checkInDate, checkOutDate]
  );

  const dateValidationMessage = useMemo(() => {
    if (!checkInDate || !checkOutDate) {
      return "Tanggal check-in dan check-out wajib diisi.";
    }
    if (channel === "WALK_IN" && checkInDate !== todayIso) {
      return `Reservasi WALK_IN hanya berlaku untuk kedatangan hari ini (${todayIso}, ${timeZone}).`;
    }
    if (checkInDate < todayIso) {
      return "Tanggal check-in tidak boleh sebelum hari ini.";
    }
    if (nights < 1) {
      return "Tanggal check-out harus setelah check-in (minimal 1 malam).";
    }
    if (nights > MAX_STAY_NIGHTS) {
      return `Durasi menginap maksimal ${MAX_STAY_NIGHTS} malam per reservasi.`;
    }
    return "";
  }, [channel, checkInDate, checkOutDate, todayIso, nights, timeZone]);

  const canQueryAvailability =
    open && !dateValidationMessage && guestCountValid;
  const availKey = canQueryAvailability
    ? `${checkInDate}|${checkOutDate}|${parsedGuestCount}|${availTick}`
    : "";
  const checkingAvailability = Boolean(availKey) && settledAvailKey !== availKey;

  useEffect(() => {
    if (!canQueryAvailability) return;

    const controller = new AbortController();
    let active = true;

    const timer = setTimeout(async () => {
      try {
        const qs = new URLSearchParams({
          checkIn: checkInDate,
          checkOut: checkOutDate,
          guests: String(parsedGuestCount),
        }).toString();

        const res = await fetch(`/api/rooms/availability?${qs}`, {
          method: "GET",
          credentials: "same-origin",
          cache: "no-store",
          signal: controller.signal,
        });
        const data = await res.json().catch(() => null);
        if (!active) return;

        if (!res.ok || !data?.success || !Array.isArray(data.roomTypes)) {
          setRoomTypes([]);
          setAvailError(
            data?.message ||
              `Gagal memeriksa ketersediaan kamar (HTTP ${res.status}).`
          );
          return;
        }

        setAvailError("");
        setRoomTypes(data.roomTypes);

        // Pertahankan pilihan bila masih tersedia; jika tidak, arahkan ke tipe tersedia pertama
        setRoomTypeId((prev) => {
          const available = data.roomTypes.filter((rt) => rt.isAvailable);
          if (available.some((rt) => String(rt.id) === String(prev))) {
            return prev;
          }
          return available[0] ? String(available[0].id) : "";
        });
      } catch (err) {
        if (!active || err?.name === "AbortError") return;
        setRoomTypes([]);
        setAvailError("Koneksi terganggu saat memeriksa ketersediaan kamar.");
      } finally {
        if (active) {
          setSettledAvailKey(availKey);
        }
      }
    }, 200);

    return () => {
      active = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, [canQueryAvailability, checkInDate, checkOutDate, parsedGuestCount, availKey]);

  const availableRoomTypes = useMemo(
    () => roomTypes.filter((rt) => rt.isAvailable),
    [roomTypes]
  );
  const unavailableRoomTypes = useMemo(
    () => roomTypes.filter((rt) => !rt.isAvailable),
    [roomTypes]
  );
  const selectedRoom = useMemo(
    () =>
      availableRoomTypes.find((rt) => String(rt.id) === String(roomTypeId)) ||
      null,
    [availableRoomTypes, roomTypeId]
  );

  function validateFormClient() {
    const errors = {};
    const trimmedName = guestName.trim();
    const trimmedPhone = guestPhone.trim();
    const trimmedEmail = guestEmail.trim();
    const phoneDigits = trimmedPhone.replace(/\D/g, "");

    if (trimmedName.length < 2 || trimmedName.length > 120) {
      errors.guestName = "Nama tamu wajib diisi (2–120 karakter).";
    }
    if (
      !trimmedPhone ||
      !PHONE_CHAR_REGEX.test(trimmedPhone) ||
      phoneDigits.length < 8 ||
      phoneDigits.length > 15
    ) {
      errors.guestPhone = "Nomor telepon wajib valid (8–15 digit).";
    }
    if (trimmedEmail && !EMAIL_REGEX.test(trimmedEmail)) {
      errors.guestEmail = "Format email tamu tidak valid.";
    }
    if (!guestCountValid) {
      errors.guestCount = "Jumlah tamu harus angka bulat antara 1 sampai 20.";
    }
    if (dateValidationMessage) {
      errors.dates = dateValidationMessage;
    }
    if (!selectedRoom) {
      errors.roomTypeId =
        availableRoomTypes.length === 0
          ? "Tidak ada tipe kamar tersedia untuk tanggal dan jumlah tamu yang dipilih."
          : "Pilih tipe kamar yang tersedia terlebih dahulu.";
    } else if (parsedGuestCount > Number(selectedRoom.capacity)) {
      errors.guestCount = `Jumlah tamu (${parsedGuestCount}) melebihi kapasitas maksimal ${selectedRoom.name} (${selectedRoom.capacity} tamu).`;
    }
    if (channel === "WALK_IN" && !walkInConfirmed) {
      errors.walkInConfirmed =
        "Konfirmasi kehadiran tamu, penerimaan pembayaran penuh, dan perubahan status kamar OCCUPIED wajib dicentang.";
    }
    return errors;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (submittingRef.current || submitting) return;

    setSubmitError("");
    const errors = validateFormClient();
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    submittingRef.current = true;
    setSubmitting(true);

    const payload = {
      bookingSource: channel,
      roomTypeId: Number(selectedRoom.id),
      checkInDate,
      checkOutDate,
      guestCount: parsedGuestCount,
      guestName: guestName.trim(),
      guestPhone: guestPhone.trim(),
      ...(guestEmail.trim() ? { guestEmail: guestEmail.trim() } : {}),
      ...(notes.trim() ? { notes: notes.trim() } : {}),
    };

    if (channel === "WALK_IN") {
      payload.dpPaymentMethod = dpPaymentMethod;
      payload.finalPaymentMethod = finalPaymentMethod;
      if (dpReferenceNumber.trim()) {
        payload.dpReferenceNumber = dpReferenceNumber.trim();
      }
      if (finalReferenceNumber.trim()) {
        payload.finalReferenceNumber = finalReferenceNumber.trim();
      }
    }

    try {
      const res = await fetch("/api/receptionist/reservations", {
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
        if (res.status === 409) {
          // Segarkan ketersediaan agar resepsionis langsung melihat slot aktual
          setAvailTick((n) => n + 1);
          setSubmitError(
            data?.message ||
              "Konflik ketersediaan kamar (409): slot kamar baru saja penuh atau tidak lagi tersedia."
          );
        } else if (res.status === 401) {
          setSubmitError(
            data?.message || "Sesi Anda telah berakhir. Silakan login kembali."
          );
        } else if (res.status === 403) {
          setSubmitError(
            data?.message || "Anda tidak memiliki izin membuat reservasi staff."
          );
        } else if (res.status >= 500) {
          setSubmitError(
            data?.message ||
              "Terjadi gangguan pada server. Data formulir tetap dipertahankan; silakan coba lagi."
          );
        } else {
          setSubmitError(
            data?.message ||
              `Permintaan tidak dapat diproses (HTTP ${res.status}). Periksa kembali isian formulir.`
          );
        }
        return;
      }

      if (typeof onSuccess === "function") {
        onSuccess(data.reservation, data.message);
      }
    } catch {
      setSubmitError(
        "Koneksi ke server terganggu. Data formulir tidak dikosongkan; silakan coba kirim ulang."
      );
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  const minCheckOutIso = checkInDate ? addDaysIso(checkInDate, 1) : tomorrowIso;
  const pricing = selectedRoom?.pricing || null;

  return (
    <ModalDialog
      open={open}
      title={
        channel === "WALK_IN"
          ? "Buat Reservasi WALK_IN (Langsung Check-in)"
          : "Buat Reservasi WHATSAPP (Tenggat DP 6 Jam)"
      }
      description={
        channel === "WALK_IN"
          ? "Untuk tamu yang hadir langsung di lokasi. Sistem mencatat DP 30%, pelunasan 70%, penetapan unit otomatis, dan check-in secara atomik."
          : "Untuk pemesanan melalui WhatsApp tanpa akun pelanggan. Reservasi dimulai dari PENDING + UNPAID dengan batas pembayaran DP 6 jam."
      }
      onClose={submitting ? undefined : onClose}
      maxWidth="max-w-2xl"
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        {/* Channel Switcher */}
        <div className="grid grid-cols-2 gap-2 rounded-xl p-1" style={{ backgroundColor: "var(--dash-surface-2)" }}>
          {[
            { key: "WALK_IN", label: "Kanal WALK_IN" },
            { key: "WHATSAPP", label: "Kanal WHATSAPP" },
          ].map((opt) => {
            const active = channel === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                disabled={submitting}
                onClick={() => switchChannel(opt.key)}
                className="min-h-[38px] rounded-lg px-3 text-xs font-semibold transition-colors cursor-pointer"
                style={{
                  backgroundColor: active ? "var(--dash-accent)" : "transparent",
                  color: active ? "var(--dash-accent-contrast)" : "var(--dash-ink)",
                }}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {submitError ? (
          <div
            role="alert"
            className="rounded-xl border px-4 py-3 text-sm font-medium"
            style={{
              backgroundColor: "var(--dash-danger-soft)",
              borderColor: "var(--dash-danger)",
              color: "var(--dash-danger)",
            }}
          >
            {submitError}
          </div>
        ) : null}

        {/* Bagian 1: Jadwal & Pilihan Tipe Kamar */}
        <fieldset className="space-y-3">
          <legend className="text-xs font-bold uppercase tracking-wider" style={{ color: "var(--dash-muted)" }}>
            1. Jadwal Menginap & Tipe Kamar
          </legend>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="staff-res-checkin" className="block text-xs font-semibold">
                Tanggal Check-in {channel === "WALK_IN" ? "(Hari Ini)" : "*"}
              </label>
              <input
                id="staff-res-checkin"
                type="date"
                required
                min={todayIso}
                max={channel === "WALK_IN" ? todayIso : undefined}
                readOnly={channel === "WALK_IN"}
                value={checkInDate}
                onChange={(e) => {
                  const nextIn = e.target.value;
                  setCheckInDate(nextIn);
                  if (nextIn && (!checkOutDate || checkOutDate <= nextIn)) {
                    setCheckOutDate(addDaysIso(nextIn, 1));
                  }
                  setFieldErrors((prev) => ({ ...prev, dates: undefined }));
                }}
                className="dash-input mt-1"
                style={
                  channel === "WALK_IN"
                    ? { opacity: 0.85, cursor: "not-allowed" }
                    : undefined
                }
              />
              {channel === "WALK_IN" ? (
                <p className="mt-1 text-[11px]" style={{ color: "var(--dash-muted)" }}>
                  Terkunci hari ini ({timeZone}).
                </p>
              ) : null}
            </div>

            <div>
              <label htmlFor="staff-res-checkout" className="block text-xs font-semibold">
                Tanggal Check-out *
              </label>
              <input
                id="staff-res-checkout"
                type="date"
                required
                min={minCheckOutIso}
                value={checkOutDate}
                onChange={(e) => {
                  setCheckOutDate(e.target.value);
                  setFieldErrors((prev) => ({ ...prev, dates: undefined }));
                }}
                className="dash-input mt-1"
              />
              <p className="mt-1 text-[11px]" style={{ color: "var(--dash-muted)" }}>
                {nights > 0 ? `${nights} malam (maks. ${MAX_STAY_NIGHTS} malam)` : "Min. 1 malam"}
              </p>
            </div>

            <div>
              <label htmlFor="staff-res-guests" className="block text-xs font-semibold">
                Jumlah Tamu *
              </label>
              <input
                id="staff-res-guests"
                type="number"
                min={1}
                max={20}
                required
                value={guestCount}
                onChange={(e) => {
                  setGuestCount(e.target.value);
                  setFieldErrors((prev) => ({ ...prev, guestCount: undefined }));
                }}
                className="dash-input mt-1"
              />
              {fieldErrors.guestCount ? (
                <p className="mt-1 text-xs" style={{ color: "var(--dash-danger)" }}>
                  {fieldErrors.guestCount}
                </p>
              ) : null}
            </div>
          </div>

          {dateValidationMessage || fieldErrors.dates ? (
            <p className="text-xs font-medium" style={{ color: "var(--dash-danger)" }}>
              {fieldErrors.dates || dateValidationMessage}
            </p>
          ) : null}

          <div>
            <label htmlFor="staff-res-roomtype" className="block text-xs font-semibold">
              Pilih Tipe Kamar Tersedia *
            </label>
            {checkingAvailability ? (
              <p className="mt-1.5 text-xs" style={{ color: "var(--dash-muted)" }}>
                Memeriksa ketersediaan kamar & menghitung harga dari server...
              </p>
            ) : availError ? (
              <div className="mt-1.5 flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs" style={{ borderColor: "var(--dash-danger)", color: "var(--dash-danger)" }}>
                <span>{availError}</span>
                <button
                  type="button"
                  onClick={() => setAvailTick((n) => n + 1)}
                  className="font-semibold underline cursor-pointer"
                >
                  Coba Lagi
                </button>
              </div>
            ) : (
              <>
                <select
                  id="staff-res-roomtype"
                  value={roomTypeId}
                  disabled={availableRoomTypes.length === 0 || submitting}
                  onChange={(e) => {
                    setRoomTypeId(e.target.value);
                    setFieldErrors((prev) => ({ ...prev, roomTypeId: undefined }));
                  }}
                  className="dash-input mt-1"
                >
                  {availableRoomTypes.length === 0 ? (
                    <option value="">— Tidak ada tipe kamar tersedia —</option>
                  ) : (
                    availableRoomTypes.map((rt) => (
                      <option key={rt.id} value={rt.id}>
                        {rt.name} — {formatRupiah(rt.pricePerNight)}/malam · Maks. {rt.capacity} tamu · Tersisa {rt.availableUnits} unit
                      </option>
                    ))
                  )}
                </select>
                {unavailableRoomTypes.length > 0 ? (
                  <p className="mt-1 text-[11px]" style={{ color: "var(--dash-muted)" }}>
                    Tidak tersedia pada kriteria ini:{" "}
                    {unavailableRoomTypes
                      .map((rt) =>
                        !rt.fitsGuests
                          ? `${rt.name} (maks. ${rt.capacity} tamu)`
                          : `${rt.name} (0 unit siap huni)`
                      )
                      .join(", ")}
                    .
                  </p>
                ) : null}
                <p className="mt-1 text-[11px]" style={{ color: "var(--dash-muted)" }}>
                  Penetapan nomor unit fisik dilakukan otomatis oleh sistem (WALK_IN) atau setelah verifikasi DP (WHATSAPP).
                </p>
              </>
            )}
            {fieldErrors.roomTypeId ? (
              <p className="mt-1 text-xs" style={{ color: "var(--dash-danger)" }}>
                {fieldErrors.roomTypeId}
              </p>
            ) : null}
          </div>
        </fieldset>

        {/* Bagian 2: Identitas Tamu */}
        <fieldset className="space-y-3">
          <legend className="text-xs font-bold uppercase tracking-wider" style={{ color: "var(--dash-muted)" }}>
            2. Data Tamu (Tanpa Akun Pelanggan)
          </legend>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="staff-res-name" className="block text-xs font-semibold">
                Nama Lengkap Tamu *
              </label>
              <input
                id="staff-res-name"
                type="text"
                required
                maxLength={120}
                value={guestName}
                onChange={(e) => {
                  setGuestName(e.target.value);
                  setFieldErrors((prev) => ({ ...prev, guestName: undefined }));
                }}
                placeholder="Nama tamu sesuai identitas"
                className="dash-input mt-1"
              />
              {fieldErrors.guestName ? (
                <p className="mt-1 text-xs" style={{ color: "var(--dash-danger)" }}>
                  {fieldErrors.guestName}
                </p>
              ) : null}
            </div>

            <div>
              <label htmlFor="staff-res-phone" className="block text-xs font-semibold">
                Nomor Telepon / WhatsApp *
              </label>
              <input
                id="staff-res-phone"
                type="tel"
                required
                maxLength={20}
                value={guestPhone}
                onChange={(e) => {
                  setGuestPhone(e.target.value);
                  setFieldErrors((prev) => ({ ...prev, guestPhone: undefined }));
                }}
                placeholder="Contoh: 081234567890"
                className="dash-input mt-1"
              />
              {fieldErrors.guestPhone ? (
                <p className="mt-1 text-xs" style={{ color: "var(--dash-danger)" }}>
                  {fieldErrors.guestPhone}
                </p>
              ) : null}
            </div>

            <div>
              <label htmlFor="staff-res-email" className="block text-xs font-semibold">
                Email Tamu (Opsional)
              </label>
              <input
                id="staff-res-email"
                type="email"
                value={guestEmail}
                onChange={(e) => {
                  setGuestEmail(e.target.value);
                  setFieldErrors((prev) => ({ ...prev, guestEmail: undefined }));
                }}
                placeholder="opsional@email.com"
                className="dash-input mt-1"
              />
              {fieldErrors.guestEmail ? (
                <p className="mt-1 text-xs" style={{ color: "var(--dash-danger)" }}>
                  {fieldErrors.guestEmail}
                </p>
              ) : null}
            </div>

            <div>
              <label htmlFor="staff-res-notes" className="block text-xs font-semibold">
                Catatan Operasional (Opsional)
              </label>
              <input
                id="staff-res-notes"
                type="text"
                maxLength={500}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Catatan singkat tamu / permintaan"
                className="dash-input mt-1"
              />
            </div>
          </div>
        </fieldset>

        {/* Bagian 3: Ringkasan Harga (Dari Server Availability API) */}
        <div className="dash-card-subtle space-y-2 p-4 text-sm">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider" style={{ color: "var(--dash-muted)" }}>
              3. Ringkasan Harga NETT (Perhitungan Server)
            </h3>
            {checkingAvailability ? (
              <span className="text-[11px]" style={{ color: "var(--dash-muted)" }}>
                Menghitung...
              </span>
            ) : null}
          </div>

          {pricing ? (
            <dl className="space-y-1.5 text-xs sm:text-sm">
              <div className="flex justify-between">
                <dt style={{ color: "var(--dash-muted)" }}>Harga per malam</dt>
                <dd className="dash-tabular font-medium">
                  {formatRupiah(pricing.pricePerNightSnapshot)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt style={{ color: "var(--dash-muted)" }}>Jumlah malam</dt>
                <dd className="dash-tabular font-medium">{pricing.nights} malam</dd>
              </div>
              <div
                className="flex justify-between border-t pt-1.5 font-bold"
                style={{ borderColor: "var(--dash-border)" }}
              >
                <dt>Total Harga (NETT)</dt>
                <dd className="dash-tabular">{formatRupiah(pricing.totalPrice)}</dd>
              </div>
              <div className="flex justify-between">
                <dt style={{ color: "var(--dash-muted)" }}>DP {dpPercentage}%</dt>
                <dd className="dash-tabular font-semibold" style={{ color: "var(--dash-accent)" }}>
                  {formatRupiah(pricing.dpAmountSnapshot)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt style={{ color: "var(--dash-muted)" }}>
                  Sisa Pelunasan {100 - dpPercentage}%
                </dt>
                <dd className="dash-tabular font-semibold">
                  {formatRupiah(pricing.remainingAmountSnapshot)}
                </dd>
              </div>
            </dl>
          ) : (
            <p className="text-xs" style={{ color: "var(--dash-muted)" }}>
              Pilih tanggal valid dan tipe kamar tersedia untuk melihat rincian harga dari server.
            </p>
          )}
        </div>

        {/* Bagian 4: Pembayaran sesuai Kanal */}
        {channel === "WALK_IN" ? (
          <fieldset className="space-y-3">
            <legend className="text-xs font-bold uppercase tracking-wider" style={{ color: "var(--dash-muted)" }}>
              4. Pembayaran WALK_IN (DP 30% + Pelunasan 70% Atomik)
            </legend>

            <div
              className="rounded-xl border px-3.5 py-2.5 text-xs"
              style={{
                backgroundColor: "var(--dash-accent-soft)",
                borderColor: "var(--dash-border)",
                color: "var(--dash-ink)",
              }}
            >
              Reservasi <strong>WALK_IN</strong> langsung mencatat <strong>2 transaksi terpisah</strong>{" "}
              (DP {dpPercentage}% VERIFIED + Pelunasan {100 - dpPercentage}% VERIFIED), menetapkan unit
              kamar AVAILABLE secara otomatis, memproses <strong>CHECKED_IN</strong>, dan mengubah kamar
              menjadi <strong>OCCUPIED</strong> dalam satu transaksi atomik.
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="walkin-dp-method" className="block text-xs font-semibold">
                  Metode Pembayaran DP {dpPercentage}% *
                </label>
                <select
                  id="walkin-dp-method"
                  value={dpPaymentMethod}
                  onChange={(e) => setDpPaymentMethod(e.target.value)}
                  className="dash-input mt-1"
                >
                  {PAYMENT_METHODS.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="walkin-final-method" className="block text-xs font-semibold">
                  Metode Pelunasan {100 - dpPercentage}% *
                </label>
                <select
                  id="walkin-final-method"
                  value={finalPaymentMethod}
                  onChange={(e) => setFinalPaymentMethod(e.target.value)}
                  className="dash-input mt-1"
                >
                  {PAYMENT_METHODS.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>

              {dpPaymentMethod !== "CASH" ? (
                <div>
                  <label htmlFor="walkin-dp-ref" className="block text-xs font-semibold">
                    Nomor Referensi DP (Opsional)
                  </label>
                  <input
                    id="walkin-dp-ref"
                    type="text"
                    maxLength={120}
                    value={dpReferenceNumber}
                    onChange={(e) => setDpReferenceNumber(e.target.value)}
                    placeholder="Ref transfer / QRIS DP"
                    className="dash-input mt-1"
                  />
                </div>
              ) : null}

              {finalPaymentMethod !== "CASH" ? (
                <div>
                  <label htmlFor="walkin-final-ref" className="block text-xs font-semibold">
                    Nomor Referensi Pelunasan (Opsional)
                  </label>
                  <input
                    id="walkin-final-ref"
                    type="text"
                    maxLength={120}
                    value={finalReferenceNumber}
                    onChange={(e) => setFinalReferenceNumber(e.target.value)}
                    placeholder="Ref transfer / QRIS pelunasan"
                    className="dash-input mt-1"
                  />
                </div>
              ) : null}
            </div>

            <label className="flex items-start gap-2.5 rounded-xl border p-3 text-xs cursor-pointer" style={{ borderColor: "var(--dash-border-strong)" }}>
              <input
                type="checkbox"
                checked={walkInConfirmed}
                onChange={(e) => {
                  setWalkInConfirmed(e.target.checked);
                  setFieldErrors((prev) => ({ ...prev, walkInConfirmed: undefined }));
                }}
                className="mt-0.5 h-4 w-4 shrink-0"
              />
              <span>
                Saya konfirmasi tamu hadir langsung di penginapan, pembayaran DP{" "}
                {dpPercentage}% dan pelunasan {100 - dpPercentage}% sudah diterima, dan
                memahami bahwa unit kamar terpilih akan langsung berstatus{" "}
                <strong>OCCUPIED</strong> (CHECKED_IN).
              </span>
            </label>
            {fieldErrors.walkInConfirmed ? (
              <p className="text-xs" style={{ color: "var(--dash-danger)" }}>
                {fieldErrors.walkInConfirmed}
              </p>
            ) : null}
          </fieldset>
        ) : (
          <div className="dash-card-subtle space-y-1.5 p-4 text-xs">
            <p className="font-bold uppercase tracking-wider" style={{ color: "var(--dash-muted)" }}>
              4. Ketentuan Pembayaran WHATSAPP
            </p>
            <p>
              Pembayaran DP {dpPercentage}%{" "}
              {pricing ? (
                <strong className="dash-tabular">
                  ({formatRupiah(pricing.dpAmountSnapshot)})
                </strong>
              ) : null}{" "}
              <strong>tidak dicatat</strong> saat pembuatan reservasi.
            </p>
            <p style={{ color: "var(--dash-muted)" }}>
              Tenggat pembayaran DP adalah <strong>{dpDeadlineHours} jam</strong> sejak
              reservasi dibuat. Bukti pembayaran DP dari tamu akan dicatat dan diverifikasi
              secara manual melalui proses verifikasi berikutnya sebelum penetapan unit kamar.
            </p>
          </div>
        )}

        {/* Footer Actions */}
        <div className="flex flex-wrap justify-end gap-2.5 border-t pt-4" style={{ borderColor: "var(--dash-border)" }}>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            className="dash-btn-secondary"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={
              submitting ||
              checkingAvailability ||
              Boolean(dateValidationMessage) ||
              !selectedRoom
            }
            className="dash-btn-primary"
          >
            {submitting
              ? "Menyimpan Reservasi..."
              : channel === "WALK_IN"
                ? "Konfirmasi & Check-in WALK_IN"
                : "Buat Reservasi WHATSAPP"}
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}
