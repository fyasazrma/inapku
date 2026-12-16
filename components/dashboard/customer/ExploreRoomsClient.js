"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import { DashIcon } from "../Icons";
import { daysBetween, formatRupiah, toIsoDate } from "../Formatters";

/**
 * Halaman Eksplorasi Tipe Kamar & Estimasi Biaya Customer
 * Mengadaptasi struktur visual Referensi 1 (galeri foto + detail + panel kalkulasi biaya),
 * namun sesuai batas Phase 3: TIDAK ada transaksi palsu / payment gateway;
 * alur submit reservasi & unggah bukti DP penuh hadir di Phase 4.
 */
function buildInitialDates() {
  const now = new Date();
  const d0 = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const d1 = new Date(d0);
  d1.setDate(d1.getDate() + 1);
  const d2 = new Date(d0);
  d2.setDate(d2.getDate() + 2);
  return {
    today: toIsoDate(d0),
    tomorrow: toIsoDate(d1),
    twoDaysLater: toIsoDate(d2),
  };
}

export function ExploreRoomsClient({ roomTypes = [], initialRoomTypeId = null }) {
  const defaultRoom =
    roomTypes.find((r) => r.id === Number(initialRoomTypeId)) || roomTypes[0] || null;

  const [selectedId, setSelectedId] = useState(defaultRoom?.id || null);
  const [defaults] = useState(buildInitialDates);
  const today = defaults.today;

  const [checkIn, setCheckIn] = useState(defaults.tomorrow);
  const [checkOut, setCheckOut] = useState(defaults.twoDaysLater);
  const [guestCount, setGuestCount] = useState(1);

  const selectedRoom = useMemo(
    () => roomTypes.find((r) => r.id === selectedId) || roomTypes[0] || null,
    [roomTypes, selectedId]
  );

  const nights = useMemo(() => daysBetween(checkIn, checkOut), [checkIn, checkOut]);
  const pricePerNight = selectedRoom ? selectedRoom.pricePerNight : 0;
  const totalPrice = nights > 0 ? pricePerNight * nights : 0;
  const dpAmount = Math.round(totalPrice * 0.3);
  const remainingAmount = totalPrice - dpAmount;

  const gallery = useMemo(() => {
    const imgs = selectedRoom?.images?.length
      ? selectedRoom.images
      : [
          {
            id: "fallback",
            imageUrl: "/img/kamar-standard.jpg",
            altText: selectedRoom?.name || "Tipe Kamar InapKu",
          },
        ];
    return imgs;
  }, [selectedRoom]);

  const supportingImages = [
    "/img/sorotan-1.jpg",
    "/img/sorotan-2.jpg",
    "/img/sorotan-3.jpg",
  ];

  if (!selectedRoom) {
    return (
      <div className="dash-card p-8 text-center text-sm" style={{ color: "var(--dash-muted)" }}>
        Belum ada tipe kamar aktif di database.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Selector Tipe Kamar */}
      <div className="flex flex-wrap gap-2.5">
        {roomTypes.map((rt) => {
          const active = rt.id === selectedRoom.id;
          return (
            <button
              key={rt.id}
              type="button"
              onClick={() => {
                setSelectedId(rt.id);
                setGuestCount((g) => Math.min(g, rt.capacity));
              }}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors cursor-pointer"
              style={{
                backgroundColor: active
                  ? "var(--dash-accent)"
                  : "var(--dash-surface)",
                color: active ? "var(--dash-accent-contrast)" : "var(--dash-ink)",
                borderColor: active
                  ? "var(--dash-accent)"
                  : "var(--dash-border-strong)",
              }}
            >
              <DashIcon name="bed" size={16} />
              <span>{rt.name}</span>
              <span className="dash-tabular text-xs opacity-85">
                {formatRupiah(rt.pricePerNight)}
              </span>
            </button>
          );
        })}
      </div>

      {/* Layout 2 Kolom ala Referensi 1: Galeri & Info Kiri + Panel Kalkulasi Kanan */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Kolom Kiri (8 cols): Galeri + Deskripsi + Fasilitas */}
        <div className="space-y-5 lg:col-span-8">
          {/* Galeri 1 Besar + 3 Pendukung ala Ref 1 */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
            <div className="relative aspect-[4/3] overflow-hidden rounded-2xl sm:col-span-7 sm:aspect-auto sm:min-h-[340px]">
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
                  alt="Ilustrasi suasana kamar InapKu"
                  fill
                  sizes="(max-width: 1024px) 100vw, 25vw"
                  className="object-cover"
                />
              </div>
              <div className="relative aspect-[4/3] overflow-hidden rounded-2xl">
                <Image
                  src={gallery[2]?.imageUrl || supportingImages[1]}
                  alt="Ilustrasi interior kamar InapKu"
                  fill
                  sizes="(max-width: 1024px) 50vw, 15vw"
                  className="object-cover"
                />
              </div>
              <div className="relative aspect-[4/3] overflow-hidden rounded-2xl">
                <Image
                  src={gallery[3]?.imageUrl || supportingImages[2]}
                  alt="Ilustrasi pencahayaan kamar InapKu"
                  fill
                  sizes="(max-width: 1024px) 50vw, 15vw"
                  className="object-cover"
                />
              </div>
            </div>
          </div>

          {/* Info Properti & Tipe Kamar */}
          <div className="dash-card p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <span
                  className="inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold"
                  style={{
                    backgroundColor: "var(--dash-accent-soft)",
                    color: "var(--dash-accent)",
                  }}
                >
                  Single-Room · 1 Reservasi = 1 Unit Kamar
                </span>
                <h2 className="mt-2.5 text-2xl font-bold tracking-tight">
                  Tipe Kamar {selectedRoom.name} — InapKu
                </h2>
                <p className="mt-1 text-sm" style={{ color: "var(--dash-muted)" }}>
                  Kapasitas maksimal {selectedRoom.capacity} tamu ·{" "}
                  <span className="dash-tabular font-semibold">
                    {selectedRoom.availableUnitsCount}
                  </span>{" "}
                  unit berstatus fisik tersedia saat ini
                </p>
              </div>
            </div>

            {/* Fasilitas dari DB */}
            <div
              className="mt-5 border-t pt-5"
              style={{ borderColor: "var(--dash-border)" }}
            >
              <h3 className="text-sm font-bold">Fasilitas Tipe Kamar</h3>
              {selectedRoom.facilities.length === 0 ? (
                <p className="mt-2 text-sm" style={{ color: "var(--dash-muted)" }}>
                  Daftar fasilitas belum ditautkan.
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

            {/* Deskripsi */}
            <div
              className="mt-5 border-t pt-5"
              style={{ borderColor: "var(--dash-border)" }}
            >
              <h3 className="text-sm font-bold">Tentang Tipe Kamar</h3>
              <p
                className="mt-2 text-sm leading-relaxed"
                style={{ color: "var(--dash-muted)" }}
              >
                {selectedRoom.description ||
                  "Tipe kamar nyaman dengan pencahayaan hangat dan penataan bersih untuk istirahat tenang."}
              </p>
              <p
                className="mt-3 text-xs"
                style={{ color: "var(--dash-muted)" }}
              >
                Catatan: Foto di atas merupakan aset ilustratif sementara dan harga saat ini menggunakan data contoh (DUMMY) dari seeder pengembangan. Penetapan nomor unit kamar dilakukan oleh Resepsionis setelah verifikasi DP 30%.
              </p>
            </div>
          </div>
        </div>

        {/* Kolom Kanan (4 cols): Panel Simulasi Reservasi ala Referensi 1 */}
        <div className="lg:col-span-4">
          <div className="dash-card sticky top-20 p-5 sm:p-6">
            <div className="flex items-baseline justify-between gap-2">
              <div>
                <span className="dash-tabular text-2xl font-bold">
                  {formatRupiah(pricePerNight)}
                </span>
                <span className="text-xs" style={{ color: "var(--dash-muted)" }}>
                  {" "}/ malam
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

            {/* Input Tanggal Native (D9 CONFIRMED) */}
            <div className="mt-5 space-y-3.5">
              <div>
                <label
                  htmlFor="explore-checkin"
                  className="block text-xs font-semibold"
                  style={{ color: "var(--dash-muted)" }}
                >
                  Tanggal Check-in
                </label>
                <input
                  id="explore-checkin"
                  type="date"
                  min={today}
                  value={checkIn}
                  onChange={(e) => setCheckIn(e.target.value)}
                  className="dash-input mt-1"
                />
              </div>

              <div>
                <label
                  htmlFor="explore-checkout"
                  className="block text-xs font-semibold"
                  style={{ color: "var(--dash-muted)" }}
                >
                  Tanggal Check-out
                </label>
                <input
                  id="explore-checkout"
                  type="date"
                  min={checkIn || today}
                  value={checkOut}
                  onChange={(e) => setCheckOut(e.target.value)}
                  className="dash-input mt-1"
                />
              </div>

              <div>
                <label
                  htmlFor="explore-guests"
                  className="block text-xs font-semibold"
                  style={{ color: "var(--dash-muted)" }}
                >
                  Jumlah Tamu (Maks. {selectedRoom.capacity})
                </label>
                <div className="mt-1 flex items-center justify-between rounded-xl border px-3 py-2" style={{ borderColor: "var(--dash-border-strong)" }}>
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
            </div>

            {/* Rincian Kalkulasi DP 30% & Sisa 70% */}
            <div className="dash-card-subtle mt-5 space-y-2.5 p-4 text-sm">
              {nights <= 0 ? (
                <p className="text-xs font-medium" style={{ color: "var(--dash-danger)" }}>
                  Tanggal check-out harus setelah tanggal check-in.
                </p>
              ) : (
                <>
                  <div className="flex justify-between gap-2">
                    <span style={{ color: "var(--dash-muted)" }}>
                      {formatRupiah(pricePerNight)} × {nights} malam
                    </span>
                    <span className="dash-tabular font-semibold">
                      {formatRupiah(totalPrice)}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span style={{ color: "var(--dash-muted)" }}>
                      Pajak & biaya tambahan
                    </span>
                    <span className="font-medium">Termasuk (Nett)</span>
                  </div>
                  <div
                    className="flex justify-between gap-2 border-t pt-2.5 font-bold"
                    style={{ borderColor: "var(--dash-border-strong)" }}
                  >
                    <span>Total Estimasi</span>
                    <span className="dash-tabular">{formatRupiah(totalPrice)}</span>
                  </div>
                  <div className="flex justify-between gap-2 text-xs">
                    <span style={{ color: "var(--dash-accent)" }} className="font-semibold">
                      DP 30% (Tenggat 6 jam)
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
                      Sisa 70% (Saat Check-in)
                    </span>
                    <span className="dash-tabular font-semibold">
                      {formatRupiah(remainingAmount)}
                    </span>
                  </div>
                </>
              )}
            </div>

            {/* Keterangan Transparan Scope Phase 3 vs Phase 4 */}
            <div
              className="mt-4 rounded-xl border p-3.5 text-xs leading-relaxed"
              style={{
                borderColor: "var(--dash-border-strong)",
                backgroundColor: "var(--dash-accent-soft)",
              }}
            >
              <p className="font-semibold" style={{ color: "var(--dash-accent)" }}>
                Alur Pembayaran Manual InapKu
              </p>
              <ul className="mt-1.5 list-disc space-y-1 pl-4" style={{ color: "var(--dash-ink)" }}>
                <li>DP 30% via transfer bank / QRIS diverifikasi manual oleh Resepsionis (tenggat 6 jam).</li>
                <li>Nomor kamar ditetapkan Resepsionis setelah DP terverifikasi.</li>
                <li>Pengiriman permintaan reservasi online & unggah bukti pembayaran akan diaktifkan pada <strong>Phase 4</strong>.</li>
              </ul>
            </div>

            <button
              type="button"
              disabled
              className="dash-btn-primary mt-4 w-full"
              title="Alur transaksi reservasi online dibuka pada Phase 4"
            >
              Pengajuan Reservasi Online (Hadir di Phase 4)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
