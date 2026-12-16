import { Suspense } from "react";
import Link from "next/link";
import { AuthShell } from "@/components/auth/AuthShell";
import { ResetPasswordForm } from "@/components/auth/ResetPasswordForm";

export const metadata = {
  title: "Reset Kata Sandi — InapKu",
  description: "Atur ulang kata sandi akun InapKu menggunakan token sekali pakai.",
};

async function ResetPasswordGate({ searchParams }) {
  const params = await searchParams;
  const initialToken = typeof params?.token === "string" ? params.token : "";
  return <ResetPasswordForm initialToken={initialToken} />;
}

export default function ResetPasswordPage({ searchParams }) {
  return (
    <AuthShell
      title="Atur ulang kata sandi"
      subtitle="Token reset hanya berlaku satu kali dan seluruh sesi aktif sebelumnya akan dicabut secara otomatis."
      footer={
        <Link href="/login" className="text-accent font-medium hover:underline">
          ← Kembali ke login
        </Link>
      }
    >
      <Suspense
        fallback={
          <div className="py-6 text-sm text-muted">Memuat formulir reset...</div>
        }
      >
        <ResetPasswordGate searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  );
}
