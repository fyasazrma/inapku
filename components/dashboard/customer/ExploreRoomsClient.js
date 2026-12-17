"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { DashIcon } from "../Icons";
import { daysBetween, formatRupiah } from "../Formatters";

export function ExploreRoomsClient({
  initialRoomTypes = [],
  initialRoomTypeId = null,
  todayIso,
  defaultCheckIn,
  defaultCheckOut,
  dpPercentage = 30,
  dpDeadlineHours = 6,
  defaultGuest = { name: "", phone: "", email: "" },
}) {
  const router = useRouter();
  const [roomTypes, setRoomTypes] = useState(initialRoomTypes);
  const [selectedId, setSelectedId] = useState(() => {
    const found = initialRoomTypes.find((r) => r.id === Number(initialRoomTypeId));
    return found?.id || initialRoomTypes[0]?.id || null;
  });

  const [checkIn, setCheckIn] = useState(defaultCheckIn);
  const [checkOut, setCheckOut] = useState(defaultCheckOut);
  const [guestCount, setGuestCount] = useState(1);

  const [guestName, setGuestName] = useState(defaultGuest.name || "");
  const [guestPhone, setGuestPhone] = useState(defaultGuest.phone || "");
  const [guestEmail, setGuestEmail] = useState(defaultGuest.email || "");
  const [notes, setNotes] = useState("");

  const [checking, setChecking] = useState(false);
  const [fetchError, setFetchError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const nights = useMemo(() => daysBetween(checkIn, checkOut), [checkIn, checkOut]);

  const dateError = useMemo(() => {
    if (!checkIn || !checkOut) return "";
    if (checkIn < todayIso) {
      return "Tanggal check-in tidak boleh sebelum hari ini.";
    }
    if (nights < 1) {
      return "Tanggal check-out harus setelah check-in (minimal 1 malam).";
    }
    return "";
  }, [checkIn, checkOut, nights, todayIso]);

  const availabilityError = dateError || fetchError;

  useEffect(() => {
    if (!checkIn || !checkOut || dateError) return;

    let cancelled = false;
    async function fetchAvailability() {
      setChecking(true);
      setFetchError("");
      try {
        const qs = new URLSearchParams({
          checkIn,
          checkOut,
          guests: String(guestCount),
        }).toString();
        const res = await fetch(`/api/rooms/availability?${qs}`, {
          credentials: "same-origin",
        });
        const data = await res.json().catch(() => ({}));
        if (cancelled) return;
        if (!res.ok || !data.success) {
          setFetchError(
            data.message || "Gagal memeriksa ketersediaan kamar."
          );
          return;
        }
        setRoomTypes(data.roomTypes || []);
      } catch {
        if (!cancelled) {
          setFetchError("Koneksi terganggu saat memeriksa ketersediaan.");
        }
      } finally {
        if (!cancelled) setChecking(false);
      }
    }

    const timer = setTimeout(fetchAvailability, 200);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [checkIn, checkOut, guestCount, dateError]);

  const selectedRoom = useMemo(
    () => roomTypes.find((r) => r.id === selectedId) || roomTypes[0] || null,
    [roomTypes, selectedId]
  );

  const pricePerNight = selectedRoom ? selectedRoom.pricePerNight : 0;
  const totalPrice =
    selectedRoom?.pricing?.totalPrice ??
    (nights > 0 ? pricePerNight * nights : 0);
  const dpAmount =
    selectedRoom?.pricing?.dpAmountSnapshot ??
    Math.round((totalPrice * dpPercentage) / 100);
  const remainingAmount =
    selectedRoom?.pricing?.remainingAmountSnapshot ?? totalPrice - dpAmount;

  const gallery = useMemo(() => {
    return selectedRoom?.images?.length
      ? selectedRoom.images
      : [
          {
            id: "fallback",
            imageUrl: "/img/kamar-standard.jpg",
            altText: selectedRoom?.name || "Tipe Kamar InapKu",
          },
        ];
  }, [selectedRoom]);

  const supportingImages = [
    "/img/sorotan-1.jpg",
    "/img/sorotan-2.jpg",
    "/img/sorotan-3.jpg",
  ];

  async function handleCreateReservation(e) {
    e.preventDefault();
    setSubmitError("");

    if (!selectedRoom) {
      setSubmitError("Pilih tipe kamar terlebih dahulu.");
      return;
    }
    if (nights < 1) {
      setSubmitError("Tanggal check-out harus setelah tanggal check-in.");
      return;
    }
    if (!selectedRoom.isAvailable) {
      setSubmitError(
        selectedRoom.availableUnits < 1
          ? "Maaf, tipe kamar ini sudah penuh pada tanggal yang dipilih."
          : `Jumlah tamu melebihi kapasitas maksimal tipe ${selectedRoom.name} (${selectedRoom.capacity} tamu).`
      );
      return;
    }
    if (guestName.trim().length < 2) {
      setSubmitError("Nama tamu wajib diisi minimal 2 karakter.");
      return;
    }
    const phoneDigits = guestPhone.replace(/\D/g, "");
    if (phoneDigits.length < 8 || phoneDigits.length > 15) {
      setSubmitError("Nomor telepon tamu wajib valid (8–15 digit angka).");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/customer/reservations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          roomTypeId: selectedRoom.id,
          checkInDate: checkIn,
          checkOutDate: checkOut,
          guestCount,
          guestName: guestName.trim(),
          guestPhone: guestPhone.trim(),
          guestEmail: guestEmail.trim() || undefined,
          notes: notes.trim() || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        setSubmitError(
          data.message || "Gagal membuat reservasi. Silakan coba lagi."
        );
        setSubmitting(false);
        return;
      }

      router.push(`/customer/reservations/${data.reservation.id}`);
      router.refresh();
    } catch {
      setSubmitError("Tidak dapat terhubung ke server. Coba lagi.");
      setSubmitting(false);
    }
  }

  if (!selectedRoom) {
    return (
      <div
        className="dash-card p-8 text-center text-sm"
        style={{ color: "var(--dash-muted)" }}
      >
        Belum ada tipe kamar yang tersedia saat ini.
      </div>
    );
  }

  const canBook =
    !checking &&
    !availabilityError &&
    nights >= 1 &&
    selectedRoom.isAvailable &&
    !submitting;

  return (
    <div className="space-y-6">
      {/* Pilihan Tipe Kamar dengan Status Ketersediaan Tanggal */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {roomTypes.map((rt) => {
          const active = rt.id === selectedRoom.id;
          const availText =
            rt.availableUnits > 0
              ? rt.fitsGuests
                ? `Tersedia (${rt.availableUnits} kamar)`
                : `Maks. ${rt.capacity} tamu`
              : "Penuh pada tanggal ini";

          return (
            <button
              key={rt.id}
              type="button"
              onClick={() => {
                setSelectedId(rt.id);
                setSubmitError("");
              }}
              className="dash-card flex flex-col items-start gap-1.5 p-4 text-left transition-all cursor-pointer"
              style={{
                borderColor: active
                  ? "var(--dash-accent)"
                  : "var(--dash-border)",
                boxShadow: active
                  ? "0 0 0 2px var(--dash-accent-soft)"
                  : undefined,
              }}
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-base font-bold">
                  <DashIcon name="bed" size={16} />
                  {rt.name}
                </span>
                <span
                  className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                  style={{
                    backgroundColor: rt.isAvailable
                      ? "var(--dash-success-soft)"
                      : "var(--dash-danger-soft)",
                    color: rt.isAvailable
                      ? "var(--dash-success)"
                      : "var(--dash-danger)",
                  }}
                >
                  {availText}
                </span>
              </div>
              <p
                className="dash-tabular text-sm font-bold"
                style={{ color: "var(--dash-accent)" }}
              >
                {formatRupiah(rt.pricePerNight)}
                <span
                  className="text-xs font-normal"
                  style={{ color: "var(--dash-muted)" }}
                >
                  {" "}
                  / malam · maks. {rt.capacity} tamu
                </span>
              </p>
            </button>
          );
        })}
      </div>

      {/* Layout 2 Kolom: Galeri & Detail Kiri + Panel Reservasi Kanan */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Kolom Kiri (7 cols) */}
        <div className="space-y-5 lg:col-span-7">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
            <div className="relative aspect-[4/3] overflow-hidden rounded-2xl sm:col-span-7 sm:aspect-auto sm:min-h-[320px]">
              <Image
                src={gallery[0].imageUrl}
                alt={gallery[0].altText || selectedRoom.name}
                fill
                sizes="(max-width: 1024px) 100vw, 45vw"
                className="object-cover"
              />
            </div>
            <div className="grid grid-cols-2 gap-3 sm:col-span-5">
              <div className="relative col-span-2 aspect-[16/9] overflow-hidden rounded-2xl">
                <Image
                  src={gallery[1]?.imageUrl || supportingImages[0]}
                  alt="Suasana kamar InapKu"
                  fill
                  sizes="(max-width: 1024px) 100vw, 25vw"
                  className="object-cover"
                />
              </div>
              <div className="relative aspect-[4/3] overflow-hidden rounded-2xl">
                <Image
                  src={gallery[2]?.imageUrl || supportingImages[1]}
                  alt="Interior kamar InapKu"
                  fill
                  sizes="(max-width: 1024px) 50vw, 15vw"
                  className="object-cover"
                />
              </div>
              <div className="relative aspect-[4/3] overflow-hidden rounded-2xl">
                <Image
                  src={gallery[3]?.imageUrl || supportingImages[2]}
                  alt="Pencahayaan kamar InapKu"
                  fill
                  sizes="(max-width: 1024px) 50vw, 15vw"
                  className="object-cover"
                />
              </div>
            </div>
          </div>

          <div className="dash-card p-6">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold"
                style={{
                  backgroundColor: "var(--dash-accent-soft)",
                  color: "var(--dash-accent)",
                }}
              >
                1 Reservasi untuk 1 Kamar
              </span>
              <span
                className="inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold"
                style={{
                  backgroundColor: selectedRoom.isAvailable
                    ? "var(--dash-success-soft)"
                    : "var(--dash-danger-soft)",
                  color: selectedRoom.isAvailable
                    ? "var(--dash-success)"
                    : "var(--dash-danger)",
                }}
              >
                {checking
                  ? "Memeriksa ketersediaan..."
                  : selectedRoom.isAvailable
                    ? `${selectedRoom.availableUnits} kamar tersedia untuk tanggal pilihan`
                    : selectedRoom.availableUnits < 1
                      ? "Penuh pada tanggal pilihan"
                      : `Kapasitas maksimal ${selectedRoom.capacity} tamu`}
              </span>
            </div>

            <h2 className="mt-3 text-2xl font-bold tracking-tight">
              Kamar Tipe {selectedRoom.name}
            </h2>
            <p className="mt-1 text-sm" style={{ color: "var(--dash-muted)" }}>
              Kapasitas hingga {selectedRoom.capacity} tamu · Nomor kamar akan ditetapkan oleh resepsionis setelah uang muka Anda diverifikasi.
            </p>

            <div
              className="mt-5 border-t pt-5"
              style={{ borderColor: "var(--dash-border)" }}
            >
              <h3 className="text-sm font-bold">Fasilitas Kamar</h3>
              {selectedRoom.facilities.length === 0 ? (
                <p
                  className="mt-2 text-sm"
                  style={{ color: "var(--dash-muted)" }}
                >
                  Informasi fasilitas sedang diperbarui.
                </p>
              ) : (
                <div className="mt-3 flex flex-wrap gap-2">
                  {selectedRoom.facilities.map((fac) => (
                    <span
                      key={fac.id}
                      className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium"
                      style={{
                        borderColor: "var(--dash-border-strong)",
                        backgroundColor: "var(--dash-surface-2)",
                      }}
                    >
                      <DashIcon name="checkCircle" size={14} />
                      {fac.name}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div
              className="mt-5 border-t pt-5"
              style={{ borderColor: "var(--dash-border)" }}
            >
              <h3 className="text-sm font-bold">Deskripsi Kamar</h3>
              <p
                className="mt-2 text-sm leading-relaxed"
                style={{ color: "var(--dash-muted)" }}
              >
                {selectedRoom.description ||
                  "Kamar nyaman dengan pencahayaan hangat dan penataan bersih untuk istirahat tenang selama menginap di InapKu."}
              </p>
            </div>
          </div>
        </div>

        {/* Kolom Kanan (5 cols): Form Pencarian Tanggal + Buat Reservasi */}
        <div className="lg:col-span-5">
          <form
            onSubmit={handleCreateReservation}
            className="dash-card sticky top-20 space-y-4 p-5 sm:p-6"
            noValidate
          >
            <div className="flex items-baseline justify-between gap-2">
              <div>
                <span className="dash-tabular text-2xl font-bold">
                  {formatRupiah(pricePerNight)}
                </span>
                <span
                  className="text-xs"
                  style={{ color: "var(--dash-muted)" }}
                >
                  {" "}
                  / malam
                </span>
              </div>
              <span
                className="rounded-full px-2.5 py-1 text-[11px] font-semibold"
                style={{
                  backgroundColor: "var(--dash-surface-2)",
                  color: "var(--dash-muted)",
                }}
              >
                Harga Nett
              </span>
            </div>

            {/* Tanggal & Tamu */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="explore-checkin"
                  className="block text-xs font-semibold"
                  style={{ color: "var(--dash-muted)" }}
                >
                  Check-in
                </label>
                <input
                  id="explore-checkin"
                  type="date"
                  min={todayIso}
                  value={checkIn}
                  onChange={(e) => setCheckIn(e.target.value)}
                  className="dash-input mt-1"
                  required
                />
              </div>
              <div>
                <label
                  htmlFor="explore-checkout"
                  className="block text-xs font-semibold"
                  style={{ color: "var(--dash-muted)" }}
                >
                  Check-out
                </label>
                <input
                  id="explore-checkout"
                  type="date"
                  min={checkIn || todayIso}
                  value={checkOut}
                  onChange={(e) => setCheckOut(e.target.value)}
                  className="dash-input mt-1"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold" style={{ color: "var(--dash-muted)" }}>
                Jumlah Tamu (Kapasitas kamar: {selectedRoom.capacity} orang)
              </label>
              <div
                className="mt-1 flex items-center justify-between rounded-xl border px-3 py-1.5"
                style={{ borderColor: "var(--dash-border-strong)" }}
              >
                <button
                  type="button"
                  onClick={() => setGuestCount((g) => Math.max(1, g - 1))}
                  className="flex h-8 w-8 items-center justify-center rounded-full border text-sm font-bold cursor-pointer"
                  style={{ borderColor: "var(--dash-border-strong)" }}
                  aria-label="Kurangi jumlah tamu"
                >
                  −
                </button>
                <span className="dash-tabular text-sm font-bold">
                  {guestCount} Tamu
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setGuestCount((g) => Math.min(selectedRoom.capacity, g + 1))
                  }
                  className="flex h-8 w-8 items-center justify-center rounded-full border text-sm font-bold cursor-pointer"
                  style={{ borderColor: "var(--dash-border-strong)" }}
                  aria-label="Tambah jumlah tamu"
                >
                  +
                </button>
              </div>
            </div>

            {availabilityError ? (
              <div
                role="alert"
                className="rounded-xl border px-3.5 py-2.5 text-xs font-medium"
                style={{
                  backgroundColor: "var(--dash-danger-soft)",
                  borderColor: "var(--dash-danger)",
                  color: "var(--dash-danger)",
                }}
              >
                {availabilityError}
              </div>
            ) : null}

            {/* Rincian Biaya */}
            <div className="dash-card-subtle space-y-2 p-4 text-sm">
              {nights > 0 ? (
                <>
                  <div className="flex justify-between gap-2">
                    <span style={{ color: "var(--dash-muted)" }}>
                      {formatRupiah(pricePerNight)} × {nights} malam
                    </span>
                    <span className="dash-tabular font-semibold">
                      {formatRupiah(totalPrice)}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2 text-xs">
                    <span style={{ color: "var(--dash-muted)" }}>
                      Pajak & biaya tambahan
                    </span>
                    <span className="font-medium">Sudah termasuk</span>
                  </div>
                  <div
                    className="flex justify-between gap-2 border-t pt-2 font-bold"
                    style={{ borderColor: "var(--dash-border-strong)" }}
                  >
                    <span>Total Biaya</span>
                    <span className="dash-tabular">{formatRupiah(totalPrice)}</span>
                  </div>
                  <div className="flex justify-between gap-2 text-xs">
                    <span
                      className="font-semibold"
                      style={{ color: "var(--dash-accent)" }}
                    >
                      Uang Muka ({dpPercentage}%) · Batas {dpDeadlineHours} jam
                    </span>
                    <span
                      className="dash-tabular font-bold"
                      style={{ color: "var(--dash-accent)" }}
                    >
                      {formatRupiah(dpAmount)}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2 text-xs">
                    <span style={{ color: "var(--dash-muted)" }}>
                      Sisa Pembayaran (70% saat check-in)
                    </span>
                    <span className="dash-tabular font-semibold">
                      {formatRupiah(remainingAmount)}
                    </span>
                  </div>
                </>
              ) : (
                <p className="text-xs" style={{ color: "var(--dash-danger)" }}>
                  Pilih minimal 1 malam untuk melihat rincian biaya.
                </p>
              )}
            </div>

            {/* Data Tamu */}
            <div
              className="space-y-3 border-t pt-4"
              style={{ borderColor: "var(--dash-border)" }}
            >
              <p className="text-xs font-bold uppercase tracking-wider" style={{ color: "var(--dash-muted)" }}>
                Data Tamu Menginap
              </p>
              <div>
                <label htmlFor="guest-name" className="block text-xs font-semibold">
                  Nama Lengkap Tamu
                </label>
                <input
                  id="guest-name"
                  type="text"
                  required
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder="Nama sesuai identitas"
                  className="dash-input mt-1"
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="guest-phone" className="block text-xs font-semibold">
                    Nomor Telepon / WhatsApp
                  </label>
                  <input
                    id="guest-phone"
                    type="tel"
                    required
                    value={guestPhone}
                    onChange={(e) => setGuestPhone(e.target.value)}
                    placeholder="081234567890"
                    className="dash-input mt-1"
                  />
                </div>
                <div>
                  <label htmlFor="guest-email" className="block text-xs font-semibold">
                    Email Tamu (Opsional)
                  </label>
                  <input
                    id="guest-email"
                    type="email"
                    value={guestEmail}
                    onChange={(e) => setGuestEmail(e.target.value)}
                    placeholder="nama@email.com"
                    className="dash-input mt-1"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="guest-notes" className="block text-xs font-semibold">
                  Permintaan Khusus (Opsional)
                </label>
                <textarea
                  id="guest-notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Contoh: perkiraan waktu tiba"
                  className="dash-input mt-1 !min-h-[64px]"
                />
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

            <button
              type="submit"
              disabled={!canBook}
              className="dash-btn-primary w-full"
            >
              {submitting
                ? "Membuat Reservasi..."
                : !selectedRoom.isAvailable
                  ? "Kamar Tidak Tersedia pada Tanggal Ini"
                  : "Ajukan Reservasi"}
            </button>

            <p
              className="text-center text-[11px] leading-relaxed"
              style={{ color: "var(--dash-muted)" }}
            >
              Setelah reservasi dibuat, silakan transfer uang muka {dpPercentage}% dan unggah bukti pembayaran dalam waktu {dpDeadlineHours} jam untuk diverifikasi resepsionis.
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
