"use client";

import { useRef } from "react";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { GEDUNG_MEDIA } from "@/lib/media";
import {
  MOTION_QUERY,
  MOTION_STAGGER,
  watchDocumentHeightForScrollTrigger,
} from "@/lib/motion";
import { StaggerGroup, WordReveal } from "@/components/MotionPrimitives";

gsap.registerPlugin(ScrollTrigger, useGSAP);

// [ISI nomor WhatsApp] Ganti dengan https://wa.me/62... saat nomor tersedia
const WHATSAPP_HREF = "#kontak";

const FOTO_KECIL = [
  {
    media: GEDUNG_MEDIA.kecil[0],
    label: "Suasana ruang istirahat",
  },
  {
    media: GEDUNG_MEDIA.kecil[1],
    label: "Area duduk luar ruang",
  },
];

export default function Gedung() {
  const sectionRef = useRef(null);
  const buildingRef = useRef(null);

  // Animasi naik dan membesar (0.9 ke 1) mengikuti scroll sesuai DESIGN.md 6.6 & Referensi 2.
  // Dinonaktifkan otomatis ketika prefers-reduced-motion aktif.
  useGSAP(
    () => {
      const section = sectionRef.current;
      const building = buildingRef.current;
      if (!section || !building) return;

      const mm = gsap.matchMedia();

      mm.add(MOTION_QUERY.allowMotion, () => {
        gsap.fromTo(
          building,
          { y: 48, scale: 0.9 },
          {
            y: 0,
            scale: 1,
            ease: "none",
            scrollTrigger: {
              trigger: section,
              start: "top 88%",
              end: "center center",
              scrub: 0.6,
              refreshPriority: -1,
              invalidateOnRefresh: true,
            },
          }
        );

        return watchDocumentHeightForScrollTrigger(ScrollTrigger);
      });

      return () => mm.revert();
    },
    { scope: sectionRef }
  );

  return (
    <section
      id="lokasi"
      ref={sectionRef}
      aria-labelledby="judul-gedung"
      className="scroll-mt-20 overflow-x-clip bg-bg py-[var(--space-section)]"
    >
      <div className="mx-auto w-full max-w-[var(--container-max)] px-[var(--space-edge)]">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-10">
          {/* Sisi kiri: judul, teks singkat, dua foto kecil, tombol WhatsApp, nomor telepon */}
          <div className="lg:col-span-6">
            <WordReveal
              as="h2"
              id="judul-gedung"
              text="Mampir dan lihat sendiri"
              className="max-w-md text-[length:var(--text-section)] font-medium leading-[1.08] tracking-tight text-ink"
            />

            <StaggerGroup stagger={MOTION_STAGGER.items}>
              <p
                data-stagger-item=""
                className="mt-4 max-w-md text-base leading-relaxed text-muted"
              >
                Ingin melihat suasana penginapan secara langsung sebelum
                menginap? Hubungi kami untuk menanyakan arah lokasi atau
                mengatur waktu berkunjung.
              </p>

              {/* Dua foto kecil berdampingan mengikuti Referensi 2 */}
              <div
                data-stagger-item=""
                className="mt-7 grid max-w-lg grid-cols-2 gap-4"
              >
                {FOTO_KECIL.map((item) => (
                  <figure key={item.media.src} className="group flex flex-col">
                    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-card bg-surface">
                      <Image
                        src={item.media.src}
                        alt={item.media.alt}
                        fill
                        sizes="(max-width: 639px) 44vw, 240px"
                        className="object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                      />
                    </div>
                    <figcaption className="mt-2.5 text-[length:var(--text-small)] text-muted">
                      {item.label}
                    </figcaption>
                  </figure>
                ))}
              </div>

              {/* Tombol WhatsApp dan nomor telepon placeholder (bukan count-up) */}
              <div
                data-stagger-item=""
                className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-4"
              >
                <a
                  href={WHATSAPP_HREF}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-pill bg-ink px-6 text-[15px] font-medium text-surface transition-colors duration-200 hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
                >
                  Chat WhatsApp
                </a>

                <p className="text-[length:var(--text-small)] text-muted">
                  atau telepon{" "}
                  <span className="font-semibold text-ink">
                    [ISI nomor telepon]
                  </span>
                </p>
              </div>
            </StaggerGroup>
          </div>

          {/* Sisi kanan: foto gedung utama (ilustratif sementara, latar belum dihapus) */}
          <div className="lg:col-span-6">
            <figure className="mx-auto w-full max-w-[440px]">
              <div
                ref={buildingRef}
                data-gedung-anim=""
                className="relative aspect-[4/5] w-full overflow-hidden rounded-card bg-surface will-change-transform"
              >
                <Image
                  src={GEDUNG_MEDIA.utama.src}
                  alt={GEDUNG_MEDIA.utama.alt}
                  fill
                  sizes="(max-width: 1023px) 100vw, 440px"
                  className="object-cover object-center"
                />
              </div>
              <figcaption className="mt-3 text-center text-[length:var(--text-small)] text-muted">
              </figcaption>
            </figure>
          </div>
        </div>
      </div>
    </section>
  );
}
