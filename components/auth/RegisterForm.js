"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_CHAR_REGEX = /^\+?[0-9\s\-()]{8,20}$/;

function validateClientPassword(password) {
  if (!password || password.length < 8) {
    return "Kata sandi minimal terdiri dari 8 karakter.";
  }
  if (password.length > 128) {
    return "Kata sandi maksimal 128 karakter.";
  }
  if (!/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/\d/.test(password)) {
    return "Kata sandi harus mengandung huruf besar, huruf kecil, dan angka.";
  }
  return null;
}

export function RegisterForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedPhone = phone.trim();

    if (trimmedName.length < 2 || trimmedName.length > 120) {
      setError("Nama lengkap wajib diisi (minimal 2 karakter).");
      return;
    }
    if (!trimmedEmail || !EMAIL_REGEX.test(trimmedEmail)) {
      setError("Masukkan alamat email yang valid.");
      return;
    }
    const phoneDigits = trimmedPhone.replace(/\D/g, "");
    if (
      !trimmedPhone ||
      !PHONE_CHAR_REGEX.test(trimmedPhone) ||
      phoneDigits.length < 8 ||
      phoneDigits.length > 15
    ) {
      setError("Masukkan nomor telepon yang valid (8–15 digit angka).");
      return;
    }
    const pwErr = validateClientPassword(password);
    if (pwErr) {
      setError(pwErr);
      return;
    }
    if (password !== confirmPassword) {
      setError("Konfirmasi kata sandi tidak cocok dengan kata sandi.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          name: trimmedName,
          email: trimmedEmail,
          phone: trimmedPhone,
          password,
          confirmPassword,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        setError(data.message || "Pendaftaran gagal. Periksa kembali data Anda.");
        setSubmitting(false);
        return;
      }

      router.replace(data.redirectTo || "/login?registered=1");
      router.refresh();
    } catch {
      setError("Tidak dapat terhubung ke server. Periksa koneksi Anda.");
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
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
          htmlFor="register-name"
          className="block text-sm font-medium text-ink mb-1.5"
        >
          Nama Lengkap
        </label>
        <input
          id="register-name"
          name="name"
          type="text"
          autoComplete="name"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Nama lengkap Anda"
          className="w-full rounded-xl border border-ink/15 bg-bg/60 px-4 py-3 text-sm text-ink placeholder:text-muted/70 focus:border-accent focus:bg-surface focus:outline-none focus:ring-2 focus:ring-accent/20 transition"
        />
      </div>

      <div>
        <label
          htmlFor="register-email"
          className="block text-sm font-medium text-ink mb-1.5"
        >
          Email
        </label>
        <input
          id="register-email"
          name="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="nama@gmail.com"
          className="w-full rounded-xl border border-ink/15 bg-bg/60 px-4 py-3 text-sm text-ink placeholder:text-muted/70 focus:border-accent focus:bg-surface focus:outline-none focus:ring-2 focus:ring-accent/20 transition"
        />
      </div>

      <div>
        <label
          htmlFor="register-phone"
          className="block text-sm font-medium text-ink mb-1.5"
        >
          Nomor Telepon
        </label>
        <input
          id="register-phone"
          name="phone"
          type="tel"
          autoComplete="tel"
          required
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="081234567890"
          className="w-full rounded-xl border border-ink/15 bg-bg/60 px-4 py-3 text-sm text-ink placeholder:text-muted/70 focus:border-accent focus:bg-surface focus:outline-none focus:ring-2 focus:ring-accent/20 transition"
        />
      </div>

      <div>
        <label
          htmlFor="register-password"
          className="block text-sm font-medium text-ink mb-1.5"
        >
          Kata Sandi
        </label>
        <div className="relative">
          <input
            id="register-password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Minimal 8 karakter (huruf besar, kecil, angka)"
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

      <div>
        <label
          htmlFor="register-confirm-password"
          className="block text-sm font-medium text-ink mb-1.5"
        >
          Konfirmasi Kata Sandi
        </label>
        <div className="relative">
          <input
            id="register-confirm-password"
            name="confirmPassword"
            type={showConfirmPassword ? "text" : "password"}
            autoComplete="new-password"
            required
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Ulangi kata sandi Anda"
            className="w-full rounded-xl border border-ink/15 bg-bg/60 px-4 py-3 pr-20 text-sm text-ink placeholder:text-muted/70 focus:border-accent focus:bg-surface focus:outline-none focus:ring-2 focus:ring-accent/20 transition"
          />
          <button
            type="button"
            onClick={() => setShowConfirmPassword((prev) => !prev)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-muted hover:text-ink px-2 py-1 cursor-pointer"
          >
            {showConfirmPassword ? "Tutup" : "Lihat"}
          </button>
        </div>
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="w-full rounded-full bg-night px-5 py-3 text-sm font-medium text-on-night hover:bg-accent disabled:opacity-60 transition-colors cursor-pointer"
      >
        {submitting ? "Mendaftarkan akun..." : "Daftar sebagai Pelanggan"}
      </button>
    </form>
  );
}
