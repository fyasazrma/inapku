"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { DashIcon } from "./Icons";
import { getInitials } from "./Formatters";
import { DashboardThemeProvider, ThemeToggle } from "./ThemeContext";

function isActivePath(pathname, item) {
  if (item.exact) return pathname === item.href;
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

function DashboardShellInner({
  variant = "staff",
  roleLabel,
  user,
  navItems = [],
  moreItems = [],
  notificationHref,
  profileHref = null,
  accountHref,
  unreadNotifications = 0,
  children,
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const moreRef = useRef(null);
  const profileRef = useRef(null);

  useEffect(() => {
    function handleOutside(e) {
      if (moreRef.current && !moreRef.current.contains(e.target)) {
        setMoreOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    }
    function handleEsc(e) {
      if (e.key === "Escape") {
        setMoreOpen(false);
        setProfileOpen(false);
        setMobileOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, []);

  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "same-origin",
      });
    } finally {
      router.replace("/login");
      router.refresh();
    }
  }

  const allItems = [...navItems, ...moreItems];
  const initials = getInitials(user?.name);
  const homeHref = navItems[0]?.href || "/";

  // =========================================================================
  // VARIANT A: CUSTOMER (Referensi 1 — Left Rail Desktop + Bottom Nav Mobile)
  // =========================================================================
  if (variant === "customer") {
    const mobileBottom = navItems.slice(0, 5);

    return (
      <div className="flex min-h-screen flex-col md:flex-row">
        {/* Desktop Sidebar Rail */}
        <aside
          className="hidden md:flex md:w-[232px] md:shrink-0 md:flex-col md:justify-between md:border-r md:px-4 md:py-5"
          style={{
            backgroundColor: "var(--dash-surface)",
            borderColor: "var(--dash-border)",
          }}
        >
          <div>
            <Link
              href={homeHref}
              className="flex items-center gap-2.5 px-2.5 py-1.5"
            >
              <span
                className="flex h-9 w-9 items-center justify-center rounded-xl text-sm font-bold"
                style={{
                  backgroundColor: "var(--dash-accent)",
                  color: "var(--dash-accent-contrast)",
                }}
              >
                IK
              </span>
              <div>
                <span className="block text-base font-bold tracking-tight">
                  InapKu
                </span>
                <span
                  className="block text-[11px] font-medium"
                  style={{ color: "var(--dash-muted)" }}
                >
                  {roleLabel}
                </span>
              </div>
            </Link>

            <nav aria-label="Menu Pelanggan" className="mt-7 space-y-1">
              {allItems.map((item) => {
                const active = isActivePath(pathname, item);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className="flex min-h-[42px] items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors"
                    style={{
                      backgroundColor: active
                        ? "var(--dash-accent-soft)"
                        : "transparent",
                      color: active ? "var(--dash-accent)" : "var(--dash-ink)",
                    }}
                  >
                    <DashIcon name={item.icon} size={18} />
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>

          <div
            className="space-y-2 border-t pt-4"
            style={{ borderColor: "var(--dash-border)" }}
          >
            <Link
              href="/"
              className="flex min-h-[40px] items-center gap-2.5 rounded-xl px-3 text-xs font-medium transition-colors"
              style={{ color: "var(--dash-muted)" }}
            >
              <DashIcon name="home" size={16} />
              Halaman Utama
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="flex min-h-[40px] w-full items-center gap-2.5 rounded-xl px-3 text-left text-xs font-semibold transition-colors cursor-pointer"
              style={{ color: "var(--dash-danger)" }}
            >
              <DashIcon name="logout" size={16} />
              {loggingOut ? "Keluar..." : "Keluar"}
            </button>
          </div>
        </aside>

        {/* Content Column */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Top Header */}
          <header
            className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b px-4 backdrop-blur-sm sm:px-6"
            style={{
              backgroundColor: "var(--dash-surface)",
              borderColor: "var(--dash-border)",
            }}
          >
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen((v) => !v)}
                aria-label="Buka menu navigasi"
                className="flex h-10 w-10 items-center justify-center rounded-full border md:hidden cursor-pointer"
                style={{ borderColor: "var(--dash-border-strong)" }}
              >
                <DashIcon name={mobileOpen ? "x" : "menu"} size={18} />
              </button>
              <Link href={homeHref} className="font-bold tracking-tight md:hidden">
                InapKu
              </Link>
              <p
                className="hidden text-sm font-medium md:block"
                style={{ color: "var(--dash-muted)" }}
              >
                Portal Pelanggan InapKu
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              <ThemeToggle />

              {notificationHref ? (
                <Link
                  href={notificationHref}
                  aria-label="Notifikasi"
                  aria-current={pathname === notificationHref ? "page" : undefined}
                  className="relative flex h-10 w-10 items-center justify-center rounded-full border transition-colors"
                  style={{
                    borderColor:
                      pathname === notificationHref
                        ? "var(--dash-accent)"
                        : "var(--dash-border-strong)",
                    backgroundColor:
                      pathname === notificationHref
                        ? "var(--dash-accent-soft)"
                        : "var(--dash-surface)",
                    color:
                      pathname === notificationHref
                        ? "var(--dash-accent)"
                        : "var(--dash-ink)",
                  }}
                >
                  <DashIcon name="bell" size={18} />
                  {unreadNotifications > 0 ? (
                    <span
                      className="dash-tabular absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 text-[10px] font-bold"
                      style={{
                        backgroundColor: "var(--dash-danger)",
                        color: "#FFFFFF",
                      }}
                    >
                      {unreadNotifications > 9 ? "9+" : unreadNotifications}
                    </span>
                  ) : null}
                </Link>
              ) : null}

              {/* User Menu */}
              <div className="relative" ref={profileRef}>
                <button
                  type="button"
                  onClick={() => setProfileOpen((v) => !v)}
                  className="flex h-10 items-center gap-2 rounded-full border pl-1.5 pr-3 text-sm font-semibold cursor-pointer"
                  style={{
                    borderColor: "var(--dash-border-strong)",
                    backgroundColor: "var(--dash-surface)",
                  }}
                >
                  <span
                    className="flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold"
                    style={{
                      backgroundColor: "var(--dash-accent-soft)",
                      color: "var(--dash-accent)",
                    }}
                  >
                    {initials}
                  </span>
                  <span className="hidden max-w-[120px] truncate sm:inline">
                    {user?.name}
                  </span>
                  <DashIcon name="chevronDown" size={14} />
                </button>

                {profileOpen ? (
                  <div className="dash-card absolute right-0 mt-2 w-56 p-2">
                    <div
                      className="border-b px-3 py-2"
                      style={{ borderColor: "var(--dash-border)" }}
                    >
                      <p className="truncate text-sm font-semibold">
                        {user?.name}
                      </p>
                      <p
                        className="truncate text-xs"
                        style={{ color: "var(--dash-muted)" }}
                      >
                        {user?.email}
                      </p>
                    </div>
                    <div className="mt-1 space-y-0.5">
                      {profileHref ? (
                        <Link
                          href={profileHref}
                          onClick={() => setProfileOpen(false)}
                          aria-current={pathname === profileHref ? "page" : undefined}
                          className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium hover:opacity-80"
                          style={{
                            backgroundColor:
                              pathname === profileHref
                                ? "var(--dash-accent-soft)"
                                : "transparent",
                            color:
                              pathname === profileHref
                                ? "var(--dash-accent)"
                                : "var(--dash-ink)",
                          }}
                        >
                          <DashIcon name="user" size={16} />
                          Profil
                        </Link>
                      ) : null}
                      {accountHref ? (
                        <Link
                          href={accountHref}
                          onClick={() => setProfileOpen(false)}
                          aria-current={pathname === accountHref ? "page" : undefined}
                          className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium hover:opacity-80"
                          style={{
                            backgroundColor:
                              pathname === accountHref
                                ? "var(--dash-accent-soft)"
                                : "transparent",
                            color:
                              pathname === accountHref
                                ? "var(--dash-accent)"
                                : "var(--dash-ink)",
                          }}
                        >
                          <DashIcon name="settings" size={16} />
                          Pengaturan Akun
                        </Link>
                      ) : null}
                      <Link
                        href="/change-password"
                        onClick={() => setProfileOpen(false)}
                        className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm hover:opacity-80"
                      >
                        <DashIcon name="lock" size={16} />
                        Ubah Kata Sandi
                      </Link>
                      <button
                        type="button"
                        onClick={handleLogout}
                        disabled={loggingOut}
                        className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-semibold cursor-pointer"
                        style={{ color: "var(--dash-danger)" }}
                      >
                        <DashIcon name="logout" size={16} />
                        {loggingOut ? "Keluar..." : "Keluar"}
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
          </header>

          {/* Mobile Drawer */}
          {mobileOpen ? (
            <div
              className="border-b px-4 py-3 md:hidden"
              style={{
                backgroundColor: "var(--dash-surface)",
                borderColor: "var(--dash-border)",
              }}
            >
              <nav className="grid grid-cols-2 gap-1.5">
                {allItems.map((item) => {
                  const active = isActivePath(pathname, item);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium"
                      style={{
                        backgroundColor: active
                          ? "var(--dash-accent-soft)"
                          : "var(--dash-surface-2)",
                        color: active ? "var(--dash-accent)" : "var(--dash-ink)",
                      }}
                    >
                      <DashIcon name={item.icon} size={16} />
                      <span className="truncate">{item.label}</span>
                    </Link>
                  );
                })}
              </nav>
            </div>
          ) : null}

          <main className="mx-auto w-full max-w-[1320px] flex-1 px-4 pb-24 pt-6 sm:px-6 md:pb-10">
            {children}
          </main>

          {/* Mobile Floating Bottom Nav */}
          <nav
            aria-label="Navigasi cepat seluler"
            className="fixed inset-x-3 bottom-3 z-30 flex items-center justify-around rounded-2xl border px-2 py-2 shadow-lg md:hidden"
            style={{
              backgroundColor: "var(--dash-surface)",
              borderColor: "var(--dash-border-strong)",
            }}
          >
            {mobileBottom.map((item) => {
              const active = isActivePath(pathname, item);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className="flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-xl py-1 text-[11px] font-semibold"
                  style={{
                    color: active ? "var(--dash-accent)" : "var(--dash-muted)",
                  }}
                >
                  <DashIcon name={item.icon} size={18} />
                  <span className="max-w-full truncate px-1">{item.shortLabel || item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      </div>
    );
  }

  // =========================================================================
  // VARIANT B: STAFF — RECEPTIONIST & ADMIN (Referensi 2 Horizontal Pill Topbar)
  // =========================================================================
  const hasActiveInMore = moreItems.some((item) => isActivePath(pathname, item));

  return (
    <div className="flex min-h-screen flex-col">
      <header
        className="sticky top-0 z-30 border-b backdrop-blur-sm"
        style={{
          backgroundColor: "var(--dash-surface)",
          borderColor: "var(--dash-border)",
        }}
      >
        <div className="mx-auto flex h-[70px] w-full max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6">
          {/* Left: Brand + Pill Nav */}
          <div className="flex min-w-0 items-center gap-3 lg:gap-5">
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Buka menu navigasi"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border lg:hidden cursor-pointer"
              style={{ borderColor: "var(--dash-border-strong)" }}
            >
              <DashIcon name={mobileOpen ? "x" : "menu"} size={18} />
            </button>

            <Link
              href={homeHref}
              className="flex shrink-0 items-center gap-2.5"
            >
              <span
                className="flex h-9 w-9 items-center justify-center rounded-full text-sm font-bold"
                style={{
                  backgroundColor: "var(--dash-accent)",
                  color: "var(--dash-accent-contrast)",
                }}
              >
                IK
              </span>
              <div className="hidden sm:block">
                <span className="block text-sm font-bold leading-tight tracking-tight">
                  InapKu
                </span>
                <span
                  className="block text-[11px] font-medium"
                  style={{ color: "var(--dash-muted)" }}
                >
                  {roleLabel}
                </span>
              </div>
            </Link>

            {/* Desktop Horizontal Pill Navigation (Ref. 2) */}
            <nav
              aria-label={`Navigasi ${roleLabel}`}
              className="hidden items-center gap-1 lg:flex"
            >
              {navItems.map((item) => {
                const active = isActivePath(pathname, item);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className="inline-flex h-10 items-center gap-2 rounded-full px-3.5 text-sm font-semibold transition-colors whitespace-nowrap"
                    style={{
                      backgroundColor: active
                        ? "var(--dash-accent)"
                        : "transparent",
                      color: active
                        ? "var(--dash-accent-contrast)"
                        : "var(--dash-muted)",
                    }}
                  >
                    <DashIcon name={item.icon} size={16} />
                    <span>{item.label}</span>
                  </Link>
                );
              })}

              {moreItems.length > 0 ? (
                <div className="relative" ref={moreRef}>
                  <button
                    type="button"
                    onClick={() => setMoreOpen((v) => !v)}
                    className="inline-flex h-10 items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold transition-colors cursor-pointer"
                    style={{
                      backgroundColor: hasActiveInMore
                        ? "var(--dash-accent)"
                        : "transparent",
                      color: hasActiveInMore
                        ? "var(--dash-accent-contrast)"
                        : "var(--dash-muted)",
                    }}
                  >
                    <span>Lainnya</span>
                    <DashIcon name="chevronDown" size={14} />
                  </button>

                  {moreOpen ? (
                    <div className="dash-card absolute left-0 mt-2 w-60 p-2">
                      {moreItems.map((item) => {
                        const active = isActivePath(pathname, item);
                        return (
                          <Link
                            key={item.href}
                            href={item.href}
                            onClick={() => setMoreOpen(false)}
                            className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition-colors"
                            style={{
                              backgroundColor: active
                                ? "var(--dash-accent-soft)"
                                : "transparent",
                              color: active
                                ? "var(--dash-accent)"
                                : "var(--dash-ink)",
                            }}
                          >
                            <DashIcon name={item.icon} size={16} />
                            <span>{item.label}</span>
                          </Link>
                        );
                      })}
                    </div>
                  ) : null}
                </div>
              ) : null}
            </nav>
          </div>

          {/* Right: Theme + Notifications + User Dropdown */}
          <div className="flex shrink-0 items-center gap-2">
            <ThemeToggle />

            {notificationHref ? (
              <Link
                href={notificationHref}
                aria-label="Notifikasi"
                className="relative flex h-10 w-10 items-center justify-center rounded-full border transition-colors"
                style={{
                  borderColor: "var(--dash-border-strong)",
                  backgroundColor: "var(--dash-surface)",
                }}
              >
                <DashIcon name="bell" size={17} />
                {unreadNotifications > 0 ? (
                  <span
                    className="dash-tabular absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 text-[10px] font-bold"
                    style={{
                      backgroundColor: "var(--dash-danger)",
                      color: "#FFFFFF",
                    }}
                  >
                    {unreadNotifications > 9 ? "9+" : unreadNotifications}
                  </span>
                ) : null}
              </Link>
            ) : null}

            <div className="relative" ref={profileRef}>
              <button
                type="button"
                onClick={() => setProfileOpen((v) => !v)}
                className="flex h-10 items-center gap-2 rounded-full border pl-1.5 pr-3 text-sm font-semibold cursor-pointer"
                style={{
                  borderColor: "var(--dash-border-strong)",
                  backgroundColor: "var(--dash-surface)",
                }}
              >
                <span
                  className="flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold"
                  style={{
                    backgroundColor: "var(--dash-accent-soft)",
                    color: "var(--dash-accent)",
                  }}
                >
                  {initials}
                </span>
                <span className="hidden max-w-[110px] truncate md:inline">
                  {user?.name}
                </span>
                <DashIcon name="chevronDown" size={14} />
              </button>

              {profileOpen ? (
                <div className="dash-card absolute right-0 mt-2 w-60 p-2">
                  <div
                    className="border-b px-3 py-2"
                    style={{ borderColor: "var(--dash-border)" }}
                  >
                    <p className="truncate text-sm font-semibold">
                      {user?.name}
                    </p>
                    <p
                      className="truncate text-xs"
                      style={{ color: "var(--dash-muted)" }}
                    >
                      {user?.email}
                    </p>
                    <p
                      className="mt-1 text-[11px] font-semibold uppercase tracking-wider"
                      style={{ color: "var(--dash-accent)" }}
                    >
                      {roleLabel}
                    </p>
                  </div>
                  <div className="mt-1 space-y-0.5">
                    {accountHref ? (
                      <Link
                        href={accountHref}
                        onClick={() => setProfileOpen(false)}
                        className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm"
                      >
                        <DashIcon name="settings" size={16} />
                        Pengaturan Akun
                      </Link>
                    ) : null}
                    <Link
                      href="/change-password"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm"
                    >
                      <DashIcon name="lock" size={16} />
                      Ubah Kata Sandi
                    </Link>
                    <Link
                      href="/"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm"
                    >
                      <DashIcon name="home" size={16} />
                      Lihat Landing Page
                    </Link>
                    <button
                      type="button"
                      onClick={handleLogout}
                      disabled={loggingOut}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-semibold cursor-pointer"
                      style={{ color: "var(--dash-danger)" }}
                    >
                      <DashIcon name="logout" size={16} />
                      {loggingOut ? "Keluar..." : "Keluar"}
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </div>

        {/* Mobile / Tablet Drawer */}
        {mobileOpen ? (
          <div
            className="border-t px-4 py-4 lg:hidden"
            style={{
              backgroundColor: "var(--dash-surface)",
              borderColor: "var(--dash-border)",
            }}
          >
            <nav className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {allItems.map((item) => {
                const active = isActivePath(pathname, item);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold"
                    style={{
                      backgroundColor: active
                        ? "var(--dash-accent)"
                        : "var(--dash-surface-2)",
                      color: active
                        ? "var(--dash-accent-contrast)"
                        : "var(--dash-ink)",
                    }}
                  >
                    <DashIcon name={item.icon} size={16} />
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>
        ) : null}
      </header>

      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6">
        {children}
      </main>
    </div>
  );
}

export function DashboardShell(props) {
  return (
    <DashboardThemeProvider>
      <DashboardShellInner {...props} />
    </DashboardThemeProvider>
  );
}
