/**
 * Adaptor pengiriman email reset kata sandi InapKu.
 *
 * Saat ini belum ada provider email / SMTP yang dikonfigurasi di environment.
 * Fungsi ini TIDAK mengarang kredensial, TIDAK membocorkan token reset ke response publik,
 * dan siap diaktifkan ketika kredensial provider email resmi (mis. SMTP / Resend / Postmark)
 * ditetapkan pada tahap konfigurasi produksi/staging.
 */

export function isEmailProviderConfigured() {
  return Boolean(
    process.env.EMAIL_PROVIDER &&
      process.env.EMAIL_FROM &&
      (process.env.SMTP_HOST || process.env.EMAIL_API_KEY)
  );
}

export async function sendPasswordResetEmail({ to, name, resetUrl, expiresMinutes }) {
  if (!isEmailProviderConfigured()) {
    return {
      sent: false,
      configured: false,
      reason: "EMAIL_PROVIDER_NOT_CONFIGURED",
    };
  }

  // Titik integrasi provider email ketika kredensial resmi tersedia.
  // Variabel `to`, `name`, `resetUrl`, `expiresMinutes` disediakan untuk adaptor SMTP/API.
  void to;
  void name;
  void resetUrl;
  void expiresMinutes;

  return {
    sent: false,
    configured: true,
    reason: "EMAIL_ADAPTER_IMPLEMENTATION_PENDING",
  };
}
