// Sistem token animasi global InapKu sesuai DESIGN.md bagian 7.
// Semua komponen wajib menggunakan konstanta ini agar gerak terasa seragam,
// lembut, natural, dan menghormati prefers-reduced-motion.

export const MOTION_DURATION = {
  entrance: 0.85, // 850ms (rentang 700-1000ms)
  word: 0.75, // 750ms per kata
  countUp: 1.1, // 1100ms untuk angka bermakna numerik
  spring: 0.88, // 880ms untuk spring lembut
  hover: 0.25, // 250ms transisi hover halus
};

export const MOTION_STAGGER = {
  cards: 0.09, // 90ms antar kartu (>= 40ms)
  items: 0.065, // 65ms antar elemen konten (>= 40ms)
  words: 0.055, // 55ms antar kata (>= 40ms)
};

export const MOTION_EASE = {
  entrance: "power3.out",
  softSpring: "back.out(1.15)", // spring lembut dengan overshoot sangat minimal
  countUp: "power2.out",
  float: "sine.inOut",
};

export const MOTION_QUERY = {
  allowMotion: "(prefers-reduced-motion: no-preference)",
  desktopMotion:
    "(min-width: 1024px) and (prefers-reduced-motion: no-preference)",
};

export const SCROLL_REVEAL_TRIGGER = {
  start: "top 88%",
  once: true,
  refreshPriority: -1,
  invalidateOnRefresh: true,
};

// Variasi preset floating halus untuk 6 foto Sorotan di desktop (radius kecil 6-14px).
// Dipasang pada wrapper dalam agar tidak bentrok dengan scroll parallax di wrapper luar.
export const SOROTAN_FLOAT_PRESETS = [
  { x: 9, y: -11, duration: 5.4, delay: 0 },
  { x: -11, y: 8, duration: 6.2, delay: 0.6 },
  { x: 8, y: 12, duration: 5.8, delay: 1.1 },
  { x: -10, y: -9, duration: 6.5, delay: 0.3 },
  { x: 12, y: 7, duration: 5.1, delay: 0.9 },
  { x: -8, y: -12, duration: 6.0, delay: 1.4 },
];

// Menjaga koordinat ScrollTrigger di seluruh section bawah tetap akurat setelah
// Hero memasang pin spacer 400vh secara asinkron.
export function watchDocumentHeightForScrollTrigger(ScrollTrigger) {
  if (typeof window === "undefined" || typeof ResizeObserver === "undefined") {
    return () => {};
  }

  let lastHeight = document.documentElement.scrollHeight;
  let rafId = 0;

  const observer = new ResizeObserver(() => {
    const nextHeight = document.documentElement.scrollHeight;
    if (Math.abs(nextHeight - lastHeight) > 40) {
      lastHeight = nextHeight;
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => ScrollTrigger.refresh());
    }
  });

  observer.observe(document.body);

  return () => {
    cancelAnimationFrame(rafId);
    observer.disconnect();
  };
}
