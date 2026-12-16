"use client";

import Link from "next/link";
import { DashIcon } from "./Icons";

export function PageHeader({ title, subtitle, eyebrow, actions }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow ? (
          <p
            className="text-xs font-semibold uppercase tracking-[0.14em]"
            style={{ color: "var(--dash-accent)" }}
          >
            {eyebrow}
          </p>
        ) : null}
        <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-[28px]">
          {title}
        </h1>
        {subtitle ? (
          <p className="mt-1 text-sm" style={{ color: "var(--dash-muted)" }}>
            {subtitle}
          </p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex flex-wrap items-center gap-2.5">{actions}</div>
      ) : null}
    </div>
  );
}

export function StatCard({ icon, label, value, helper, href, tone = "default" }) {
  const iconBg =
    tone === "accent"
      ? "var(--dash-accent-soft)"
      : tone === "success"
        ? "var(--dash-success-soft)"
        : tone === "danger"
          ? "var(--dash-danger-soft)"
          : "var(--dash-surface-2)";
  const iconColor =
    tone === "accent"
      ? "var(--dash-accent)"
      : tone === "success"
        ? "var(--dash-success)"
        : tone === "danger"
          ? "var(--dash-danger)"
          : "var(--dash-ink)";

  const inner = (
    <div className="dash-card flex h-full flex-col justify-between p-5 transition-transform duration-150 hover:-translate-y-0.5">
      <div className="flex items-center gap-3.5">
        <div
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full"
          style={{ backgroundColor: iconBg, color: iconColor }}
        >
          <DashIcon name={icon} size={20} />
        </div>
        <div className="min-w-0">
          <div className="dash-tabular truncate text-2xl font-bold tracking-tight sm:text-[30px]">
            {value}
          </div>
        </div>
      </div>
      <div className="mt-4 flex items-center justify-between gap-2">
        <p className="text-sm font-medium" style={{ color: "var(--dash-muted)" }}>
          {label}
        </p>
        {helper ? (
          <span
            className="text-xs font-medium"
            style={{ color: "var(--dash-muted)" }}
          >
            {helper}
          </span>
        ) : null}
      </div>
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="block focus-visible:outline-2 focus-visible:outline-offset-2">
        {inner}
      </Link>
    );
  }
  return inner;
}

export function MiniStatCard({ icon, label, value, href }) {
  const inner = (
    <div className="dash-card-subtle flex flex-col justify-between p-4 transition-colors">
      <div className="flex items-center gap-3">
        <div
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
          style={{
            backgroundColor: "var(--dash-surface)",
            color: "var(--dash-ink)",
            border: "1px solid var(--dash-border)",
          }}
        >
          <DashIcon name={icon} size={17} />
        </div>
        <div className="dash-tabular text-2xl font-bold tracking-tight">
          {value}
        </div>
      </div>
      <p className="mt-3 text-xs font-medium" style={{ color: "var(--dash-muted)" }}>
        {label}
      </p>
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="block">
        {inner}
      </Link>
    );
  }
  return inner;
}

export function EmptyState({ icon = "info", title, description, action }) {
  return (
    <div className="dash-card flex flex-col items-center justify-center px-6 py-12 text-center">
      <div
        className="flex h-12 w-12 items-center justify-center rounded-full"
        style={{
          backgroundColor: "var(--dash-surface-2)",
          color: "var(--dash-muted)",
        }}
      >
        <DashIcon name={icon} size={22} />
      </div>
      <h3 className="mt-4 text-base font-semibold">{title}</h3>
      {description ? (
        <p
          className="mt-1.5 max-w-md text-sm"
          style={{ color: "var(--dash-muted)" }}
        >
          {description}
        </p>
      ) : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

export function LoadingState({ label = "Memuat data..." }) {
  return (
    <div
      className="dash-card flex flex-col items-center justify-center gap-3 px-6 py-12 text-center"
      aria-busy="true"
    >
      <div
        className="h-7 w-7 animate-spin rounded-full border-2 border-t-transparent"
        style={{ borderColor: "var(--dash-accent)", borderTopColor: "transparent" }}
      />
      <p className="text-sm" style={{ color: "var(--dash-muted)" }}>
        {label}
      </p>
    </div>
  );
}

export function ErrorState({ title = "Terjadi Kesalahan", message, onRetry }) {
  return (
    <div
      className="rounded-2xl border p-5"
      style={{
        backgroundColor: "var(--dash-danger-soft)",
        borderColor: "var(--dash-danger)",
        color: "var(--dash-danger)",
      }}
      role="alert"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-semibold">{title}</p>
          {message ? <p className="mt-1 text-sm opacity-90">{message}</p> : null}
        </div>
        {onRetry ? (
          <button type="button" onClick={onRetry} className="dash-btn-secondary">
            Coba Lagi
          </button>
        ) : null}
      </div>
    </div>
  );
}

export function DataTable({ columns, rows, rowKey, emptyState, mobileRender }) {
  if (!rows || rows.length === 0) {
    return (
      emptyState || (
        <EmptyState
          title="Belum ada data"
          description="Data yang Anda cari belum tersedia saat ini."
        />
      )
    );
  }

  return (
    <>
      {/* Desktop table */}
      <div className="dash-card hidden overflow-hidden md:block">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr
                style={{
                  borderBottom: "1px solid var(--dash-border)",
                  backgroundColor: "var(--dash-surface-2)",
                }}
              >
                {columns.map((col) => (
                  <th
                    key={col.key}
                    className={`px-4 py-3 text-xs font-semibold uppercase tracking-wider ${col.className || ""}`}
                    style={{ color: "var(--dash-muted)" }}
                  >
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, idx) => (
                <tr
                  key={rowKey ? rowKey(row, idx) : row.id ?? idx}
                  style={{
                    borderBottom:
                      idx < rows.length - 1 ? "1px solid var(--dash-border)" : "none",
                  }}
                >
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={`px-4 py-3.5 align-middle ${col.cellClassName || ""}`}
                    >
                      {col.render ? col.render(row) : row[col.key] ?? "—"}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile card stack */}
      <div className="flex flex-col gap-3 md:hidden">
        {rows.map((row, idx) => (
          <div
            key={rowKey ? rowKey(row, idx) : row.id ?? idx}
            className="dash-card p-4"
          >
            {mobileRender ? (
              mobileRender(row)
            ) : (
              <dl className="space-y-2 text-sm">
                {columns.map((col) => (
                  <div
                    key={col.key}
                    className="flex items-start justify-between gap-3"
                  >
                    <dt
                      className="text-xs font-medium"
                      style={{ color: "var(--dash-muted)" }}
                    >
                      {col.label}
                    </dt>
                    <dd className="text-right font-medium">
                      {col.render ? col.render(row) : row[col.key] ?? "—"}
                    </dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
        ))}
      </div>
    </>
  );
}

export function Pagination({ page, totalPages, totalItems, onPageChange }) {
  if (!totalPages || totalPages <= 1) return null;

  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm">
      <p style={{ color: "var(--dash-muted)" }}>
        Halaman <strong className="dash-tabular">{page}</strong> dari{" "}
        <strong className="dash-tabular">{totalPages}</strong>
        {typeof totalItems === "number" ? ` (${totalItems} data)` : ""}
      </p>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          className="dash-btn-secondary !min-h-[36px] !px-3.5 !text-xs"
        >
          <DashIcon name="chevronLeft" size={15} />
          Sebelumnya
        </button>
        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
          className="dash-btn-secondary !min-h-[36px] !px-3.5 !text-xs"
        >
          Berikutnya
          <DashIcon name="chevronRight" size={15} />
        </button>
      </div>
    </div>
  );
}

export function SearchFilterBar({
  search,
  onSearchChange,
  placeholder = "Cari data...",
  children,
}) {
  return (
    <div className="dash-card mb-5 flex flex-col gap-3 p-4 sm:flex-row sm:flex-wrap sm:items-center">
      {typeof onSearchChange === "function" ? (
        <div className="relative min-w-[200px] flex-1">
          <span
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2"
            style={{ color: "var(--dash-muted)" }}
          >
            <DashIcon name="search" size={16} />
          </span>
          <input
            type="search"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={placeholder}
            className="dash-input !pl-10"
          />
        </div>
      ) : null}
      {children ? (
        <div className="flex flex-wrap items-center gap-2.5">{children}</div>
      ) : null}
    </div>
  );
}

export function ModalDialog({ open, title, description, onClose, children, maxWidth = "max-w-lg" }) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className={`dash-card max-h-[90vh] w-full ${maxWidth} overflow-y-auto p-6`}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold tracking-tight">{title}</h2>
            {description ? (
              <p className="mt-1 text-sm" style={{ color: "var(--dash-muted)" }}>
                {description}
              </p>
            ) : null}
          </div>
          {onClose ? (
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup dialog"
              className="flex h-9 w-9 items-center justify-center rounded-full border cursor-pointer"
              style={{
                borderColor: "var(--dash-border-strong)",
                color: "var(--dash-muted)",
              }}
            >
              <DashIcon name="x" size={16} />
            </button>
          ) : null}
        </div>
        <div className="mt-5">{children}</div>
      </div>
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = "Konfirmasi",
  cancelLabel = "Batal",
  danger = false,
  loading = false,
  onConfirm,
  onCancel,
}) {
  return (
    <ModalDialog
      open={open}
      title={title}
      description={message}
      onClose={loading ? undefined : onCancel}
      maxWidth="max-w-md"
    >
      <div className="flex flex-wrap justify-end gap-2.5">
        <button
          type="button"
          onClick={onCancel}
          disabled={loading}
          className="dash-btn-secondary"
        >
          {cancelLabel}
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={loading}
          className={danger ? "dash-btn-danger" : "dash-btn-primary"}
        >
          {loading ? "Memproses..." : confirmLabel}
        </button>
      </div>
    </ModalDialog>
  );
}
