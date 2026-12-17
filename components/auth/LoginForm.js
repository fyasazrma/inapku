"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export function LoginForm({ nextPath = "", registered = false }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError("Masukkan alamat email yang valid.");
      return;
    }
    if (!password) {
      setError("Kata sandi wajib diisi.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ email: trimmedEmail, password }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        setError(data.message || "Email atau kata sandi tidak valid.");
        setSubmitting(false);
        return;
      }

      // Hanya gunakan nextPath internal aman jika memang berada di prefix role tujuan
      const roleHome = data.redirectTo || "/";
      const safeNext =
        nextPath &&
        nextPath.startsWith("/") &&
        !nextPath.startsWith("//") &&
        (nextPath.startsWith(roleHome) || nextPath === "/change-password")
          ? nextPath
          : roleHome;

      router.replace(safeNext);
      router.refresh();
    } catch {
      setError("Tidak dapat terhubung ke server. Periksa koneksi Anda.");
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      {registered && !error ? (
        <div
          role="status"
          className="rounded-xl border border-[#2F6B4F]/25 bg-[#2F6B4F]/10 px-4 py-3 text-sm text-[#2F6B4F]"
        >
          Pendaftaran akun berhasil. Silakan masuk menggunakan email dan kata sandi Anda.
        </div>
      ) : null}

      {error ? (
        <div
          role="alert"
          className="rounded-xl border border-[#A3362A]/25 bg-[#A3362A]/8 px-4 py-3 text-sm text-[#A3362A]"
        >
          {error}
        </div>
      ) : null}

      <div>
        <label
          htmlFor="login-email"
          className="block text-sm font-medium text-ink mb-1.5"
        >
          Email
        </label>
        <input
          id="login-email"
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

      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label
            htmlFor="login-password"
            className="block text-sm font-medium text-ink"
          >
            Kata Sandi
          </label>
          <Link
            href="/forgot-password"
            className="text-xs font-medium text-accent hover:underline"
          >
            Lupa kata sandi?
          </Link>
        </div>
        <div className="relative">
          <input
            id="login-password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Masukkan kata sandi"
            className="w-full rounded-xl border border-ink/15 bg-bg/60 px-4 py-3 pr-20 text-sm text-ink placeholder:text-muted/70 focus:border-accent focus:bg-surface focus:outline-none focus:ring-2 focus:ring-accent/20 transition"
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-muted hover:text-ink px-2 py-1 cursor-pointer"
          >
            {showPassword ? "Tutup" : "Lihat"}
          </button>
        </div>
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="w-full rounded-full bg-night px-5 py-3 text-sm font-medium text-on-night hover:bg-accent disabled:opacity-60 transition-colors cursor-pointer"
      >
        {submitting ? "Memverifikasi..." : "Masuk ke InapKu"}
      </button>
    </form>
  );
}
