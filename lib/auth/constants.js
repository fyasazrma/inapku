export const SESSION_COOKIE_NAME = "inapku_session";

// Durasi sesi konsisten: 7 hari
export const SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000;

// Masa berlaku token reset kata sandi: 60 menit (sekali pakai)
export const RESET_TOKEN_DURATION_MS = 60 * 60 * 1000;

export const BCRYPT_ROUNDS = 12;

export const ALLOWED_ROLES = Object.freeze(["CUSTOMER", "RECEPTIONIST", "ADMIN"]);

export const ROLE_HOME_PATH = Object.freeze({
  CUSTOMER: "/customer",
  RECEPTIONIST: "/receptionist",
  ADMIN: "/admin",
});

export const ROLE_LABEL = Object.freeze({
  CUSTOMER: "Pelanggan",
  RECEPTIONIST: "Resepsionis",
  ADMIN: "Administrator",
});
