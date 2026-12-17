"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  DataTable,
  EmptyState,
  ErrorState,
  LoadingState,
  Pagination,
  SearchFilterBar,
} from "../UiPrimitives";
import { StatusBadge } from "../StatusBadge";
import { formatDate, formatDateTime, formatRupiah } from "../Formatters";
import { CreateStaffReservationModal } from "./CreateStaffReservationModal";

const ALLOWED_LIMITS = [10, 20, 50];
const ALLOWED_SORT_BY = ["createdAt", "checkInDate", "checkOutDate", "totalPrice"];
const ALLOWED_SOURCES = ["ALL", "ONLINE", "WALK_IN", "WHATSAPP"];
const ALLOWED_STATUSES = [
  "ALL",
  "PENDING",
  "CONFIRMED",
  "CHECKED_IN",
  "CHECKED_OUT",
  "CANCELLED",
  "REJECTED",
  "EXPIRED",
  "NO_SHOW",
];

function sanitizeOption(value, allowed, fallback) {
  return allowed.includes(value) ? value : fallback;
}

export function ReceptionistReservationManagerClient({
  initialStatus = "ALL",
  initialSource = "ALL",
  initialQuery = "",
  initialSortBy = "createdAt",
  initialSortOrder = "desc",
  initialPage = 1,
  initialLimit = 20,
  todayIso = "",
  tomorrowIso = "",
  dpPercentage = 30,
  dpDeadlineHours = 6,
  timeZone = "Asia/Jakarta",
}) {
  const [searchInput, setSearchInput] = useState(initialQuery);
  const [debouncedQuery, setDebouncedQuery] = useState(initialQuery.trim());
  const [statusFilter, setStatusFilter] = useState(
    sanitizeOption(initialStatus, ALLOWED_STATUSES, "ALL")
  );
  const [sourceFilter, setSourceFilter] = useState(
    sanitizeOption(initialSource, ALLOWED_SOURCES, "ALL")
  );
  const [sortBy, setSortBy] = useState(
    sanitizeOption(initialSortBy, ALLOWED_SORT_BY, "createdAt")
  );
  const [sortOrder, setSortOrder] = useState(
    initialSortOrder === "asc" ? "asc" : "desc"
  );
  const [page, setPage] = useState(Math.max(1, Number(initialPage) || 1));
  const [limit, setLimit] = useState(
    ALLOWED_LIMITS.includes(Number(initialLimit)) ? Number(initialLimit) : 20
  );

  const [reservations, setReservations] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
  });
  const [reloadTick, setReloadTick] = useState(0);
  const [settledKey, setSettledKey] = useState("");
  const [error, setError] = useState("");

  // State modal pembuatan reservasi staff (WALK_IN / WHATSAPP)
  const [createModal, setCreateModal] = useState({ open: false, channel: "WALK_IN", key: 0 });
  const [createdBanner, setCreatedBanner] = useState(null);

  // Debounce pencarian teks agar tidak membanjiri API saat mengetik
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchInput.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const requestKey = `${page}|${limit}|${sortBy}|${sortOrder}|${debouncedQuery}|${sourceFilter}|${statusFilter}|${reloadTick}`;
  const loading = settledKey !== requestKey;

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    const params = new URLSearchParams();
    params.set("page", String(page));
    params.set("limit", String(limit));
    params.set("sortBy", sortBy);
    params.set("sortOrder", sortOrder);
    if (debouncedQuery) {
      params.set("q", debouncedQuery);
    }
    if (sourceFilter !== "ALL") {
      params.set("bookingSource", sourceFilter);
    }
    if (statusFilter !== "ALL") {
      params.set("status", statusFilter);
    }

    (async () => {
      try {
        const res = await fetch(`/api/receptionist/reservations?${params.toString()}`, {
          method: "GET",
          credentials: "same-origin",
          cache: "no-store",
          signal: controller.signal,
        });

        let data = null;
        try {
          data = await res.json();
        } catch {
          data = null;
        }

        if (!active) return;

        if (!res.ok) {
          setReservations([]);
          setError(
            data?.message ||
              (res.status === 401
                ? "Sesi Anda telah berakhir. Silakan masuk kembali."
                : res.status === 403
                  ? "Anda tidak memiliki izin mengakses daftar reservasi resepsionis."
                  : `Gagal memuat data reservasi (HTTP ${res.status}).`)
          );
          return;
        }

        if (
          !data ||
          data.success !== true ||
          !Array.isArray(data.reservations) ||
          !data.pagination ||
          typeof data.pagination.total !== "number"
        ) {
          setReservations([]);
          setError(
            "Format respons server tidak lengkap. Silakan muat ulang atau coba beberapa saat lagi."
          );
          return;
        }

        setError("");
        setReservations(data.reservations);
        setPagination({
          page: Number(data.pagination.page) || page,
          limit: Number(data.pagination.limit) || limit,
          total: Number(data.pagination.total) || 0,
          totalPages: Math.max(1, Number(data.pagination.totalPages) || 1),
        });
      } catch (err) {
        if (!active || err?.name === "AbortError") return;
        setReservations([]);
        setError("Koneksi ke server terganggu. Periksa jaringan Anda lalu coba lagi.");
      } finally {
        if (active) {
          setSettledKey(requestKey);
        }
      }
    })();

    return () => {
      active = false;
      controller.abort();
    };
  }, [page, limit, sortBy, sortOrder, debouncedQuery, sourceFilter, statusFilter, requestKey]);

  function triggerReload() {
    setReloadTick((n) => n + 1);
  }

  const hasActiveFilters =
    Boolean(debouncedQuery) || sourceFilter !== "ALL" || statusFilter !== "ALL";
  const isOutOfRangePage =
    !loading &&
    !error &&
    reservations.length === 0 &&
    pagination.total > 0 &&
    page > pagination.totalPages;

  function resetAllFilters() {
    setSearchInput("");
    setDebouncedQuery("");
    setSourceFilter("ALL");
    setStatusFilter("ALL");
    setSortBy("createdAt");
    setSortOrder("desc");
    setPage(1);
  }

  const columns = [
    {
      key: "reservationCode",
      label: "Kode Reservasi",
      render: (r) => (
        <Link
          href={`/receptionist/reservations/${r.id}`}
          className="dash-tabular font-bold hover:underline"
          style={{ color: "var(--dash-accent)" }}
        >
          {r.reservationCode || `#${r.id}`}
        </Link>
      ),
    },
    {
      key: "guest",
      label: "Tamu & Telepon",
      render: (r) => (
        <div>
          <p className="font-semibold">{r.guestName || "—"}</p>
          <p className="dash-tabular text-xs" style={{ color: "var(--dash-muted)" }}>
            {r.guestPhone || "—"}
          </p>
        </div>
      ),
    },
    {
      key: "bookingSource",
      label: "Sumber",
      render: (r) => <StatusBadge type="booking_source" value={r.bookingSource} />,
    },
    {
      key: "roomType",
      label: "Tipe Kamar",
      render: (r) => (
        <div>
          <p className="font-medium">{r.roomType?.name || "—"}</p>
          <p className="text-xs" style={{ color: "var(--dash-muted)" }}>
            {r.roomUnit?.roomNumber
              ? `Unit ${r.roomUnit.roomNumber}`
              : "Unit belum ditetapkan"}
          </p>
        </div>
      ),
    },
    {
      key: "checkInDate",
      label: "Check-in",
      render: (r) => (
        <span className="dash-tabular text-xs whitespace-nowrap">
          {formatDate(r.checkInDate)}
        </span>
      ),
    },
    {
      key: "checkOutDate",
      label: "Check-out",
      render: (r) => (
        <span className="dash-tabular text-xs whitespace-nowrap">
          {formatDate(r.checkOutDate)}
        </span>
      ),
    },
    {
      key: "totalPrice",
      label: "Total Harga",
      render: (r) => (
        <span className="dash-tabular font-bold whitespace-nowrap">
          {formatRupiah(r.totalPrice)}
        </span>
      ),
    },
    {
      key: "status",
      label: "Status Reservasi",
      render: (r) => <StatusBadge type="reservation" value={r.status} />,
    },
    {
      key: "paymentStatus",
      label: "Status Pembayaran",
      render: (r) => <StatusBadge type="payment_aggregate" value={r.paymentStatus} />,
    },
    {
      key: "action",
      label: "Aksi",
      render: (r) => (
        <Link
          href={`/receptionist/reservations/${r.id}`}
          className="dash-btn-secondary !min-h-[34px] !px-3 !text-xs"
        >
          Detail
        </Link>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      {/* Entry Points Pembuatan Reservasi Staff */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() =>
              setCreateModal((prev) => ({
                open: true,
                channel: "WALK_IN",
                key: prev.key + 1,
              }))
            }
            className="dash-btn-primary !min-h-[40px] !text-xs"
          >
            + Buat Reservasi WALK_IN
          </button>
          <button
            type="button"
            onClick={() =>
              setCreateModal((prev) => ({
                open: true,
                channel: "WHATSAPP",
                key: prev.key + 1,
              }))
            }
            className="dash-btn-secondary !min-h-[40px] !text-xs"
          >
            + Buat Reservasi WHATSAPP
          </button>
        </div>
      </div>

      {createdBanner ? (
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
                  Reservasi {createdBanner.reservation?.reservationCode} Berhasil Dibuat
                </p>
                <StatusBadge
                  type="booking_source"
                  value={createdBanner.reservation?.bookingSource}
                />
                <StatusBadge
                  type="reservation"
                  value={createdBanner.reservation?.status}
                />
                <StatusBadge
                  type="payment_aggregate"
                  value={createdBanner.reservation?.paymentStatus}
                />
              </div>
              <p className="text-xs opacity-95">
                {createdBanner.message}
              </p>
              {createdBanner.reservation?.bookingSource === "WHATSAPP" &&
              createdBanner.reservation?.dpDueAt ? (
                <p className="dash-tabular text-xs font-semibold">
                  Nominal DP {dpPercentage}%:{" "}
                  {formatRupiah(createdBanner.reservation.dpAmountSnapshot)} · Tenggat DP:{" "}
                  {formatDateTime(createdBanner.reservation.dpDueAt)}
                </p>
              ) : null}
              {createdBanner.reservation?.bookingSource === "WALK_IN" &&
              createdBanner.reservation?.roomUnit?.roomNumber ? (
                <p className="dash-tabular text-xs font-semibold">
                  Unit Terisi (OCCUPIED): Unit {createdBanner.reservation.roomUnit.roomNumber} ·
                  Total Lunas: {formatRupiah(createdBanner.reservation.totalPrice)}
                </p>
              ) : null}
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {createdBanner.reservation?.id ? (
                <Link
                  href={`/receptionist/reservations/${createdBanner.reservation.id}`}
                  className="dash-btn-primary !min-h-[36px] !px-3.5 !text-xs"
                >
                  Lihat Detail Reservasi →
                </Link>
              ) : null}
              <button
                type="button"
                onClick={() => setCreatedBanner(null)}
                className="dash-btn-secondary !min-h-[36px] !px-3 !text-xs"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <SearchFilterBar
        search={searchInput}
        onSearchChange={(val) => {
          setSearchInput(val);
          setPage(1);
        }}
        placeholder="Cari kode reservasi, nama tamu, atau nomor telepon..."
      >
        <select
          aria-label="Filter sumber reservasi"
          value={sourceFilter}
          onChange={(e) => {
            setSourceFilter(e.target.value);
            setPage(1);
          }}
          className="dash-input !w-auto min-w-[140px]"
        >
          <option value="ALL">Semua Kanal</option>
          <option value="ONLINE">ONLINE</option>
          <option value="WALK_IN">WALK_IN</option>
          <option value="WHATSAPP">WHATSAPP</option>
        </select>

        <select
          aria-label="Filter status reservasi"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="dash-input !w-auto min-w-[165px]"
        >
          <option value="ALL">Semua Status</option>
          <option value="PENDING">Menunggu Konfirmasi</option>
          <option value="CONFIRMED">Terkonfirmasi</option>
          <option value="CHECKED_IN">Sedang Menginap</option>
          <option value="CHECKED_OUT">Selesai</option>
          <option value="CANCELLED">Dibatalkan</option>
          <option value="REJECTED">Ditolak</option>
          <option value="EXPIRED">Kedaluwarsa</option>
          <option value="NO_SHOW">Tidak Hadir</option>
        </select>

        <select
          aria-label="Urutkan berdasarkan"
          value={sortBy}
          onChange={(e) => {
            setSortBy(e.target.value);
            setPage(1);
          }}
          className="dash-input !w-auto min-w-[155px]"
        >
          <option value="createdAt">Tanggal Dibuat</option>
          <option value="checkInDate">Tanggal Check-in</option>
          <option value="checkOutDate">Tanggal Check-out</option>
          <option value="totalPrice">Total Harga</option>
        </select>

        <select
          aria-label="Arah urutan"
          value={sortOrder}
          onChange={(e) => {
            setSortOrder(e.target.value === "asc" ? "asc" : "desc");
            setPage(1);
          }}
          className="dash-input !w-auto min-w-[120px]"
        >
          <option value="desc">Terbaru / Tertinggi</option>
          <option value="asc">Terlama / Terendah</option>
        </select>

        <select
          aria-label="Jumlah data per halaman"
          value={limit}
          onChange={(e) => {
            setLimit(Number(e.target.value));
            setPage(1);
          }}
          className="dash-input !w-auto min-w-[110px]"
        >
          <option value={10}>10 / hal</option>
          <option value={20}>20 / hal</option>
          <option value={50}>50 / hal</option>
        </select>

        {hasActiveFilters ? (
          <button
            type="button"
            onClick={resetAllFilters}
            className="dash-btn-secondary !min-h-[40px] !px-3.5 !text-xs"
          >
            Reset Filter
          </button>
        ) : null}
      </SearchFilterBar>

      {!loading && !error ? (
        <div
          className="flex flex-wrap items-center justify-between gap-2 text-xs"
          style={{ color: "var(--dash-muted)" }}
        >
          <p className="dash-tabular">
            Menampilkan <strong>{reservations.length}</strong> dari{" "}
            <strong>{pagination.total}</strong> reservasi
          </p>
          <button
            type="button"
            onClick={triggerReload}
            className="font-semibold hover:underline cursor-pointer"
            style={{ color: "var(--dash-accent)" }}
          >
            Muat Ulang Data
          </button>
        </div>
      ) : null}

      {loading ? (
        <LoadingState label="Memuat daftar reservasi dari server..." />
      ) : error ? (
        <ErrorState
          title="Gagal Memuat Daftar Reservasi"
          message={error}
          onRetry={triggerReload}
        />
      ) : isOutOfRangePage ? (
        <EmptyState
          icon="calendar"
          title={`Halaman ${page} tidak memiliki data`}
          description={`Total halaman yang tersedia saat ini adalah ${pagination.totalPages}.`}
          action={
            <button
              type="button"
              onClick={() => setPage(1)}
              className="dash-btn-primary !text-xs"
            >
              Kembali ke Halaman 1
            </button>
          }
        />
      ) : (
        <>
          <DataTable
            columns={columns}
            rows={reservations}
            rowKey={(r) => r.id}
            emptyState={
              <EmptyState
                icon="calendar"
                title={
                  hasActiveFilters
                    ? "Tidak ada reservasi yang cocok"
                    : "Belum ada reservasi tercatat"
                }
                description={
                  hasActiveFilters
                    ? "Coba ubah kata kunci pencarian, kanal pemesanan, atau filter status."
                    : "Reservasi dari kanal ONLINE, WALK_IN, maupun WHATSAPP akan muncul di sini."
                }
                action={
                  hasActiveFilters ? (
                    <button
                      type="button"
                      onClick={resetAllFilters}
                      className="dash-btn-secondary !text-xs"
                    >
                      Reset Filter
                    </button>
                  ) : null
                }
              />
            }
            mobileRender={(r) => (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Link
                    href={`/receptionist/reservations/${r.id}`}
                    className="dash-tabular text-sm font-bold hover:underline"
                    style={{ color: "var(--dash-accent)" }}
                  >
                    {r.reservationCode || `#${r.id}`}
                  </Link>
                  <StatusBadge type="booking_source" value={r.bookingSource} />
                </div>
                <div>
                  <p className="text-sm font-semibold">{r.guestName || "—"}</p>
                  <p className="dash-tabular text-xs" style={{ color: "var(--dash-muted)" }}>
                    {r.guestPhone || "—"} · {r.roomType?.name || "—"}
                    {r.roomUnit?.roomNumber ? ` · Unit ${r.roomUnit.roomNumber}` : ""}
                  </p>
                </div>
                <div className="dash-tabular flex items-center justify-between text-xs">
                  <span style={{ color: "var(--dash-muted)" }}>
                    {formatDate(r.checkInDate)} — {formatDate(r.checkOutDate)}
                  </span>
                  <span className="text-sm font-bold">{formatRupiah(r.totalPrice)}</span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex flex-wrap gap-1.5">
                    <StatusBadge type="reservation" value={r.status} />
                    <StatusBadge type="payment_aggregate" value={r.paymentStatus} />
                  </div>
                  <Link
                    href={`/receptionist/reservations/${r.id}`}
                    className="dash-btn-secondary !min-h-[34px] !px-3 !text-xs"
                  >
                    Detail
                  </Link>
                </div>
              </div>
            )}
          />

          <Pagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            totalItems={pagination.total}
            onPageChange={(nextPage) => setPage(Math.max(1, nextPage))}
          />
        </>
      )}

      {createModal.open ? (
        <CreateStaffReservationModal
          key={createModal.key}
          open={createModal.open}
          initialChannel={createModal.channel}
          todayIso={todayIso}
          tomorrowIso={tomorrowIso}
          dpPercentage={dpPercentage}
          dpDeadlineHours={dpDeadlineHours}
          timeZone={timeZone}
          onClose={() => setCreateModal((prev) => ({ ...prev, open: false }))}
          onSuccess={(reservation, message) => {
            setCreateModal((prev) => ({ ...prev, open: false }));
            setCreatedBanner({ reservation, message });
            setPage(1);
            triggerReload();
          }}
        />
      ) : null}
    </div>
  );
}
