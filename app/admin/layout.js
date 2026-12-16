import { Suspense } from "react";
import "@/components/dashboard/dashboard.css";
import { ForbiddenView } from "@/components/auth/ForbiddenView";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { requirePageAuth } from "@/lib/auth/rbac";
import { prisma } from "@/lib/prisma";

const ADMIN_NAV = [
  { href: "/admin", label: "Dashboard", icon: "dashboard", exact: true },
  { href: "/admin/users", label: "Pengguna", icon: "users" },
  { href: "/admin/rooms", label: "Unit Kamar", icon: "bed" },
  { href: "/admin/reservations", label: "Reservasi", icon: "calendar" },
  { href: "/admin/payments", label: "Pembayaran", icon: "creditCard" },
  { href: "/admin/refunds", label: "Refund", icon: "refund" },
];

const ADMIN_MORE = [
  { href: "/admin/customers", label: "Data Pelanggan", icon: "user" },
  { href: "/admin/receptionists", label: "Data Resepsionis", icon: "shield" },
  { href: "/admin/room-types", label: "Tipe Kamar", icon: "building" },
  { href: "/admin/pricing", label: "Harga Kamar", icon: "tag" },
  { href: "/admin/facilities", label: "Fasilitas", icon: "sparkle" },
  { href: "/admin/calendar", label: "Kalender", icon: "clock" },
  { href: "/admin/reports", label: "Laporan", icon: "chart" },
  { href: "/admin/settings", label: "Pengaturan Properti", icon: "settings" },
  { href: "/admin/audit-logs", label: "Audit Log", icon: "fileText" },
  { href: "/admin/account", label: "Akun Administrator", icon: "lock" },
];

async function AdminLayoutGate({ children }) {
  const { allowed, auth } = await requirePageAuth(["ADMIN"], "/admin");
  if (!allowed) {
    return (
      <ForbiddenView
        user={auth.user}
        requiredRoleLabel="Administrator (ADMIN)"
      />
    );
  }

  const unreadNotifications = await prisma.notification.count({
    where: { userId: auth.user.id, isRead: false },
  });

  return (
    <DashboardShell
      variant="staff"
      roleLabel="Administrator"
      user={auth.user}
      navItems={ADMIN_NAV}
      moreItems={ADMIN_MORE}
      notificationHref="/admin/audit-logs"
      accountHref="/admin/account"
      unreadNotifications={unreadNotifications}
    >
      {children}
    </DashboardShell>
  );
}

export default function AdminLayout({ children }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F6F6F4] text-sm text-[#6B6B68]">
          Memuat ruang administrator InapKu...
        </div>
      }
    >
      <AdminLayoutGate>{children}</AdminLayoutGate>
    </Suspense>
  );
}
