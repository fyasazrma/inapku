import { Suspense } from "react";
import Link from "next/link";
import { AuthShell } from "@/components/auth/AuthShell";
import { ChangePasswordForm } from "@/components/auth/ChangePasswordForm";
import { getRoleHomePath, requirePageAuth } from "@/lib/auth/rbac";

export const metadata = {
  title: "Ganti Kata Sandi — InapKu",
  description: "Perbarui kata sandi akun InapKu yang sedang aktif.",
};

async function ChangePasswordGate() {
  const { auth } = await requirePageAuth(null, "/change-password");
  const homeHref = getRoleHomePath(auth.user.role);

  return (
    <AuthShell
      title="Ganti kata sandi"
      subtitle={`Masuk sebagai ${auth.user.name} (${auth.user.email}). Setelah diperbarui, seluruh sesi perangkat lain akan dicabut.`}
      footer={
        <Link href={homeHref} className="text-accent font-medium hover:underline">
          ← Kembali ke dashboard
        </Link>
      }
    >
      <ChangePasswordForm />
    </AuthShell>
  );
}

export default function ChangePasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-bg flex items-center justify-center text-sm text-muted">
          Memeriksa sesi...
        </div>
      }
    >
      <ChangePasswordGate />
    </Suspense>
  );
}
