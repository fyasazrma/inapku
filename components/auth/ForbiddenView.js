import Link from "next/link";
import { ROLE_LABEL } from "@/lib/auth/constants";
import { getRoleHomePath } from "@/lib/auth/rbac";
import { LogoutButton } from "./LogoutButton";

export function ForbiddenView({ user, requiredRoleLabel }) {
  const homeHref = getRoleHomePath(user?.role);
  const currentRoleLabel = ROLE_LABEL[user?.role] || user?.role;

  return (
    <div className="min-h-screen bg-bg text-ink flex items-center justify-center px-5 py-12">
      <section className="w-full max-w-lg rounded-[var(--radius-card)] bg-surface p-8 sm:p-10 border border-ink/10 shadow-[0_12px_40px_rgba(20,20,20,0.06)]">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#A3362A]">
          403 · Akses Ditolak
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-ink">
          Anda tidak memiliki izin membuka halaman ini
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          Halaman ini khusus untuk peran{" "}
          <span className="font-medium text-ink">{requiredRoleLabel}</span>.
          Saat ini Anda masuk sebagai{" "}
          <span className="font-medium text-ink">
            {user?.name} ({currentRoleLabel})
          </span>
          .
        </p>

        <div className="mt-7 flex flex-wrap items-center gap-3">
          <Link
            href={homeHref}
            className="inline-flex items-center justify-center rounded-full bg-night px-5 py-2.5 text-sm font-medium text-on-night hover:bg-accent transition-colors"
          >
            Kembali ke Dashboard Saya
          </Link>
          <LogoutButton />
        </div>
      </section>
    </div>
  );
}
