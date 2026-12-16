import Link from "next/link";
import { ROLE_LABEL } from "@/lib/auth/constants";
import { LogoutButton } from "./LogoutButton";

export function DashboardPlaceholder({ user, title, description, allowedApis }) {
  const roleLabel = ROLE_LABEL[user.role] || user.role;

  return (
    <div className="min-h-screen bg-bg text-ink px-5 py-8 sm:px-8">
      <div className="mx-auto max-w-4xl">
        <header className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-ink/10">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.14em] text-accent">
              InapKu · Area Terproteksi ({roleLabel})
            </p>
            <h1 className="mt-1 text-2xl sm:text-3xl font-semibold tracking-tight text-ink">
              {title}
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/change-password"
              className="inline-flex items-center justify-center rounded-full border border-ink/15 px-4 py-2 text-sm font-medium text-ink hover:bg-ink/5 transition-colors"
            >
              Ganti Kata Sandi
            </Link>
            <LogoutButton />
          </div>
        </header>

        <main className="mt-8 grid gap-6 md:grid-cols-2">
          <section className="rounded-[var(--radius-card)] bg-surface p-6 border border-ink/8 shadow-[0_8px_28px_rgba(20,20,20,0.04)]">
            <h2 className="text-sm font-semibold uppercase tracking-[0.1em] text-muted">
              Sesi Terautentikasi
            </h2>
            <dl className="mt-4 space-y-2.5 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-muted">Nama</dt>
                <dd className="font-medium text-ink">{user.name}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted">Email</dt>
                <dd className="font-medium text-ink">{user.email}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted">Role</dt>
                <dd className="inline-flex items-center rounded-full bg-[#2F6B4F]/12 px-2.5 py-0.5 text-xs font-semibold text-[#2F6B4F]">
                  {user.role}
                </dd>
              </div>
            </dl>
          </section>

          <section className="rounded-[var(--radius-card)] bg-surface p-6 border border-ink/8 shadow-[0_8px_28px_rgba(20,20,20,0.04)]">
            <h2 className="text-sm font-semibold uppercase tracking-[0.1em] text-muted">
              Status Implementasi (Phase 2B)
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted">{description}</p>
            <div className="mt-4 pt-4 border-t border-ink/8">
              <p className="text-xs font-medium uppercase tracking-[0.08em] text-muted">
                Endpoint Terproteksi Role Ini
              </p>
              <ul className="mt-2 space-y-1 text-xs font-mono text-ink/80">
                {allowedApis.map((ep) => (
                  <li key={ep}>{ep}</li>
                ))}
              </ul>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
