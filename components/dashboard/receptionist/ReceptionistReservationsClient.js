"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  DataTable,
  EmptyState,
  Pagination,
  SearchFilterBar,
} from "../UiPrimitives";
import { StatusBadge } from "../StatusBadge";
import { formatDate, formatRupiah } from "../Formatters";

const PAGE_SIZE = 10;

export function ReceptionistReservationsClient({
  initialReservations = [],
  basePath = "/receptionist/reservations",
  initialStatus = "ALL",
}) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState(initialStatus);
  const [sourceFilter, setSourceFilter] = useState("ALL");
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return initialReservations.filter((r) => {
      if (statusFilter !== "ALL" && r.status !== statusFilter) return false;
      if (sourceFilter !== "ALL" && r.bookingSource !== sourceFilter) return false;
      if (q) {
        const hay = `${r.reservationCode} ${r.guestName} ${r.guestPhone} ${r.roomType?.name || ""} ${r.roomUnit?.roomNumber || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [initialReservations, search, statusFilter, sourceFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const columns = [
    {
      key: "code",
      label: "Kode & Kanal",
      render: (r) => (
        <div className="space-y-1">
          <Link
            href={`${basePath}/${r.id}`}
            className="dash-tabular block font-bold hover:underline"
            style={{ color: "var(--dash-accent)" }}
          >
            {r.reservationCode}
          </Link>
          <StatusBadge type="booking_source" value={r.bookingSource} />
        </div>
      ),
    },
    {
      key: "guest",
      label: "Tamu",
      render: (r) => (
        <div>
          <p className="font-semibold">{r.guestName}</p>
          <p className="text-xs" style={{ color: "var(--dash-muted)" }}>
            {r.guestPhone}
          </p>
        </div>
      ),
    },
    {
      key: "room",
      label: "Tipe & Unit",
      render: (r) => (
        <div>
          <p className="font-medium">{r.roomType?.name || "—"}</p>
          <p className="text-xs" style={{ color: "var(--dash-muted)" }}>
            {r.roomUnit ? `Unit ${r.roomUnit.roomNumber}` : "Belum ditetapkan"}
          </p>
        </div>
      ),
    },
    {
      key: "dates",
      label: "Tanggal",
      render: (r) => (
        <span className="dash-tabular text-xs">
          {formatDate(r.checkInDate)} — {formatDate(r.checkOutDate)}
        </span>
      ),
    },
    {
      key: "status",
      label: "Status",
      render: (r) => (
        <div className="flex flex-col gap-1">
          <StatusBadge type="reservation" value={r.status} />
          <StatusBadge type="payment_aggregate" value={r.paymentStatus} />
        </div>
      ),
    },
    {
      key: "total",
      label: "Total",
      render: (r) => (
        <span className="dash-tabular font-bold">{formatRupiah(r.totalPrice)}</span>
      ),
    },
    {
      key: "action",
      label: "Aksi",
      render: (r) => (
        <Link
          href={`${basePath}/${r.id}`}
          className="dash-btn-secondary !min-h-[34px] !px-3 !text-xs"
        >
          Detail
        </Link>
      ),
    },
  ];

  return (
    <div>
      <SearchFilterBar
        search={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        placeholder="Cari kode reservasi, nama tamu, telepon, atau nomor kamar..."
      >
        <select
          aria-label="Filter status reservasi"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="dash-input !w-auto min-w-[160px]"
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
      </SearchFilterBar>

      <DataTable
        columns={columns}
        rows={pageRows}
        rowKey={(r) => r.id}
        emptyState={
          <EmptyState
            icon="calendar"
            title="Tidak ada reservasi ditemukan"
            description={
              initialReservations.length === 0
                ? "Belum ada data reservasi di database saat ini."
                : "Tidak ada reservasi yang cocok dengan filter pencarian Anda."
            }
          />
        }
      />

      <Pagination
        page={safePage}
        totalPages={totalPages}
        totalItems={filtered.length}
        onPageChange={setPage}
      />
    </div>
  );
}
