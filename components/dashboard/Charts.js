"use client";

import { useMemo, useState } from "react";
import { DashIcon } from "./Icons";
import { toIsoDate } from "./Formatters";

/**
 * Stacked Bar Chart berbasis CSS/SVG (D8 CONFIRMED — tanpa library eksternal).
 * Terinspirasi Referensi 2 dengan batang membulat & latar bergaris diagonal halus.
 */
export function ReservationStatsChart({
  title = "Statistik Reservasi",
  subtitle = "7 hari terakhir",
  series = [],
  primaryLabel = "Check-in / Baru",
  secondaryLabel = "Check-out",
  primaryTotal = 0,
  secondaryTotal = 0,
}) {
  const maxVal = Math.max(
    1,
    ...series.map((item) => (item.primary || 0) + (item.secondary || 0))
  );

  return (
    <div className="dash-card flex h-full flex-col justify-between p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-bold tracking-tight">{title}</h2>
          <p className="mt-0.5 text-xs" style={{ color: "var(--dash-muted)" }}>
            {subtitle}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-xs">
          <div className="flex items-center gap-2">
            <span
              className="h-3 w-3 rounded-full"
              style={{ backgroundColor: "var(--dash-accent)" }}
            />
            <div>
              <span style={{ color: "var(--dash-muted)" }}>{primaryLabel}</span>
              <span className="dash-tabular ml-1.5 font-bold">
                {primaryTotal}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span
              className="h-3 w-3 rounded-full"
              style={{ backgroundColor: "var(--dash-accent-mid)" }}
            />
            <div>
              <span style={{ color: "var(--dash-muted)" }}>{secondaryLabel}</span>
              <span className="dash-tabular ml-1.5 font-bold">
                {secondaryTotal}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-7 items-end gap-2 sm:gap-3" role="img" aria-label={`${title}: ${primaryLabel} ${primaryTotal}, ${secondaryLabel} ${secondaryTotal}`}>
        {series.map((item) => {
          const p = item.primary || 0;
          const s = item.secondary || 0;
          const pPct = Math.round((p / maxVal) * 100);
          const sPct = Math.round((s / maxVal) * 100);

          return (
            <div key={item.label} className="flex flex-col items-center gap-2">
              <div
                className="dash-hatch-bg relative flex h-40 w-full max-w-[44px] flex-col justify-end overflow-hidden rounded-xl p-1"
                style={{ border: "1px solid var(--dash-border)" }}
                title={`${item.label}: ${primaryLabel} ${p}, ${secondaryLabel} ${s}`}
              >
                {s > 0 ? (
                  <div
                    className="mb-1 w-full rounded-lg transition-all duration-300"
                    style={{
                      height: `${Math.max(10, sPct)}%`,
                      backgroundColor: "var(--dash-accent-mid)",
                    }}
                  />
                ) : null}
                {p > 0 ? (
                  <div
                    className="w-full rounded-lg transition-all duration-300"
                    style={{
                      height: `${Math.max(12, pPct)}%`,
                      backgroundColor: "var(--dash-accent)",
                    }}
                  />
                ) : null}
              </div>
              <span
                className="text-[11px] font-medium"
                style={{ color: "var(--dash-muted)" }}
              >
                {item.label}
              </span>
              <span className="dash-tabular text-[11px] font-semibold">
                {p + s}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Semicircle SVG Gauge (D8 CONFIRMED — tanpa library eksternal).
 * Terinspirasi Referensi 2 (Available Room Today / Occupied Room Today).
 */
export function SemicircleGauge({
  title,
  value = 0,
  total = 0,
  subtitle,
  tone = "accent",
}) {
  const safeTotal = Math.max(0, Number(total) || 0);
  const safeValue = Math.max(0, Math.min(safeTotal, Number(value) || 0));
  const pct = safeTotal > 0 ? safeValue / safeTotal : 0;

  // Semi-circle path radius 70, center (90, 90), circumference half = pi * 70 ≈ 219.9
  const halfCircumference = Math.PI * 70;
  const filledLength = halfCircumference * pct;

  const activeColor =
    tone === "success"
      ? "var(--dash-success)"
      : tone === "danger"
        ? "var(--dash-danger)"
        : "var(--dash-accent)";

  return (
    <div className="dash-card flex flex-col items-center justify-between p-5 text-center">
      <p className="text-sm font-semibold">{title}</p>
      <div className="relative mt-2 w-full max-w-[190px]">
        <svg
          viewBox="0 0 180 105"
          className="h-auto w-full"
          role="img"
          aria-label={`${title}: ${safeValue} dari ${safeTotal} kamar`}
        >
          <path
            d="M 20 90 A 70 70 0 0 1 160 90"
            fill="none"
            stroke="var(--dash-surface-2)"
            strokeWidth="16"
            strokeLinecap="round"
          />
          <path
            d="M 20 90 A 70 70 0 0 1 160 90"
            fill="none"
            stroke={activeColor}
            strokeWidth="16"
            strokeLinecap="round"
            strokeDasharray={`${filledLength} ${halfCircumference}`}
          />
        </svg>
        <div className="absolute inset-x-0 bottom-1 flex flex-col items-center">
          <span className="dash-tabular text-3xl font-bold tracking-tight">
            {safeValue}
          </span>
          <span className="text-xs" style={{ color: "var(--dash-muted)" }}>
            dari {safeTotal} unit ({Math.round(pct * 100)}%)
          </span>
        </div>
      </div>
      {subtitle ? (
        <p className="mt-2 text-xs" style={{ color: "var(--dash-muted)" }}>
          {subtitle}
        </p>
      ) : null}
    </div>
  );
}

const DAY_HEADERS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

/**
 * Kalender operasional bulanan interaktif (D8/D9 — tanpa dependency eksternal).
 * Menampilkan titik penanda tanggal yang memiliki check-in atau check-out.
 */
export function OperationalCalendar({ events = [], initialMonthIso }) {
  const todayIso = toIsoDate(new Date());
  const startDate = initialMonthIso ? new Date(initialMonthIso) : new Date();
  const [viewYear, setViewYear] = useState(startDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(startDate.getMonth());
  const [selectedIso, setSelectedIso] = useState(todayIso);

  const eventsByDate = useMemo(() => {
    const map = {};
    for (const ev of events) {
      if (!ev?.date) continue;
      if (!map[ev.date]) map[ev.date] = [];
      map[ev.date].push(ev);
    }
    return map;
  }, [events]);

  const monthLabel = useMemo(() => {
    return new Intl.DateTimeFormat("id-ID", {
      month: "long",
      year: "numeric",
    }).format(new Date(viewYear, viewMonth, 1));
  }, [viewYear, viewMonth]);

  const cells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1);
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    // Monday-first index (0..6)
    const offset = (firstDay.getDay() + 6) % 7;
    const list = [];
    for (let i = 0; i < offset; i += 1) {
      list.push(null);
    }
    for (let d = 1; d <= daysInMonth; d += 1) {
      const iso = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      list.push({ day: d, iso });
    }
    return list;
  }, [viewYear, viewMonth]);

  function prevMonth() {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  }

  function nextMonth() {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  }

  const selectedEvents = eventsByDate[selectedIso] || [];

  return (
    <div className="dash-card flex h-full flex-col justify-between p-5">
      <div>
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={prevMonth}
            aria-label="Bulan sebelumnya"
            className="flex h-8 w-8 items-center justify-center rounded-full border cursor-pointer"
            style={{
              borderColor: "var(--dash-border-strong)",
              color: "var(--dash-ink)",
            }}
          >
            <DashIcon name="chevronLeft" size={16} />
          </button>
          <p className="text-sm font-bold capitalize">{monthLabel}</p>
          <button
            type="button"
            onClick={nextMonth}
            aria-label="Bulan berikutnya"
            className="flex h-8 w-8 items-center justify-center rounded-full border cursor-pointer"
            style={{
              borderColor: "var(--dash-border-strong)",
              color: "var(--dash-ink)",
            }}
          >
            <DashIcon name="chevronRight" size={16} />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-7 gap-1 text-center">
          {DAY_HEADERS.map((d) => (
            <div
              key={d}
              className="py-1 text-[11px] font-semibold uppercase"
              style={{ color: "var(--dash-muted)" }}
            >
              {d}
            </div>
          ))}
          {cells.map((cell, idx) => {
            if (!cell) {
              return <div key={`empty-${idx}`} className="h-9" />;
            }
            const isSelected = cell.iso === selectedIso;
            const isToday = cell.iso === todayIso;
            const hasEvents = (eventsByDate[cell.iso] || []).length > 0;

            return (
              <button
                key={cell.iso}
                type="button"
                onClick={() => setSelectedIso(cell.iso)}
                className="relative flex h-9 flex-col items-center justify-center rounded-full text-xs font-semibold transition-colors cursor-pointer"
                style={{
                  backgroundColor: isSelected
                    ? "var(--dash-accent)"
                    : isToday
                      ? "var(--dash-accent-soft)"
                      : "transparent",
                  color: isSelected
                    ? "var(--dash-accent-contrast)"
                    : isToday
                      ? "var(--dash-accent)"
                      : "var(--dash-ink)",
                }}
              >
                <span className="dash-tabular">{cell.day}</span>
                {hasEvents ? (
                  <span
                    className="absolute bottom-1 h-1 w-1 rounded-full"
                    style={{
                      backgroundColor: isSelected
                        ? "var(--dash-accent-contrast)"
                        : "var(--dash-accent)",
                    }}
                  />
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      <div
        className="mt-4 border-t pt-3"
        style={{ borderColor: "var(--dash-border)" }}
      >
        <p className="text-xs font-semibold" style={{ color: "var(--dash-muted)" }}>
          Aktivitas {selectedIso}
        </p>
        {selectedEvents.length === 0 ? (
          <p className="mt-1 text-xs" style={{ color: "var(--dash-muted)" }}>
            Tidak ada jadwal check-in/check-out tercatat pada tanggal ini.
          </p>
        ) : (
          <ul className="mt-2 space-y-1.5">
            {selectedEvents.slice(0, 3).map((ev, i) => (
              <li
                key={`${ev.code || i}-${ev.kind || i}`}
                className="flex items-center justify-between gap-2 text-xs"
              >
                <span className="truncate font-medium">{ev.label}</span>
                <span
                  className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold"
                  style={{
                    backgroundColor: "var(--dash-accent-soft)",
                    color: "var(--dash-accent)",
                  }}
                >
                  {ev.kind}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
