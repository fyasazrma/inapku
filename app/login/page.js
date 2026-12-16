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

  return <LoginForm nextPath={nextPath} />;
}

export default function LoginPage({ searchParams }) {
  return (
    <AuthShell
      title="Masuk ke akun Anda"
      subtitle="Gunakan email dan kata sandi yang terdaftar untuk mengakses dashboard sesuai peran Anda."
      footer={
        <p className="text-xs leading-relaxed text-muted">
          Pendaftaran akun publik tidak tersedia. Hubungi pengelola atau Admin
          InapKu apabila Anda belum memiliki akun.
        </p>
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
