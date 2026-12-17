import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/AuthShell";
import { LoginForm } from "@/components/auth/LoginForm";
import { getRoleHomePath } from "@/lib/auth/rbac";
import { getCurrentSession } from "@/lib/auth/session";

export const metadata = {
  title: "Masuk — InapKu",
  description: "Masuk ke portal akun dan operasional penginapan InapKu.",
};

async function LoginGate({ searchParams }) {
  const auth = await getCurrentSession();
  if (auth) {
    redirect(getRoleHomePath(auth.user.role));
  }

  const params = await searchParams;
  const nextPath = typeof params?.next === "string" ? params.next : "";
  const registered = params?.registered === "1";

  return <LoginForm nextPath={nextPath} registered={registered} />;
}

export default function LoginPage({ searchParams }) {
  return (
    <AuthShell
      title="Masuk ke akun Anda"
      subtitle="Gunakan email dan kata sandi yang terdaftar untuk mengakses dashboard sesuai peran Anda."
      footer={
        <div className="space-y-2 text-center">
          <p className="text-sm text-muted">
            Belum punya akun?{" "}
            <Link
              href="/register"
              className="font-medium text-accent hover:underline"
            >
              Daftar sekarang
            </Link>
          </p>
          <p className="text-xs leading-relaxed text-muted">
            Pendaftaran publik khusus untuk pelanggan. Akun Resepsionis dan Admin
            dikelola secara internal oleh Admin InapKu.
          </p>
        </div>
      }
    >
      <Suspense
        fallback={
          <div className="py-6 text-sm text-muted">Memuat formulir login...</div>
        }
      >
        <LoginGate searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  );
}
