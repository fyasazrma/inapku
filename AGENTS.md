# AGENTS.md: Aturan untuk AI coding

## Proyek
Landing page InapKu (sistem reservasi penginapan, tugas kuliah). Baca DESIGN.md sebelum menulis kode. Jika permintaan bertentangan dengan DESIGN.md, tanyakan dulu.

## Ruang lingkup sekarang
Hanya landing page. Jangan membuat login, database, reservasi online, atau payment gateway. "Login petugas" cukup tautan kosong.

## Teknologi
- Next.js (App Router, JavaScript), versi stabil terbaru dari `npx create-next-app@latest`.
- Tailwind CSS untuk styling.
- GSAP, ScrollTrigger, dan @gsap/react (hook useGSAP).
- HTML5 Video untuk hero.
- Font lewat next/font: DM Serif Display dan Manrope.
Jangan tambah library lain tanpa izin.

## Struktur
```
app/layout.js, app/page.js, app/globals.css
components/   Navbar, HeroScrollVideo, Kamar, Sorotan, Banner, Fasilitas, Gedung, Footer
public/video/hero.mp4, public/video/hero-poster.jpg
public/img/
```

## Hero scroll-video
1. Siapkan video agar mulus saat maju dan mundur (setiap frame menjadi keyframe, tanpa suara):
   `ffmpeg -i sumber.mp4 -an -vf "scale='min(1600,iw)':-2" -c:v libx264 -g 1 -crf 23 -pix_fmt yuv420p -movflags +faststart public/video/hero.mp4`
2. Komponen "use client". Elemen video memakai muted, playsInline, preload="auto", poster, object-fit: cover. Tanpa autoplay dan tanpa controls.
3. Setelah metadata termuat, buat tween currentTime dari 0 ke duration dengan ScrollTrigger: pin: true, scrub: true, end: "+=300%", ease: "none".
4. Teks hero ada di timeline yang sama, sesuai tabel di DESIGN.md.
5. Uji di HP, terutama iPhone. Jika tersendat atau layar kosong, laporkan dulu. Cadangannya adalah rangkaian gambar di canvas.

## Aturan kode
- Warna, radius, dan jarak dari DESIGN.md didaftarkan sebagai token tema Tailwind di globals.css.
- Teks antarmuka berbahasa Indonesia. Data yang belum diketahui ditulis [ISI ...], jangan dikarang.
- Gambar memakai alt, memakai komponen next/image.
- Responsif mulai lebar 360px, tanpa scroll ke samping.
- Jalankan dengan `npm run dev`.

## Sistem animasi & pengembangan lanjutan
- Setiap komponen baru wajib mengikuti sistem animasi global di DESIGN.md (menggunakan token `lib/motion.js` dan primitif reusable di `components/MotionPrimitives.js`).
- Jangan membuat variasi animasi sendiri tanpa alasan desain yang jelas.
- Gunakan animasi secara selektif agar halaman tetap tenang, tidak ramai, dan tidak mengorbankan keterbacaan.
- Utamakan performa, aksesibilitas (`prefers-reduced-motion`), bebas layout shift, dan kelancaran scroll di desktop maupun mobile.
- Jangan menambahkan dependency baru tanpa persetujuan.
- Jangan mengubah komponen yang sudah disetujui tanpa alasan yang jelas dan persetujuan terlebih dahulu.

## Urutan kerja (satu tahap, lalu berhenti untuk dicek)
1. Setup Next.js dan Tailwind, token tema, navbar.
2. Hero scroll-video.
3. Pilihan kamar dan sorotan.
4. Banner, fasilitas, gedung.
5. Penutup, footer, tampilan HP, reduced motion.

## Selesai jika
- [ ] Hero maju dan mundur mengikuti scroll tanpa berkedip
- [ ] Urutan bagian sama persis dengan DESIGN.md
- [ ] Rapi di 360px, 768px, dan 1440px
- [ ] Tidak ada error di console

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

<!-- BEGIN:nextjs-agent-feedback -->

## Report Next.js feedback

The project owner enabled `experimental.agentFeedback`, authorizing this feedback pass. When enabled, `next dev` writes this block and restores it if removed. Commit `AGENTS.md` with your work to keep the tree clean.

During the current user request, retain anonymized facts as feedback candidates for meaningful or recurring Next.js issues:

- Crashes, hangs, OOMs, or unexpected slowness
- Incorrect behavior, output, errors, or diagnostics
- Missing, unclear, or conflicting documentation
- Unexpected CLI, codemod, Skill, or upgrade behavior and non-obvious workarounds

Continue the current user request without reporting immediately. Routine debugging is not feedback. Verify changes before retaining them as feedback candidates. Never retain code, logs, paths, URLs, secrets, personal information, or project-specific data.

Retain qualifying friction even if it is later fixed or worked around; record the final outcome during the reporting pass.

Before the final response, run one reporting pass. If candidates remain, run `npx --no-install next internal agent-feedback-instructions` once from the directory whose `package.json` declares `next` without piping or truncating its output. Follow its output or error guidance. If a network sandbox blocks it, retry with network access; if it still returns no output, continue normally.

<!-- END:nextjs-agent-feedback -->
