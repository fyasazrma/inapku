import { Suspense } from "react";
import { requirePageAuth } from "@/lib/auth/rbac";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/dashboard/UiPrimitives";
import { AdminSettingsClient } from "@/components/dashboard/admin/AdminSettingsClient";

export const metadata = {
  title: "Pengaturan Properti — Admin InapKu",
};

async function AdminSettingsContent() {
  const { allowed } = await requirePageAuth(["ADMIN"], "/admin/settings");
  if (!allowed) return null;

  const settings = await prisma.propertySetting.findMany({
    orderBy: { key: "asc" },
  });

  return (
    <div>
      <PageHeader
        eyebrow="Konfigurasi Sistem"
        title="Pengaturan Properti"
        subtitle="Kelola parameter yang sudah berstatus CONFIRMED pada tabel property_settings."
      />
      <AdminSettingsClient
        initialSettings={settings.map((s) => ({
          key: s.key,
          value: s.value,
          updatedAt: s.updatedAt.toISOString(),
        }))}
      />
    </div>
  );
}

export default function AdminSettingsPage() {
  return (
    <Suspense fallback={<div className="py-12 text-center text-sm">Memuat pengaturan...</div>}>
      <AdminSettingsContent />
    </Suspense>
  );
}
