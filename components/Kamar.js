import Image from "next/image";
import { KAMAR_MEDIA } from "@/lib/media";
import { MOTION_STAGGER } from "@/lib/motion";
import {
  CountUpNumber,
  StaggerGroup,
  WordReveal,
} from "@/components/MotionPrimitives";

// [ISI nomor WhatsApp] Ganti dengan https://wa.me/62... saat nomor tersedia
const WHATSAPP_HREF = "#kontak";

const DAFTAR_KAMAR = [
  {
    id: "standard",
    nama: "Standard",
    kapasitasAngka: 2,
    hargaAngka: 250000,
    hargaLabel: "Rp250.000",
    ringkasan: "Kamar ringkas dan tenang untuk istirahat dua tamu.",
    media: KAMAR_MEDIA.standard,
    objectPosition: "object-[70%_62%]",
  },
  {
    id: "deluxe",
    nama: "Deluxe",
    kapasitasAngka: 2,
    hargaAngka: 400000,
    hargaLabel: "Rp400.000",
    ringkasan: "Ruang lebih lega untuk dua tamu dengan suasana hangat.",
    media: KAMAR_MEDIA.deluxe,
    objectPosition: "object-[50%_60%]",
  },
  {
    id: "family",
    nama: "Family",
    kapasitasAngka: 4,
    hargaAngka: 600000,
    hargaLabel: "Rp600.000",
    ringkasan: "Pilihan ruang lapang untuk menginap bersama hingga empat tamu.",
    media: KAMAR_MEDIA.family,
    objectPosition: "object-[35%_58%]",
  },
];

export default function Kamar() {
  return (
    <section
      id="kamar"
      aria-labelledby="judul-kamar"
      className="scroll-mt-16 bg-bg py-[var(--space-section)]"
    >
      <div className="mx-auto w-full max-w-[var(--container-max)] px-[var(--space-edge)]">
        {/* Kepala bagian rata kiri sesuai DESIGN.md 6.2 & Video Referensi 2 */}
        <div className="max-w-xl">
          <WordReveal
            as="h2"
            id="judul-kamar"
            text="Pilihan kamar"
            className="text-[length:var(--text-section)] font-medium leading-[1.1] tracking-tight text-ink"
          />
          <StaggerGroup stagger={MOTION_STAGGER.items} spring={false} yOffset={16}>
            <p
              data-stagger-item=""
              className="mt-3.5 text-base leading-relaxed text-muted"
            >
              Tiga tipe kamar dengan suasana bersih dan hangat, dipilih sesuai
              kebutuhan menginap Anda.
            </p>
          </StaggerGroup>
        </div>

        {/* Grid 3 kolom desktop, 2 kolom tablet, 1 kolom mobile dengan stagger entrance */}
        <StaggerGroup
          stagger={MOTION_STAGGER.cards}
          className="mt-9 grid grid-cols-1 gap-6 md:mt-11 md:grid-cols-2 lg:grid-cols-3 lg:gap-7"
        >
          {DAFTAR_KAMAR.map((kamar) => (
            <article
              key={kamar.id}
              data-stagger-item=""
              className="group flex flex-col rounded-card border border-ink/[0.07] bg-surface p-3.5 transition-all duration-300 ease-out hover:-translate-y-1 hover:border-accent/45 sm:p-4"
            >
              {/* Foto 4:3 dengan titik fokus terkalibrasi agar objek kamar tampil utuh */}
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[14px] bg-bg">
                <Image
                  src={kamar.media.src}
                  alt={kamar.media.alt}
                  fill
                  sizes="(max-width: 767px) 100vw, (max-width: 1023px) 50vw, 33vw"
                  className={`object-cover transition-transform duration-500 ease-out group-hover:scale-[1.035] ${kamar.objectPosition}`}
                />
                <span className="absolute right-3 top-3 rounded-pill bg-surface/95 px-3.5 py-1.5 text-[length:var(--text-small)] font-semibold tracking-tight text-ink backdrop-blur-xs transition-colors duration-200 group-hover:bg-surface">
                  {kamar.hargaLabel}
                </span>
              </div>

              {/* Informasi kamar */}
              <div className="flex flex-1 flex-col px-1.5 pb-1.5 pt-5">
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="text-[22px] font-semibold leading-snug tracking-tight text-ink">
                    {kamar.nama}
                  </h3>
                  <span className="shrink-0 text-[length:var(--text-small)] font-medium text-muted">
                    <CountUpNumber
                      value={kamar.kapasitasAngka}
                      from={1}
                      suffix=" tamu"
                      duration={0.9}
                    />
                  </span>
                </div>

                <p className="mt-2 text-base leading-relaxed text-muted">
                  {kamar.ringkasan}
                </p>

                <div className="mt-5 flex items-baseline gap-1.5">
                  <span className="text-lg font-semibold tracking-tight text-ink">
                    <CountUpNumber
                      value={kamar.hargaAngka}
                      from={Math.round(kamar.hargaAngka * 0.6)}
                      prefix="Rp"
                    />
                  </span>
                  <span className="text-[length:var(--text-small)] text-muted">
                    / malam
                  </span>
                </div>

                {/* Tombol tanya via WhatsApp (tanpa reservasi online) */}
                <div className="mt-auto pt-5">
                  <a
                    href={WHATSAPP_HREF}
                    aria-label={`Tanya kamar ${kamar.nama} lewat WhatsApp`}
                    className="inline-flex min-h-[44px] w-full items-center justify-between rounded-pill border border-ink/15 px-5 text-[15px] font-medium text-ink transition-colors duration-200 hover:border-ink hover:bg-ink hover:text-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                  >
                    <span>Tanya kamar</span>
                    <svg
                      aria-hidden="true"
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.75"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="transition-transform duration-200 group-hover:translate-x-1"
                    >
                      <path d="M5 12h14M13 6l6 6-6 6" />
                    </svg>
                  </a>
                </div>
              </div>
            </article>
          ))}
        </StaggerGroup>

        {/* Catatan jujur untuk status foto ilustratif sementara */}
        <p className="mt-5 text-[length:var(--text-small)] text-muted">
          Foto kamar di atas merupakan ilustrasi sementara hingga dokumentasi
          asli InapKu tersedia.
        </p>
      </div>
    </section>
  );
}
