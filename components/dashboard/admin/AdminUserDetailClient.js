"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { StatusBadge } from "../StatusBadge";
import { formatDateTime } from "../Formatters";

export function AdminUserDetailClient({ user, isSelf }) {
  const router = useRouter();
  const [name, setName] = useState(user.name || "");
  const [phone, setPhone] = useState(user.phone || "");
  const [address, setAddress] = useState(user.address || "");
  const [isActive, setIsActive] = useState(Boolean(user.isActive));
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    setFeedback({ type: "", text: "" });
    try {
      const res = await fetch(`/api/admin/users/${user.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          name: name.trim(),
          phone: phone.trim() || null,
          address: address.trim() || null,
          isActive: isSelf ? true : isActive,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setFeedback({
          type: "error",
          text: data.message || "Gagal memperbarui pengguna.",
        });
        return;
      }
      setFeedback({
        type: "success",
        text: "Data pengguna berhasil diperbarui dan tercatat di audit log.",
      });
      router.refresh();
    } catch {
      setFeedback({ type: "error", text: "Koneksi terganggu." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <div className="dash-card p-6 lg:col-span-2">
        <h2 className="text-base font-bold">Ubah Data Pengguna</h2>
        {feedback.text ? (
          <div
            className="mt-4 rounded-xl border px-4 py-3 text-sm font-medium"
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

        <form onSubmit={handleSave} className="mt-5 space-y-4">
          <div>
            <label htmlFor="au-name" className="block text-xs font-semibold">
              Nama Lengkap
            </label>
            <input
              id="au-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="dash-input mt-1"
            />
          </div>
          <div>
            <label htmlFor="au-email" className="block text-xs font-semibold">
              Email
            </label>
            <input
              id="au-email"
              type="email"
              disabled
              value={user.email}
              className="dash-input mt-1 opacity-65"
            />
          </div>
          <div>
            <label htmlFor="au-phone" className="block text-xs font-semibold">
              Telepon
            </label>
            <input
              id="au-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="dash-input mt-1"
            />
          </div>
          <div>
            <label htmlFor="au-address" className="block text-xs font-semibold">
              Alamat
            </label>
            <textarea
              id="au-address"
              rows={3}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="dash-input mt-1 !min-h-[80px]"
            />
          </div>
          {!isSelf ? (
            <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
              />
              Akun aktif (menonaktifkan akun otomatis mencabut semua sesi login aktif)
            </label>
          ) : (
            <p className="text-xs" style={{ color: "var(--dash-muted)" }}>
              Anda tidak dapat menonaktifkan akun Administrator Anda sendiri.
            </p>
          )}
          <div className="pt-2">
            <button type="submit" disabled={saving} className="dash-btn-primary">
              {saving ? "Menyimpan..." : "Simpan Perubahan"}
            </button>
          </div>
        </form>
      </div>

      <div className="dash-card h-fit space-y-3 p-6 text-sm">
        <h2 className="text-base font-bold">Metadata Akun</h2>
        <div className="flex justify-between">
          <span style={{ color: "var(--dash-muted)" }}>Role</span>
          <StatusBadge type="role" value={user.role} />
        </div>
        <div className="flex justify-between">
          <span style={{ color: "var(--dash-muted)" }}>Status</span>
          <StatusBadge type="active" value={String(user.isActive)} />
        </div>
        <div className="flex justify-between">
          <span style={{ color: "var(--dash-muted)" }}>Total Reservasi</span>
          <span className="dash-tabular font-bold">{user.reservationsCount}</span>
        </div>
        <div className="flex justify-between">
          <span style={{ color: "var(--dash-muted)" }}>Dibuat</span>
          <span className="dash-tabular text-xs">{formatDateTime(user.createdAt)}</span>
        </div>
      </div>
    </div>
  );
}
