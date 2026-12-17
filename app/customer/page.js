import Link from "next/link";
import Image from "next/image";
import { Suspense } from "react";
import { requirePageAuth } from "@/lib/auth/rbac";
import { prisma } from "@/lib/prisma";
import { serializeReservation, serializeDecimal } from "@/lib/dashboard/queries";
import { expireOverduePendingReservations } from "@/lib/reservations/availability";
import { PageHeader, StatCard, EmptyState } from "@/components/dashboard/UiPrimitives";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { DashIcon } from "@/components/dashboard/Icons";
import { formatDate, formatRupiah } from "@/components/dashboard/Formatters";

export const metadata = {
  title: "Dashboard Pelanggan — InapKu",
};

async function CustomerOverviewContent() {
  const { allowed, auth } = await requirePageAuth(["CUSTOMER"], "/customer");
  if (!allowed) return null;

  const userId = auth.user.id;
  await expireOverduePendingReservations({ userId });

  const [reservationsRaw, unreadCount, notifications, roomTypesRaw] =
    await Promise.all([
      prisma.reservation.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
        include: {
          roomType: {
            include: { images: { orderBy: { sortOrder: "asc" }, take: 1 } },
          },
          roomUnit: true,
          payments: { orderBy: { createdAt: "desc" } },
        },
      }),
      prisma.notification.count({ where: { userId, isRead: false } }),
      prisma.notification.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
        take: 4,
      }),
      prisma.roomType.findMany({
        where: { isActive: true },
        orderBy: { pricePerNight: "asc" },
        include: {
          images: { orderBy: { sortOrder: "asc" }, take: 1 },
          facilities: { include: { facility: true } },
        },
      }),
    ]);

  const reservations = reservationsRaw.map(serializeReservation);
  const activeReservations = reservations.filter((r) =>
    ["PENDING", "CONFIRMED", "CHECKED_IN"].includes(r.status)
  );
  const completedCount = reservations.filter(
    (r) => r.status === "CHECKED_OUT"
  ).length;
  const awaitingDpList = activeReservations.filter((r) =>
    ["UNPAID", "AWAITING_VERIFICATION"].includes(r.paymentStatus)
  );
  const primaryActive = activeReservations[0] || null;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Portal Pelanggan"
        title={`Halo, ${auth.user.name}`}
        subtitle="Pantau status reservasi, pembayaran DP 30%, dan jadwal menginap Anda di InapKu."
        actions={
          <Link href="/customer/explore" className="dash-btn-primary">
            <DashIcon name="compass" size={16} />
            Cari Kamar
          </Link>
        }
      />

      {/* Ringkasan KPI */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon="calendar"
          label="Reservasi Aktif"
          value={activeReservations.length}
          tone="accent"
          href="/customer/reservations"
        />
        <StatCard
          icon="creditCard"
          label="Menunggu Pembayaran / Verifikasi"
          value={awaitingDpList.length}
          tone={awaitingDpList.length > 0 ? "danger" : "default"}
          href={
            primaryActive
              ? `/customer/reservations/${primaryActive.id}`
              : "/customer/reservations"
          }
        />
        <StatCard
          icon="history"
          label="Kunjungan Selesai"
          value={completedCount}
          tone="success"
          href="/customer/history"
        />
        <StatCard
          icon="bell"
          label="Notifikasi Belum Dibaca"
          value={unreadCount}
          href="/customer/notifications"
        />
      </div>

      {/* Reservasi Aktif Utama + Notifikasi Terbaru */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-bold tracking-tight">
              Reservasi Aktif Anda
            </h2>
            <Link
              href="/customer/reservations"
              className="text-xs font-semibold hover:underline"
              style={{ color: "var(--dash-accent)" }}
            >
              Lihat semua
            </Link>
          </div>

          {primaryActive ? (
            <div className="dash-card p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p
                    className="text-xs font-semibold uppercase tracking-wider"
                    style={{ color: "var(--dash-muted)" }}
                  >
                    Kode Reservasi
                  </p>
                  <p className="dash-tabular mt-0.5 text-lg font-bold">
                    {primaryActive.reservationCode}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <StatusBadge type="reservation" value={primaryActive.status} />
                  <StatusBadge
                    type="payment_aggregate"
                    value={primaryActive.paymentStatus}
                  />
                </div>
              </div>

              <div
                className="mt-5 grid grid-cols-1 gap-4 border-t pt-5 sm:grid-cols-3"
                style={{ borderColor: "var(--dash-border)" }}
              >
                <div>
                  <p className="text-xs" style={{ color: "var(--dash-muted)" }}>
                    Tipe Kamar & Unit
                  </p>
                  <p className="mt-1 text-sm font-semibold">
                    {primaryActive.roomType?.name || "—"}
                  </p>
                  <p className="text-xs" style={{ color: "var(--dash-muted)" }}>
                    {primaryActive.roomUnit
                      ? `Unit ${primaryActive.roomUnit.roomNumber}`
                      : "Unit ditetapkan resepsionis setelah DP terverifikasi"}
                  </p>
                </div>
                <div>
                  <p className="text-xs" style={{ color: "var(--dash-muted)" }}>
                    Jadwal Menginap
                  </p>
                  <p className="dash-tabular mt-1 text-sm font-semibold">
                    {formatDate(primaryActive.checkInDate)} —{" "}
                    {formatDate(primaryActive.checkOutDate)}
                  </p>
                  <p className="text-xs" style={{ color: "var(--dash-muted)" }}>
                    {primaryActive.guestCount} tamu
                  </p>
                </div>
                <div>
                  <p className="text-xs" style={{ color: "var(--dash-muted)" }}>
                    Ringkasan Biaya
                  </p>
                  <p className="dash-tabular mt-1 text-sm font-bold">
                    {formatRupiah(primaryActive.totalPrice)}
                  </p>
                  <p className="dash-tabular text-xs" style={{ color: "var(--dash-muted)" }}>
                    DP 30%: {formatRupiah(primaryActive.dpAmountSnapshot)} · Sisa:{" "}
                    {formatRupiah(primaryActive.remainingAmountSnapshot)}
                  </p>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs" style={{ color: "var(--dash-muted)" }}>
                  Pelunasan sisa 70% diselesaikan saat check-in di lokasi.
                </p>
                <Link
                  href={`/customer/reservations/${primaryActive.id}`}
                  className="dash-btn-secondary !min-h-[38px] !text-xs"
                >
                  Lihat Detail Reservasi
                </Link>
              </div>
            </div>
          ) : (
            <EmptyState
              icon="calendar"
              title="Belum ada reservasi aktif"
              description="Anda belum memiliki permintaan reservasi yang sedang berjalan. Jelajahi pilihan tipe kamar InapKu untuk melihat fasilitas dan estimasi DP 30%."
              action={
                <Link href="/customer/explore" className="dash-btn-primary">
                  Jelajahi Pilihan Kamar
                </Link>
              }
            />
          )}
        </div>

        {/* Notifikasi Terbaru */}
        <div>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-bold tracking-tight">
              Notifikasi Terbaru
            </h2>
            <Link
              href="/customer/notifications"
              className="text-xs font-semibold hover:underline"
              style={{ color: "var(--dash-accent)" }}
            >
              Semua notifikasi
            </Link>
          </div>
          <div className="dash-card p-4">
            {notifications.length === 0 ? (
              <p className="py-6 text-center text-sm" style={{ color: "var(--dash-muted)" }}>
                Belum ada notifikasi untuk akun Anda.
              </p>
            ) : (
              <ul className="divide-y" style={{ borderColor: "var(--dash-border)" }}>
                {notifications.map((n) => (
                  <li key={n.id} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-semibold">{n.title}</p>
                      {!n.isRead ? (
                        <span
                          className="mt-1 h-2 w-2 shrink-0 rounded-full"
                          style={{ backgroundColor: "var(--dash-accent)" }}
                        />
                      ) : null}
                    </div>
                    <p
                      className="mt-1 text-xs leading-relaxed"
                      style={{ color: "var(--dash-muted)" }}
                    >
                      {n.message}
                    </p>
                    <p
                      className="mt-1.5 text-[11px]"
                      style={{ color: "var(--dash-muted)" }}
                    >
                      {formatDate(n.createdAt)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      {/* Pilihan Tipe Kamar (Preview dari DB) */}
      <div>
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold tracking-tight">
              Pilihan Tipe Kamar InapKu
            </h2>
            <p className="text-xs" style={{ color: "var(--dash-muted)" }}>
              Data tipe kamar langsung dari database. Harga berlabel contoh (DUMMY) hingga tarif resmi ditetapkan pengelola.
            </p>
          </div>
          <Link
            href="/customer/explore"
            className="text-xs font-semibold hover:underline"
            style={{ color: "var(--dash-accent)" }}
          >
            Buka galeri lengkap
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {roomTypesRaw.map((rt) => {
            const thumb = rt.images[0]?.imageUrl || "/img/kamar-standard.jpg";
            const price = serializeDecimal(rt.pricePerNight);
            return (
              <div key={rt.id} className="dash-card overflow-hidden">
                <div className="relative aspect-[16/10] w-full overflow-hidden">
                  <Image
                    src={thumb}
                    alt={rt.images[0]?.altText || rt.name}
                    fill
                    sizes="(max-width: 768px) 100vw, 33vw"
                    className="object-cover"
                  />
                </div>
                <div className="p-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-base font-bold">{rt.name}</h3>
                    <span
                      className="rounded-full px-2.5 py-0.5 text-xs font-semibold"
                      style={{
                        backgroundColor: "var(--dash-surface-2)",
                        color: "var(--dash-muted)",
                      }}
                    >
                      Maks. {rt.capacity} tamu
                    </span>
                  </div>
                  <p className="dash-tabular mt-2 text-lg font-bold" style={{ color: "var(--dash-accent)" }}>
                    {formatRupiah(price)}
                    <span className="text-xs font-medium" style={{ color: "var(--dash-muted)" }}>
                      {" "}/ malam
                    </span>
                  </p>
                  <p className="mt-1 text-xs" style={{ color: "var(--dash-muted)" }}>
                    DP 30%: {formatRupiah(Math.round(price * 0.3))} / malam pertama
                  </p>
                  <div className="mt-4">
                    <Link
                      href={`/customer/explore?roomTypeId=${rt.id}`}
                      className="dash-btn-secondary w-full !min-h-[38px] !text-xs"
                    >
                      Lihat Detail & Simulasi Biaya
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default function CustomerOverviewPage() {
  return (
    <Suspense fallback={<div className="py-12 text-center text-sm">Memuat ringkasan pelanggan...</div>}>
      <CustomerOverviewContent />
    </Suspense>
  );
}
