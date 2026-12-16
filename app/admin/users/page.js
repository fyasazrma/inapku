import { Suspense } from "react";
import { requirePageAuth } from "@/lib/auth/rbac";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/dashboard/UiPrimitives";
import { AdminUsersClient } from "@/components/dashboard/admin/AdminUsersClient";

export const metadata = {
  title: "Manajemen Pengguna — Admin InapKu",
};

async function AdminUsersContent() {
  const { allowed, auth } = await requirePageAuth(["ADMIN"], "/admin/users");
  if (!allowed) return null;

  const usersRaw = await prisma.user.findMany({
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

  const users = usersRaw.map((u) => ({
    ...u,
    createdAt: u.createdAt.toISOString(),
  }));

  return (
    <div>
      <PageHeader
        eyebrow="Kontrol Akses"
        title="Manajemen Pengguna"
        subtitle="Buat akun Pelanggan & Resepsionis baru atau kelola status aktif akun."
      />
      <AdminUsersClient initialUsers={users} currentAdminId={auth.user.id} />
    </div>
  );
}

export default function AdminUsersPage() {
  return (
    <Suspense fallback={<div className="py-12 text-center text-sm">Memuat daftar pengguna...</div>}>
      <AdminUsersContent />
    </Suspense>
  );
}
