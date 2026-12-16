"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { formatDateTime } from "../Formatters";

const SETTING_LABELS = {
  currency: "Mata Uang (CONFIRMED)",
  dp_percentage: "Persentase DP % (CONFIRMED)",
  dp_deadline_hours: "Tenggat Pembayaran DP — Jam (CONFIRMED)",
  pricing_mode: "Mode Harga MVP (CONFIRMED)",
  refund_cancellation_cutoff_hours: "Batas Refund 100% Pembatalan — Jam (CONFIRMED)",
};

export function AdminSettingsClient({ initialSettings = [] }) {
  const router = useRouter();
  const [settings, setSettings] = useState(initialSettings);
  const [drafts, setDrafts] = useState(() => {
    const map = {};
    for (const s of initialSettings) map[s.key] = s.value;
    return map;
  });
  const [savingKey, setSavingKey] = useState(null);
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  async function saveSetting(key) {
    setSavingKey(key);
    setFeedback({ type: "", text: "" });
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ key, value: String(drafts[key] ?? "").trim() }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setFeedback({
          type: "error",
          text: data.message || "Gagal menyimpan pengaturan.",
        });
        return;
      }
      setSettings((prev) =>
        prev.map((s) =>
          s.key === key
            ? {
                ...s,
                value: data.setting.value,
                updatedAt: data.setting.updatedAt,
              }
            : s
        )
      );
      setFeedback({
        type: "success",
        text: `Pengaturan "${key}" berhasil diperbarui dan dicatat di audit log.`,
      });
      router.refresh();
    } catch {
      setFeedback({ type: "error", text: "Koneksi terganggu." });
    } finally {
      setSavingKey(null);
    }
  }

  return (
    <div className="space-y-6">
      {feedback.text ? (
        <div
          className="rounded-xl border px-4 py-3 text-sm font-medium"
          style={{
            backgroundColor:
              feedback.type === "error"
                ? "var(--dash-danger-soft)"
                : "var(--dash-success-soft)",
            borderColor:
              feedback.type === "error"
                ? "var(--dash-danger)"
                : "var(--dash-success)",
            color:
              feedback.type === "error"
                ? "var(--dash-danger)"
                : "var(--dash-success)",
          }}
        >
          {feedback.text}
        </div>
      ) : null}

      <div className="dash-card divide-y p-6" style={{ borderColor: "var(--dash-border)" }}>
        <div className="pb-4">
          <h2 className="text-base font-bold">
            Parameter Tersimpan di `property_settings` (CONFIRMED)
          </h2>
          <p className="mt-1 text-xs" style={{ color: "var(--dash-muted)" }}>
            Nilai berikut berasal langsung dari tabel <code className="font-mono">property_settings</code>. Setiap perubahan tercatat di <code className="font-mono">audit_logs</code>.
          </p>
        </div>

        {settings.map((s) => (
          <div
            key={s.key}
            className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="min-w-0">
              <p className="text-sm font-semibold">
                {SETTING_LABELS[s.key] || s.key}
              </p>
              <p className="text-xs" style={{ color: "var(--dash-muted)" }}>
                Key: <code className="font-mono">{s.key}</code> · Diperbarui{" "}
                {formatDateTime(s.updatedAt)}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <input
                aria-label={`Nilai ${s.key}`}
                type="text"
                value={drafts[s.key] ?? ""}
                onChange={(e) =>
                  setDrafts((prev) => ({ ...prev, [s.key]: e.target.value }))
                }
                className="dash-input !w-44"
              />
              <button
                type="button"
                onClick={() => saveSetting(s.key)}
                disabled={savingKey === s.key}
                className="dash-btn-secondary !min-h-[42px] !text-xs"
              >
                {savingKey === s.key ? "Menyimpan..." : "Simpan"}
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Transparansi PROPOSED / TBD */}
      <div className="dash-card p-6">
        <h2 className="text-base font-bold">
          Kebijakan Operasional yang Masih Berstatus PROPOSED / TBD
        </h2>
        <p className="mt-1 text-xs leading-relaxed" style={{ color: "var(--dash-muted)" }}>
          Sesuai Decision Register v1.7, item berikut belum disahkan sebagai keputusan final sehingga belum dikunci sebagai nilai resmi di database:
        </p>
        <ul
          className="mt-3 list-disc space-y-1.5 pl-5 text-xs"
          style={{ color: "var(--dash-muted)" }}
        >
          <li>Jam check-in 14.00, check-out 12.00, dan zona waktu Asia/Jakarta — <strong>PROPOSED</strong></li>
          <li>Batas kedatangan / no-show cutoff pukul 23.00 — <strong>PROPOSED</strong></li>
          <li>SLA pemeriksaan bukti DP 2 jam & grace window unggah ulang 2 jam — <strong>PROPOSED</strong></li>
          <li>SLA pemrosesan transfer dana refund — <strong>TBD</strong></li>
          <li>Kredensial & integrasi upload Cloudflare R2 (bukti DP & foto) — <strong>Tahap berikutnya</strong></li>
        </ul>
      </div>
    </div>
  );
}
