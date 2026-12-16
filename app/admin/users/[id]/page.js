import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { requirePageAuth } from "@/lib/auth/rbac";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/dashboard/UiPrimitives";
import { AdminUserDetailClient } from "@/components/dashboard/admin/AdminUserDetailClient";

export const metadata = {
  title: "Detail Pengguna — Admin InapKu",
};

async function AdminUserDetailContent({ params }) {
  const { id } = await params;
  const userId = Number(id);
  const { allowed, auth } = await requirePageAuth(
    ["ADMIN"],
    `/admin/users/${id}`
  );
  if (!allowed) return null;

  if (!Number.isInteger(userId) || userId <= 0) notFound();

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      address: true,
      role: true,
      isActive: true,
      createdAt: true,
      _count: { select: { reservations: true } },
    },
  });

  if (!user) notFound();

  return (
    <div>
      <PageHeader
        eyebrow="Detail Akun"
        title={user.name}
        subtitle={user.email}
        actions={
          <Link href="/admin/users" className="dash-btn-secondary">
            Kembali ke Daftar
          </Link>
        }
      />
      <AdminUserDetailClient
        user={{
          id: user.id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          address: user.address,
          role: user.role,
          isActive: user.isActive,
          createdAt: user.createdAt.toISOString(),
          reservationsCount: user._count.reservations,
        }}
        isSelf={user.id === auth.user.id}
      />
    </div>
  );
}

export default function AdminUserDetailPage({ params }) {
  return (
    <Suspense fallback={<div className="py-12 text-center text-sm">Memuat detail pengguna...</div>}>
      <AdminUserDetailContent params={params} />
    </Suspense>
  );
}
