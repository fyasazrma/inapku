import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/AuthShell";
import { RegisterForm } from "@/components/auth/RegisterForm";
import { getRoleHomePath } from "@/lib/auth/rbac";
import { getCurrentSession } from "@/lib/auth/session";

export const metadata = {
  title: "Daftar Pelanggan — InapKu",
  description: "Buat akun pelanggan InapKu untuk mengelola reservasi dan pembayaran penginapan Anda.",
};

async function RegisterGate() {
  const auth = await getCurrentSession();
  if (auth) {
    redirect(getRoleHomePath(auth.user.role));
  }

  return <RegisterForm />;
}

export default function RegisterPage() {
  return (
    <AuthShell
      title="Daftar akun pelanggan"
      subtitle="Buat akun pelanggan untuk memantau reservasi dan layanan penginapan InapKu. Akun staf tetap dibuat secara internal oleh Admin."
      footer={
        <p className="text-center text-sm text-muted">
          Sudah punya akun?{" "}
          <Link
            href="/login"
            className="font-medium text-accent hover:underline"
          >
            Masuk di sini
          </Link>
        </p>
      }
    >
      <Suspense
        fallback={
          <div className="py-6 text-sm text-muted">
            Memuat formulir pendaftaran...
          </div>
        }
      >
        <RegisterGate />
      </Suspense>
    </AuthShell>
  );
}
