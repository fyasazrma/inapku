import Link from "next/link";
import { Suspense } from "react";
import { requirePageAuth } from "@/lib/auth/rbac";
import { PageHeader } from "@/components/dashboard/UiPrimitives";
import { ThemeToggle } from "@/components/dashboard/ThemeContext";
import { LogoutButton } from "@/components/auth/LogoutButton";

export const metadata = {
  title: "Pengaturan Akun — InapKu",
};

async function CustomerSettingsContent() {
  const { allowed, auth } = await requirePageAuth(
    ["CUSTOMER"],
    "/customer/settings"
  );
  if (!allowed) return null;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Preferensi & Keamanan"
        title="Pengaturan Akun"
        subtitle="Atur tema tampilan dashboard serta keamanan kata sandi akun Anda."
      />

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div className="dash-card space-y-4 p-6">
          <h2 className="text-base font-bold">Tampilan Dashboard</h2>
          <p className="text-sm" style={{ color: "var(--dash-muted)" }}>
            Pilih tema terang atau tema gelap sesuai kenyamanan mata Anda. Preferensi disimpan pada perangkat ini.
          </p>
          <ThemeToggle showLabel />
        </div>

        <div className="dash-card space-y-4 p-6">
          <h2 className="text-base font-bold">Keamanan & Sesi</h2>
          <p className="text-sm" style={{ color: "var(--dash-muted)" }}>
            Login sebagai <strong>{auth.user.email}</strong>. Ganti kata sandi secara berkala untuk menjaga keamanan akun.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/change-password" className="dash-btn-primary">
              Ubah Kata Sandi
            </Link>
            <LogoutButton />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function CustomerSettingsPage() {
  return (
    <Suspense fallback={<div className="py-12 text-center text-sm">Memuat pengaturan...</div>}>
      <CustomerSettingsContent />
    </Suspense>
  );
}
