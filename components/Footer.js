import Image from "next/image";
import { PENUTUP_MEDIA } from "@/lib/media";
import { MOTION_STAGGER } from "@/lib/motion";
import { StaggerGroup, WordReveal } from "@/components/MotionPrimitives";

const FOOTER_LINKS = [
  { label: "Kamar", href: "#kamar" },
  { label: "Fasilitas", href: "#fasilitas" },
  { label: "Lokasi", href: "#lokasi" },
  { label: "Kontak", href: "#kontak" },
];

export default function Footer() {
  return (
    <footer
      id="kontak"
      className="scroll-mt-20 border-t border-ink/[0.06] bg-surface pb-10 pt-[var(--space-section)]"
    >
      <div className="mx-auto w-full max-w-[var(--container-max)] px-[var(--space-edge)]">
        {/* Bagian Penutup (6.7): Banner foto dengan kartu ajakan di sebelah kiri */}
        <div className="relative flex min-h-[340px] w-full items-end overflow-hidden rounded-card bg-night text-on-night sm:min-h-[380px] md:items-center">
          <Image
            src={PENUTUP_MEDIA.src}
            alt={PENUTUP_MEDIA.alt}
            fill
            sizes="(max-width: 1280px) 100vw, 1280px"
            className="object-cover object-center"
          />

          {/* Overlay gelap lembut di kiri agar kartu ajakan sangat kontras, jendela kanan tetap terang */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-night/85 via-night/55 to-night/10"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-night/75 via-transparent to-transparent md:hidden"
          />

          {/* Kartu ajakan kiri */}
          <div className="relative z-10 w-full max-w-lg p-7 sm:p-11 lg:p-14">
            <WordReveal
              as="h2"
              text="Belum menemukan tipe kamar yang pas? Kami siap membantu."
              className="text-[clamp(26px,3.2vw,40px)] font-medium leading-[1.14] tracking-tight text-on-night"
            />
            <StaggerGroup stagger={MOTION_STAGGER.items}>
              <p
                data-stagger-item=""
                className="mt-3 max-w-md text-base leading-relaxed text-on-night/80"
              >
                Sampaikan tanggal singgah dan jumlah tamu Anda agar kami bantu
                rekomendasikan pilihan yang sesuai.
              </p>
              <div data-stagger-item="" className="mt-7">
                <a
                  href="#info-kontak"
                  className="inline-flex min-h-[44px] items-center justify-center rounded-pill bg-surface px-6 text-[15px] font-medium text-ink transition-colors duration-200 hover:bg-on-night focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
                >
                  Hubungi via WhatsApp
                </a>
              </div>
            </StaggerGroup>
          </div>
        </div>

        {/* Baris penutup besar + grid informasi footer (mengikuti Video Referensi 2) */}
        <div
          id="info-kontak"
          className="mt-12 grid grid-cols-1 gap-10 lg:mt-14 lg:grid-cols-12 lg:items-start lg:gap-10"
        >
          {/* Sisi kiri: teks besar 2 baris dengan baris kedua berwarna accent */}
          <div className="lg:col-span-6">
            <WordReveal
              as="p"
              lines={[
                { text: "Kami tunggu" },
                { text: "kedatangan Anda", className: "text-accent" },
              ]}
              className="text-[clamp(36px,4.8vw,62px)] font-medium leading-[1.06] tracking-tight text-ink"
            />
          </div>

          {/* Sisi kanan: grid 2x2 informasi penginapan & navigasi */}
          <StaggerGroup
            stagger={MOTION_STAGGER.items}
            spring={false}
            yOffset={16}
            className="grid grid-cols-1 gap-7 sm:grid-cols-2 lg:col-span-6 lg:pt-2"
          >
            <div data-stagger-item="">
              <h3 className="text-[length:var(--text-small)] font-medium text-muted">
                Alamat
              </h3>
              <p className="mt-2 text-[15px] leading-relaxed text-ink">
                [ISI alamat lengkap penginapan InapKu]
              </p>
            </div>

            <div data-stagger-item="">
              <h3 className="text-[length:var(--text-small)] font-medium text-muted">
                Jam menginap
              </h3>
              <dl className="mt-2 space-y-1 text-[15px] text-ink">
                <div className="flex items-center gap-2">
                  <dt className="text-muted">Check-in</dt>
                  <dd className="font-medium">14.00</dd>
                </div>
                <div className="flex items-center gap-2">
                  <dt className="text-muted">Check-out</dt>
                  <dd className="font-medium">12.00</dd>
                </div>
              </dl>
            </div>

            <div data-stagger-item="">
              <h3 className="text-[length:var(--text-small)] font-medium text-muted">
                WhatsApp
              </h3>
              <p className="mt-2 text-[15px] font-medium text-ink">
                [ISI nomor WhatsApp]
              </p>
            </div>

            <div data-stagger-item="">
              <h3 className="text-[length:var(--text-small)] font-medium text-muted">
                Navigasi
              </h3>
              <nav
                aria-label="Navigasi footer"
                className="mt-2 flex flex-wrap gap-x-4 gap-y-1.5"
              >
                {FOOTER_LINKS.map((link) => (
                  <a
                    key={link.href}
                    href={link.href}
                    className="inline-flex min-h-[44px] items-center text-[15px] text-ink transition-colors duration-200 hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:min-h-0"
                  >
                    {link.label}
                  </a>
                ))}
              </nav>
            </div>
          </StaggerGroup>
        </div>

        {/* Garis bawah halus & tautan kosong Login petugas sesuai AGENTS.md */}
        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-ink/10 pt-6 sm:flex-row sm:items-center">
          <p className="text-[length:var(--text-small)] text-muted">
            InapKu — Penginapan hangat dan nyaman.
          </p>

          <a
            href="#login-petugas"
            aria-label="Login petugas (tautan kosong)"
            className="inline-flex min-h-[44px] items-center text-[length:var(--text-small)] text-muted transition-colors duration-200 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:min-h-0"
          >
            Login petugas
          </a>
        </div>
      </div>
    </footer>
  );
}
