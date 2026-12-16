"use client";

import { useState } from "react";

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSuccess("");

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError("Masukkan alamat email yang valid.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ email: trimmedEmail }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.message || "Gagal memproses permintaan.");
      } else {
        setSuccess(
          data.message ||
            "Jika email terdaftar dan aktif, permintaan reset kata sandi telah diproses."
        );
        setEmail("");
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
          htmlFor="forgot-email"
          className="block text-sm font-medium text-ink mb-1.5"
        >
          Email Akun
        </label>
        <input
          id="forgot-email"
          name="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="nama@contoh.com"
          className="w-full rounded-xl border border-ink/15 bg-bg/60 px-4 py-3 text-sm text-ink placeholder:text-muted/70 focus:border-accent focus:bg-surface focus:outline-none focus:ring-2 focus:ring-accent/20 transition"
        />
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="w-full rounded-full bg-night px-5 py-3 text-sm font-medium text-on-night hover:bg-accent disabled:opacity-60 transition-colors cursor-pointer"
      >
        {submitting ? "Memproses..." : "Kirim Permintaan Reset"}
      </button>
    </form>
  );
}
