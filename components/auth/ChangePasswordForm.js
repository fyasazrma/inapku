"use client";

import { useState } from "react";

export function ChangePasswordForm() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!currentPassword) {
      setError("Kata sandi lama wajib diisi.");
      return;
    }
    if (
      newPassword.length < 8 ||
      !/[a-z]/.test(newPassword) ||
      !/[A-Z]/.test(newPassword) ||
      !/\d/.test(newPassword)
    ) {
      setError(
        "Kata sandi baru minimal 8 karakter serta mengandung huruf besar, huruf kecil, dan angka."
      );
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Konfirmasi kata sandi baru tidak cocok.");
      return;
    }
    if (newPassword === currentPassword) {
      setError("Kata sandi baru tidak boleh sama dengan kata sandi lama.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ currentPassword, newPassword, confirmPassword }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        setError(data.message || "Gagal memperbarui kata sandi.");
      } else {
        setSuccess(data.message || "Kata sandi berhasil diperbarui.");
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
      }
    } catch {
      setError("Tidak dapat terhubung ke server.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      {error ? (
        <div
          role="alert"
          className="rounded-xl border border-[#A3362A]/25 bg-[#A3362A]/8 px-4 py-3 text-sm text-[#A3362A]"
        >
          {error}
        </div>
      ) : null}

      {success ? (
        <div
          role="status"
          className="rounded-xl border border-[#2F6B4F]/25 bg-[#2F6B4F]/8 px-4 py-3 text-sm text-[#2F6B4F]"
        >
          {success}
        </div>
      ) : null}

      <div>
        <label
          htmlFor="cp-current"
          className="block text-sm font-medium text-ink mb-1.5"
        >
          Kata Sandi Lama
        </label>
        <input
          id="cp-current"
          name="currentPassword"
          type="password"
          autoComplete="current-password"
          required
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
          placeholder="Masukkan kata sandi saat ini"
          className="w-full rounded-xl border border-ink/15 bg-bg/60 px-4 py-3 text-sm text-ink placeholder:text-muted/70 focus:border-accent focus:bg-surface focus:outline-none focus:ring-2 focus:ring-accent/20 transition"
        />
      </div>

      <div>
        <label
          htmlFor="cp-new"
          className="block text-sm font-medium text-ink mb-1.5"
        >
          Kata Sandi Baru
        </label>
        <input
          id="cp-new"
          name="newPassword"
          type="password"
          autoComplete="new-password"
          required
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          placeholder="Min. 8 karakter, huruf besar/kecil & angka"
          className="w-full rounded-xl border border-ink/15 bg-bg/60 px-4 py-3 text-sm text-ink placeholder:text-muted/70 focus:border-accent focus:bg-surface focus:outline-none focus:ring-2 focus:ring-accent/20 transition"
        />
      </div>

      <div>
        <label
          htmlFor="cp-confirm"
          className="block text-sm font-medium text-ink mb-1.5"
        >
          Konfirmasi Kata Sandi Baru
        </label>
        <input
          id="cp-confirm"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          required
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          placeholder="Ulangi kata sandi baru"
          className="w-full rounded-xl border border-ink/15 bg-bg/60 px-4 py-3 text-sm text-ink placeholder:text-muted/70 focus:border-accent focus:bg-surface focus:outline-none focus:ring-2 focus:ring-accent/20 transition"
        />
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="w-full rounded-full bg-night px-5 py-3 text-sm font-medium text-on-night hover:bg-accent disabled:opacity-60 transition-colors cursor-pointer"
      >
        {submitting ? "Memperbarui..." : "Perbarui Kata Sandi"}
      </button>
    </form>
  );
}
