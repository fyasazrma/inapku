"use client";

import { useState } from "react";
import Link from "next/link";

export function ResetPasswordForm({ initialToken = "" }) {
  const [token, setToken] = useState(initialToken);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!token.trim()) {
      setError("Token reset kata sandi wajib diisi.");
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

    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          token: token.trim(),
          newPassword,
          confirmPassword,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        setError(data.message || "Gagal mereset kata sandi.");
      } else {
        setSuccess(data.message || "Kata sandi berhasil diperbarui.");
        setToken("");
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
          className="rounded-xl border border-[#2F6B4F]/25 bg-[#2F6B4F]/8 px-4 py-3 text-sm text-[#2F6B4F] space-y-2"
        >
          <p>{success}</p>
          <Link
            href="/login"
            className="inline-block font-semibold underline text-[#2F6B4F]"
          >
            Lanjut ke halaman login →
          </Link>
        </div>
      ) : null}

      <div>
        <label
          htmlFor="reset-token"
          className="block text-sm font-medium text-ink mb-1.5"
        >
          Token Reset
        </label>
        <input
          id="reset-token"
          name="token"
          type="text"
          autoComplete="off"
          required
          value={token}
          onChange={(e) => setToken(e.target.value)}
          placeholder="Tempel token reset kata sandi"
          className="w-full rounded-xl border border-ink/15 bg-bg/60 px-4 py-3 text-sm text-ink placeholder:text-muted/70 focus:border-accent focus:bg-surface focus:outline-none focus:ring-2 focus:ring-accent/20 transition"
        />
      </div>

      <div>
        <label
          htmlFor="reset-new-password"
          className="block text-sm font-medium text-ink mb-1.5"
        >
          Kata Sandi Baru
        </label>
        <input
          id="reset-new-password"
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
          htmlFor="reset-confirm-password"
          className="block text-sm font-medium text-ink mb-1.5"
        >
          Konfirmasi Kata Sandi Baru
        </label>
        <input
          id="reset-confirm-password"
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
        {submitting ? "Menyimpan..." : "Simpan Kata Sandi Baru"}
      </button>
    </form>
  );
}
