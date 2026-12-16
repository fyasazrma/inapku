const STATUS_MAPS = {
  reservation: {
    PENDING: { label: "Menunggu Konfirmasi", tone: "accent" },
    CONFIRMED: { label: "Terkonfirmasi", tone: "success" },
    CHECKED_IN: { label: "Sedang Menginap", tone: "success" },
    CHECKED_OUT: { label: "Selesai", tone: "neutral" },
    REJECTED: { label: "Ditolak", tone: "danger" },
    EXPIRED: { label: "Kedaluwarsa", tone: "danger" },
    CANCELLED: { label: "Dibatalkan", tone: "danger" },
    NO_SHOW: { label: "Tidak Hadir", tone: "danger" },
  },
  payment_aggregate: {
    UNPAID: { label: "Belum Dibayar", tone: "neutral" },
    AWAITING_VERIFICATION: { label: "Menunggu Verifikasi DP", tone: "accent" },
    DP_PAID: { label: "DP 30% Terverifikasi", tone: "success" },
    PAID: { label: "Lunas", tone: "success" },
    PARTIALLY_REFUNDED: { label: "Refund Sebagian", tone: "accent" },
    REFUNDED: { label: "Dikembalikan Penuh", tone: "neutral" },
  },
  payment_tx: {
    PENDING_VERIFICATION: { label: "Menunggu Verifikasi", tone: "accent" },
    PENDING_APPROVAL: { label: "Menunggu Persetujuan Admin", tone: "accent" },
    VERIFIED: { label: "Terverifikasi", tone: "success" },
    REJECTED: { label: "Ditolak", tone: "danger" },
    VOID: { label: "Dibatalkan (Void)", tone: "neutral" },
  },
  payment_type: {
    DP: { label: "DP 30%", tone: "accent" },
    FINAL_SETTLEMENT: { label: "Pelunasan 70%", tone: "success" },
    REFUND: { label: "Refund", tone: "danger" },
  },
  room: {
    AVAILABLE: { label: "Tersedia", tone: "success" },
    OCCUPIED: { label: "Terisi", tone: "accent" },
    CLEANING: { label: "Pembersihan", tone: "accent" },
    MAINTENANCE: { label: "Perawatan", tone: "danger" },
    INACTIVE: { label: "Nonaktif", tone: "neutral" },
  },
  booking_source: {
    ONLINE: { label: "Online", tone: "accent" },
    WALK_IN: { label: "Walk-in", tone: "success" },
    WHATSAPP: { label: "WhatsApp", tone: "neutral" },
  },
  role: {
    CUSTOMER: { label: "Pelanggan", tone: "neutral" },
    RECEPTIONIST: { label: "Resepsionis", tone: "accent" },
    ADMIN: { label: "Administrator", tone: "success" },
  },
  active: {
    true: { label: "Aktif", tone: "success" },
    false: { label: "Nonaktif", tone: "danger" },
  },
};

const TONE_STYLE = {
  success: {
    backgroundColor: "var(--dash-success-soft)",
    color: "var(--dash-success)",
    borderColor: "transparent",
  },
  danger: {
    backgroundColor: "var(--dash-danger-soft)",
    color: "var(--dash-danger)",
    borderColor: "transparent",
  },
  accent: {
    backgroundColor: "var(--dash-accent-soft)",
    color: "var(--dash-accent)",
    borderColor: "transparent",
  },
  neutral: {
    backgroundColor: "var(--dash-surface-2)",
    color: "var(--dash-muted)",
    borderColor: "var(--dash-border)",
  },
};

export function StatusBadge({ type = "reservation", value, className = "" }) {
  const key = String(value ?? "");
  const map = STATUS_MAPS[type] || {};
  const meta = map[key] || { label: key || "—", tone: "neutral" };
  const style = TONE_STYLE[meta.tone] || TONE_STYLE.neutral;

  return (
    <span
      style={style}
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${className}`}
    >
      <span
        className="h-1.5 w-1.5 rounded-full"
        style={{ backgroundColor: style.color }}
        aria-hidden="true"
      />
      {meta.label}
    </span>
  );
}
