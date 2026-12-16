import { Suspense } from "react";
import "@/components/dashboard/dashboard.css";
import { ForbiddenView } from "@/components/auth/ForbiddenView";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { requirePageAuth } from "@/lib/auth/rbac";
import { prisma } from "@/lib/prisma";

const CUSTOMER_NAV = [
  { href: "/customer", label: "Ringkasan", shortLabel: "Beranda", icon: "dashboard", exact: true },
  { href: "/customer/explore", label: "Jelajahi Kamar", shortLabel: "Kamar", icon: "compass" },
  { href: "/customer/reservations", label: "Reservasi Saya", shortLabel: "Reservasi", icon: "calendar" },
  { href: "/customer/payments", label: "Pembayaran", shortLabel: "Bayar", icon: "creditCard" },
  { href: "/customer/profile", label: "Profil", shortLabel: "Profil", icon: "user" },
];

const CUSTOMER_MORE = [
  { href: "/customer/history", label: "Riwayat Menginap", icon: "history" },
  { href: "/customer/notifications", label: "Notifikasi", icon: "bell" },
  { href: "/customer/settings", label: "Pengaturan Akun", icon: "settings" },
];

async function CustomerLayoutGate({ children }) {
  const { allowed, auth } = await requirePageAuth(["CUSTOMER"], "/customer");
  if (!allowed) {
    return (
      <ForbiddenView
        user={auth.user}
        requiredRoleLabel="Pelanggan (CUSTOMER)"
      />
    );
  }

  const unreadNotifications = await prisma.notification.count({
    where: { userId: auth.user.id, isRead: false },
  });

  return (
    <DashboardShell
      variant="customer"
      roleLabel="Pelanggan"
      user={auth.user}
      navItems={CUSTOMER_NAV}
      moreItems={CUSTOMER_MORE}
      notificationHref="/customer/notifications"
      accountHref="/customer/settings"
      unreadNotifications={unreadNotifications}
    >
      {children}
    </DashboardShell>
  );
}

export default function CustomerLayout({ children }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F6F6F4] text-sm text-[#6B6B68]">
          Memuat ruang pelanggan InapKu...
        </div>
      }
    >
      <CustomerLayoutGate>{children}</CustomerLayoutGate>
    </Suspense>
  );
}
