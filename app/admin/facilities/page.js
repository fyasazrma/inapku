import { Suspense } from "react";
import { requirePageAuth } from "@/lib/auth/rbac";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/dashboard/UiPrimitives";
import { AdminFacilitiesClient } from "@/components/dashboard/admin/AdminFacilitiesClient";

export const metadata = {
  title: "Master Fasilitas — Admin InapKu",
};

async function AdminFacilitiesContent() {
  const { allowed } = await requirePageAuth(["ADMIN"], "/admin/facilities");
  if (!allowed) return null;

  const facilities = await prisma.facility.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true, description: true, isActive: true },
  });

  return (
    <div>
      <PageHeader
        eyebrow="Master Properti"
        title="Manajemen Fasilitas"
        subtitle="Kelola daftar fasilitas kamar yang dapat ditautkan ke setiap tipe kamar."
      />
      <AdminFacilitiesClient initialFacilities={facilities} />
    </div>
  );
}

export default function AdminFacilitiesPage() {
  return (
    <Suspense fallback={<div className="py-12 text-center text-sm">Memuat master fasilitas...</div>}>
      <AdminFacilitiesContent />
    </Suspense>
  );
}
