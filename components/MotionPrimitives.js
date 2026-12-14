"use client";

import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import {
  MOTION_DURATION,
  MOTION_EASE,
  MOTION_QUERY,
  MOTION_STAGGER,
  SCROLL_REVEAL_TRIGGER,
  watchDocumentHeightForScrollTrigger,
} from "@/lib/motion";

gsap.registerPlugin(ScrollTrigger, useGSAP);

/**
 * WordReveal: animasi masuk per kata secara bertahap dari bawah ke posisi normal.
 * Aksesibel untuk screen reader (teks penuh dibaca utuh lewat aria-label),
 * tanpa kliping descender dan tanpa pergeseran layout.
 */
export function WordReveal({
  as: Tag = "h2",
  lines,
  text,
  id,
  className = "",
  stagger = MOTION_STAGGER.words,
  duration = MOTION_DURATION.word,
}) {
  const rootRef = useRef(null);

  const normalizedLines = lines
    ? lines
    : [{ text: text || "", className: "" }];

  const fullLabel = normalizedLines
    .map((line) => line.text)
    .join(" ")
    .trim();

  useGSAP(
    () => {
      const el = rootRef.current;
      if (!el) return;

      const mm = gsap.matchMedia();

      mm.add(MOTION_QUERY.allowMotion, () => {
        const words = el.querySelectorAll("[data-word-reveal]");
        if (!words.length) return;

        gsap.fromTo(
          words,
          { yPercent: 105, opacity: 0 },
          {
            yPercent: 0,
            opacity: 1,
            duration,
            stagger,
            ease: MOTION_EASE.entrance,
            clearProps: "transform",
            scrollTrigger: {
              trigger: el,
              ...SCROLL_REVEAL_TRIGGER,
            },
          }
        );

        return watchDocumentHeightForScrollTrigger(ScrollTrigger);
      });

      return () => mm.revert();
    },
    { scope: rootRef }
  );

  return (
    <Tag ref={rootRef} id={id} aria-label={fullLabel} className={className}>
      {normalizedLines.map((line, lineIdx) => {
        const words = line.text.trim().split(/\s+/).filter(Boolean);
        return (
          <span
            key={lineIdx}
            aria-hidden="true"
            className={
              normalizedLines.length > 1
                ? `block ${line.className || ""}`
                : line.className || undefined
            }
          >
            {words.map((word, wordIdx) => (
              <span key={`${lineIdx}-${wordIdx}`}>
                <span className="-mb-[0.1em] inline-block overflow-hidden pb-[0.1em] align-bottom">
                  <span
                    data-word-reveal=""
                    className="inline-block will-change-transform"
                  >
                    {word}
                  </span>
                </span>
                {wordIdx < words.length - 1 ? " " : null}
              </span>
            ))}
          </span>
        );
      })}
    </Tag>
  );
}

/**
 * CountUpNumber: animasi peningkatan angka bertahap khusus nilai numerik bermakna
 * (kapasitas tamu, harga kamar) dengan pemisah ribuan lokal id-ID dan tabular-nums.
 * Pada SSR dan prefers-reduced-motion langsung menampilkan nilai akhir penuh.
 */
export function CountUpNumber({
  value,
  from = 0,
  prefix = "",
  suffix = "",
  locale = "id-ID",
  duration = MOTION_DURATION.countUp,
  className = "",
}) {
  const numRef = useRef(null);
  const formattedFinal = `${prefix}${Number(value).toLocaleString(locale)}${suffix}`;

  useGSAP(
    () => {
      const el = numRef.current;
      if (!el) return;

      const mm = gsap.matchMedia();

      mm.add(MOTION_QUERY.allowMotion, () => {
        const startVal = Number.isFinite(from) ? from : 0;
        const counter = { current: startVal };

        gsap.to(counter, {
          current: value,
          duration,
          ease: MOTION_EASE.countUp,
          scrollTrigger: {
            trigger: el,
            start: "top 92%",
            once: true,
            refreshPriority: -1,
            invalidateOnRefresh: true,
          },
          onStart: () => {
            el.textContent = `${prefix}${Math.round(startVal).toLocaleString(locale)}${suffix}`;
          },
          onUpdate: () => {
            el.textContent = `${prefix}${Math.round(counter.current).toLocaleString(locale)}${suffix}`;
          },
          onComplete: () => {
            el.textContent = formattedFinal;
          },
        });

        return watchDocumentHeightForScrollTrigger(ScrollTrigger);
      });

      return () => mm.revert();
    },
    { scope: numRef, dependencies: [value, from, prefix, suffix, locale, duration] }
  );

  return (
    <span ref={numRef} className={`tabular-nums ${className}`}>
      {formattedFinal}
    </span>
  );
}

/**
 * StaggerGroup: pembungkus reusable untuk animasi Stagger Entrance + Spring Motion lembut
 * pada anak-anak bertanda [data-stagger-item]. Berjalan sekali saat masuk viewport.
 */
export function StaggerGroup({
  children,
  className = "",
  stagger = MOTION_STAGGER.items,
  duration = MOTION_DURATION.entrance,
  yOffset = 22,
  spring = true,
  scaleFrom = 0.985,
}) {
  const groupRef = useRef(null);

  useGSAP(
    () => {
      const container = groupRef.current;
      if (!container) return;

      const mm = gsap.matchMedia();

      mm.add(MOTION_QUERY.allowMotion, () => {
        const items = container.querySelectorAll("[data-stagger-item]");
        if (!items.length) return;

        gsap.fromTo(
          items,
          { opacity: 0, y: yOffset, scale: scaleFrom },
          {
            opacity: 1,
            y: 0,
            scale: 1,
            duration,
            stagger,
            ease: spring ? MOTION_EASE.softSpring : MOTION_EASE.entrance,
            clearProps: "transform",
            scrollTrigger: {
              trigger: container,
              ...SCROLL_REVEAL_TRIGGER,
            },
          }
        );

        return watchDocumentHeightForScrollTrigger(ScrollTrigger);
      });

      return () => mm.revert();
    },
    { scope: groupRef }
  );

  return (
    <div ref={groupRef} className={className}>
      {children}
    </div>
  );
}
