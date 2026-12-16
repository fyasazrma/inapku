import Link from "next/link";

export function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="min-h-screen bg-bg text-ink flex flex-col justify-between px-5 py-10 sm:px-8">
      <header className="mx-auto w-full max-w-md flex items-center justify-between">
        <Link
          href="/"
          className="text-lg font-semibold tracking-tight text-ink hover:text-accent transition-colors"
        >
          InapKu
        </Link>
        <Link
          href="/"
          className="text-sm text-muted hover:text-ink transition-colors"
        >
          Kembali ke beranda
        </Link>
      </header>

      <main className="mx-auto my-10 w-full max-w-md">
        <section className="rounded-[var(--radius-card)] bg-surface p-7 sm:p-9 shadow-[0_12px_40px_rgba(20,20,20,0.06)] border border-ink/8">
          <div className="mb-7">
            <p className="text-xs font-medium uppercase tracking-[0.14em] text-accent">
              Portal Akun InapKu
            </p>
            <h1 className="mt-2 text-2xl sm:text-[28px] font-semibold tracking-tight text-ink leading-tight">
              {title}
            </h1>
            {subtitle ? (
              <p className="mt-2 text-sm leading-relaxed text-muted">{subtitle}</p>
            ) : null}
          </div>

          {children}

          {footer ? (
            <div className="mt-6 pt-5 border-t border-ink/8 text-sm text-muted">
              {footer}
            </div>
          ) : null}
        </section>
      </main>

      <footer className="mx-auto w-full max-w-md text-center text-xs text-muted">
        Akses sistem reservasi InapKu · Akun pengguna dikelola oleh Admin.
      </footer>
    </div>
  );
}
