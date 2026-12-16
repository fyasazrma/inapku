"use client";

import { useState } from "react";
import { StatCard } from "../UiPrimitives";
import { formatRupiah } from "../Formatters";

export function AdminReportsClient({ initialReport }) {
  const [from, setFrom] = useState(initialReport.from);
  const [to, setTo] = useState(initialReport.to);
  const [report, setReport] = useState(initialReport);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function loadReport(e) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const qs = new URLSearchParams({ from, to }).toString();
      const res = await fetch(`/api/admin/reports?${qs}`, {
        credentials: "same-origin",
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.message || "Gagal memuat laporan.");
        return;
      }
      setReport(data.report);
    } catch {
      setError("Koneksi terganggu.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <form
        onSubmit={loadReport}
        className="dash-card flex flex-wrap items-end gap-3 p-4"
      >
        <div>
          <label htmlFor="rep-from" className="block text-xs font-semibold">
            Dari Tanggal
          </label>
          <input
            id="rep-from"
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            className="dash-input mt-1 !w-auto"
          />
        </div>
        <div>
          <label htmlFor="rep-to" className="block text-xs font-semibold">
            Sampai Tanggal
          </label>
          <input
            id="rep-to"
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className="dash-input mt-1 !w-auto"
          />
        </div>
        <button type="submit" disabled={loading} className="dash-btn-primary">
          {loading ? "Memuat..." : "Terapkan Periode"}
        </button>
      </form>

      {error ? (
        <div
          className="rounded-xl border px-4 py-3 text-sm"
          style={{
            backgroundColor: "var(--dash-danger-soft)",
            borderColor: "var(--dash-danger)",
            color: "var(--dash-danger)",
          }}
        >
          {error}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon="calendar"
          label="Reservasi pada Periode"
          value={report.totalReservations}
        />
        <StatCard
          icon="creditCard"
          label="Pembayaran Terverifikasi"
          value={formatRupiah(report.verifiedPaymentsSum)}
          tone="success"
        />
        <StatCard
          icon="refund"
          label="Total Refund Disetujui"
          value={formatRupiah(report.verifiedRefundsSum)}
          tone="danger"
        />
        <StatCard
          icon="chart"
          label="Penerimaan Bersih"
          value={formatRupiah(
            report.verifiedPaymentsSum - report.verifiedRefundsSum
          )}
          tone="accent"
        />
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div className="dash-card p-5">
          <h2 className="text-base font-bold">Distribusi Kanal Reservasi</h2>
          <dl className="mt-4 space-y-2.5 text-sm">
            {["ONLINE", "WALK_IN", "WHATSAPP"].map((ch) => (
              <div key={ch} className="flex items-center justify-between">
                <dt style={{ color: "var(--dash-muted)" }}>{ch}</dt>
                <dd className="dash-tabular font-bold">
                  {report.bySource?.[ch] ?? 0} reservasi
                </dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="dash-card p-5">
          <h2 className="text-base font-bold">Distribusi Status Reservasi</h2>
          <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
            {[
              "PENDING",
              "CONFIRMED",
              "CHECKED_IN",
              "CHECKED_OUT",
              "CANCELLED",
              "REJECTED",
              "EXPIRED",
              "NO_SHOW",
            ].map((st) => (
              <div key={st} className="flex items-center justify-between">
                <dt className="text-xs" style={{ color: "var(--dash-muted)" }}>
                  {st}
                </dt>
                <dd className="dash-tabular font-bold">
                  {report.byStatus?.[st] ?? 0}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </div>
  );
}
