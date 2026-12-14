"use client";

import { useRef } from "react";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { SOROTAN_MEDIA } from "@/lib/media";
import {
  MOTION_EASE,
  MOTION_QUERY,
  MOTION_STAGGER,
  SOROTAN_FLOAT_PRESETS,
  watchDocumentHeightForScrollTrigger,
} from "@/lib/motion";
import {
  CountUpNumber,
  StaggerGroup,
  WordReveal,
} from "@/components/MotionPrimitives";

gsap.registerPlugin(ScrollTrigger, useGSAP);

// [ISI nomor WhatsApp] Ganti dengan https://wa.me/62... saat nomor tersedia
const WHATSAPP_HREF = "#kontak";

// Konfigurasi 3 foto kiri & 3 foto kanan dengan rentang parallax vertikal 50–120px
// dan preset floating organik terpisah di wrapper dalam (radius kecil 6–14px).
const FOTO_KIRI = [
  {
    media: SOROTAN_MEDIA[0],
    aspectClass: "aspect-[4/5]",
    widthClass: "w-[86%] self-start",
    offsetFrom: 25,
    offsetTo: -25, // total parallax 50px
    floatPreset: SOROTAN_FLOAT_PRESETS[0],
  },
  {
    media: SOROTAN_MEDIA[1],
    aspectClass: "aspect-[4/3]",
    widthClass: "w-[90%] self-end",
    offsetFrom: 45,
    offsetTo: -45, // total parallax 90px
    floatPreset: SOROTAN_FLOAT_PRESETS[1],
  },
  {
    media: SOROTAN_MEDIA[2],
    aspectClass: "aspect-[4/5]",
    widthClass: "w-[82%] self-start",
    offsetFrom: 55,
    offsetTo: -55, // total parallax 110px
    floatPreset: SOROTAN_FLOAT_PRESETS[2],
  },
];

const FOTO_KANAN = [
  {
    media: SOROTAN_MEDIA[3],
    aspectClass: "aspect-[4/5]",
    widthClass: "w-[84%] self-end",
    offsetFrom: 30,
    offsetTo: -30, // total parallax 60px
    floatPreset: SOROTAN_FLOAT_PRESETS[3],
  },
  {
    media: SOROTAN_MEDIA[4],
    aspectClass: "aspect-[4/5]",
    widthClass: "w-[88%] self-start",
    offsetFrom: 50,
    offsetTo: -50, // total parallax 100px
    floatPreset: SOROTAN_FLOAT_PRESETS[4],
  },
  {
    media: SOROTAN_MEDIA[5],
    aspectClass: "aspect-[4/5]",
    widthClass: "w-[82%] self-end",
    offsetFrom: 60,
    offsetTo: -60, // total parallax 120px
    floatPreset: SOROTAN_FLOAT_PRESETS[5],
  },
];

export default function Sorotan() {
  const sectionRef = useRef(null);

  // Parallax (wrapper luar) + Floating organik halus (wrapper dalam) aktif hanya pada
  // desktop (>= 1024px) ketika prefers-reduced-motion tidak aktif.
  // Pemisahan 2 layer DOM mencegah konflik transform antara ScrollTrigger & yoyo float.
  useGSAP(
    () => {
      const section = sectionRef.current;
      if (!section) return;

      const mm = gsap.matchMedia();

      mm.add(MOTION_QUERY.desktopMotion, () => {
        const parallaxItems = section.querySelectorAll("[data-parallax-item]");

        parallaxItems.forEach((item) => {
          const fromY = Number(item.getAttribute("data-from-y") || 0);
          const toY = Number(item.getAttribute("data-to-y") || 0);

          gsap.fromTo(
            item,
            { y: fromY },
            {
              y: toY,
              ease: "none",
              scrollTrigger: {
                trigger: section,
                start: "top bottom",
                end: "bottom top",
                scrub: 0.6,
                refreshPriority: -1,
                invalidateOnRefresh: true,
              },
            }
          );
        });

        const floatItems = section.querySelectorAll("[data-float-item]");
        floatItems.forEach((el) => {
          const fx = Number(el.getAttribute("data-float-x") || 8);
          const fy = Number(el.getAttribute("data-float-y") || 8);
          const dur = Number(el.getAttribute("data-float-dur") || 5.5);
          const delay = Number(el.getAttribute("data-float-delay") || 0);

          // Mulai dari setengah arah berlawanan agar pusat gerak tetap di posisi asal
          gsap.fromTo(
            el,
            { x: -fx * 0.5, y: -fy * 0.5 },
            {
              x: fx * 0.5,
              y: fy * 0.5,
              duration: dur,
              delay,
              ease: MOTION_EASE.float,
              repeat: -1,
              yoyo: true,
            }
          );
        });

        return watchDocumentHeightForScrollTrigger(ScrollTrigger);
      });

      return () => mm.revert();
    },
    { scope: sectionRef }
  );

  return (
    <section
      ref={sectionRef}
      aria-label="Sorotan penginapan"
      className="relative overflow-x-clip bg-surface py-[var(--space-section)]"
    >
      <div className="mx-auto w-full max-w-[var(--container-max)] px-[var(--space-edge)]">
        {/* Tata letak desktop: 3 foto kiri | teks tengah sticky | 3 foto kanan */}
        <div className="hidden lg:grid lg:grid-cols-[minmax(0,0.88fr)_minmax(420px,1.45fr)_minmax(0,0.88fr)] lg:items-start lg:gap-10 xl:gap-14">
          {/* Kolom kiri: 3 foto (parallax luar + floating dalam) */}
          <div className="flex flex-col gap-16 pt-4">
            {FOTO_KIRI.map((item) => (
              <figure
                key={item.media.src}
                data-parallax-item=""
                data-from-y={item.offsetFrom}
                data-to-y={item.offsetTo}
                className={`will-change-transform ${item.widthClass}`}
              >
                <div
                  data-float-item=""
                  data-float-x={item.floatPreset.x}
                  data-float-y={item.floatPreset.y}
                  data-float-dur={item.floatPreset.duration}
                  data-float-delay={item.floatPreset.delay}
                  className={`relative overflow-hidden rounded-card bg-bg will-change-transform ${item.aspectClass}`}
                >
                  <Image
                    src={item.media.src}
                    alt={item.media.alt}
                    fill
                    sizes="(min-width: 1280px) 300px, 24vw"
                    className="object-cover"
                  />
                </div>
              </figure>
            ))}
          </div>

          {/* Kolom tengah: teks editorial sticky agar selalu nyaman dibaca di bawah Navbar */}
          <div className="sticky top-[72px] flex h-[calc(100vh-72px)] flex-col items-center justify-center px-2 text-center">
            <StaggerGroup
              stagger={MOTION_STAGGER.items}
              className="flex flex-col items-center"
            >
              <div
                data-stagger-item=""
                aria-hidden="true"
                className="mb-6 flex h-10 w-10 items-center justify-center rounded-full border border-ink/15 text-ink/75"
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <rect x="4" y="4" width="16" height="16" rx="3" />
                  <path d="M12 4v16M4 12h16" />
                </svg>
              </div>

              <WordReveal
                as="h2"
                lines={[
                  { text: "Tidur nyenyak," },
                  {
                    text: "dekat pemandangan",
                    className: "text-accent xl:whitespace-nowrap",
                  },
                ]}
                className="text-[length:var(--text-section)] font-medium leading-[1.08] tracking-tight text-ink"
              />

              <p
                data-stagger-item=""
                className="mt-5 max-w-md text-base leading-relaxed text-muted"
              >
                Suasana ruang yang tenang dan lapang untuk beristirahat dengan
                ritme yang lebih pelan.
              </p>

              {/* Harga mulai (count-up) & tombol pil */}
              <div
                data-stagger-item=""
                className="mt-8 flex flex-wrap items-center justify-center gap-4"
              >
                <p className="flex items-baseline gap-1.5 text-ink">
                  <span className="text-[length:var(--text-small)] text-muted">
                    mulai
                  </span>
                  <span className="text-2xl font-semibold tracking-tight">
                    <CountUpNumber
                      value={250000}
                      from={150000}
                      prefix="Rp"
                    />
                  </span>
                  <span className="text-[length:var(--text-small)] text-muted">
                    / malam
                  </span>
                </p>

                <a
                  href={WHATSAPP_HREF}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-pill bg-ink px-6 text-[15px] font-medium text-surface transition-colors duration-200 hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
                >
                  Tanya ketersediaan
                </a>
              </div>
            </StaggerGroup>
          </div>

          {/* Kolom kanan: 3 foto (parallax luar + floating dalam) */}
          <div className="flex flex-col gap-16 pt-20">
            {FOTO_KANAN.map((item) => (
              <figure
                key={item.media.src}
                data-parallax-item=""
                data-from-y={item.offsetFrom}
                data-to-y={item.offsetTo}
                className={`will-change-transform ${item.widthClass}`}
              >
                <div
                  data-float-item=""
                  data-float-x={item.floatPreset.x}
                  data-float-y={item.floatPreset.y}
                  data-float-dur={item.floatPreset.duration}
                  data-float-delay={item.floatPreset.delay}
                  className={`relative overflow-hidden rounded-card bg-bg will-change-transform ${item.aspectClass}`}
                >
                  <Image
                    src={item.media.src}
                    alt={item.media.alt}
                    fill
                    sizes="(min-width: 1280px) 300px, 24vw"
                    className="object-cover"
                  />
                </div>
              </figure>
            ))}
          </div>
        </div>

        {/* Tata letak mobile & tablet (< 1024px): teks di atas, grid 2 kolom tanpa parallax/floating */}
        <div className="lg:hidden">
          <div className="mx-auto max-w-md text-center">
            <div
              aria-hidden="true"
              className="mx-auto mb-5 flex h-10 w-10 items-center justify-center rounded-full border border-ink/15 text-ink/75"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect x="4" y="4" width="16" height="16" rx="3" />
                <path d="M12 4v16M4 12h16" />
              </svg>
            </div>

            <WordReveal
              as="h2"
              lines={[
                { text: "Tidur nyenyak," },
                { text: "dekat pemandangan", className: "text-accent" },
              ]}
              className="text-[length:var(--text-section)] font-medium leading-[1.1] tracking-tight text-ink"
            />

            <p className="mt-4 text-base leading-relaxed text-muted">
              Suasana ruang yang tenang dan lapang untuk beristirahat dengan
              ritme yang lebih pelan.
            </p>

            <div className="mt-7 flex flex-col items-center justify-center gap-4 sm:flex-row">
              <p className="flex items-baseline gap-1.5 text-ink">
                <span className="text-[length:var(--text-small)] text-muted">
                  mulai
                </span>
                <span className="text-2xl font-semibold tracking-tight">
                  <CountUpNumber value={250000} from={150000} prefix="Rp" />
                </span>
                <span className="text-[length:var(--text-small)] text-muted">
                  / malam
                </span>
              </p>

              <a
                href={WHATSAPP_HREF}
                className="inline-flex min-h-[44px] items-center justify-center rounded-pill bg-ink px-6 text-[15px] font-medium text-surface transition-colors duration-200 hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
              >
                Tanya ketersediaan
              </a>
            </div>
          </div>

          {/* Grid 2 kolom tanpa parallax maupun floating untuk menjaga performa mobile */}
          <StaggerGroup
            stagger={MOTION_STAGGER.items}
            className="mt-9 grid grid-cols-2 gap-3.5 sm:mt-11 sm:gap-5"
          >
            {SOROTAN_MEDIA.map((media) => (
              <figure
                key={media.src}
                data-stagger-item=""
                className="relative aspect-[4/5] overflow-hidden rounded-card bg-bg"
              >
                <Image
                  src={media.src}
                  alt={media.alt}
                  fill
                  sizes="(max-width: 1023px) 46vw, 300px"
                  className="object-cover"
                />
              </figure>
            ))}
          </StaggerGroup>
        </div>
      </div>
    </section>
  );
}
