"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

// [ISI nomor WhatsApp] Ganti dengan https://wa.me/62... saat nomor tersedia
const WHATSAPP_HREF = "#kontak";

// Setengah durasi 1 frame pada 24fps (~0.0208 dtk) agar browser tidak memicu
// seek berulang untuk frame yang sama.
const MIN_SEEK_STEP = 1 / 48;

export default function HeroScrollVideo({
  src = "/video/hero.mp4",
  poster = "/video/hero-poster.jpg",
  posterAlt = "Pintu kamar penginapan InapKu bernuansa kayu hangat",
  startTime = 0,
  endTime = 5,
}) {
  const containerRef = useRef(null);
  const stageRef = useRef(null);
  const videoRef = useRef(null);
  const introRef = useRef(null);
  const introScrimRef = useRef(null);
  const outroRef = useRef(null);
  const outroScrimRef = useRef(null);
  const cueRef = useRef(null);

  const desiredTimeRef = useRef(startTime);

  const [resolvedSrc, setResolvedSrc] = useState(null);
  const [duration, setDuration] = useState(null);
  const [videoError, setVideoError] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  // Deteksi preferensi prefers-reduced-motion secara reaktif
  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updatePreference = () => setReducedMotion(mediaQuery.matches);
    updatePreference();

    mediaQuery.addEventListener("change", updatePreference);
    return () => mediaQuery.removeEventListener("change", updatePreference);
  }, []);

  // Muat penuh file video ke RAM (Blob URL) agar seeking maju-mundur tidak
  // tersendat oleh HTTP 206 Range request di Chrome. Fallback ke src asli jika gagal.
  useEffect(() => {
    if (reducedMotion) return;

    let active = true;
    let objectUrl = null;
    const controller = new AbortController();

    fetch(src, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        return response.blob();
      })
      .then((blob) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(blob);
        setResolvedSrc(objectUrl);
      })
      .catch((error) => {
        if (!active || error?.name === "AbortError") return;
        setResolvedSrc(src);
      });

    return () => {
      active = false;
      controller.abort();
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [src, reducedMotion]);

  // Tangani kasus metadata video sudah siap sebelum handler terpanggil
  useEffect(() => {
    const video = videoRef.current;
    if (!video || reducedMotion || videoError || !resolvedSrc) return;

    if (
      video.readyState >= 1 &&
      Number.isFinite(video.duration) &&
      video.duration > 0
    ) {
      setDuration(video.duration);
    }
  }, [reducedMotion, videoError, resolvedSrc]);

  // Pancing decode frame pertama di iOS/Safari saat interaksi sentuh pertama
  useEffect(() => {
    const video = videoRef.current;
    if (!video || reducedMotion || videoError || !resolvedSrc) return;

    const unlockMobileDecode = () => {
      if (!video) return;
      const current = video.currentTime;
      const playPromise = video.play();
      if (playPromise && typeof playPromise.then === "function") {
        playPromise
          .then(() => {
            video.pause();
            video.currentTime = current;
          })
          .catch(() => {});
      }
    };

    window.addEventListener("touchstart", unlockMobileDecode, {
      once: true,
      passive: true,
    });
    return () => window.removeEventListener("touchstart", unlockMobileDecode);
  }, [reducedMotion, videoError, resolvedSrc]);

  const handleLoadedMetadata = (event) => {
    const video = event.currentTarget;
    if (Number.isFinite(video.duration) && video.duration > 0) {
      const clampedStart = Math.max(0, Math.min(startTime, video.duration));
      desiredTimeRef.current = clampedStart;
      video.pause();
      video.currentTime = clampedStart;
      setDuration(video.duration);
    }
  };

  // Sinkronisasi scroll-controlled video dan timeline teks sesuai DESIGN.md 6.1
  useGSAP(
    () => {
      const video = videoRef.current;
      const stage = stageRef.current;

      if (
        !video ||
        !stage ||
        reducedMotion ||
        videoError ||
        duration === null ||
        !resolvedSrc
      ) {
        return;
      }

      const safeStart = Math.max(0, Math.min(startTime, duration));
      const safeEnd = Math.max(safeStart, Math.min(endTime, duration));
      const playhead = { time: safeStart };
      let isSeeking = false;

      desiredTimeRef.current = safeStart;
      video.pause();
      video.currentTime = safeStart;

      // Penjadwal single-flight seeking: cegah pembatalan decode yang sedang berjalan
      // dan langsung kejar posisi terbaru begitu event 'seeked' selesai.
      const commitSeek = () => {
        if (!video || video.readyState < 1) return;
        if (video.seeking || isSeeking) return;

        const target = Math.max(
          safeStart,
          Math.min(safeEnd, desiredTimeRef.current)
        );
        const isEndpoint =
          target <= safeStart + 0.001 || target >= safeEnd - 0.001;
        const threshold = isEndpoint ? 0.002 : MIN_SEEK_STEP;

        if (Math.abs(video.currentTime - target) < threshold) return;

        isSeeking = true;
        video.currentTime = target;
        if (!video.seeking) {
          isSeeking = false;
        }
      };

      const handleSeeked = () => {
        isSeeking = false;
        commitSeek();
      };

      video.addEventListener("seeked", handleSeeked);

      gsap.set(introRef.current, { autoAlpha: 1, y: 0 });
      gsap.set(introScrimRef.current, { opacity: 1 });
      gsap.set(cueRef.current, { autoAlpha: 1 });
      gsap.set(outroRef.current, { autoAlpha: 0, y: 20 });
      gsap.set(outroScrimRef.current, { opacity: 0 });

      const timeline = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: stage,
          start: "top top",
          end: "+=300%",
          pin: true,
          // scrub numerik tipis (0.25 dtk) menghaluskan lompatan mouse-wheel
          // bertahap di desktop tanpa mengorbankan responsivitas.
          scrub: 0.25,
          anticipatePin: 1,
          invalidateOnRefresh: true,
        },
      });

      // 0% - 100%: video bergerak proporsional dari startTime (0 dtk) ke endTime (5 dtk)
      timeline.to(
        playhead,
        {
          time: safeEnd,
          duration: 1,
          ease: "none",
          onUpdate: () => {
            desiredTimeRef.current = Math.max(
              safeStart,
              Math.min(safeEnd, playhead.time)
            );
            commitSeek();
          },
        },
        0
      );

      // 10% - 25%: teks pembuka, tombol, dan petunjuk scroll memudar
      timeline.to(
        cueRef.current,
        {
          autoAlpha: 0,
          duration: 0.1,
          ease: "power1.inOut",
        },
        0.08
      );

      timeline.to(
        introRef.current,
        {
          autoAlpha: 0,
          y: -24,
          duration: 0.15,
          ease: "power1.inOut",
        },
        0.1
      );

      timeline.to(
        introScrimRef.current,
        {
          opacity: 0,
          duration: 0.15,
          ease: "none",
        },
        0.1
      );

      // 25% - 80%: video berjalan tanpa teks

      // 80% - 100%: teks penutup hero di tengah muncul dan bertahan hingga akhir
      timeline.to(
        outroScrimRef.current,
        {
          opacity: 1,
          duration: 0.12,
          ease: "none",
        },
        0.8
      );

      timeline.to(
        outroRef.current,
        {
          autoAlpha: 1,
          y: 0,
          duration: 0.12,
          ease: "power2.out",
        },
        0.8
      );

      return () => {
        video.removeEventListener("seeked", handleSeeked);
      };
    },
    {
      scope: containerRef,
      dependencies: [
        duration,
        reducedMotion,
        videoError,
        startTime,
        endTime,
        resolvedSrc,
      ],
      revertOnUpdate: true,
    }
  );

  // Mode statis untuk prefers-reduced-motion atau ketika video gagal dimuat
  if (reducedMotion || videoError) {
    return (
      <div id="hero" className="relative bg-night">
        <section
          aria-label="Pembukaan InapKu"
          className="relative flex h-[100svh] min-h-[600px] w-full items-center overflow-hidden bg-night text-on-night"
        >
          <Image
            src={poster}
            alt={posterAlt}
            fill
            priority
            sizes="100vw"
            className="object-cover object-center"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-night/80 via-night/45 to-night/20"
          />
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-night/65 to-transparent"
          />
          <div className="relative z-10 mx-auto w-full max-w-[var(--container-max)] px-[var(--space-edge)] pt-16">
            <div className="max-w-xl">
              <h1 className="font-display text-[length:var(--text-hero)] leading-[1.03] tracking-tight text-on-night">
                Pulang sejenak.
              </h1>
              <p className="mt-5 max-w-md text-base leading-relaxed text-on-night/85">
                Penginapan hangat dan tenang untuk beristirahat sejenak dari
                riuh hari.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <a
                  href="#kamar"
                  className="inline-flex min-h-[44px] items-center justify-center rounded-pill bg-on-night px-6 text-[15px] font-medium text-night transition-colors duration-200 hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
                >
                  Lihat kamar
                </a>
                <a
                  href={WHATSAPP_HREF}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-pill border border-on-night/60 px-6 text-[15px] font-medium text-on-night transition-colors duration-200 hover:border-on-night hover:bg-on-night/10 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
                >
                  Chat WhatsApp
                </a>
              </div>
            </div>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div id="hero" ref={containerRef} className="relative bg-night">
      <section
        ref={stageRef}
        aria-label="Pembukaan InapKu"
        className="relative h-[100svh] w-full overflow-hidden bg-night text-on-night"
      >
        {/* Video HTML5 full-bleed dikendalikan scroll (dipromosikan ke layer GPU) */}
        <video
          ref={videoRef}
          src={resolvedSrc || undefined}
          poster={poster}
          muted
          playsInline
          preload="auto"
          disablePictureInPicture
          aria-hidden="true"
          onLoadedMetadata={handleLoadedMetadata}
          onError={() => setVideoError(true)}
          className="h-full w-full transform-gpu object-cover object-center"
        />

        {/* Overlay atas tipis agar Navbar tetap terbaca saat adegan makin terang */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-night/60 via-night/25 to-transparent"
        />

        {/* Overlay kiri untuk keterbacaan teks pembuka (0-25%) */}
        <div
          ref={introScrimRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-night/75 via-night/35 to-transparent"
        />

        {/* Overlay lembut untuk keterbacaan teks penutup di tengah (80-100%) */}
        <div
          ref={outroScrimRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-night/35 opacity-0"
        />

        {/* Fase 0-10% (memudar pada 10-25%): Judul kiri + pendukung + 2 tombol */}
        <div
          ref={introRef}
          className="absolute inset-0 z-10 flex items-center"
        >
          <div className="mx-auto w-full max-w-[var(--container-max)] px-[var(--space-edge)] pt-12">
            <div className="max-w-xl">
              <h1 className="font-display text-[length:var(--text-hero)] leading-[1.03] tracking-tight text-on-night">
                Pulang sejenak.
              </h1>
              <p className="mt-5 max-w-md text-base leading-relaxed text-on-night/85">
                Penginapan hangat dan tenang untuk beristirahat sejenak dari
                riuh hari.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <a
                  href="#kamar"
                  className="inline-flex min-h-[44px] items-center justify-center rounded-pill bg-on-night px-6 text-[15px] font-medium text-night transition-colors duration-200 hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
                >
                  Lihat kamar
                </a>
                <a
                  href={WHATSAPP_HREF}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-pill border border-on-night/60 px-6 text-[15px] font-medium text-on-night transition-colors duration-200 hover:border-on-night hover:bg-on-night/10 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
                >
                  Chat WhatsApp
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Fase 80-100%: Teks penutup hero di tengah */}
        <div
          ref={outroRef}
          className="pointer-events-none invisible absolute inset-0 z-10 flex items-center justify-center px-[var(--space-edge)] text-center opacity-0"
        >
          <p className="max-w-3xl font-display text-[clamp(32px,5.2vw,72px)] leading-[1.08] tracking-tight text-on-night [text-shadow:0_2px_20px_rgba(23,16,10,0.45)]">
            Kamar ini milik Anda selama menginap.
          </p>
        </div>

        {/* Petunjuk scroll halus di bawah layar (memudar saat mulai scroll) */}
        <div
          ref={cueRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-8 z-10 flex justify-center"
        >
          <div className="flex flex-col items-center gap-2 text-[length:var(--text-small)] text-on-night/75">
          </div>
        </div>
      </section>
    </div>
  );
}
