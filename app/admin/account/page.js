import Link from "next/link";
import { Suspense } from "react";
import { requirePageAuth } from "@/lib/auth/rbac";
import { PageHeader } from "@/components/dashboard/UiPrimitives";
import { ThemeToggle } from "@/components/dashboard/ThemeContext";
import { LogoutButton } from "@/components/auth/LogoutButton";

export const metadata = {
  title: "Akun Administrator — InapKu",
};

async function AdminAccountContent() {
  const { allowed, auth } = await requirePageAuth(["ADMIN"], "/admin/account");
  if (!allowed) return null;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Preferensi & Keamanan"
        title="Akun Administrator"
        subtitle="Kelola preferensi tampilan tema dan keamanan kata sandi akun Administrator Anda."
      />
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div className="dash-card space-y-4 p-6">
          <h2 className="text-base font-bold">Tema Dashboard</h2>
          <p className="text-sm" style={{ color: "var(--dash-muted)" }}>
            Beralih antara tema terang dan gelap pada seluruh halaman dashboard.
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

export default function AdminAccountPage() {
  return (
    <Suspense fallback={<div className="py-12 text-center text-sm">Memuat akun...</div>}>
      <AdminAccountContent />
    </Suspense>
  );
}
