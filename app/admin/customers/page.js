import { Suspense } from "react";
import { requirePageAuth } from "@/lib/auth/rbac";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/dashboard/UiPrimitives";
import { AdminUsersClient } from "@/components/dashboard/admin/AdminUsersClient";

export const metadata = {
  title: "Data Pelanggan — Admin InapKu",
};

async function AdminCustomersContent() {
  const { allowed, auth } = await requirePageAuth(
    ["ADMIN"],
    "/admin/customers"
  );
  if (!allowed) return null;

  const usersRaw = await prisma.user.findMany({
    where: { role: "CUSTOMER" },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      role: true,
      isActive: true,
      createdAt: true,
    },
  });

  return (
    <div>
      <PageHeader
        eyebrow="Manajemen Akun"
        title="Data Pelanggan"
        subtitle="Kelola seluruh akun dengan role CUSTOMER."
      />
      <AdminUsersClient
        initialUsers={usersRaw.map((u) => ({
          ...u,
          createdAt: u.createdAt.toISOString(),
        }))}
        currentAdminId={auth.user.id}
        lockedRole="CUSTOMER"
      />
    </div>
  );
}

export default function AdminCustomersPage() {
  return (
    <Suspense fallback={<div className="py-12 text-center text-sm">Memuat data pelanggan...</div>}>
      <AdminCustomersContent />
    </Suspense>
  );
}
