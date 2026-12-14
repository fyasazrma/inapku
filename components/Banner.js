import Image from "next/image";
import { BANNER_MEDIA } from "@/lib/media";
import { MOTION_STAGGER } from "@/lib/motion";
import { StaggerGroup, WordReveal } from "@/components/MotionPrimitives";

// [ISI nomor WhatsApp] Ganti dengan https://wa.me/62... saat nomor tersedia
const WHATSAPP_HREF = "#kontak";

export default function Banner() {
  return (
    <section
      aria-labelledby="judul-banner"
      className="bg-bg py-[var(--space-section-tight)]"
    >
      <div className="mx-auto w-full max-w-[var(--container-max)] px-[var(--space-edge)]">
        {/* Banner foto malam gelap, radius 18px, tinggi ~70vh sesuai DESIGN.md 6.4 & Referensi 2 */}
        <div className="relative flex h-[68vh] min-h-[440px] max-h-[640px] w-full items-end overflow-hidden rounded-card bg-night text-on-night md:items-center">
          <Image
            src={BANNER_MEDIA.src}
            alt={BANNER_MEDIA.alt}
            fill
            sizes="(max-width: 1280px) 100vw, 1280px"
            className="object-cover object-center"
          />

          {/* Overlay gelap bertingkat agar teks kiri terbaca jelas tanpa mematikan jendela kanan */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-night/85 via-night/55 to-night/20"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-night/75 via-transparent to-transparent md:hidden"
          />

          {/* Konten teks & dua tombol di sebelah kiri */}
          <div className="relative z-10 max-w-xl p-7 sm:p-12 lg:p-16">
            <WordReveal
              as="h2"
              id="judul-banner"
              text="Rencanakan malam yang tenang bersama kami."
              className="text-[length:var(--text-section)] font-medium leading-[1.1] tracking-tight text-on-night"
            />

            <StaggerGroup stagger={MOTION_STAGGER.items}>
              <p
                data-stagger-item=""
                className="mt-4 max-w-md text-base leading-relaxed text-on-night/80"
              >
                Tanyakan ketersediaan kamar, jadwal menginap, atau pilihan tipe
                ruang langsung lewat WhatsApp.
              </p>

              {/* Tombol pil putih dan tombol garis (outline) */}
              <div
                data-stagger-item=""
                className="mt-7 flex flex-wrap items-center gap-3"
              >
                <a
                  href={WHATSAPP_HREF}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-pill bg-surface px-6 text-[15px] font-medium text-ink transition-colors duration-200 hover:bg-on-night focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
                >
                  Chat WhatsApp
                </a>
                <a
                  href="#kamar"
                  className="inline-flex min-h-[44px] items-center justify-center rounded-pill border border-on-night/60 px-6 text-[15px] font-medium text-on-night transition-colors duration-200 hover:border-on-night hover:bg-on-night/10 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
                >
                  Lihat pilihan kamar
                </a>
              </div>
            </StaggerGroup>
          </div>
        </div>
      </div>
    </section>
  );
}
