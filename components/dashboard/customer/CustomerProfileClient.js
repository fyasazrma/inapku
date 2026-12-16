"use client";

import { useState } from "react";
import { StatusBadge } from "../StatusBadge";
import { formatDate } from "../Formatters";

export function CustomerProfileClient({ initialUser }) {
  const [name, setName] = useState(initialUser.name || "");
  const [phone, setPhone] = useState(initialUser.phone || "");
  const [address, setAddress] = useState(initialUser.address || "");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setMessage("");
    setError("");
    if (name.trim().length < 2) {
      setError("Nama lengkap minimal 2 karakter.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/customer/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          name: name.trim(),
          phone: phone.trim() || null,
          address: address.trim() || null,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.message || "Gagal memperbarui profil.");
        return;
      }
      setMessage("Profil Anda berhasil diperbarui.");
    } catch {
      setError("Koneksi terganggu. Silakan coba lagi.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <div className="dash-card p-6 lg:col-span-2">
        <h2 className="text-base font-bold">Informasi Pribadi</h2>
        <p className="mt-1 text-xs" style={{ color: "var(--dash-muted)" }}>
          Perubahan nama, nomor telepon, dan alamat akan langsung tersimpan ke database. Role dan status akun hanya dapat dikelola oleh Administrator.
        </p>

        {message ? (
          <div
            className="mt-4 rounded-xl border px-4 py-3 text-sm font-medium"
            style={{
              backgroundColor: "var(--dash-success-soft)",
              borderColor: "var(--dash-success)",
              color: "var(--dash-success)",
            }}
          >
            {message}
          </div>
        ) : null}

        {error ? (
          <div
            className="mt-4 rounded-xl border px-4 py-3 text-sm font-medium"
            style={{
              backgroundColor: "var(--dash-danger-soft)",
              borderColor: "var(--dash-danger)",
              color: "var(--dash-danger)",
            }}
          >
            {error}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="profile-name" className="block text-xs font-semibold">
              Nama Lengkap
            </label>
            <input
              id="profile-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              maxLength={120}
              className="dash-input mt-1.5"
            />
          </div>

          <div>
            <label htmlFor="profile-email" className="block text-xs font-semibold">
              Email (Hanya Baca)
            </label>
            <input
              id="profile-email"
              type="email"
              value={initialUser.email}
              disabled
              className="dash-input mt-1.5 opacity-65"
            />
          </div>

          <div>
            <label htmlFor="profile-phone" className="block text-xs font-semibold">
              Nomor Telepon / WhatsApp
            </label>
            <input
              id="profile-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Contoh: 081234567890"
              maxLength={32}
              className="dash-input mt-1.5"
            />
          </div>

          <div>
            <label htmlFor="profile-address" className="block text-xs font-semibold">
              Alamat
            </label>
            <textarea
              id="profile-address"
              rows={3}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Alamat tempat tinggal Anda"
              maxLength={400}
              className="dash-input mt-1.5 !min-h-[88px]"
            />
          </div>

          <div className="pt-2">
            <button type="submit" disabled={saving} className="dash-btn-primary">
              {saving ? "Menyimpan..." : "Simpan Perubahan"}
            </button>
          </div>
        </form>
      </div>

      <div className="dash-card h-fit space-y-4 p-6">
        <h2 className="text-base font-bold">Ringkasan Akun</h2>
        <dl className="space-y-3 text-sm">
          <div className="flex items-center justify-between gap-2">
            <dt style={{ color: "var(--dash-muted)" }}>Role</dt>
            <dd>
              <StatusBadge type="role" value={initialUser.role} />
            </dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <dt style={{ color: "var(--dash-muted)" }}>Status Akun</dt>
            <dd>
              <StatusBadge type="active" value={String(initialUser.isActive)} />
            </dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <dt style={{ color: "var(--dash-muted)" }}>Terdaftar Sejak</dt>
            <dd className="dash-tabular font-medium">
              {formatDate(initialUser.createdAt)}
            </dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
