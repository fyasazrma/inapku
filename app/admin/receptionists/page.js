import { Suspense } from "react";
import { requirePageAuth } from "@/lib/auth/rbac";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/dashboard/UiPrimitives";
import { AdminUsersClient } from "@/components/dashboard/admin/AdminUsersClient";

export const metadata = {
  title: "Data Resepsionis — Admin InapKu",
};

async function AdminReceptionistsContent() {
  const { allowed, auth } = await requirePageAuth(
    ["ADMIN"],
    "/admin/receptionists"
  );
  if (!allowed) return null;

  const usersRaw = await prisma.user.findMany({
    where: { role: "RECEPTIONIST" },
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
        eyebrow="Manajemen Staf"
        title="Data Resepsionis"
        subtitle="Buat dan kelola akun staf Resepsionis operasional InapKu."
      />
      <AdminUsersClient
        initialUsers={usersRaw.map((u) => ({
          ...u,
          createdAt: u.createdAt.toISOString(),
        }))}
        currentAdminId={auth.user.id}
        lockedRole="RECEPTIONIST"
      />
    </div>
  );
}

export default function AdminReceptionistsPage() {
  return (
    <Suspense fallback={<div className="py-12 text-center text-sm">Memuat data resepsionis...</div>}>
      <AdminReceptionistsContent />
    </Suspense>
  );
}
