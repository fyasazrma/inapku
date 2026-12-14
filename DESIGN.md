# DESIGN.md: Landing Page InapKu

Sumber kebenaran untuk tampilan. Nilai di sini diperkirakan dari rekaman layar, jadi boleh disesuaikan, tetapi ubah di file ini dulu baru di kode.

## 1. Konsep
- Bagian hero (referensi 1): gelap, hangat, sinematik. Pengunjung "masuk ke kamar" lewat scroll.
- Setelah hero (referensi 2, mulai bagian keduanya): terang, bersih, banyak ruang kosong, foto besar.
- Hero asli referensi 2 (gedung dengan tulisan raksasa) TIDAK dipakai.
- Tiru susunan dan gerak, bukan merek, logo, teks, atau foto milik referensi.

## 2. Warna
| Token | Nilai | Pakai |
| --- | --- | --- |
| --bg | #F6F6F4 | Latar halaman |
| --surface | #FFFFFF | Kartu, navbar |
| --ink | #141414 | Teks, tombol utama |
| --muted | #6B6B68 | Teks pendukung |
| --accent | #9A5B23 | Baris kedua judul sorotan, fokus, hover |
| --night | #17100A | Latar hero |
| --on-night | #FFF8EE | Teks di atas hero dan banner gelap |

Aksen cokelat hangat dipilih (referensi 2 memakai merah) agar menyambung dengan warna pintu di hero.

## 3. Huruf
- Judul hero dan teks penutup hero: "DM Serif Display", serif.
- Semua yang lain: "Manrope", sans-serif (400, 500, 700).
- Ukuran: hero clamp(44px, 7vw, 96px); judul bagian clamp(30px, 4vw, 52px); isi 16px; kecil 13px.
- Huruf kapital di awal kalimat saja. Jangan pakai label kapital semua di atas judul.

## 4. Bentuk, jarak, dan latar section
- Tombol: bentuk pil (radius 999px), tinggi minimal 44px.
- Foto dan kartu: radius 18px, tanpa bayangan tebal.
- Lebar konten maksimal 1280px; tepi clamp(20px, 5vw, 64px).
- Jarak antarbagian (padding vertikal per section):
  - Standar (`--space-section`): `clamp(56px, 7vw, 96px)` (mobile ~56px, tablet ~64px, desktop ~96px).
  - Rapat (`--space-section-tight`): `clamp(44px, 5.5vw, 76px)` untuk transisi yang lebih ringkas seperti Banner ajakan.
  - Ruang kosong dijaga seimbang agar tetap editorial tanpa jarak kosong berlebihan antarbagian.

### Penggunaan background per section
Kombinasi token warna dipakai bergantian agar halaman tidak monoton namun tetap menjaga kontras tinggi:

| Section | Latar section | Permukaan / elemen utama |
| --- | --- | --- |
| 6.1 Hero scroll-video | `--night` (`#17100A`) | Teks `--on-night` (`#FFF8EE`) |
| 6.2 Pilihan kamar | `--bg` (`#F6F6F4`) | Kartu `--surface` (`#FFFFFF`), teks `--ink` |
| 6.3 Sorotan | `--surface` (`#FFFFFF`) | Foto editorial, aksen `--accent` (`#9A5B23`) |
| 6.4 Banner ajakan | `--bg` (`#F6F6F4`) | Banner gelap `--night` (`#17100A`) + `--on-night` |
| 6.5 Fasilitas | `--surface` (`#FFFFFF`) | Kartu foto di atas `--bg`, kontrol `--ink` |
| 6.6 Gedung penginapan | `--bg` (`#F6F6F4`) | Foto & tombol `--ink`, aksen hover `--accent` |
| 6.7 Penutup dan footer | `--surface` (`#FFFFFF`) | Banner penutup gelap + teks `--ink` & `--accent` |

## 5. Navbar
Logo "InapKu" di kiri; tautan Kamar, Fasilitas, Lokasi, Kontak; tombol WhatsApp di kanan. Transparan dengan teks terang di atas hero, menjadi putih dengan teks gelap setelah hero selesai. Di HP, tautan masuk ke tombol menu.

## 6. Susunan halaman (urutan wajib)

### 6.1 Hero scroll-video
Tinggi area scroll 400vh, layar ditahan (pinned). Video HTML5 penuh layar (cover, tengah), digerakkan GSAP ScrollTrigger dengan scrub.

| Progres scroll | Gambar | Teks |
| --- | --- | --- |
| 0–10% | Pintu tertutup | Judul kiri "Pulang sejenak.", satu kalimat pendukung, tombol "Lihat kamar" dan "Chat WhatsApp" |
| 10–25% | Kamera mendekat | Teks dan tombol memudar |
| 25–60% | Pintu terbuka, kamera masuk | Tanpa teks |
| 60–80% | Berjalan menuju jendela | Tanpa teks |
| 80–100% | Berhenti di pemandangan | Teks tengah "Kamar ini milik Anda selama menginap." muncul |

Scroll turun = maju, scroll naik = mundur, berhenti = diam. Tidak ada autoplay.

**Transisi hero ke bagian terang:** Perpindahan dari Hero (`--night`) menuju Pilihan kamar (`--bg`) dilakukan secara bersih dan langsung tanpa blok gradien perantara agar transisi terasa tegas, rapi, dan natural, sementara Navbar langsung beralih ke permukaan putih berteks gelap begitu Hero berakhir.

### 6.2 Pilihan kamar
Judul kiri "Pilihan kamar". Grid 3 kolom (HP: 1 kolom). Tiap kartu: foto 4:3, nama, kapasitas, harga per malam, tombol tanya.

| Tipe | Kapasitas | Harga per malam |
| --- | --- | --- |
| Standard | 2 tamu | Rp250.000 |
| Deluxe | 2 tamu | Rp400.000 |
| Family | 4 tamu | Rp600.000 |

### 6.3 Sorotan
Tinggi minimal 100vh. Teks di tengah: "Tidur nyenyak," (ink) lalu "dekat pemandangan" (accent), satu kalimat, harga mulai, tombol. Enam foto di kiri dan kanan (3 + 3) bergerak vertikal dengan kecepatan berbeda (parallax 40–120px). Di HP: teks di atas, foto grid 2 kolom tanpa parallax.

### 6.4 Banner ajakan
Foto lebar gelap (suasana malam), radius 18px, tinggi 70vh. Teks besar di kiri, tombol pil putih dan tombol garis. Overlay gelap agar teks terbaca.

### 6.5 Fasilitas
Judul kiri, tombol panah di kanan. Deretan kartu foto yang digeser ke samping (CSS scroll-snap), 4 kartu terlihat di desktop, 1,2 di HP. Isi: [ISI fasilitas yang benar-benar ada].

### 6.6 Gedung penginapan
Kiri: judul "Mampir dan lihat sendiri", teks singkat, dua foto kecil, tombol, nomor telepon. Kanan: foto gedung PNG tanpa latar yang naik dan sedikit membesar (0.9 ke 1) mengikuti scroll.

### 6.7 Penutup dan footer
Banner foto dengan kartu ajakan di kiri, lalu teks besar dua baris "Kami tunggu / kedatangan Anda" (baris kedua accent). Footer: alamat, jam check-in 14.00 dan check-out 12.00, WhatsApp, tautan kecil "Login petugas".

## 7. Sistem animasi global
Seluruh animasi memakai GSAP, ScrollTrigger, dan `@gsap/react` (`useGSAP`) dengan token terpusat di `lib/motion.js` dan primitif reusable di `components/MotionPrimitives.js`. Animasi diterapkan secara selektif agar halaman terasa hidup, editorial, dan tetap ringan.

| Jenis gerak | Durasi | Stagger / Interval | Easing | Ruang lingkup |
| --- | --- | --- | --- | --- |
| **Stagger Entrance** | `850ms` (`700–1000ms`) | `60–90ms` (`>= 40ms`) | `back.out(1.15)` / `power3.out` | Kartu, gambar, tombol, blok konten saat masuk viewport (`once: true`) |
| **Word Stagger** | `750ms` (`700–1000ms`) | `55ms` per kata (`>= 40ms`) | `power3.out` | Judul section & pernyataan penutup; tiap kata naik halus + opacity tanpa geser layout |
| **Number Count-Up** | `1100ms` | — | `power2.out` | Khusus angka bermakna numerik (kapasitas tamu, harga kamar, harga mulai) dengan `tabular-nums` & format ribuan `id-ID`; dilarang untuk nomor telepon, kode, identitas, atau jam |
| **Spring Motion** | `850–900ms` | `60–90ms` | `back.out(1.15)` | Overshoot minimal & natural pada entrance kartu/elemen terpilih; tidak memantul berlebihan |
| **Floating Motion** | `4,6–6,8 dtk` (yoyo) | Variasi fase per foto | `sine.inOut` | Khusus 6 foto Sorotan di desktop (`>= 1024px`), radius kecil `6–14px` (X & Y), terpisah di wrapper dalam agar tidak bentrok dengan scroll parallax wrapper luar |
| **Scroll Parallax & Scale** | Mengikuti scroll (`scrub: 0.6`) | — | `none` | Hero (`0–5 dtk`), Sorotan (`50–120px` desktop), Gedung (`scale 0.9 → 1` + naik) |
| **Hover interaktif** | `200–300ms` | — | `ease-out` | Kartu kamar, tombol pil, tautan navigasi |

### Aturan aksesibilitas & `prefers-reduced-motion`
- Semua animasi entrance berjalan **sekali** saat elemen memasuki viewport (`once: true`) agar tidak berulang terus-menerus saat pengguna menggulir naik-turun sedikit.
- Ketika `prefers-reduced-motion: reduce` aktif:
  - Hero menampilkan gambar diam (`hero-poster.jpg`) beserta judul dan tombol statis.
  - Seluruh parallax, floating, stagger entrance, word stagger, dan count-up dinonaktifkan otomatis lewat `gsap.matchMedia()`.
  - Seluruh teks, angka, dan konten langsung tampil penuh (`opacity: 1`) tanpa menunggu animasi dan tanpa ada elemen yang tersembunyi.
- Pada mobile & tablet (`< 1024px`), parallax dan floating Sorotan dinonaktifkan demi kelancaran performa dan keterbacaan.

## 8. Aset yang disiapkan
- [ ] Video hero 16:9, 5–8 detik, tanpa potongan, tanpa teks; pintu di tengah agar aman dipotong di HP
- [ ] Foto kamar: 3 (kartu) dan 6 (sorotan)
- [ ] Foto banner malam dan foto penutup
- [ ] Foto fasilitas (4–6)
- [ ] Foto gedung PNG tanpa latar
- [ ] Alamat dan nomor WhatsApp

Aset yang belum ada diganti kotak abu-abu berlabel nama file.
