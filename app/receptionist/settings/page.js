import Link from "next/link";
import { Suspense } from "react";
import { requirePageAuth } from "@/lib/auth/rbac";
import { PageHeader } from "@/components/dashboard/UiPrimitives";
import { ThemeToggle } from "@/components/dashboard/ThemeContext";
import { LogoutButton } from "@/components/auth/LogoutButton";

export const metadata = {
  title: "Pengaturan Akun — Resepsionis InapKu",
};

async function ReceptionistSettingsContent() {
  const { allowed, auth } = await requirePageAuth(
    ["RECEPTIONIST"],
    "/receptionist/settings"
  );
  if (!allowed) return null;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Akun Staf"
        title="Pengaturan Akun Resepsionis"
        subtitle="Atur tema tampilan dan keamanan kata sandi akun staf Anda."
      />
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div className="dash-card space-y-4 p-6">
          <h2 className="text-base font-bold">Tema Dashboard</h2>
          <p className="text-sm" style={{ color: "var(--dash-muted)" }}>
            Beralih antara tema terang dan gelap untuk kenyamanan shift pagi maupun malam.
          </p>
          <ThemeToggle showLabel />
        </div>
        <div className="dash-card space-y-4 p-6">
          <h2 className="text-base font-bold">Keamanan & Sesi</h2>
          <p className="text-sm" style={{ color: "var(--dash-muted)" }}>
            Masuk sebagai <strong>{auth.user.name}</strong> ({auth.user.email}).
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

export default function ReceptionistSettingsPage() {
  return (
    <Suspense fallback={<div className="py-12 text-center text-sm">Memuat pengaturan...</div>}>
      <ReceptionistSettingsContent />
    </Suspense>
  );
}
