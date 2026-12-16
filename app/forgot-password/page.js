import Link from "next/link";
import { AuthShell } from "@/components/auth/AuthShell";
import { ForgotPasswordForm } from "@/components/auth/ForgotPasswordForm";

export const metadata = {
  title: "Lupa Kata Sandi — InapKu",
  description: "Ajukan permintaan reset kata sandi akun InapKu.",
};

export default function ForgotPasswordPage() {
  return (
    <AuthShell
      title="Lupa kata sandi"
      subtitle="Masukkan alamat email akun Anda untuk mengajukan permintaan token reset kata sandi."
      footer={
        <div className="flex items-center justify-between gap-4">
          <Link href="/login" className="text-accent font-medium hover:underline">
            ← Kembali ke login
          </Link>
          <Link
            href="/reset-password"
            className="text-muted hover:text-ink transition-colors"
          >
            Sudah punya token?
          </Link>
        </div>
      }
    >
      <ForgotPasswordForm />
    </AuthShell>
  );
}
