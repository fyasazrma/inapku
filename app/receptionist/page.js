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
  title: "Dashboard Resepsionis — InapKu",
};

async function ReceptionistOverviewContent() {
  const { allowed, auth } = await requirePageAuth(
    ["RECEPTIONIST"],
    "/receptionist"
  );
  if (!allowed) return null;

  const data = await getStaffOperationalOverview();
  const nonAvailableRooms =
    data.totalRooms - (data.roomStatusCounts.AVAILABLE || 0);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Operasional Harian"
        title={`Selamat bertugas, ${auth.user.name}`}
        subtitle="Pantau antrean verifikasi DP 30%, penetapan unit kamar, serta jadwal check-in dan check-out hari ini."
        actions={
          <>
            <Link href="/receptionist/payments" className="dash-btn-primary">
              <DashIcon name="creditCard" size={16} />
              Verifikasi DP ({data.dpAwaitingCount})
            </Link>
            <Link href="/receptionist/reservations" className="dash-btn-secondary">
              Semua Reservasi
            </Link>
          </>
        }
      />

      {/* Row 1: 4 Stat Cards ala Referensi 2 */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon="clock"
          label="Menunggu Konfirmasi"
          value={data.pendingReservations}
          tone="accent"
          href="/receptionist/reservations?status=PENDING"
        />
        <StatCard
          icon="creditCard"
          label="Antrean Verifikasi DP"
          value={data.dpAwaitingCount}
          tone={data.dpAwaitingCount > 0 ? "danger" : "default"}
          href="/receptionist/payments"
        />
        <StatCard
          icon="arrowDownLeft"
          label="Jadwal Check-in Hari Ini"
          value={data.checkedInToday}
          tone="success"
          href="/receptionist/check-in"
        />
        <StatCard
          icon="arrowUpRight"
          label="Jadwal Check-out Hari Ini"
          value={data.checkedOutToday}
          href="/receptionist/check-out"
        />
      </div>

      {/* Row 2: Reservation Stats Chart (Left) + Quick Operational Card & 2x2 Mini Stats (Right) ala Ref 2 */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <ReservationStatsChart
            title="Statistik Reservasi Harian"
            subtitle="Pergerakan check-in & check-out 7 hari terakhir (data nyata database)"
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
                Ringkasan Operasional Front Desk
              </h2>
              <p className="mt-0.5 text-xs" style={{ color: "var(--dash-muted)" }}>
                Akses cepat penempatan kamar dan kesiapan unit fisik.
              </p>
            </div>
            <Link
              href="/receptionist/assignments"
              aria-label="Buka penempatan kamar"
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
              icon="checkCircle"
              label="Terkonfirmasi"
              value={data.confirmedReservations}
              href="/receptionist/reservations?status=CONFIRMED"
            />
            <MiniStatCard
              icon="users"
              label="Total Pelanggan"
              value={data.totalCustomers}
              href="/receptionist/customers"
            />
            <MiniStatCard
              icon="bed"
              label="Total Unit Kamar"
              value={data.totalRooms}
              href="/receptionist/rooms"
            />
            <MiniStatCard
              icon="sparkle"
              label="Perlu Pembersihan"
              value={data.roomStatusCounts.CLEANING || 0}
              href="/receptionist/rooms"
            />
          </div>
        </div>
      </div>

      {/* Row 3: Calendar (Left) + Recent Reservations List (Center) + Dual Semicircle Gauges (Right) ala Ref 2 */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <OperationalCalendar events={data.calendarEvents} />
        </div>

        <div className="dash-card flex flex-col justify-between p-5 lg:col-span-5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold tracking-tight">
                Reservasi Terbaru
              </h2>
              <Link
                href="/receptionist/reservations"
                className="text-xs font-semibold hover:underline"
                style={{ color: "var(--dash-accent)" }}
              >
                Lihat semua
              </Link>
            </div>

            {data.recentReservations.length === 0 ? (
              <div className="py-12 text-center">
                <p className="text-sm font-semibold">Belum ada data reservasi</p>
                <p
                  className="mt-1 text-xs"
                  style={{ color: "var(--dash-muted)" }}
                >
                  Reservasi ONLINE, WALK_IN, maupun WHATSAPP yang masuk akan langsung muncul di antrean ini.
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
                        href={`/receptionist/reservations/${r.id}`}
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
            title="Kamar Fisik Tersedia"
            value={data.roomStatusCounts.AVAILABLE || 0}
            total={data.totalRooms}
            tone="success"
            subtitle="Unit berstatus AVAILABLE siap ditetapkan"
          />
          <SemicircleGauge
            title="Terisi / Pembersihan / Perawatan"
            value={nonAvailableRooms}
            total={data.totalRooms}
            tone="accent"
            subtitle={`Terisi: ${data.roomStatusCounts.OCCUPIED || 0} · Bersih: ${data.roomStatusCounts.CLEANING || 0} · Rawat: ${data.roomStatusCounts.MAINTENANCE || 0}`}
          />
        </div>
      </div>
    </div>
  );
}

export default function ReceptionistOverviewPage() {
  return (
    <Suspense fallback={<div className="py-12 text-center text-sm">Memuat dashboard resepsionis...</div>}>
      <ReceptionistOverviewContent />
    </Suspense>
  );
}
