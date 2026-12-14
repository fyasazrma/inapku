"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { FASILITAS_MEDIA } from "@/lib/media";
import {
  MOTION_DURATION,
  MOTION_EASE,
  MOTION_QUERY,
  MOTION_STAGGER,
  SCROLL_REVEAL_TRIGGER,
  watchDocumentHeightForScrollTrigger,
} from "@/lib/motion";
import { WordReveal } from "@/components/MotionPrimitives";

gsap.registerPlugin(ScrollTrigger, useGSAP);

// Data fasilitas menggunakan placeholder jujur [ISI ...] sesuai DESIGN.md 6.5 & AGENTS.md
// sampai daftar fasilitas asli InapKu tersedia.
const DAFTAR_FASILITAS = FASILITAS_MEDIA.map((media, index) => ({
  nomor: String(index + 1).padStart(2, "0"),
  nama: `[ISI fasilitas ${index + 1}]`,
  keterangan: "[ISI keterangan singkat fasilitas yang benar-benar ada]",
  media,
}));

export default function Fasilitas() {
  const sectionRef = useRef(null);
  const trackRef = useRef(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(true);
  const [activeIndex, setActiveIndex] = useState(0);
  const [progress, setProgress] = useState(0);

  const syncScrollState = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;

    const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
    const left = track.scrollLeft;

    setCanPrev(left > 4);
    setCanNext(maxScroll > 4 && left < maxScroll - 4);

    if (maxScroll > 0) {
      const ratio = Math.min(1, Math.max(0, left / maxScroll));
      setProgress(ratio);
      setActiveIndex(
        Math.min(
          DAFTAR_FASILITAS.length - 1,
          Math.round(ratio * (DAFTAR_FASILITAS.length - 1))
        )
      );
    } else {
      setProgress(1);
      setActiveIndex(0);
    }
  }, []);

  useEffect(() => {
    syncScrollState();
    window.addEventListener("resize", syncScrollState, { passive: true });
    return () => window.removeEventListener("resize", syncScrollState);
  }, [syncScrollState]);

  // Stagger entrance lembut untuk kartu fasilitas saat memasuki viewport (sekali jalan)
  useGSAP(
    () => {
      const section = sectionRef.current;
      if (!section) return;

      const mm = gsap.matchMedia();

      mm.add(MOTION_QUERY.allowMotion, () => {
        const cards = section.querySelectorAll("[data-fasilitas-card]");
        if (!cards.length) return;

        gsap.fromTo(
          cards,
          { opacity: 0, y: 22, scale: 0.985 },
          {
            opacity: 1,
            y: 0,
            scale: 1,
            duration: MOTION_DURATION.entrance,
            stagger: MOTION_STAGGER.cards,
            ease: MOTION_EASE.softSpring,
            clearProps: "transform",
            scrollTrigger: {
              trigger: trackRef.current || section,
              ...SCROLL_REVEAL_TRIGGER,
            },
          }
        );

        return watchDocumentHeightForScrollTrigger(ScrollTrigger);
      });

      return () => mm.revert();
    },
    { scope: sectionRef }
  );

  const scrollByCard = (direction) => {
    const track = trackRef.current;
    if (!track) return;

    const firstCard = track.querySelector("[data-fasilitas-card]");
    const step = firstCard
      ? firstCard.getBoundingClientRect().width + 20
      : track.clientWidth * 0.8;

    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    track.scrollBy({
      left: direction * step,
      behavior: prefersReduced ? "auto" : "smooth",
    });
  };

  return (
    <section
      id="fasilitas"
      ref={sectionRef}
      aria-labelledby="judul-fasilitas"
      className="scroll-mt-20 bg-surface py-[var(--space-section)]"
    >
      <div className="mx-auto w-full max-w-[var(--container-max)] px-[var(--space-edge)]">
        {/* Baris kepala: judul kiri, tombol panah kanan (mengikuti Referensi 2 & DESIGN.md 6.5) */}
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-xl">
            <WordReveal
              as="h2"
              id="judul-fasilitas"
              text="Fasilitas"
              className="text-[length:var(--text-section)] font-medium leading-[1.1] tracking-tight text-ink"
            />
            <p className="mt-3 text-base leading-relaxed text-muted">
              Kelengkapan ruang bersama dan kenyamanan dasar yang dapat
              disesuaikan dengan informasi resmi InapKu.
            </p>
          </div>

          <div className="flex items-center gap-3 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => scrollByCard(-1)}
              disabled={!canPrev}
              aria-label="Geser fasilitas ke kiri"
              className="inline-flex h-11 w-11 items-center justify-center rounded-pill border border-ink/20 bg-bg text-ink transition-colors duration-200 hover:border-ink disabled:cursor-not-allowed disabled:opacity-35 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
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
              >
                <path d="M19 12H5M11 6l-6 6 6 6" />
              </svg>
            </button>

            <button
              type="button"
              onClick={() => scrollByCard(1)}
              disabled={!canNext}
              aria-label="Geser fasilitas ke kanan"
              className="inline-flex h-11 w-11 items-center justify-center rounded-pill bg-ink text-surface transition-colors duration-200 hover:bg-accent disabled:cursor-not-allowed disabled:opacity-35 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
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
              >
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </button>
          </div>
        </div>

        {/* Jalur geser horizontal dengan CSS scroll-snap: 4 kartu desktop, ~1,2 kartu mobile */}
        <div
          ref={trackRef}
          onScroll={syncScrollState}
          tabIndex={0}
          aria-label="Daftar kartu fasilitas yang dapat digeser"
          className="mt-9 flex snap-x snap-mandatory gap-5 overflow-x-auto pb-2 [scrollbar-width:none] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent [&::-webkit-scrollbar]:hidden md:mt-11"
        >
          {DAFTAR_FASILITAS.map((item) => (
            <article
              key={item.nomor}
              data-fasilitas-card=""
              className="group w-[78%] shrink-0 snap-start sm:w-[46%] md:w-[31%] lg:w-[calc((100%-60px)/4)]"
            >
              <div className="relative aspect-[4/5] w-full overflow-hidden rounded-card bg-bg">
                <Image
                  src={item.media.src}
                  alt={item.media.alt}
                  fill
                  sizes="(max-width: 639px) 78vw, (max-width: 1023px) 44vw, 24vw"
                  className="object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                />
                {/* Nomor kartu halus di kiri atas mengikuti Referensi 2 */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-night/45 to-transparent"
                />
                <span className="absolute left-4 top-3.5 text-[length:var(--text-small)] font-medium text-on-night/90">
                  {item.nomor}
                </span>
              </div>

              <div className="mt-4 px-0.5">
                <h3 className="text-base font-semibold leading-snug text-ink">
                  {item.nama}
                </h3>
                <p className="mt-1 text-[length:var(--text-small)] leading-relaxed text-muted">
                  {item.keterangan}
                </p>
              </div>
            </article>
          ))}
        </div>

        {/* Indikator progres geser tipis dan catatan foto ilustratif */}
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="h-0.5 w-36 overflow-hidden rounded-pill bg-ink/12">
              <div
                className="h-full bg-ink transition-[width] duration-200"
                style={{
                  width: `${Math.max(20, Math.round(progress * 100))}%`,
                }}
              />
            </div>
            <span className="text-[length:var(--text-small)] tabular-nums text-muted">
              {String(activeIndex + 1).padStart(2, "0")} /{" "}
              {String(DAFTAR_FASILITAS.length).padStart(2, "0")}
            </span>
          </div>

          <p className="text-[length:var(--text-small)] text-muted">
            Foto dan nama fasilitas di atas merupakan ilustrasi sementara hingga
            data resmi InapKu tersedia.
          </p>
        </div>
      </div>
    </section>
  );
}
