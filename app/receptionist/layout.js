import { Suspense } from "react";
import "@/components/dashboard/dashboard.css";
import { ForbiddenView } from "@/components/auth/ForbiddenView";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { requirePageAuth } from "@/lib/auth/rbac";
import { prisma } from "@/lib/prisma";

const RECEPTIONIST_NAV = [
  { href: "/receptionist", label: "Dashboard", icon: "dashboard", exact: true },
  { href: "/receptionist/reservations", label: "Reservasi", icon: "calendar" },
  { href: "/receptionist/payments", label: "Verifikasi DP", icon: "creditCard" },
  { href: "/receptionist/rooms", label: "Status Kamar", icon: "bed" },
  { href: "/receptionist/assignments", label: "Penempatan", icon: "key" },
  { href: "/receptionist/calendar", label: "Kalender", icon: "clock" },
];

const RECEPTIONIST_MORE = [
  { href: "/receptionist/check-in", label: "Daftar Check-in", icon: "arrowDownLeft" },
  { href: "/receptionist/check-out", label: "Daftar Check-out", icon: "arrowUpRight" },
  { href: "/receptionist/customers", label: "Data Pelanggan", icon: "users" },
  { href: "/receptionist/activities", label: "Aktivitas Operasional", icon: "activity" },
  { href: "/receptionist/notifications", label: "Notifikasi", icon: "bell" },
  { href: "/receptionist/settings", label: "Pengaturan Akun", icon: "settings" },
];

async function ReceptionistLayoutGate({ children }) {
  const { allowed, auth } = await requirePageAuth(
    ["RECEPTIONIST"],
    "/receptionist"
  );
  if (!allowed) {
    return (
      <ForbiddenView
        user={auth.user}
        requiredRoleLabel="Resepsionis (RECEPTIONIST)"
      />
    );
  }

  const unreadNotifications = await prisma.notification.count({
    where: { userId: auth.user.id, isRead: false },
  });

  return (
    <DashboardShell
      variant="staff"
      roleLabel="Resepsionis"
      user={auth.user}
      navItems={RECEPTIONIST_NAV}
      moreItems={RECEPTIONIST_MORE}
      notificationHref="/receptionist/notifications"
      accountHref="/receptionist/settings"
      unreadNotifications={unreadNotifications}
    >
      {children}
    </DashboardShell>
  );
}

export default function ReceptionistLayout({ children }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F6F6F4] text-sm text-[#6B6B68]">
          Memuat ruang resepsionis InapKu...
        </div>
      }
    >
      <ReceptionistLayoutGate>{children}</ReceptionistLayoutGate>
    </Suspense>
  );
}
