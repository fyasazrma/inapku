import Link from "next/link";
import Image from "next/image";
import { Suspense } from "react";
import { requirePageAuth } from "@/lib/auth/rbac";
import { getStaffOperationalOverview } from "@/lib/dashboard/queries";
import {
  PageHeader,
  StatCard,
  MiniStatCard,
} from "@/components/dashboard/UiPrimitives";
import {
  ReservationStatsChart,
  SemicircleGauge,
  OperationalCalendar,
} from "@/components/dashboard/Charts";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { DashIcon } from "@/components/dashboard/Icons";
import { formatDate, formatRupiah } from "@/components/dashboard/Formatters";

export const metadata = {
  title: "Dashboard Administrator — InapKu",
};

async function AdminOverviewContent() {
  const { allowed, auth } = await requirePageAuth(["ADMIN"], "/admin");
  if (!allowed) return null;

  const data = await getStaffOperationalOverview();
  const nonAvailableRooms =
    data.totalRooms - (data.roomStatusCounts.AVAILABLE || 0);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Manajemen Properti"
        title={`Dashboard Administrator — ${auth.user.name}`}
        subtitle="Pantau performa reservasi, persetujuan refund, master kamar, pengguna, dan audit sistem InapKu."
        actions={
          <>
            <Link href="/admin/users" className="dash-btn-primary">
              <DashIcon name="plus" size={16} />
              Kelola Pengguna
            </Link>
            <Link href="/admin/reports" className="dash-btn-secondary">
              Buka Laporan
            </Link>
          </>
        }
      />

      {/* Row 1: 4 Stat Cards ala Referensi 2 */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon="calendar"
          label="Total Reservasi"
          value={data.totalReservations}
          href="/admin/reservations"
        />
        <StatCard
          icon="clock"
          label="Reservasi Menunggu"
          value={data.pendingReservations}
          tone="accent"
          href="/admin/reservations?status=PENDING"
        />
        <StatCard
          icon="arrowDownLeft"
          label="Check-in Hari Ini"
          value={data.checkedInToday}
          tone="success"
          href="/admin/calendar"
        />
        <StatCard
          icon="arrowUpRight"
          label="Check-out Hari Ini"
          value={data.checkedOutToday}
          href="/admin/calendar"
        />
      </div>

      {/* Row 2: Reservation Stats Chart (Left) + Report Shortcut & 2x2 Mini Stats (Right) ala Ref 2 */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <ReservationStatsChart
            title="Statistik Reservasi 7 Hari Terakhir"
            subtitle="Agregasi nyata dari tabel reservations (check-in vs check-out)"
            series={data.chartSeries}
            primaryLabel="Check-in"
            secondaryLabel="Check-out"
            primaryTotal={data.chartPrimaryTotal}
            secondaryTotal={data.chartSecondaryTotal}
          />
        </div>

        <div className="dash-card flex flex-col justify-between p-5 sm:p-6 lg:col-span-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-bold tracking-tight">
                Laporan & Ringkasan Aset Properti
              </h2>
              <p className="mt-0.5 text-xs" style={{ color: "var(--dash-muted)" }}>
                Pendapatan terverifikasi:{" "}
                <strong className="dash-tabular" style={{ color: "var(--dash-ink)" }}>
                  {formatRupiah(data.verifiedRevenue)}
                </strong>
              </p>
            </div>
            <Link
              href="/admin/reports"
              aria-label="Buka laporan manajemen"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
              style={{
                backgroundColor: "var(--dash-ink)",
                color: "var(--dash-surface)",
              }}
            >
              <DashIcon name="arrowUpRight" size={18} />
            </Link>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3">
            <MiniStatCard
              icon="shield"
              label="Total Resepsionis"
              value={data.totalReceptionists}
              href="/admin/receptionists"
            />
            <MiniStatCard
              icon="users"
              label="Total Pelanggan"
              value={data.totalCustomers}
              href="/admin/customers"
            />
            <MiniStatCard
              icon="bed"
              label="Total Unit Kamar"
              value={data.totalRooms}
              href="/admin/rooms"
            />
            <MiniStatCard
              icon="refund"
              label="Antrean Refund"
              value={data.pendingRefundCount}
              href="/admin/refunds"
            />
          </div>
        </div>
      </div>

      {/* Row 3: Calendar (Left) + Recent Reservations (Center) + Dual Semicircle Gauges (Right) ala Ref 2 */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <OperationalCalendar events={data.calendarEvents} />
        </div>

        <div className="dash-card flex flex-col justify-between p-5 lg:col-span-5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold tracking-tight">
                Monitoring Reservasi Terbaru
              </h2>
              <Link
                href="/admin/reservations"
                className="text-xs font-semibold hover:underline"
                style={{ color: "var(--dash-accent)" }}
              >
                Lihat semua
              </Link>
            </div>

            {data.recentReservations.length === 0 ? (
              <div className="py-12 text-center">
                <p className="text-sm font-semibold">Belum ada reservasi tercatat</p>
                <p
                  className="mt-1 text-xs"
                  style={{ color: "var(--dash-muted)" }}
                >
                  Data transaksi reservasi lintas kanal akan otomatis ditampilkan begitu tersedia di database.
                </p>
              </div>
            ) : (
              <ul className="mt-4 space-y-3">
                {data.recentReservations.map((r) => {
                  const img =
                    r.roomType?.images?.[0]?.imageUrl || "/img/kamar-standard.jpg";
                  return (
                    <li key={r.id}>
                      <Link
                        href={`/admin/reservations/${r.id}`}
                        className="flex items-center justify-between gap-3 rounded-2xl border p-3 transition-colors"
                        style={{ borderColor: "var(--dash-border)" }}
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="relative h-12 w-16 shrink-0 overflow-hidden rounded-xl">
                            <Image
                              src={img}
                              alt={r.roomType?.name || "Kamar"}
                              fill
                              sizes="64px"
                              className="object-cover"
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold">
                              {r.roomType?.name || "Tipe Kamar"}{" "}
                              {r.roomUnit ? `· ${r.roomUnit.roomNumber}` : ""}
                            </p>
                            <p
                              className="truncate text-xs"
                              style={{ color: "var(--dash-muted)" }}
                            >
                              {r.guestName} · {formatDate(r.checkInDate)}
                            </p>
                          </div>
                        </div>
                        <div className="shrink-0 text-right">
                          <StatusBadge type="reservation" value={r.status} />
                          <p
                            className="dash-tabular mt-1 text-xs font-semibold"
                            style={{ color: "var(--dash-muted)" }}
                          >
                            {formatRupiah(r.totalPrice)}
                          </p>
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-5 lg:col-span-3">
          <SemicircleGauge
            title="Unit Tersedia Hari Ini"
            value={data.roomStatusCounts.AVAILABLE || 0}
            total={data.totalRooms}
            tone="success"
            subtitle="Kamar berstatus fisik AVAILABLE"
          />
          <SemicircleGauge
            title="Unit Terisi / Non-Tersedia"
            value={nonAvailableRooms}
            total={data.totalRooms}
            tone="accent"
            subtitle={`Terisi: ${data.roomStatusCounts.OCCUPIED || 0} · Bersih: ${data.roomStatusCounts.CLEANING || 0} · Nonaktif: ${data.roomStatusCounts.INACTIVE || 0}`}
          />
        </div>
      </div>
    </div>
  );
}

export default function AdminOverviewPage() {
  return (
    <Suspense fallback={<div className="py-12 text-center text-sm">Memuat dashboard administrator...</div>}>
      <AdminOverviewContent />
    </Suspense>
  );
}
