# INAPKU — DASHBOARD DESIGN SPECIFICATION
## Pedoman Visual dan Kebutuhan Antarmuka Dashboard Customer, Receptionist, dan Admin

**Nama Produk:** InapKu
**Jenis Dokumen:** Dashboard Design Specification
**Versi:** 1.6 — Koreksi Final Pra-Phase 2 (Aturan Refund `CONFIRMED`, Finalisasi Skema MVP, & Cloudflare R2)
**Status Dokumen:** Campuran — keputusan inti sistem, pemetaan referensi, keputusan desain D2/D3/D7/D8/D9, aturan bisnis single-room (`BR-09`), multi-channel (`BR-17`), DP 30%/6 jam/verifikasi manual/pelunasan 70%/`WALK_IN` 2 transaksi/snapshot harga & harga *nett* MVP/DP hangus `no_show`/aturan pembatalan & refund lengkap (Customer ≥ 24 jam = 100%, < 24 jam = 0%, pembatalan properti = 100%, transaksi `REFUND` tersendiri, Receptionist mengajukan → Admin menyetujui/menolak, dicatat di `audit_logs`), serta keputusan skema MVP (`expired`, `cleaning`, `notifications`, `property_settings`, verifikasi email ditunda, Cloudflare R2) berstatus **`CONFIRMED`**; rekomendasi operasional (`14.00`/`12.00`/`Asia/Jakarta`/`23.00`, SLA pemeriksaan bukti 2 jam, *grace window* 2 jam) & usulan desain lainnya tetap **`PROPOSED`**; keputusan terbuka (SLA pemrosesan refund, data resmi, dll.) tetap **`TBD`**
**Bahasa:** Indonesia
**Lokasi:** `docs/DASHBOARD_DESIGN_SPECIFICATION.md`
**Dokumen Acuan:** `AGENTS.md`, `DESIGN.md`, `docs/INAPKU_SYSTEM_SPECIFICATION.md` (v1.6), `docs/BUSINESS_RULES_DECISION_REGISTER.md` (v1.7 — sumber kebenaran aturan bisnis), `docs/phase1_requirement_analysis.md` *(dokumen historis)*

---

## Riwayat Dokumen

| Versi | Tanggal | Perubahan |
|---|---|---|
| 1.0 | 15 Desember 2026 | Analisis Referensi 1 (Customer) dan Referensi 2 terbaru (Receptionist & Admin), penyusunan design system dashboard, spesifikasi halaman, route, matriks kewenangan, UI states, dan aksesibilitas |
| 1.1 | 15 Desember 2026 | Penetapan keputusan desain `CONFIRMED` (D2 semantic colors, D3 dark mode & light mode, D7 SVG ikon internal, D8 grafik SVG/CSS, D9 native HTML date input) serta perbaikan pembedaan status `CONFIRMED`, `PROPOSED`, `TBD`, dan `OUT OF SCOPE` |
| 1.2 | 15 Desember 2026 | Sinkronisasi penuh dengan `BUSINESS_RULES_DECISION_REGISTER.md` v1.3 & `INAPKU_SYSTEM_SPECIFICATION.md` v1.2: alur DP 30% (tenggat 6 jam, unggah bukti non-tunai, verifikasi manual Receptionist, *verification hold*), pelunasan 70% saat check-in, pengajuan pembatalan Customer sebelum menginap meski DP sudah dibayar, pembatalan administratif, transaksi `REFUND` tersendiri, `no_show` (DP 30% hangus `CONFIRMED`, batas `23.00` `PROPOSED`, perpanjangan ber-audit), serta penyeragaman 4 kelompok status UI |
| 1.3 | 15 Desember 2026 | Finalisasi **`BR-09` (Single-Room Reservation `CONFIRMED`)**: form Customer hanya memilih 1 tipe kamar (1 kamar per reservasi, tanpa input jumlah kamar, dengan keterangan pemesanan beberapa kamar melalui reservasi terpisah); Receptionist menetapkan maksimal 1 unit per reservasi; Admin memantau & melaporkan 1 reservasi = 1 unit |
| 1.4 | 15 Desember 2026 | Finalisasi **`BR-17` (Multi-Channel Reservation `CONFIRMED`)**: penambahan fitur pembuatan reservasi `WALK_IN` & `WHATSAPP` di Receptionist (sumber reservasi permanen, identitas tamu wajib, pengaitan akun Customer opsional, tetap single-room & aturan DP 30% seragam); penambahan kolom & filter `booking_source` (`ONLINE`/`WALK_IN`/`WHATSAPP`) pada Receptionist & Admin; Customer tetap khusus `ONLINE` |
| 1.5 | 15 Desember 2026 | Finalisasi pra-Phase 2: alur refund 2-tahap (**Receptionist mengajukan** `pending_approval` → **Admin menyetujui/menolak** — `CONFIRMED`), aturan `WALK_IN` (DP 30% & pelunasan 70% sekaligus saat kedatangan sebagai **2 transaksi terpisah** — `CONFIRMED`), rekomendasi `PROPOSED` (jam `14.00`/`12.00` `Asia/Jakarta`, cutoff `23.00`, SLA 2 jam, *grace window* 2 jam), serta perbaikan temuan audit `INC-01`, `INC-04`, dan `INC-08` |
| 1.6 | 15 Desember 2026 | Koreksi final pra-Phase 2 (sinkron `BUSINESS_RULES_DECISION_REGISTER.md` v1.7 & `INAPKU_SYSTEM_SPECIFICATION.md` v1.6): aturan refund lengkap **`CONFIRMED`** (Customer batal ≥ 24 jam = refund 100%, < 24 jam = 0%, pembatalan properti = refund 100%, `no_show` DP hangus, transaksi `REFUND` tersendiri Receptionist → Admin, tercatat di `audit_logs`; SLA pemrosesan refund tetap `TBD`); keputusan skema MVP **`CONFIRMED`** (`expired`, `cleaning`, `notifications`, `property_settings`, harga *nett*, verifikasi email ditunda, Cloudflare R2 — kredensial & integrasi upload belum dilakukan); mempertahankan `PROPOSED` untuk `14.00`/`12.00`/`Asia/Jakarta`/`23.00`, SLA pemeriksaan bukti 2 jam, & *grace window* 2 jam |

## Penanda Status

| Penanda | Arti dalam dokumen ini |
|---|---|
| `CONFIRMED` | Keputusan yang sudah disetujui pengguna atau sudah ditetapkan sebagai `CONFIRMED` di `INAPKU_SYSTEM_SPECIFICATION.md` v1.1, `DESIGN.md`, atau `AGENTS.md` |
| `PROPOSED` | Usulan desain/antarmuka yang sudah ditulis namun **belum disetujui final** |
| `TBD` | Keputusan yang masih memerlukan informasi atau persetujuan pemilik produk; tidak boleh diasumsikan |
| `OUT OF SCOPE` | Fitur yang tidak termasuk ruang lingkup saat ini |

> **Aturan utama:** Dokumen ini membedakan secara eksplisit bagian berstatus `CONFIRMED`, `PROPOSED`, `TBD`, dan `OUT OF SCOPE` pada setiap komponen dan keputusan. Tidak seluruh isi dokumen berstatus `PROPOSED`, dan dokumen ini **tidak** mengubah status keputusan bisnis `TBD`/`PROPOSED` yang ada di `INAPKU_SYSTEM_SPECIFICATION.md`.

---

# DAFTAR ISI

1. Document Overview
2. Project Context
3. Design Objectives
4. Reference Image Analysis
5. Global Dashboard Design System
6. Responsive Layout Specification
7. Customer Dashboard Specification
8. Receptionist Dashboard Specification
9. Admin Dashboard Specification
10. Navigation and Route Structure
11. Role and Permission Matrix
12. UI Components Specification
13. Interaction and UI States
14. Accessibility and Usability
15. Design Acceptance Criteria
16. Open Questions and TBD
17. Implementation Notes

---

# 1. DOCUMENT OVERVIEW

## 1.1 Tujuan Dokumen
Dokumen ini menjadi pedoman visual dan kebutuhan antarmuka untuk implementasi **tiga dashboard InapKu** (Customer, Receptionist, Admin) pada **Phase 5 — Dashboard**, serta halaman pendukung autentikasi yang dibutuhkan untuk mencapainya. Dokumen disusun agar implementasi berikutnya tidak perlu menebak struktur halaman, navigasi, komponen, data, maupun interaksi.

## 1.2 Ruang Lingkup Dokumen
| Termasuk | Tidak termasuk |
|---|---|
| Analisis dua gambar referensi dashboard | Implementasi kode React/halaman/route aktual |
| Design system dashboard (turunan `DESIGN.md`) | Perubahan landing page, Navbar, Hero, animasi landing |
| Spesifikasi halaman per role & UI states | API, database, Prisma schema, migration |
| Rancangan route Next.js App Router | Instalasi dependency (ikon, chart, date picker) |
| Matriks kewenangan antarmuka per role | Penetapan keputusan bisnis `PROPOSED`/`TBD` |

## 1.3 Pemetaan Referensi (`CONFIRMED` oleh pengguna)
| Referensi | Dipakai untuk | Tidak dipakai untuk |
|---|---|---|
| **Referensi 1** — tampilan detail penginapan & panel booking (beige/khaki hangat, rail ikon vertikal) | **Customer Dashboard** | Receptionist, Admin |
| **Referensi 2 (TERBARU)** — dashboard hotel putih dengan aksen oranye, navigasi pil horizontal, kartu statistik, grafik, kalender, gauge | **Receptionist Dashboard** dan **Admin Dashboard** | Customer |
| Referensi 2 versi lama | **Tidak digunakan sama sekali** | — |

---

# 2. PROJECT CONTEXT

## 2.1 Kondisi Project (`CONFIRMED`)
- Landing page InapKu (Tahap 1–5 + revisi desain) **selesai, disetujui, dan dilindungi**; dilarang dibangun ulang.
- Stack: Next.js 16 App Router, JavaScript, Tailwind CSS v4, GSAP + ScrollTrigger + `@gsap/react`, font self-host `Manrope` & `DM Serif Display`.
- Sistem reservasi: Next.js Route Handlers (`app/api/*`), PostgreSQL, Prisma, Prisma Postgres (hosting DB awal), Vercel Hobby (hosting awal personal/nonkomersial), database-backed session + HTTP-only cookie + `bcrypt`, **Cloudflare R2** untuk object storage (`CONFIRMED` — konfigurasi kredensial & integrasi upload belum dilakukan).
- Dependency aktif saat ini hanya `next`, `react`, `react-dom`, `gsap`, `@gsap/react` (+ dev tooling). **Belum ada library ikon, chart, maupun date picker.**

## 2.2 Alur Reservasi & Pembayaran Inti (`CONFIRMED`)
```mermaid
flowchart LR
    A["Customer pilih tipe kamar + tanggal"] --> B["Status: pending\nDP 30% | Tenggat 6 jam"]
    B -->|Lewat 6 jam & unpaid| EX["expired (CONFIRMED)\nKuota dilepas"]
    B -->|Unggah bukti DP non-tunai| HV["awaiting_verification\n(Verification Hold)"]
    HV --> D["Receptionist verifikasi DP manual"]
    D -->|Bukti tidak valid| RJ["payments: rejected + alasan\nBoleh unggah ulang"]
    D -->|DP valid + tetapkan unit| E["confirmed + dp_paid\n(concurrency-safe)"]
    E -->|Customer batal >=24j / Properti batal| CN["cancelled\nUnit dilepas | Refund 100%\n(Receptionist -> Admin + audit_logs)"]
    E -->|Customer batal <24j| CN0["cancelled\nUnit dilepas | Refund 0%"]
    E -->|Lewat batas kedatangan| NS["no_show (usulan 23.00 PROPOSED)\nUnit dilepas | DP 30% HANGUS"]
    E -->|Customer datang| CI["checked_in + pelunasan 70% -> paid"]
```

Aturan bisnis inti berikut berstatus **`CONFIRMED`** (dari `BUSINESS_RULES_DECISION_REGISTER.md` v1.7 & `INAPKU_SYSTEM_SPECIFICATION.md` v1.6) dan wajib tercermin di seluruh antarmuka dashboard:
1. **Single-Room Reservation (`BR-09`, `CONFIRMED`):** Satu reservasi hanya berlaku untuk **satu unit kamar**; Customer hanya memilih **satu tipe kamar** per reservasi (tanpa input jumlah kamar dan tanpa memilih nomor kamar). Untuk memesan beberapa kamar, Customer membuat reservasi terpisah independen (group booking atomik `OUT OF SCOPE` MVP).
2. **Multi-Channel Reservation (`BR-17`, `CONFIRMED`):** Tiga sumber reservasi resmi (`booking_source`: `ONLINE`, `WALK_IN`, `WHATSAPP`, permanen) pada satu sistem & satu tabel `reservations`: Customer hanya membuat `ONLINE` (`user_id NOT NULL`); Receptionist dapat membuat `WALK_IN` & `WHATSAPP` (`user_id` nullable, identitas tamu wajib tersimpan, `created_by = receptionist.id`). Ketiganya mengikuti model single-room & aturan pembayaran MVP yang sama.
2. Permintaan reservasi baru disimpan dengan status awal **`pending`** dan `room_unit_id = NULL` (`CONFIRMED`).
3. **DP sebesar 30% dari total harga reservasi** dengan **tenggat pembayaran DP 6 jam sejak reservasi dibuat** (`CONFIRMED`).
4. **Verifikasi pembayaran DP dilakukan secara manual oleh Receptionist**; bukti yang diunggah Customer **belum** berarti pembayaran terverifikasi (`CONFIRMED`).
5. Setelah DP diverifikasi, reservasi menjadi **`confirmed`** dan **Receptionist menetapkan maksimal satu unit kamar** (`room_unit_id`) secara *concurrency-safe* dengan interval overlap `[check_in_date, check_out_date)` untuk mencegah *double booking* (`CONFIRMED`).
6. Jika Customer datang, **DP 30% diperhitungkan dan sisa 70% dibayar saat check-in** (`CONFIRMED`).
7. Jika Customer tidak datang hingga batas kedatangan yang berlaku (**`no_show`**), **DP 30% hangus dan tidak dikembalikan** (`CONFIRMED`).
8. **Aturan Pembatalan & Refund (`CONFIRMED` v1.6):** Pembatalan oleh Customer **minimal 24 jam sebelum check-in** berhak **refund 100%** dari pembayaran diterima; pembatalan Customer **kurang dari 24 jam sebelum check-in** **tidak ada refund (0%)**; pembatalan oleh **properti** berhak **refund 100%**; `no_show` tetap berbeda (DP 30% hangus); refund dicatat sebagai transaksi `REFUND` tersendiri (**Receptionist mengajukan → Admin menyetujui/menolak**) dan seluruh proses dicatat di **`audit_logs`** *(SLA pemrosesan refund tetap `TBD`)*.

## 2.3 Role
| Role | Area antarmuka | Referensi visual |
|---|---|---|
| `visitor` | Landing page publik (sudah selesai), Login, Registrasi | `DESIGN.md` |
| `customer` | Customer Dashboard | Referensi 1 |
| `receptionist` | Receptionist Dashboard (operasional) | Referensi 2 terbaru |
| `admin` | Admin Dashboard (pengawasan & administrasi) | Referensi 2 terbaru |

---

# 3. DESIGN OBJECTIVES

| Tujuan | Penjelasan | Status |
|---|---|---|
| Konsisten dengan identitas InapKu | Token warna, Manrope, radius 18px, tombol pil dari `DESIGN.md` | `CONFIRMED` (sumber token) |
| Premium, hangat, hospitality-oriented | Latar ivory/off-white, aksen cokelat hangat, foto kamar sebagai elemen pendukung | `PROPOSED` |
| Tenang & profesional | Minim dekorasi, border tipis, bayangan sangat halus, animasi selektif | `PROPOSED` |
| Fokus tugas per role | Customer = status reservasinya; Receptionist = antrean operasional hari ini; Admin = pengawasan & data master | `PROPOSED` |
| Status selalu jelas | Badge berteks + warna; tidak bergantung warna saja (Spec §13.5) | `CONFIRMED` |
| Jujur terhadap data | Tidak ada angka/statistik dummy yang tampil seolah data nyata (Spec §13.1) | `CONFIRMED` |
| Responsif | Desktop `1440px`, tablet `768px`, mobile `360px` tanpa horizontal overflow halaman | `CONFIRMED` |
| Aksesibel | Kontras, fokus, keyboard, label, touch target ≥ 44px | `CONFIRMED` (prinsip) |

---

# 4. REFERENCE IMAGE ANALYSIS

## 4.1 Referensi 1 — Customer Dashboard

### 4.1.1 Observasi Visual
| Elemen | Observasi pada referensi |
|---|---|
| Kerangka | Kanvas putih dengan sudut membulat besar di atas latar beige lembut; terasa seperti "aplikasi di dalam kartu" |
| Header atas | Logo di kiri, tautan teks tengah (Home, Support, Rent, Contact), kolom pencarian pil abu-abu muda dengan tombol ikon bulat beraksen hangat, tombol menu bulat di kanan |
| Navigasi samping | Rail ikon vertikal tipis (bookmark, check, settings, search, mail, calendar, flight) berwarna abu-abu outline; ikon logout di bawah berwarna merah |
| Konten utama | Galeri foto: 1 foto besar + 3 foto (1 lebar, 2 kecil) dengan radius ±16px; judul tebal besar; alamat kecil abu-abu; chip tag abu-abu muda |
| Fitur | Baris ikon garis + label (Wifi, King Bed, Bathup, Breakfast, luas) |
| Tabs | Tab teks dengan tab aktif bergaris bawah warna aksen |
| Panel kanan | Kartu booking ber-border tipis: harga/malam besar, pil diskon beraksen, baris Check In/Check Out/Tamu dengan chevron, rincian biaya di kotak beige, total tebal, metode bayar, form kartu (input garis bawah), input promo pil, tombol "Pay Now" pil beraksen khaki-cokelat dengan ikon panah |
| Warna | Putih, abu-abu sangat muda, beige/khaki hangat (±`#A8905E`) sebagai aksen, teks hitam pekat, merah untuk logout |
| Tipografi | Sans-serif geometris; judul tebal besar, label kecil abu-abu, angka harga besar |
| Spacing | Lega, grid 2 kolom (konten ±65% / panel ±35%), jarak antarblok ±24–32px |

### 4.1.2 Adaptasi untuk InapKu
| Elemen referensi | Adaptasi InapKu Customer | Status |
|---|---|---|
| Rail ikon vertikal | Rail navigasi kiri desktop berisi ikon SVG internal (`CONFIRMED` D7) + tooltip/label untuk menu Customer; logout di bawah memakai `--danger` (`CONFIRMED` D2) | `PROPOSED` (layout) |
| Header + search pil | Header ringkas: logo "InapKu", sapaan/judul halaman, pencarian kode reservasi milik sendiri, ikon notifikasi, avatar | `PROPOSED` |
| Galeri foto | Dipakai pada **Buat Reservasi** (kartu tipe kamar) dan **Detail Reservasi** (foto tipe kamar), bukan di overview | `PROPOSED` |
| Chip tag & baris fitur | Chip kapasitas & fasilitas tipe kamar (data dari master `facilities`, bukan dikarang) | `CONFIRMED` (sumber data) / `PROPOSED` (tampilan) |
| Tabs bergaris bawah | Tabs Reservasi (Aktif / Menunggu / Riwayat) dan tab Detail (Ringkasan / Pembayaran / Riwayat Status) | `PROPOSED` |
| Panel booking kanan | **Ringkasan Reservasi** sticky: tanggal check-in/out memakai native `<input type="date">` (`CONFIRMED` D9), jumlah malam, tamu, harga/malam (snapshot), total biaya, **DP 30% (tenggat 6 jam)**, dan **sisa 70% saat check-in** — tanpa pemilihan nomor kamar (`CONFIRMED`) | `CONFIRMED` (aturan) / `PROPOSED` (layout) |
| Kotak beige rincian biaya | Kotak rincian memakai `--bg` / tint aksen | `PROPOSED` |
| Tombol "Pay Now" | Diganti tombol **"Kirim Permintaan Reservasi"** (pil `--ink` atau `--accent`); menghasilkan status awal `pending` | `CONFIRMED` (alur) / `PROPOSED` (gaya) |
| Form kartu kredit, logo VISA/Stripe/GPay, promo code, diskon, extra service | **Tidak diadopsi.** Payment gateway otomatis `OUT OF SCOPE`; diskon/biaya tambahan/layanan ekstra `TBD` | `OUT OF SCOPE` / `TBD` |
| Peta lokasi | Tidak dipakai di dashboard (alamat properti masih `[ISI ...]`) | `PROPOSED` |

## 4.2 Referensi 2 (TERBARU) — Receptionist & Admin Dashboard

### 4.2.1 Observasi Visual
| Elemen | Observasi pada referensi |
|---|---|
| Kerangka | Latar abu-abu sangat muda (±`#F5F5F5`), kartu putih radius besar (±20px), jarak antarkartu ±12–16px, hampir tanpa bayangan |
| Top navigation | Logo bulat oranye; grup tautan horizontal di dalam kapsul putih; item aktif berbentuk pil terisi oranye dengan teks putih; ikon kecil di kiri tiap label; item "Others" dengan dropdown |
| Aksi kanan | Tombol ikon bulat ber-border (search, notifikasi bertitik merah, mail, chat) + kapsul avatar dengan nama dan chevron dropdown |
| Kartu statistik | 4 kartu: ikon di lingkaran abu-abu muda, angka besar bobot ringan (±40px), label kecil di bawah |
| Reservation Stats | Grafik batang bertumpuk mingguan berujung membulat; dua tingkat warna peach/oranye; sisa kapasitas diarsir garis diagonal; legend lingkaran + angka; dropdown periode "Weekly" |
| Kartu laporan | Judul + subjudul, tombol panah bulat hitam di kanan atas; di dalamnya grid 2×2 kartu statistik mini ber-border |
| Kalender | Kalender bulanan, navigasi bulan berbentuk pil, tanggal terpilih pil oranye, titik indikator kecil di bawah tanggal ber-event |
| Daftar terbaru | Thumbnail foto kamar radius kecil, nama kamar + kode, avatar + nama tamu + waktu relatif, badge angka bulat di kanan; scroll vertikal internal |
| Gauge | Setengah lingkaran tersegmentasi (gradasi peach → oranye) dengan angka di tengah: "Available Room Today", "Sold Out Room Today" |
| Warna | Putih, abu-abu muda, oranye (±`#F58A4B`) dan peach (±`#FFD9C2`), hitam untuk CTA sekunder |
| Tipografi | Sans-serif geometris ringan; angka besar weight light/regular |

### 4.2.2 Adaptasi untuk InapKu
| Elemen referensi | Adaptasi InapKu Staff (Receptionist & Admin) | Status |
|---|---|---|
| Oranye cerah | Diganti **aksen cokelat hangat `--accent` `#9A5B23`** (`CONFIRMED` dari `DESIGN.md`) + tint/peach turunan dari aksen (lihat §5.1). Tidak menambah oranye baru | `CONFIRMED` (warna inti) / `PROPOSED` (tint D1) |
| Latar abu-abu muda | `--bg` `#F6F6F4` | `CONFIRMED` |
| Kartu putih | `--surface` `#FFFFFF`, radius `18px`, border tipis | `CONFIRMED` (token & radius) |
| Pil aktif oranye | Pil aktif `--accent` dengan teks `--on-night`/putih | `PROPOSED` |
| Tombol panah hitam | Tombol ikon bulat `--ink` | `PROPOSED` |
| Kartu statistik 4 kolom | Dipakai; **isi berbeda per role** dan hanya tampil jika data tersedia | `CONFIRMED` (prinsip data & pemisahan role) / `PROPOSED` (grid) |
| Grafik batang bertumpuk | Menggunakan **SVG/CSS internal tanpa dependency chart baru** (`CONFIRMED` D8), responsif + informasi angka/label alternatif. Receptionist: kedatangan vs keberangkatan (opsional). Admin: reservasi per periode | `CONFIRMED` (teknologi D8) / `PROPOSED` (komposisi) |
| Kartu "Generate Report" | **Hanya Admin** → pintasan ke Laporan; tombol ekspor tetap `TBD` | `PROPOSED` / ekspor `TBD` |
| Kalender | Receptionist: kalender kedatangan/keberangkatan. Admin: monitoring (read-only) | `PROPOSED` |
| Daftar terbaru dengan foto | Receptionist: permintaan `pending` terbaru. Admin: reservasi terbaru | `PROPOSED` |
| Gauge "Available/Sold Out Room Today" | Diganti "Unit Tersedia Hari Ini" dan "Unit Terisi Hari Ini" (SVG/CSS internal, `CONFIRMED` D8), dihitung dari reservasi + status unit (Spec §5.2) | `CONFIRMED` (teknologi D8) / `PROPOSED` (widget) |
| Angka dummy (24,890; 683; 76k, dst.) | **Tidak disalin.** Semua angka berasal dari database | `CONFIRMED` |
| "Total Concierge", "Total Transition" | Tidak dipakai (bukan entitas InapKu) | `OUT OF SCOPE` |

---

# 5. GLOBAL DASHBOARD DESIGN SYSTEM

> Prinsip: dashboard **mewarisi** `DESIGN.md`. Token inti `DESIGN.md`, token semantik **D2** (`--success`, `--danger`), dukungan tema **D3** (dark mode + light mode), ikon SVG internal **D7**, grafik SVG/CSS **D8**, dan native HTML date input **D9** berstatus **`CONFIRMED`**. Token turunan **D1** dan detail skala/layout lainnya tetap berstatus **`PROPOSED`** sampai disetujui. Sesuai `AGENTS.md`, perubahan ke `app/globals.css` dan `DESIGN.md` baru dilakukan saat tahap implementasi yang disetujui.

## 5.1 Color Tokens

### 5.1.1 Token Inti (`CONFIRMED` — dari `DESIGN.md`)
| Token | Nilai | Pemakaian di dashboard |
|---|---|---|
| `--bg` | `#F6F6F4` | Latar halaman dashboard |
| `--surface` | `#FFFFFF` | Kartu, top bar, tabel, modal |
| `--ink` | `#141414` | Teks utama, tombol primer gelap, ikon aktif |
| `--muted` | `#6B6B68` | Label, teks pendukung, ikon non-aktif |
| `--accent` | `#9A5B23` | Pil navigasi aktif, CTA utama, fokus, grafik seri utama |
| `--night` | `#17100A` | Latar mode gelap, panel gelap |
| `--on-night` | `#FFF8EE` | Teks di atas `--night`/`--accent` |

### 5.1.2 Token Turunan (`PROPOSED`, dibuat dari token inti, tanpa hue baru)
| Token usulan | Definisi usulan | Pemakaian |
|---|---|---|
| `--accent-soft` | `color-mix(in srgb, var(--accent) 14%, var(--surface))` (≈ peach hangat) | Latar badge, seri grafik sekunder, tanggal kalender terpilih (hover) |
| `--accent-muted` | `color-mix(in srgb, var(--accent) 35%, var(--surface))` | Segmen gauge, bar sekunder |
| `--accent-strong` | `color-mix(in srgb, var(--accent) 85%, var(--ink))` | Hover tombol aksen |
| `--line` | `color-mix(in srgb, var(--ink) 8%, transparent)` | Border kartu, pemisah tabel |
| `--line-strong` | `color-mix(in srgb, var(--ink) 16%, transparent)` | Border input, tombol garis |
| `--surface-sunken` | `color-mix(in srgb, var(--ink) 3%, var(--surface))` | Lingkaran ikon kartu statistik, header tabel, input |

### 5.1.3 Token Semantik Status (`CONFIRMED` — Keputusan D2)
Status reservasi, pembayaran, unit kamar, dan feedback sistem memerlukan pembeda makna yang jelas di samping palet inti InapKu.

| Token | Nilai | Makna | Status |
|---|---|---|---|
| `--success` | `#2F6B4F` (hijau zaitun redup) | Keberhasilan aksi, Dikonfirmasi, Lunas, Tersedia | `CONFIRMED` (D2) |
| `--warning` | memakai `--accent` `#9A5B23` | Peringatan terkait tindakan, Menunggu Konfirmasi, Pembayaran Sebagian | `CONFIRMED` (basis `DESIGN.md`) |
| `--danger` | `#A3362A` (merah bata) | Kegagalan, Ditolak, Logout, aksi destruktif | `CONFIRMED` (D2) |
| `--info` | memakai `--muted` / `--ink` | Selesai, Nonaktif, informasi netral | `CONFIRMED` (basis `DESIGN.md`) |

**Aturan penggunaan wajib (`CONFIRMED` — D2):**
- `--success` (`#2F6B4F`) dan `--danger` (`#A3362A`) **hanya** digunakan untuk status keberhasilan, kegagalan, peringatan terkait tindakan, dan feedback sistem yang sesuai (misalnya badge status, alert/toast, pesan validasi, atau tombol destruktif).
- **Dilarang** menjadikan `--success` atau `--danger` sebagai warna dekoratif utama, latar section/halaman, atau aksen brand utama.
- Varian `-soft` (misalnya `color-mix` 12% dengan latar permukaan untuk latar badge/banner) mengikuti aturan turunan token D1 (`PROPOSED`) dan wajib mempertahankan kontras pada light mode maupun dark mode (`CONFIRMED` D3).

## 5.2 Typography Scale (`PROPOSED`, font `CONFIRMED`)
- **Font dashboard: `Manrope`** (400, 500, 700 — `CONFIRMED`). `DM Serif Display` **tidak** digunakan di dashboard (`CONFIRMED` — khusus Hero landing page).
- Angka statistik memakai `font-variant-numeric: tabular-nums`.
- Huruf kapital hanya di awal kalimat; **tidak ada label kapital semua** (`DESIGN.md` §3).

| Token | Ukuran / line-height | Weight | Pemakaian |
|---|---|---|---|
| `display-stat` | `clamp(28px, 2.6vw, 40px)` / 1.1 | 400 | Angka kartu statistik (mengikuti angka ringan Referensi 2) |
| `h1-page` | `clamp(24px, 2.2vw, 32px)` / 1.2 | 700 | Judul halaman, sapaan |
| `h2-section` | `20px` / 1.3 | 700 | Judul kartu/section |
| `h3-card` | `16px` / 1.4 | 700 | Judul item, nama tipe kamar |
| `body` | `15–16px` / 1.6 | 400/500 | Isi, sel tabel |
| `label` | `13px` / 1.4 | 500 | Label form, legend, header tabel |
| `caption` | `12px` / 1.4 | 500 | Waktu relatif, catatan, helper text |

Ukuran minimum teks fungsional: `12px` (caption) dan `14px` di mobile untuk isi tabel/kartu.

## 5.3 Spacing System (`PROPOSED`)
Skala dasar 4px: `4, 8, 12, 16, 20, 24, 32, 40, 48, 64`.

| Konteks | Desktop | Tablet | Mobile |
|---|---|---|---|
| Padding tepi halaman | `32px` | `24px` | `16px` |
| Gap antarkartu (grid) | `16px` | `16px` | `12px` |
| Padding dalam kartu | `24px` | `20px` | `16px` |
| Jarak antarblok halaman | `24px` | `20px` | `16px` |
| Tinggi top bar | `72px` | `64px` | `56px` |
| Lebar konten maksimum | `1440px` (dashboard) | — | — |

Catatan: `DESIGN.md` menetapkan lebar konten landing `1280px`; dashboard diusulkan `1440px` agar tabel operasional lega (`PROPOSED`).

## 5.4 Border Radius
| Elemen | Radius | Status |
|---|---|---|
| Kartu, foto, panel, modal | `18px` | `CONFIRMED` (`DESIGN.md` §4) |
| Tombol, pil navigasi, badge, input pencarian | `999px` | `CONFIRMED` (tombol pil) / `PROPOSED` (badge & input) |
| Input form standar, sel kalender | `12px` | `PROPOSED` |
| Thumbnail kecil (daftar) | `12px` | `PROPOSED` |
| Kartu statistik mini (di dalam kartu) | `16px` | `PROPOSED` |

## 5.5 Shadow (`PROPOSED`)
`DESIGN.md`: tanpa bayangan tebal. Dashboard memakai **border tipis sebagai pemisah utama**.

| Token | Nilai | Pemakaian |
|---|---|---|
| `shadow-none` | `none` + `1px solid var(--line)` | Kartu default (pada dark mode border memakai turunan `--on-night` beropasitas rendah agar tetap terbaca) |
| `shadow-xs` | `0 1px 2px rgb(20 20 20 / 0.04)` *(dark: `0 1px 3px rgb(0 0 0 / 0.35)`)* | Top bar saat discroll, kartu hover |
| `shadow-overlay` | `0 12px 32px rgb(20 20 20 / 0.10)` *(dark: `0 16px 40px rgb(0 0 0 / 0.50)` + border jelas)* | Dropdown, popover, modal, toast |

## 5.6 Button Variants (`PROPOSED`, bentuk pil & tinggi min 44px `CONFIRMED`)
| Varian | Gaya | Pemakaian |
|---|---|---|
| Primary | Latar `--ink`, teks `--surface` | Aksi utama netral (Simpan, Kirim) |
| Accent | Latar `--accent`, teks `--on-night` | CTA utama per halaman (Buat Reservasi, Setujui) — maksimal 1 per area |
| Secondary / Outline | Border `--line-strong`, teks `--ink`, latar transparan | Aksi sekunder (Batal, Filter) |
| Ghost | Tanpa border, teks `--ink`, hover `--surface-sunken` | Aksi tersier, tautan dalam tabel |
| Danger | Latar `--danger` (atau outline `--danger`) | Tolak reservasi, nonaktifkan akun |
| Icon button | Lingkaran `40–44px`, border `--line` | Notifikasi, pencarian, navigasi kalender (Referensi 2) |
| Ukuran | `sm` 36px (hanya desktop, di dalam tabel), `md` 44px (default), `lg` 52px (CTA mobile) | — |

State: hover (gelap 6–8% / `--accent-strong`), active (skala 0.98), focus-visible (ring 2px `--accent` offset 2px), disabled (opacity 0.45, `cursor: not-allowed`, `aria-disabled`), loading (spinner + label tetap, tombol terkunci).

## 5.7 Badge / Status Variants
Label teks wajib (Spec §13.5 `CONFIRMED`). Bentuk pil, `13px` weight 500, dot 6px opsional di kiri. **Status reservasi dan status pembayaran wajib ditampilkan sebagai badge terpisah.**

### 5.7.1 Status Reservasi (`reservations.status`)
| Nilai | Label UI | Varian warna | Status keputusan |
|---|---|---|---|
| `pending` | Menunggu Konfirmasi | warning (`--accent`) | `CONFIRMED` |
| `confirmed` | Dikonfirmasi | success (`--success`) | `CONFIRMED` |
| `rejected` | Ditolak | danger (`--danger`) | `CONFIRMED` |
| `expired` | Kedaluwarsa | netral / muted | **`CONFIRMED`** (`BR-06`) |
| `cancelled` | Dibatalkan | netral | `PROPOSED` *(hak pengajuan Customer `CONFIRMED`)* |
| `checked_in` | Sedang Menginap | aksen solid | `PROPOSED` *(pelunasan 70% `CONFIRMED`)* |
| `checked_out` | Selesai | netral | `PROPOSED` |
| `no_show` | Tidak Hadir | danger-soft | `PROPOSED` *(DP 30% hangus `CONFIRMED`)* |

### 5.7.2 Status Pembayaran Agregat (`reservations.payment_status` — `PROPOSED`, `BR-07`)
| Nilai | Label UI | Varian warna | Makna |
|---|---|---|---|
| `unpaid` | Belum Dibayar | netral / outline | Belum ada bukti DP terkirim atau bukti ditolak & belum unggah ulang |
| `awaiting_verification` | Menunggu Verifikasi DP | warning (`--accent`) | Bukti DP 30% sudah diunggah Customer (*verification hold* aktif; **bukan** terverifikasi) |
| `dp_paid` | DP 30% Terverifikasi | success-soft | DP 30% diverifikasi manual Receptionist; sisa 70% dibayar saat check-in *(pada `no_show`, DP hangus `CONFIRMED`)* |
| `paid` | Lunas | success (`--success`) | DP 30% + pelunasan 70% saat check-in terverifikasi |
| `partially_refunded` | Refund Sebagian | warning-soft | Sebagian dana dikembalikan via transaksi `REFUND` tersendiri *(dukungan ledger untuk skenario koreksi parsial)* |
| `refunded` | Dikembalikan Penuh | netral | Seluruh (100%) dana terverifikasi dikembalikan via transaksi `REFUND` tersendiri yang diajukan Receptionist & disetujui Admin (**`CONFIRMED`**: Customer ≥ 24 jam atau pembatalan properti) |

### 5.7.3 Status Transaksi Individual (`payments.verification_status` — `PROPOSED`, `BR-07`)
Digunakan pada tabel/riwayat transaksi pembayaran (`transaction_type`: `DP`, `FINAL_SETTLEMENT`, `REFUND`):

| Nilai | Label UI | Varian warna | Makna |
|---|---|---|---|
| `pending_verification` | Menunggu Pemeriksaan | warning (`--accent`) | Bukti DP diunggah Customer; belum diverifikasi Receptionist |
| `pending_approval` | Menunggu Persetujuan Admin | warning-soft | Permohonan `REFUND` diajukan Receptionist (`CONFIRMED` `C-NEW-9`); menunggu persetujuan Admin |
| `verified` | Terverifikasi / Disetujui | success (`--success`) | DP diverifikasi manual Receptionist, pelunasan 70% tercatat, atau `REFUND` disetujui Admin |
| `rejected` | Ditolak | danger (`--danger`) | Bukti tidak valid ditolak dengan alasan wajib (`rejection_reason`) |
| `void` | Dibatalkan (Void) | netral / coret | Koreksi salah input oleh Admin (`void_reason`), tanpa hapus baris |

### 5.7.4 Status Unit Kamar (`rooms.status` — `PROPOSED`/`TBD`, `BR-15`)
| Nilai | Label UI | Varian warna | Status keputusan |
|---|---|---|---|
| `available` | Tersedia | success (`--success`) | `PROPOSED` |
| `occupied` | Terisi | aksen solid | `PROPOSED` |
| `cleaning` | Dibersihkan | warning-soft | **`CONFIRMED`** (`BR-15`) |
| `maintenance` | Perawatan | danger-soft | `PROPOSED` |
| `inactive` | Nonaktif | netral | `PROPOSED` |

## 5.8 Card Components (`PROPOSED`)
| Kartu | Struktur | Role |
|---|---|---|
| Stat Card | Lingkaran ikon `--surface-sunken` 44px + angka `display-stat` + label; opsional tautan "Lihat" | Semua |
| Reservation Card | Thumbnail tipe kamar, kode reservasi, tipe kamar, rentang tanggal, jumlah malam, badge status, unit kamar (jika ada), CTA detail | Customer, Receptionist |
| Summary Panel (Ringkasan Reservasi) | Gaya panel booking Ref. 1: baris label–nilai, kotak rincian `--bg`, total tebal | Customer |
| List Item Card | Thumbnail 64–96px + judul + meta + badge/angka di kanan (Ref. 2) | Receptionist, Admin |
| Gauge Card | Judul + gauge setengah lingkaran (**SVG/CSS internal**, `CONFIRMED` D8) + angka tengah + legend teks | Receptionist, Admin |
| Chart Card | Judul, legend, selektor periode (dropdown), area grafik sederhana (**SVG/CSS internal tanpa dependency baru**, responsif, `CONFIRMED` D8), informasi alternatif berupa angka/label | Receptionist (opsional), Admin |
| Calendar Card | Header bulan + navigasi, grid 7 kolom, indikator titik, panel agenda | Receptionist, Admin |
| Shortcut Card | Judul + deskripsi + tombol panah bulat `--ink` (Ref. 2 "Generate Report") | Admin |
| Empty Card | Ilustrasi ikon garis, judul, deskripsi, CTA (opsional) | Semua |

## 5.9 Form Components (`PROPOSED`)
- **Text input / email / tel / password:** tinggi 48px, radius 12px, latar `--surface`, border `--line-strong`, label di atas (`label`), helper/error di bawah (`caption`). Password memiliki tombol tampil/sembunyi berlabel.
- **Search input:** bentuk pil, ikon kaca pembesar, tombol bersihkan; Ref. 1 tombol ikon beraksen di kanan.
- **Select / combobox:** tampilan input + chevron; untuk daftar panjang (unit kamar) gunakan combobox dengan pencarian.
- **Input tanggal (`CONFIRMED` — Keputusan D9):** menggunakan **native HTML date input** (`<input type="date">`) terlebih dahulu untuk dua field terpisah (Check-in dan Check-out) dengan atribut `min` agar tanggal lampau dinonaktifkan dan validasi check-out wajib setelah check-in (Spec §5.3). Diberi styling konsisten (tinggi 48px, radius 12px, border `--line-strong`, mendukung light & dark mode via `color-scheme`). **Dilarang** membuat custom date picker kompleks atau memasang dependency date picker baru pada tahap awal.
- **Stepper jumlah tamu:** tombol `−`/`+` 44px dengan batas kapasitas tipe kamar.
- **Textarea:** catatan reservasi, alasan penolakan (wajib), catatan petugas.
- **Radio / segmented:** metode pembayaran (tunai, transfer, QRIS — `PROPOSED`).
- **Checkbox / switch:** status aktif data master.
- **File upload (`PROPOSED` UI; object storage Cloudflare R2 `CONFIRMED` — konfigurasi kredensial & integrasi upload belum dilakukan):** digunakan untuk (a) **unggah bukti pembayaran DP 30% non-tunai** oleh Customer (`image/jpeg`, `image/png`, `image/webp`, `application/pdf`, validasi MIME & ukuran di server) dengan pratinjau file sebelum kirim dan pesan status bahwa unggahan belum berarti terverifikasi, serta (b) foto tipe kamar oleh Admin.
- Validasi ditampilkan setelah blur atau submit; pesan spesifik dalam Bahasa Indonesia; ringkasan error di atas form untuk submit gagal.

## 5.10 Table Components (`PROPOSED`)
- Header `--surface-sunken`, teks `label` `--muted`; baris tinggi 56px; pemisah `--line`; hover baris `--bg`.
- Kolom angka rata kanan + `tabular-nums`; tanggal format `15 Des 2026`; mata uang `Rp1.250.000` (`id-ID`).
- Toolbar di atas tabel: search, filter (status, tanggal), jumlah hasil, tombol aksi utama.
- Sorting via tombol header ber-`aria-sort`.
- Aksi baris: tombol "Detail" + menu `⋯` untuk aksi sekunder.
- Pagination di bawah (lihat §13).
- **Tablet:** kolom prioritas rendah disembunyikan; scroll horizontal hanya di dalam wadah tabel (bukan halaman).
- **Mobile:** tabel diubah menjadi **daftar kartu** (kode, nama, tanggal, badge, aksi).

## 5.11 Modal / Dialog (`PROPOSED`)
- Lebar `480px` (konfirmasi) / `640px` (form), radius 18px, `shadow-overlay`, latar overlay `rgb(23 16 10 / 0.5)` (turunan `--night`).
- Struktur: judul, deskripsi dampak, isi/form, footer (Batal kiri/sekunder, aksi utama kanan).
- Aksi destruktif (Tolak, Nonaktifkan) memakai tombol Danger dan menampilkan ringkasan data yang terdampak.
- Mobile: tampil sebagai **bottom sheet** penuh lebar.
- Fokus terkunci di dalam dialog, `Esc` menutup (kecuali saat proses), fokus kembali ke pemicu.

## 5.12 Dropdown (`PROPOSED`)
Menu avatar (Profil, Logout), "Lainnya" di top nav, selektor periode grafik, menu aksi baris. Panel `--surface`, radius 16px, `shadow-overlay`, item 44px, navigasi panah keyboard, `Esc` menutup.

## 5.13 Tabs (`PROPOSED`)
- **Gaya Customer (Ref. 1):** teks dengan garis bawah aktif 2px `--accent`.
- **Gaya Staff (Ref. 2):** segmented pil dalam kapsul `--surface`, tab aktif pil `--accent`.
- Pola ARIA `tablist`; panah kiri/kanan berpindah tab; mobile dapat digeser horizontal di dalam wadahnya.

## 5.14 Toast / Notification (`PROPOSED`)
- **Toast:** pojok kanan bawah (desktop) / atas tengah (mobile), auto-hilang 5 detik (error tetap sampai ditutup), ikon + pesan + tombol tutup, `role="status"` (sukses) / `role="alert"` (error).
- **Pusat notifikasi in-app:** ikon lonceng dengan titik indikator, panel dropdown/halaman daftar. **Kanal notifikasi final (in-app/email/WhatsApp) `TBD`**; panel in-app hanya diimplementasikan jika kanal in-app disetujui.

## 5.15 Icon Style (`CONFIRMED` — Keputusan D7)
- **Sumber ikon (`CONFIRMED` D7):** gunakan **SVG buatan sendiri terlebih dahulu** (komponen SVG internal yang terpusat tanpa memasang dependency library ikon eksternal).
- **Aturan ukuran (konsisten):**
  - `viewBox="0 0 24 24"` untuk seluruh ikon UI.
  - `18px` (`18×18`): aksi dalam baris tabel, badge, elemen inline kecil.
  - `20px` (`20×20`): ukuran default untuk navigasi, tombol, input, dan header kartu.
  - `24px` (`24×24`): ikon di dalam lingkaran Stat Card dan tombol ikon utama.
  - `32–40px`: ilustrasi ringan pada Empty State atau Error State.
- **Aturan stroke (konsisten):**
  - Gaya **outline** seragam (`fill="none"`, `stroke="currentColor"`), `strokeLinecap="round"`, `strokeLinejoin="round"`.
  - Ketebalan stroke standar `1.75px` pada ukuran `18–20px`, dan `1.5px` pada ukuran `≥ 24px` agar bobot visual tetap seimbang.
- **Aturan penggunaan:**
  - Satu ikon mewakili satu makna yang sama di seluruh dashboard (Customer, Receptionist, Admin).
  - Jangan mencampur ikon filled dan outline secara acak; perbedaan status aktif pada navigasi dilakukan melalui warna latar pil/kontras teks (`--on-night` / `--ink`).
  - Ikon fungsional tanpa teks wajib memiliki `aria-label` (atau teks `sr-only`); ikon pendamping teks/dekoratif wajib `aria-hidden="true"`.

## 5.16 Light Mode (`CONFIRMED` — Keputusan D3, Tema Alternatif)
Light mode dipertahankan sebagai tema alternatif berbasis token inti `DESIGN.md` agar pengguna dapat memilih tampilan terang sesuai kenyamanan atau kondisi pencahayaan.

| Lapisan | Token Light Mode |
|---|---|
| Latar halaman | `--bg` (`#F6F6F4`) |
| Kartu, top bar, modal | `--surface` (`#FFFFFF`) |
| Teks utama / pendukung | `--ink` (`#141414`) / `--muted` (`#6B6B68`) |
| Aksen & aktif | `--accent` (`#9A5B23`) dengan teks `--on-night` (`#FFF8EE`) |
| Border & shadow | `--line` / `--line-strong`; `shadow-xs` & `shadow-overlay` lembut |
| Status (`CONFIRMED` D2) | `--success` (`#2F6B4F`), `--danger` (`#A3362A`), `--warning` (`--accent`), `--info` (`--muted`/`--ink`) |

## 5.17 Dark Mode (`CONFIRMED` — Keputusan D3, Termasuk Versi Awal)
Dark mode **termasuk dalam rancangan versi awal** dashboard InapKu dengan basis token malam InapKu (`--night`, `--on-night`) yang sudah ada di `DESIGN.md`, sementara light mode tetap tersedia sebagai tema alternatif.

| Lapisan | Light Mode | Dark Mode (basis token InapKu) |
|---|---|---|
| Latar halaman | `--bg` `#F6F6F4` | `--night` `#17100A` |
| Kartu / permukaan utama | `--surface` `#FFFFFF` | `color-mix(in srgb, var(--on-night) 6%, var(--night))` |
| Permukaan terangkat (modal, dropdown, popover) | `--surface` `#FFFFFF` | `color-mix(in srgb, var(--on-night) 11%, var(--night))` |
| Teks utama | `--ink` `#141414` | `--on-night` `#FFF8EE` |
| Teks pendukung | `--muted` `#6B6B68` | `color-mix(in srgb, var(--on-night) 70%, var(--night))` |
| Aksen | `--accent` `#9A5B23` | `color-mix(in srgb, var(--accent) 72%, var(--on-night))` (dicerahkan agar kontras ≥ 4.5:1 di atas `--night`) |
| Border | `--line` / `--line-strong` | `color-mix(in srgb, var(--on-night) 12%, transparent)` / `22%` untuk input & tombol outline |
| Shadow / elevasi | `shadow-xs` / `shadow-overlay` lembut | Kombinasi border lebih tegas + shadow gelap `rgb(0 0 0 / 0.35–0.50)` agar batas kartu & modal tetap jelas |
| Status (`CONFIRMED` D2) | `--success` `#2F6B4F`, `--danger` `#A3362A` | Turunan terang dari `--success` & `--danger` (`color-mix` dengan `--on-night` ~30–35%) + latar `-soft` transparan agar badge & pesan error tetap kontras ≥ 4.5:1 |

**Aturan kedua tema (`CONFIRMED` D3):**
- Kontras teks, keterbacaan angka/tabel, batas border, shadow/elevasi, serta badge/feedback status wajib tetap jelas dan lolos WCAG 2.2 AA pada **kedua tema** (dark mode dan light mode).
- Pengguna dapat beralih antara dark mode dan light mode melalui toggle tema di menu profil/header (`PROPOSED` penempatan & penyimpanan preferensi lokal vs database).
- Foto kamar dan avatar tidak diinversi; native `<input type="date">` mengikuti `color-scheme: dark` / `light` agar ikon kalender bawaan tetap terbaca.
- Landing page publik (`/`) **tidak** terpengaruh oleh switch tema dashboard (tetap mengikuti `DESIGN.md`).

## 5.18 Motion di Dashboard (`PROPOSED`, mengacu `DESIGN.md` §7)
- Gunakan token `lib/motion.js`; animasi sangat selektif: entrance kartu (stagger `60ms`, sekali), count-up angka statistik (`1100ms`, `tabular-nums`), transisi dropdown/modal `200–300ms`.
- **Tidak** ada parallax, floating, atau word stagger di dashboard.
- Count-up dilarang untuk kode reservasi, nomor telepon, nomor kamar, jam (`DESIGN.md` §7).
- `prefers-reduced-motion: reduce` → semua konten langsung tampil tanpa animasi.

---

# 6. RESPONSIVE LAYOUT SPECIFICATION

## 6.1 Breakpoint (`PROPOSED`, viewport uji `CONFIRMED`)
| Nama | Rentang | Viewport uji |
|---|---|---|
| Mobile | `< 768px` | `360px` |
| Tablet | `768px – 1023px` | `768px` |
| Desktop | `≥ 1024px` | `1440px` |

## 6.2 Pola Navigasi per Role
| Role | Desktop | Tablet | Mobile |
|---|---|---|---|
| **Customer** | Top bar (logo, judul/sapaan, notifikasi, avatar) + **rail ikon kiri** berlabel tooltip (Ref. 1) | Rail ikon kiri ringkas (ikon saja) + top bar | Top bar ringkas 56px + **bottom floating navigation** (5 item) |
| **Receptionist** | **Top horizontal pill navigation** (Ref. 2) + aksi ikon kanan + avatar | Top bar + 4 menu utama terlihat, sisanya di "Lainnya" | Top bar ringkas + **bottom navigation 4 item operasional + "Menu"** (sheet) |
| **Admin** | **Top horizontal pill navigation** (Ref. 2), menu sekunder di "Lainnya" | Top bar + tombol menu membuka **drawer** kiri berkelompok | Top bar ringkas + **drawer layar penuh** berkelompok (menu terlalu banyak untuk bottom nav) |

### 6.2.1 Bottom Floating Navigation Customer (`PROPOSED`)
Kapsul `--surface` mengambang 12px dari bawah (memperhatikan `safe-area-inset-bottom`), radius 999px, `shadow-overlay`, 5 item 56px:
`Beranda` · `Reservasi` · **`Buat`** (tombol tengah bulat `--accent`) · `Notifikasi` · `Profil`.
Riwayat & Pembayaran dicapai lewat tab di halaman Reservasi.

### 6.2.2 Bottom Navigation Receptionist Mobile (`PROPOSED`)
`Ringkasan` · `Reservasi` (badge jumlah `pending`) · `Kamar` · `Jadwal` · `Menu` (sheet: Kalender, Tamu, Pembayaran, Notifikasi, Profil, Logout).

## 6.3 Grid Halaman Overview
| Area | Desktop (12 kolom) | Tablet (8 kolom) | Mobile |
|---|---|---|---|
| Kartu statistik | 4 kolom × 1 baris | 2 × 2 | 2 × 2 (kartu ringkas) atau scroll-snap horizontal di dalam wadah |
| Grafik + panel samping | 7 / 5 kolom | Bertumpuk penuh | Bertumpuk; grafik disederhanakan |
| Kalender + daftar + gauge | 4 / 5 / 3 kolom | Kalender + daftar 1 baris, gauge 2 kolom di bawah | Bertumpuk: daftar prioritas dahulu, kalender diringkas menjadi strip minggu |
| Customer konten + ringkasan | 8 / 4 kolom (panel sticky) | Bertumpuk, ringkasan di atas | Bertumpuk; CTA utama sticky di bawah |

## 6.4 Aturan Umum
- Tidak ada horizontal overflow pada `<body>`; scroll horizontal hanya di wadah tabel/kalender/strip kartu dengan petunjuk visual.
- Touch target ≥ 44×44px di mobile & tablet.
- Form mobile satu kolom; tombol submit penuh lebar dan sticky di bawah bila form panjang.
- Header mobile hanya menampilkan judul halaman + 1–2 aksi; pencarian dibuka sebagai overlay.
- Prioritas informasi mobile: status & tindakan yang dibutuhkan → tanggal → detail lain.

---

# 7. CUSTOMER DASHBOARD SPECIFICATION

**Referensi visual:** Referensi 1 (`CONFIRMED`) · **Role:** `customer` · **Aturan inti (`CONFIRMED`):** Customer hanya melihat & mengelola data miliknya (anti-IDOR), memilih tipe kamar bukan nomor kamar, permintaan baru berstatus awal `pending` dengan **DP 30%** & **tenggat 6 jam**, verifikasi DP dilakukan manual oleh Receptionist, sisa **70%** dibayar saat check-in, **DP 30% hangus saat `no_show`**, Customer **dapat mengajukan pembatalan sebelum menginap** (≥ 24 jam = refund 100%, < 24 jam = tidak ada refund; SLA pemrosesan refund `TBD`), dan menerima notifikasi *in-app* (`notifications` `CONFIRMED`). Layout & komposisi halaman di bawah berstatus `PROPOSED` kecuali ditandai lain.

## 7.1 Layout Shell Customer (`PROPOSED`)
```text
┌────────────────────────────────────────────────────────────────┐
│ [InapKu]   Judul halaman / Sapaan         [🔍] [🔔•] [Avatar ▾] │  top bar 72px
├────┬───────────────────────────────────────────────────────────┤
│ ⌂  │                                                           │
│ ▤  │   Konten halaman (8 kolom)          │ Panel ringkasan (4) │
│ ＋ │                                     │ (sticky, bila ada)  │
│ ₨  │                                                           │
│ 🔔 │                                                           │
│ 👤 │                                                           │
│ ⎋  │  ← rail ikon 72px, logout di bawah (danger)               │
└────┴───────────────────────────────────────────────────────────┘
```

## 7.2 Dashboard Overview — `/customer/dashboard`
| Aspek | Spesifikasi |
|---|---|
| Tujuan | Memberi gambaran cepat status reservasi pelanggan dan jalan pintas membuat reservasi |
| Layout | Baris 1: sapaan + CTA. Baris 2: **Banner Aksi Prioritas** (tampil bila ada `pending` dengan `unpaid` mendekati tenggat 6 jam → tombol `Unggah Bukti DP`, atau `awaiting_verification` → keterangan penahanan sementara). Baris 3: 3 kartu ringkasan. Baris 4: Kartu Reservasi Aktif (8 kol) + Panel Pembayaran DP/Sisa (4 kol). Baris 5: Riwayat singkat (3–5 item) |
| Komponen | Greeting header, CountdownDueBadge (6 jam), Stat Card ×3, Reservation Card (besar, bergaya galeri Ref. 1), Summary Panel pembayaran (DP 30% + Sisa 70%), List riwayat, Empty Card |
| Data | Nama depan pengguna; jumlah reservasi **Menunggu Konfirmasi** (`pending`), **Dikonfirmasi / Akan Datang** (`confirmed`), **Selesai** (`checked_out`); reservasi aktif terdekat: kode, tipe kamar, foto tipe kamar, check-in, check-out, jumlah malam, jumlah tamu, unit kamar (jika sudah ditetapkan), badge status reservasi & badge status pembayaran agregat (`unpaid`/`awaiting_verification`/`dp_paid`/`paid`), hitung mundur `dp_due_at` (bila `unpaid`), nominal **DP 30%** dan **sisa 70% saat check-in** |
| Tombol & tindakan | `Buat Reservasi` (Accent), `Unggah Bukti DP` (bila `pending` + `unpaid`), `Lihat Detail`, `Lihat Semua Reservasi`, `Hubungi Penginapan` (tautan WhatsApp `[ISI nomor WhatsApp]` — `TBD` data) |
| Interaksi | Klik kartu → Detail Reservasi; klik kartu statistik → Reservasi dengan filter status terkait |
| Loading | Skeleton sapaan, 3 kartu, 1 kartu besar, 3 baris riwayat |
| Empty | "Anda belum memiliki reservasi." + ilustrasi garis + `Buat Reservasi` |
| Error | Kartu error "Data reservasi gagal dimuat." + `Coba lagi`; bagian lain tetap tampil |
| Success | Toast setelah redirect dari pembuatan reservasi: "Permintaan reservasi terkirim dan menunggu konfirmasi resepsionis." |
| Responsive | Tablet: kartu ringkasan 3 kolom → panel pembayaran di bawah kartu aktif. Mobile: sapaan ringkas, kartu ringkasan 3 kolom kecil (angka + label), kartu aktif penuh, riwayat sebagai daftar |

Catatan: sapaan memakai teks netral ("Halo, {nama}") tanpa asumsi jam operasional.

## 7.3 Reservasi Aktif — `/customer/reservations`
| Aspek | Spesifikasi |
|---|---|
| Tujuan | Menampilkan seluruh reservasi yang belum selesai milik pelanggan |
| Layout | Header + tabs (garis bawah Ref. 1): **Aktif** (`pending`, `confirmed`, `checked_in`*) · **Riwayat** (tautan ke §7.4); daftar Reservation Card bertumpuk |
| Komponen | Tabs, filter status (chip), Reservation Card, pagination/"Muat lebih banyak" |
| Data | Kode, tipe kamar, foto, check-in/out, malam, tamu, badge status reservasi (`pending`/`confirmed`/`checked_in`), badge status pembayaran agregat (`unpaid`/`awaiting_verification`/`dp_paid`/`paid`), hitung mundur tenggat 6 jam (`dp_due_at`) bila `unpaid`, unit kamar bila ada, tanggal dibuat |
| Tindakan | `Lihat Detail`; `Unggah Bukti DP` (bila `pending` + `unpaid`); **`Ajukan Pembatalan`** (aktif pada `pending` maupun `confirmed` sebelum `checked_in`, menampilkan info aturan refund `CONFIRMED`: ≥ 24 jam sebelum check-in = refund 100%, < 24 jam = tidak ada refund; SLA proses refund `TBD`) |
| Loading / Empty / Error | Skeleton 3 kartu / "Tidak ada reservasi aktif." + `Buat Reservasi` / pesan + `Coba lagi` |
| Success | — (halaman baca) |
| Responsive | Desktop: kartu horizontal (thumbnail kiri). Mobile: kartu vertikal, thumbnail 16:9 di atas |

\* `checked_in` berstatus `PROPOSED`.

## 7.4 Riwayat Reservasi — `/customer/history`
| Aspek | Spesifikasi |
|---|---|
| Tujuan | Menampilkan reservasi yang telah berakhir |
| Layout | Toolbar (search kode, filter status, filter rentang tanggal) + tabel (desktop) / daftar kartu (mobile) |
| Data | Kode, tipe kamar, tanggal menginap, total, status akhir reservasi (`rejected`, `expired`*, `cancelled`, `checked_out`*, `no_show`*), status pembayaran akhir (`unpaid`, `dp_paid` [keterangan "DP 30% hangus" bila `no_show` `CONFIRMED`], `paid`, `partially_refunded`, `refunded`) |
| Tindakan | `Lihat Detail`. "Pesan lagi" (prefill tipe kamar) `PROPOSED` |
| Loading / Empty / Error | Skeleton tabel / "Belum ada riwayat reservasi." / pesan + `Coba lagi` |
| Responsive | Tablet: sembunyikan kolom total; Mobile: kartu |

\* status `PROPOSED`.

## 7.5 Detail Reservasi — `/customer/reservations/[reservationId]`
| Aspek | Spesifikasi |
|---|---|
| Tujuan | Menampilkan seluruh informasi satu reservasi milik pelanggan |
| Layout | Kiri (8 kol): galeri tipe kamar (komposisi 1 besar + 2 kecil Ref. 1), judul tipe kamar, chip kapasitas & fasilitas, tabs `Ringkasan` · `Pembayaran` · `Riwayat Status`. Kanan (4 kol): Summary Panel sticky |
| Data (Spec §14.5 & v1.6) | Kode reservasi, badge status reservasi & badge status pembayaran agregat (terpisah), nama & telepon tamu, check-in/out, jumlah malam, tipe kamar, unit kamar **jika telah ditetapkan** ("Unit akan ditetapkan resepsionis setelah verifikasi DP" bila belum), harga/malam snapshot (harga *nett* MVP), total biaya, **DP 30%** (`dp_amount_snapshot`), **sisa 70% saat check-in** (`remaining_amount_snapshot`), **tenggat DP 6 jam** (`dp_due_at`), status *verification hold* saat `awaiting_verification`, instruksi pembayaran transfer bank & QRIS (`[ISI rekening & QRIS properti]` — `TBD`), riwayat transaksi `payments` (termasuk status `pending_verification`/`pending_approval`/`verified`/`rejected` + alasan penolakan bukti bila ada, atau transaksi `REFUND`), riwayat status, keterangan "DP 30% hangus sesuai ketentuan" bila `no_show` (`CONFIRMED`), serta ringkasan aturan pembatalan & refund (`CONFIRMED`: Customer ≥ 24 jam = refund 100%, < 24 jam = 0%, pembatalan properti = refund 100%; SLA pemrosesan refund `TBD`) |
| Tindakan | `Salin kode`; **`Unggah Bukti Pembayaran DP 30%`** (form pada tab Pembayaran bila `pending` + `unpaid`, dengan pilihan `Transfer Bank`/`QRIS` & nomor referensi opsional; menyertakan catatan tegas *"Unggahan bukti belum berarti pembayaran terverifikasi"*; jika bukti sebelumnya `rejected`, tombol berubah menjadi **`Unggah Ulang Bukti DP`** beserta alasan penolakan); **`Ajukan Pembatalan`** (aktif pada `pending` maupun `confirmed` sebelum `checked_in`, membuka `CancellationDialog` dengan input alasan wajib & informasi aturan refund `CONFIRMED`: ≥ 24 jam sebelum check-in = refund 100%, < 24 jam = tidak ada refund, pembatalan properti = refund 100%; SLA pemrosesan refund `TBD`); `Hubungi Penginapan` |
| Loading | Skeleton galeri + panel |
| Empty | — |
| Error | 404: "Reservasi tidak ditemukan." + `Kembali ke Reservasi`; 403/bukan pemilik: ditampilkan sebagai **Not Found** (tidak membocorkan keberadaan data) |
| Success | Toast untuk aksi salin |
| Responsive | Mobile: galeri menjadi carousel 1 foto (scroll-snap), Summary Panel di atas tabs |

## 7.6 Buat Reservasi — `/customer/reservations/new`
| Aspek | Spesifikasi |
|---|---|
| Tujuan | Customer memilih **satu tipe kamar** (1 kamar per reservasi — `BR-09` `CONFIRMED`) & rentang tanggal `[check_in_date, check_out_date)` lalu mengirim permintaan |
| Layout | Stepper 3 langkah: **1. Tanggal & Tamu** → **2. Pilih 1 Tipe Kamar** → **3. Data Tamu & Tinjau**. Panel Ringkasan sticky di kanan (Ref. 1) — **tanpa input jumlah kamar dan tanpa keranjang multi-kamar** |
| Komponen | Native HTML date input (`<input type="date">` Check-in & Check-out — `CONFIRMED` D9), stepper tamu (bukan jumlah kamar), kartu tipe kamar single-select (foto, nama, kapasitas, fasilitas, harga/malam, ketersediaan), form data tamu, textarea catatan, Summary Panel, banner informasi single-room, checkbox persetujuan kebijakan (`TBD` isi kebijakan) |
| Data | Tipe kamar aktif + ketersediaan per interval `[check_in_date, check_out_date)` (hasil backend); harga/malam dari database (harga landing `Rp250.000/400.000/600.000` hanya `DUMMY`); total = malam × harga/malam (dihitung ulang di backend); rincian **DP 30%** (`dp_amount_snapshot`) yang dibayar dalam **6 jam sejak reservasi dibuat** (`CONFIRMED`) dan **sisa 70%** (`remaining_amount_snapshot`) yang dibayar **saat check-in** (`CONFIRMED`); pajak/biaya tambahan `TBD` → tidak ditampilkan |
| Tindakan | `Cari Ketersediaan`, `Pilih` (single-select 1 tipe kamar), `Kembali`, `Kirim Permintaan Reservasi` (Accent) → tersimpan sebagai 1 record independen dengan status awal `pending`, `room_unit_id = NULL`, `payment_status = unpaid`, & `dp_due_at = created_at + 6 jam` (`CONFIRMED`) |
| Interaksi | **Satu reservasi = satu tipe kamar = satu kamar (`BR-09` `CONFIRMED`)**; tidak ada input jumlah kamar dan **tidak ada pemilihan nomor kamar**. Alur Customer khusus **`ONLINE`** (`BR-17` `CONFIRMED`) — **tidak menampilkan pilihan sumber `WALK_IN` atau `WHATSAPP`**. Tampilkan keterangan jelas: *"Satu reservasi berlaku untuk satu kamar. Jika Anda membutuhkan beberapa kamar, silakan buat reservasi terpisah untuk setiap kamar."* Tipe kamar penuh ditampilkan nonaktif berlabel "Tidak tersedia pada tanggal ini". Jumlah tamu melebihi kapasitas → tipe dinonaktifkan dengan alasan. Sistem memeriksa ketersediaan secara aman terhadap reservasi bersamaan (`CONFIRMED`). |
| Loading | Skeleton kartu tipe kamar saat cek ketersediaan; tombol kirim dengan spinner "Mengirim…" |
| Empty | "Tidak ada tipe kamar tersedia untuk tanggal tersebut." + saran ubah tanggal |
| Error | Validasi field (check-out setelah check-in, tanggal lampau, kapasitas); konflik ketersediaan saat submit (409): "Ketersediaan berubah. Silakan pilih ulang." dan kembali ke langkah 2 |
| Success | Redirect ke Detail Reservasi + banner "Permintaan reservasi {kode} terkirim (status: Menunggu Konfirmasi). Silakan bayar DP 30% dan unggah bukti pembayaran sebelum {tenggat 6 jam}." |
| Responsive | Mobile: stepper ringkas (Langkah 1 dari 3), input tanggal menggunakan pemilih tanggal bawaan perangkat (`<input type="date">`, `CONFIRMED` D9), ringkasan sebagai bar sticky bawah (total + tombol lanjut) |

## 7.7 Profil Customer — `/customer/profile`
| Aspek | Spesifikasi |
|---|---|
| Tujuan | Mengelola data profil sendiri (FR-005) |
| Layout | Kartu Informasi Pribadi + Kartu Keamanan (ubah password) + Kartu Preferensi (tema gelap/terang — `CONFIRMED` D3) |
| Data | Nama lengkap, email (perubahan email `TBD` terkait verifikasi), nomor telepon, tanggal bergabung |
| Tindakan | `Simpan Perubahan`, `Ubah Password` (password lama + baru + konfirmasi), `Logout` |
| States | Loading skeleton form; error validasi per field; sukses toast "Profil berhasil diperbarui."; verifikasi email `TBD` |
| Responsive | Mobile: kartu bertumpuk, tombol simpan sticky |

## 7.8 Notifikasi — `/customer/notifications`
| Aspek | Spesifikasi |
|---|---|
| Tujuan | Menampilkan hasil konfirmasi & perubahan status reservasi (FR-023 `CONFIRMED`) |
| Status fitur | Kebutuhan notifikasi `CONFIRMED`; **kanal in-app `TBD`** — halaman ini hanya dibangun bila kanal in-app disetujui |
| Layout | Daftar dikelompokkan (Hari ini, Sebelumnya), filter `Semua / Belum dibaca` |
| Data | Jenis (Disetujui, Ditolak, Perubahan status), kode reservasi, pesan, waktu relatif, status baca |
| Tindakan | Klik → Detail Reservasi (otomatis ditandai dibaca), `Tandai semua dibaca` |
| States | Skeleton daftar / "Belum ada notifikasi." / error + coba lagi |
| Responsive | Mobile penuh lebar; desktop juga tersedia sebagai dropdown lonceng (5 terbaru) |

## 7.9 Informasi & Unggah Bukti Pembayaran — `/customer/payments`
| Aspek | Spesifikasi |
|---|---|
| Tujuan | Menampilkan ringkasan DP 30% & sisa 70%, menyediakan akses unggah/unggah ulang bukti DP non-tunai, serta riwayat seluruh transaksi (`DP`, `FINAL_SETTLEMENT`, `REFUND`) milik pelanggan |
| Status fitur | DP 30%, verifikasi DP manual Receptionist, tenggat 6 jam, pelunasan 70% saat check-in, DP hangus saat `no_show`, aturan refund 24 jam/properti 100%, & pilihan object storage **Cloudflare R2** (kredensial & integrasi belum dilakukan) **`CONFIRMED`**; wajib unggah bukti non-tunai, tanpa cicilan tambahan, & *grace window* 2 jam **`PROPOSED`**; SLA pemrosesan refund **`TBD`**; payment gateway otomatis **`OUT OF SCOPE`** |
| Layout | Bagian atas: kartu tagihan DP 30% aktif (menampilkan instruksi transfer bank/QRIS `[ISI rekening/QRIS properti]`, hitung mundur tenggat 6 jam, & tombol/form unggah bukti). Bagian bawah: tabel/daftar riwayat transaksi pembayaran & refund per reservasi |
| Data | Kode reservasi, total tagihan, nominal **DP 30%**, nominal **sisa 70% saat check-in**, status pembayaran agregat (`unpaid`/`awaiting_verification`/`dp_paid`/`paid`/`partially_refunded`/`refunded`), jenis transaksi (`DP`/`FINAL_SETTLEMENT`/`REFUND`), status transaksi (`pending_verification`/`verified`/`rejected`/`void`), metode, nomor referensi, tanggal kirim/verifikasi, serta alasan penolakan bukti (jika `rejected`) atau alasan refund (jika `REFUND`) |
| Tindakan | `Unggah Bukti DP` / `Unggah Ulang Bukti DP` (hanya `bank_transfer` atau `qris` pada `pending` + `unpaid`; membuat record `pending_verification` dengan `idempotency_key` — **tidak** otomatis terverifikasi), `Lihat Detail Reservasi`, `Hubungi Penginapan`. **Tidak ada** form kartu kredit atau pembayaran gateway online (`OUT OF SCOPE`) |
| Teks informasi | (a) *"Unggahan bukti pembayaran akan diperiksa secara manual oleh resepsionis. Reservasi Anda ditahan sementara selama proses verifikasi."* (b) *"Sisa pembayaran 70% dilunasi saat check-in."* (c) *"Jika terjadi pembatalan sebelum menginap, refund mengikuti kebijakan pembatalan penginapan (detail ketentuan masih belum final). Jika tidak hadir (no-show), DP 30% hangus dan tidak dikembalikan."* |
| States | Skeleton / "Belum ada data pembayaran." / error validasi file (format/ukuran) atau tenggat terlewat / toast sukses "Bukti pembayaran DP terkirim dan menunggu verifikasi resepsionis." |
| Responsive | Mobile: kartu per reservasi/transaksi, form unggah bukti dalam bottom sheet / kartu penuh |

---

# 8. RECEPTIONIST DASHBOARD SPECIFICATION

**Referensi visual:** Referensi 2 (terbaru, `CONFIRMED`) · **Role:** `receptionist` · **Orientasi:** operasional harian. **Aturan inti (`CONFIRMED`):** Receptionist memverifikasi pembayaran **DP 30% secara manual** (bukti yang diunggah Customer **tidak** otomatis terverifikasi), menyetujui atau menolak secara manual, menetapkan unit kamar setelah DP terverifikasi secara *concurrency-safe*, mencatat **pelunasan sisa 70% saat check-in**, menangani pembatalan & `no_show` (DP 30% hangus saat `no_show`), serta sistem mencegah *double booking*. Layout & komposisi di bawah berstatus `PROPOSED` kecuali ditandai lain.

## 8.1 Layout Shell Staff (dipakai Receptionist & Admin, isi menu berbeda) (`PROPOSED`)
```text
┌───────────────────────────────────────────────────────────────────────────┐
│ (◉) ( ▣ Ringkasan ) ▤ Reservasi  ▦ Kamar  ◷ Jadwal  ▥ Kalender  Lainnya ▾ │
│                                             [🔍] [🔔•] [Avatar Nama ▾]    │
├───────────────────────────────────────────────────────────────────────────┤
│  Judul halaman + aksi utama                                               │
│  Konten kartu di atas --bg                                                │
└───────────────────────────────────────────────────────────────────────────┘
```
Logo bulat memakai monogram "I" `--accent`; label peran kecil di menu avatar ("Resepsionis").

## 8.2 Menu Receptionist (`PROPOSED`)
Desktop top nav: `Ringkasan` · `Reservasi` (badge `pending`) · `Kamar` · `Jadwal` (Check-in/Check-out) · `Kalender` · `Lainnya ▾` (`Data Tamu`, `Pembayaran`, `Notifikasi`).

## 8.3 Dashboard Overview — `/receptionist/dashboard`
| Aspek | Spesifikasi |
|---|---|
| Tujuan | Menampilkan pekerjaan operasional hari ini dan permintaan yang perlu ditangani |
| Layout | Baris 1: 4 Stat Card. Baris 2: **Antrean Verifikasi DP 30% & Permintaan Mendekati Tenggat** (7 kol, daftar bergaya Ref. 2 dengan tab `Verifikasi DP` · `Mendekati Tenggat`) + **Jadwal Hari Ini** (5 kol, tab Kedatangan/Keberangkatan + indikator batas `no_show` usulan `23.00` `PROPOSED`). Baris 3: Kalender mini (4 kol) + Aktivitas Operasional Terbaru (5 kol) + 2 Gauge Unit (3 kol) |
| Stat Card | `Menunggu Verifikasi DP` (`awaiting_verification`), `Menunggu DP 6 Jam` (`pending` + `unpaid`), `Kedatangan Hari Ini`, `Keberangkatan Hari Ini` *(plus ringkasan `Sedang Menginap` / `Dibersihkan`* di gauge/kamar)* |
| Gauge | `Unit Tersedia Hari Ini` dan `Unit Terisi Hari Ini` (dihitung dari reservasi aktif + status fisik unit; total unit dari data master) |
| Daftar antrean prioritas | Thumbnail tipe kamar, tipe kamar, kode, nama tamu, tanggal check-in–check-out, badge status pembayaran (`awaiting_verification` / `unpaid`), waktu kirim bukti atau sisa tenggat 6 jam (`CountdownDueBadge`), tombol `Periksa & Verifikasi` (untuk `awaiting_verification`) / `Detail` |
| Aktivitas terbaru | Dari `reservation_status_histories` & `payments`: verifikasi/penolakan DP, konfirmasi, pengajuan pembatalan Customer, pembatalan administratif, perpanjangan batas `no_show`, pelunasan 70%, check-in/out, & transisi sistem (`expired`/`no_show`) |
| Tindakan | `Periksa & Verifikasi` (ke Detail/Modal verifikasi DP), pencarian cepat kode reservasi (Spec §14.6), `Lihat semua` |
| Loading | Skeleton per kartu (independen) |
| Empty | Antrean verifikasi kosong: "Tidak ada bukti DP yang menunggu pemeriksaan." Jadwal kosong: "Tidak ada kedatangan hari ini." Gauge tanpa data unit: "Data unit kamar belum tersedia." |
| Error | Per kartu: pesan + `Coba lagi` |
| Responsive | Tablet: stat 2×2, daftar & jadwal bertumpuk, gauge 2 kolom. Mobile: urutan **Verifikasi DP → Jadwal hari ini → Stat → Gauge**; kalender disembunyikan (akses via menu) |

\* `checked_in` `PROPOSED`; `cleaning` ("Dibersihkan") `PROPOSED`/`TBD` (`BR-15`). Jam check-in/out resmi & batas final `no_show` tetap `TBD` (usulan `23.00` `PROPOSED`).

## 8.4 Manajemen Reservasi — `/receptionist/reservations`
| Aspek | Spesifikasi |
|---|---|
| Tujuan | Mengelola seluruh reservasi (Spec §14.7) |
| Layout | Tabs pil status (`Verifikasi DP` [`awaiting_verification`] · `Menunggu DP` [`pending`+`unpaid`] · `Dikonfirmasi` · `Sedang Menginap`* · `Pembatalan & No-Show` [`cancelled`/`no_show`/`expired`/`rejected`] · `Selesai` · `Semua`) + toolbar + tabel |
| Toolbar | Search kode/nama tamu, filter **Sumber Reservasi (`ONLINE` · `WALK_IN` · `WHATSAPP` — `CONFIRMED` `BR-17`)**, filter rentang tanggal (check-in), filter tipe kamar, filter status pembayaran agregat (`unpaid`/`awaiting_verification`/`dp_paid`/`paid`/`partially_refunded`/`refunded`), filter `Mendekati/Lewat Tenggat DP`, tombol **`Buat Reservasi (Walk-in / WhatsApp)`** (Accent) |
| Kolom tabel | Kode, **Sumber (`ONLINE`/`WALK_IN`/`WHATSAPP`)**, Tamu, Tipe kamar, Unit, Check-in, Check-out, Status Reservasi, Status Pembayaran, Tenggat / Batas Kedatangan, Sumber Batal *(bila `cancelled`: Customer vs Administratif)*, Aksi |
| Tindakan baris | `Detail`, `Verifikasi DP & Tetapkan Unit` (saat `pending` + `awaiting_verification`), `Tolak Bukti DP`, `Catat Pelunasan 70% & Check-in` (saat `confirmed`), `Batalkan Administratif` |
| Membuat reservasi `WALK_IN` / `WHATSAPP` (`CONFIRMED` — `BR-17`) | Tombol **`Buat Reservasi (Walk-in / WhatsApp)`** membuka halaman `/receptionist/reservations/new` (atau modal form): (1) pilih **Sumber Reservasi** (`WALK_IN` atau `WHATSAPP`, bersifat permanen setelah disimpan); (2) pilih tanggal `[check_in_date, check_out_date)`, jumlah tamu, dan **1 tipe kamar** (single-room `BR-09`, tanpa input jumlah kamar, dengan keterangan bahwa beberapa kamar dibuat melalui reservasi terpisah); (3) **cari & kaitkan akun Customer terdaftar secara opsional** (tidak wajib; `user_id` boleh `NULL`); (4) input wajib **Nama Tamu** (`guest_name`) & **Nomor Telepon** (`guest_phone`), serta **Email opsional** (`guest_email`) dan catatan; (5) ringkasan harga menampilkan Total, **DP 30% (tenggat 6 jam untuk `WHATSAPP`)**, dan **Sisa 70% saat check-in**; pada **`WALK_IN`** saat kedatangan, Receptionist dapat menyelesaikan DP 30% dan pelunasan 70% sekaligus sebagai **dua transaksi terpisah** (`CONFIRMED` `C-NEW-10`); menyimpan `created_by = receptionist.id` |
| States | Skeleton tabel / "Tidak ada reservasi sesuai filter." + `Reset filter` / error + coba lagi |
| Responsive | Tablet: sembunyikan Malam, Dibuat, Pembayaran. Mobile: daftar kartu + tombol filter membuka sheet |

## 8.5 Detail Reservasi — `/receptionist/reservations/[reservationId]`
| Aspek | Spesifikasi |
|---|---|
| Layout | Header (kode, **badge Sumber Reservasi `ONLINE`/`WALK_IN`/`WHATSAPP`**, badge status reservasi & badge status pembayaran terpisah, aksi kontekstual) + kiri: Data Reservasi (termasuk pembuat `created_by` & apakah terhubung akun Customer atau tamu tanpa akun), Data Tamu (`guest_name`, `guest_phone`, `guest_email`), Unit Kamar, **Panel Bukti Pembayaran DP** (pratinjau gambar/PDF bukti, metode, referensi, waktu kirim, & riwayat percobaan `rejected`); kanan: Ringkasan Biaya (Total, DP 30%, Sisa 70%, Tenggat 6 jam / Batas `no_show`) & Riwayat Transaksi (`DP`/`FINAL_SETTLEMENT`/`REFUND`); bawah: Timeline Riwayat Status (`USER` & `SYSTEM`, petugas + waktu) |
| Aksi kontekstual (sesuai status) | `pending` + `awaiting_verification` → **`Verifikasi DP & Tetapkan Unit`**, **`Tolak Bukti DP`** (alasan wajib), `Tolak Reservasi`, `Batalkan Administratif`. `pending` + `unpaid` → `Tolak Reservasi`, `Batalkan Administratif` *(indikator sisa waktu 6 jam / kedaluwarsa)*. `confirmed` → `Ubah Unit`, **`Perpanjang Batas Kedatangan`** (alasan wajib + audit), **`Catat Pelunasan 70% & Check-in`**, `Batalkan Administratif` (alasan wajib). `checked_in`* → `Check-out`*. `cancelled` (dengan DP terverifikasi) → tampilkan sumber pembatalan (`Pengajuan Customer` vs `Administratif`) + panel tindak lanjut `REFUND` *(tombol catat `REFUND` untuk Receptionist masih `TBD`)*. `no_show` → baca saja + banner "DP 30% hangus sesuai ketentuan (`CONFIRMED`) — refund tidak tersedia". Status terminal lain (`expired`/`rejected`/`checked_out`) → baca saja |
| Data | Semua field `reservations` (termasuk `dp_amount_snapshot`, `remaining_amount_snapshot`, `dp_due_at`, `arrival_deadline_at`, audit perpanjangan deadline, `cancellation_source`, audit check-in/out) + ledger `payments` + histori status |
| Error | 404 not found; 409 konflik (unit bentrok atau status sudah diubah petugas lain / scheduled job `expired`/`no_show`) → banner "Reservasi ini telah diperbarui." + `Muat ulang` |

## 8.6 Verifikasi DP 30%, Penolakan Bukti, & Konfirmasi Reservasi (`CONFIRMED` alur, UI `PROPOSED`)
| Alur / Modal | Spesifikasi |
|---|---|
| **Prinsip wajib (`CONFIRMED`)** | Bukti yang diunggah Customer berstatus `pending_verification` dan **belum** dianggap pembayaran terverifikasi sebelum Receptionist memeriksa mutasi dan menekan verifikasi manual |
| **Modal Verifikasi DP & Tetapkan Unit** | (1) Pratinjau file bukti transfer/QRIS (`PaymentProofPreview`), metode, nomor referensi, & nominal exact **DP 30%** (`dp_amount_snapshot`); (2) **Pilih maksimal 1 unit kamar (`room_unit_id`, single-select — `BR-09` `CONFIRMED`)** — hanya unit tipe sama yang bebas overlap `[check_in_date, check_out_date)`; (3) Catatan internal opsional; (4) Tombol `Verifikasi DP & Konfirmasi` (Accent, dengan `idempotency_key`) → dalam 1 transaksi *concurrency-safe*: `payments -> verified` (`verified_by`, `verified_at`), `payment_status -> dp_paid`, `status -> confirmed`, simpan 1 `room_unit_id` & `arrival_deadline_at` (usulan `23.00` `PROPOSED`) |
| **Modal Tolak Bukti DP (Terpisah dari Tolak Reservasi)** | Jika bukti buram/nominal kurang/mutasi tidak ditemukan: field **alasan penolakan bukti wajib** (`rejection_reason`) + tombol `Tolak Bukti DP` (Danger). Efek: record `payments -> rejected` (tetap tersimpan untuk audit), `payment_status -> unpaid`, reservasi tetap `pending` agar Customer dapat mengunggah ulang bukti baru sebelum tenggat 6 jam (atau *grace window* `TBD`) |
| **Penanganan Konflik (409)** | Jika unit baru saja dipakai atau reservasi sudah berubah status (`cancelled`/`expired`), tampilkan pesan konflik jelas & muat ulang data terbaru |
| **Tanpa unit tersedia** | Tombol konfirmasi nonaktif + pesan "Tidak ada unit {tipe} yang tersedia pada tanggal ini." |

## 8.7 Penolakan Reservasi (modal Danger) (`CONFIRMED` kewenangan penolakan manual, UI `PROPOSED`)
- Field **alasan penolakan wajib** (textarea, min. 10 karakter — `PROPOSED`), daftar alasan cepat opsional (`PROPOSED`: "Kamar penuh", "Data tidak lengkap", "Lainnya").
- Konfirmasi ganda: "Tolak reservasi {kode}? Tindakan ini akan memberi tahu pelanggan."
- Sukses: status `rejected`, toast, timeline mencatat alasan & petugas.

## 8.8 Penentuan / Perubahan Unit Kamar (`CONFIRMED` maksimal 1 unit per reservasi `BR-09` & anti-*double booking*, UI `PROPOSED`)
- Tersedia dari Verifikasi DP/Konfirmasi (wajib memilih tepat 1 unit `room_unit_id`) dan dari Detail untuk status `confirmed` (ubah ke 1 unit pengganti, mis. unit mendadak perawatan — `PROPOSED`). **Satu reservasi hanya dapat ditetapkan ke maksimal satu unit kamar (`BR-09` `CONFIRMED`); tidak ada multi-select unit.**
- Tampilan pemilih: grid unit single-select (nomor besar, badge status, ketersediaan interval `[check_in_date, check_out_date)`) atau combobox di mobile.
- Validasi anti-*double booking* di backend (`CONFIRMED`); UI selalu menampilkan hasil terbaru dan menangani 409.

## 8.9 Kalender Reservasi — `/receptionist/calendar`
| Aspek | Spesifikasi |
|---|---|
| Tujuan | Melihat kedatangan, keberangkatan, dan okupansi per tanggal |
| Layout | Desktop: kalender bulan (Ref. 2) + panel agenda tanggal terpilih. Tampilan alternatif **timeline unit × tanggal** (`PROPOSED`, fase lanjut) |
| Indikator | Titik `--accent` = ada kedatangan; titik `--muted` = keberangkatan; angka jumlah pada hover/fokus; hari ini dilingkari; tanggal terpilih pil `--accent` |
| Interaksi | Klik tanggal → agenda; navigasi bulan; tombol `Hari ini`; keyboard panah antar tanggal |
| Responsive | Mobile: strip minggu horizontal + daftar agenda di bawah |

## 8.10 Jadwal Check-in, Pelunasan 70%, & Penanganan No-Show — `/receptionist/arrivals`
- Daftar reservasi `confirmed` dengan check-in pada tanggal terpilih (default hari ini), filter tanggal, pencarian kode, dan indikator **batas waktu kedatangan (`arrival_deadline_at`, usulan awal `23.00` waktu lokal properti `PROPOSED` — bukan keputusan operasional final)**.
- Kolom: Kode, Tamu, Tipe/Unit, Malam, Status Pembayaran (`dp_paid`), Sisa 70%, Batas Kedatangan, Aksi (`Catat Pelunasan 70% & Check-in`, `Perpanjang Batas Kedatangan`).
- **Modal Check-in & Pelunasan 70% (`CONFIRMED` pelunasan 70%):** verifikasi data tamu & kesiapan unit (`available`), ringkasan DP 30% yang sudah terverifikasi + **form pencatatan pelunasan sisa 70%** (`remaining_amount_snapshot`, metode `cash`/`bank_transfer`/`qris`, `reference_number` wajib untuk non-tunai, `idempotency_key`), catatan petugas → mengubah `payment_status -> paid`, `status -> checked_in`, `rooms.status -> occupied`, serta mencatat `checked_in_at` & `checked_in_by`.
- **Modal Perpanjang Batas Kedatangan (`ExtendDeadlineDialog` — `PROPOSED`):** tersedia sebelum `no_show` terjadi; menampilkan batas kedatangan saat ini, input waktu batas baru, dan **alasan perpanjangan wajib**; menyimpan audit (`deadline_extended_by`, `deadline_extended_at`, `deadline_extension_reason`) ke histori.
- **Penanganan `no_show`:** reservasi yang melewati `arrival_deadline_at` berpindah menjadi `no_show`, unit dilepaskan agar dapat dijual kembali bila tidak konflik, dan menampilkan label **"DP 30% hangus (`CONFIRMED`)"** tanpa tombol refund.
- Jam check-in resmi & kebijakan kedatangan terlambat tetap **`TBD`**; UI membaca dari `property_settings` dan tidak meng-hardcode jam.

## 8.11 Jadwal Check-out — `/receptionist/departures`
- Daftar `checked_in`* dengan check-out pada tanggal terpilih.
- Modal Check-out: ringkasan menginap, sisa tagihan (jika ada), catatan; setelah check-out status unit mengikuti proses operasional (Spec §5.6; detail `TBD`).
- Jam check-out resmi **`TBD`**.

## 8.12 Status & Ketersediaan Kamar — `/receptionist/rooms`
| Aspek | Spesifikasi |
|---|---|
| Tujuan | Melihat status unit dan ketersediaan per tanggal |
| Layout | Ringkasan 5 status fisik (`Tersedia`, `Terisi`, `Dibersihkan`*, `Perawatan`, `Nonaktif`) + filter tipe kamar & tanggal + grid kartu unit (nomor besar, tipe, badge status, tamu saat ini bila terisi) |
| Tindakan | `Lihat reservasi terkait`. Mengubah status operasional unit (`cleaning -> available`, `available <-> maintenance`) = **`TBD`** (`BR-15`/`BR-16`); tombol aksi hanya diaktifkan setelah disetujui |
| Responsive | Desktop 6 kolom kartu unit, tablet 4, mobile 2 |

## 8.13 Data Tamu — `/receptionist/guests`
- "Data Tamu/Pelanggan (sesuai izin)" (Spec §13.3) → **cakupan & izin `TBD`**.
- Usulan (`PROPOSED`): daftar baca saja nama, telepon, email, jumlah reservasi, reservasi terakhir; detail tamu menampilkan riwayat reservasi. Tidak ada edit/hapus akun pelanggan.

## 8.14 Verifikasi DP, Pelunasan 70%, & Refund — `/receptionist/payments`
| Aspek | Spesifikasi |
|---|---|
| Status fitur | DP 30%, verifikasi DP manual Receptionist, pelunasan 70% saat check-in, DP hangus saat `no_show`, aturan refund 24 jam/properti 100%, transaksi `REFUND` tersendiri, alur Receptionist mengajukan → Admin menyetujui/menolak, & `audit_logs` **`CONFIRMED`**; metode per tahap **`PROPOSED`**; SLA pemrosesan refund **`TBD`** |
| Layout | Tabs pil: `Antrean Verifikasi DP` (`pending_verification`) · `Pelunasan Check-in (70%)` (`dp_paid`) · `Riwayat Pembayaran & Refund` (`verified`/`rejected`/`void`) |
| Form Pelunasan 70% | Kode reservasi, Total tagihan, DP 30% terverifikasi, **Sisa 70%** (terisi otomatis `remaining_amount_snapshot`), Metode (`cash`/`bank_transfer`/`qris`), Nomor referensi (wajib non-tunai), Tanggal bayar, Catatan, `idempotency_key` |
| Pencatatan & Pengajuan `REFUND` (`CONFIRMED` kewenangan `C-NEW-9`) | Hanya tersedia pada reservasi berstatus **`cancelled`** yang memiliki pembayaran terverifikasi. **Receptionist mengajukan** permohonan transaksi `REFUND` (`RefundRequestDialog` → `pending_approval`, mengisi nominal, alasan wajib, & `requested_by`); **Admin yang menyetujui atau menolak** pengajuan tersebut pada `/admin/payments`. **Wajib diblokir/tidak tersedia pada reservasi `no_show`** (`CONFIRMED` — DP hangus) |
| Sukses / Error | Toast sukses menyebut kode & jenis transaksi; error 409 jika sudah diproses (idempotency) atau nominal tidak cocok; tidak ada tombol hapus baris pembayaran (jejak audit) |

## 8.15 Notifikasi Operasional — `/receptionist/notifications`
- Isi usulan: permintaan reservasi baru (`pending`), reservasi diubah petugas lain, kedatangan/keberangkatan hari ini.
- Kanal in-app **`TBD`**; badge pada menu Reservasi berbasis hitungan `pending` tetap dapat ditampilkan karena berasal dari data reservasi.

---

# 9. ADMIN DASHBOARD SPECIFICATION

**Referensi visual:** Referensi 2 (terbaru, `CONFIRMED`) · **Role:** `admin` · **Orientasi:** pengawasan, administrasi data master, laporan. **Prinsip data (`CONFIRMED`):** seluruh statistik/grafik berasal dari database aktual (tanpa mengarang angka bisnis), grafik sederhana menggunakan SVG/CSS internal tanpa dependency baru (`CONFIRMED` D8). Layout & komposisi di bawah berstatus `PROPOSED` kecuali ditandai lain.

## 9.1 Menu Admin (`PROPOSED`)
Desktop top nav: `Ringkasan` · `Reservasi` · `Pembayaran` · `Kamar ▾` (Tipe Kamar, Unit Kamar, Fasilitas) · `Pengguna` · `Laporan` · `Lainnya ▾` (Pengaturan `TBD`, Notifikasi).
Mobile/tablet: drawer berkelompok **Operasional** (Reservasi, Pembayaran) · **Data Master** (Tipe Kamar, Unit Kamar, Fasilitas) · **Pengguna** · **Analitik** (Laporan) · **Sistem** (Pengaturan `TBD`).

## 9.2 Dashboard Overview — `/admin/dashboard`
| Aspek | Spesifikasi |
|---|---|
| Tujuan | Gambaran menyeluruh kinerja dan kondisi data (Spec §14.10) |
| Layout | Baris 1: 4 Stat Card + selektor periode. Baris 2: Grafik Reservasi (7 kol) + Shortcut Card Laporan dengan grid 2×2 mini stat (5 kol). Baris 3: Reservasi Terbaru (8 kol) + Gauge Unit (4 kol) |
| Stat Card | `Total Reservasi (periode)`, `Menunggu Verifikasi DP` (`awaiting_verification`), `Total Pembayaran Terverifikasi (periode)`* *(DP 30% + pelunasan 70% - refund)*, `Unit Kamar Aktif` |
| Mini stat (shortcut) | `Total Pelanggan`, `Total Resepsionis`, `Tipe Kamar Aktif`, `Fasilitas Aktif` |
| Grafik | Batang bertumpuk sederhana reservasi per hari/minggu/bulan menurut status (**SVG/CSS internal tanpa dependency chart baru**, responsif + label/angka alternatif — `CONFIRMED` D8); selektor `Mingguan/Bulanan` (`PROPOSED`) |
| Data | **Seluruhnya dari database**. Tidak ada angka placeholder; tanpa data → "Belum ada data untuk periode ini." |
| Tindakan | `Lihat Laporan`, `Lihat semua reservasi`, pintasan data master |
| States | Skeleton per kartu; grafik kosong menampilkan sumbu + pesan; error per kartu |
| Responsive | Tablet: stat 2×2, grafik penuh lebar. Mobile: stat 2×2, grafik disederhanakan (7 batang, legend di bawah), reservasi terbaru sebagai daftar |

\* "Pembayaran Diterima" hanya dari pembayaran tervalidasi; definisi pendapatan (termasuk pajak/biaya) **`TBD`**.

## 9.3 Statistik & Laporan — `/admin/reports`
Tabs pil: `Reservasi` · `Pendapatan` · `Pelanggan` · `Okupansi`. Filter global: rentang tanggal (wajib), status, tipe kamar.

| Tab | Isi | Status |
|---|---|---|
| Reservasi | Jumlah per 8 status (`pending`, `confirmed`, `rejected`, `expired`*, `cancelled` [pecah Customer vs Administratif], `checked_in`, `checked_out`, `no_show`), **rekap per sumber reservasi (`ONLINE` · `WALK_IN` · `WHATSAPP` — `CONFIRMED` `BR-17`)**, tren per periode, tabel transaksi (filter `booking_source`) | `PROPOSED` (FR-021) / `CONFIRMED` (sumber `BR-17`) |
| Pendapatan | Rincian DP 30% terverifikasi, pelunasan 70% terverifikasi, total transaksi `REFUND`, DP hangus `no_show`, dan saldo bersih per metode (`cash`/`bank_transfer`/`qris`) | `PROPOSED`; definisi pendapatan & pajak `TBD` |
| Pelanggan | Pelanggan baru per periode, pelanggan dengan reservasi terbanyak | `PROPOSED` |
| Okupansi | Unit-malam terisi ÷ unit-malam tersedia per periode/tipe | `PROPOSED`; rumus final `TBD` |
| Ekspor/Cetak | Tombol `Ekspor` | **`TBD`** (format PDF/Excel belum diputuskan; tombol tidak dibuat sebelum disetujui) |

Setiap grafik dibuat dengan **SVG/CSS internal tanpa dependency chart baru** (`CONFIRMED` D8), responsif, dan wajib disertai informasi alternatif berupa angka, label, atau tabel ringkas (aksesibilitas).

## 9.4 Manajemen Pengguna — `/admin/users`
| Aspek | Spesifikasi |
|---|---|
| Tujuan | Mengelola akun (FR-017) |
| Layout | Tabs: `Semua` · `Pelanggan` (`/admin/users?role=customer`) · `Resepsionis` · `Admin`; toolbar search nama/email + filter status aktif |
| Kolom | Nama, Email, Telepon, Role (badge), Status (Aktif/Nonaktif), Bergabung, Aksi |
| Tindakan | `Tambah Pengguna` (hanya role `receptionist`/`admin` — Spec §5.1), `Detail`, `Ubah`, `Nonaktifkan/Aktifkan` |
| Aturan | Registrasi publik hanya menghasilkan `customer` (`CONFIRMED`); Admin tidak dapat menonaktifkan dirinya sendiri (`PROPOSED`); hapus permanen tidak disediakan, gunakan nonaktif (`PROPOSED`); reset password oleh Admin `TBD` |
| Manajemen Customer | Detail pelanggan + riwayat reservasi; ubah data pelanggan oleh Admin "sesuai kebijakan" `TBD` |
| Manajemen Receptionist | Tambah, ubah, nonaktifkan akun resepsionis; lihat aktivitas terakhir (dari histori) `PROPOSED` |
| States | Sukses: "Akun {nama} berhasil dibuat." Error: email sudah terdaftar (Spec §5.1) |
| Responsive | Mobile: daftar kartu; form tambah sebagai halaman penuh `/admin/users/new` |

## 9.5 Manajemen Tipe Kamar — `/admin/room-types`
- Grid kartu (foto, nama, kapasitas, harga/malam, jumlah unit, status aktif) + tampilan tabel.
- Form (Spec §14.11): Nama, Deskripsi, Harga per malam (numerik IDR), Kapasitas, Foto (target storage **Cloudflare R2 `CONFIRMED`** — konfigurasi kredensial & integrasi upload belum dilakukan), Fasilitas (multi-select dari master), Status aktif.
- Perubahan harga oleh Admin **`PROPOSED`**; UI menampilkan catatan "Perubahan harga tidak memengaruhi reservasi yang sudah dibuat (snapshot)."
- Nonaktifkan tipe yang masih memiliki reservasi aktif → peringatan (`PROPOSED`).

## 9.6 Manajemen Unit Kamar — `/admin/rooms`
- Tabel/grid: Nomor kamar (unik), Tipe kamar, Status operasional (`PROPOSED` enum), Catatan perawatan.
- Tindakan: `Tambah Unit`, `Ubah`, `Nonaktifkan`. Validasi nomor unik.
- Filter tipe & status; ringkasan jumlah per status di atas.

## 9.7 Manajemen Fasilitas — `/admin/facilities`
- Daftar: Nama, Deskripsi, Status aktif, Dipakai oleh N tipe kamar.
- Tindakan: `Tambah`, `Ubah`, `Nonaktifkan` (FR-020). Fasilitas tidak dikarang; isi dari Admin.

## 9.8 Monitoring Reservasi — `/admin/reservations`
- Tabel seperti §8.4 dengan cakupan seluruh reservasi, mode **monitoring** berbasis model **1 reservasi = 1 unit (`BR-09` `CONFIRMED`)** dan **multi-channel (`BR-17` `CONFIRMED`)**: menampilkan kolom **Sumber Reservasi (`ONLINE`, `WALK_IN`, `WHATSAPP`)** dan pembuat (`created_by`), **filter berdasarkan `ONLINE`, `WALK_IN`, dan `WHATSAPP`**, 1 tipe kamar, maksimal 1 `room_unit_id`, status reservasi, status pembayaran agregat, sumber pembatalan `CUSTOMER` vs `RECEPTIONIST_ADMIN`, indikator `expired` / `no_show`, dan audit perpanjangan batas kedatangan. Laporan dan statistik di §9.2–§9.3 juga menghitung 1 reservasi = 1 unit (tanpa baris sub-item multi-kamar) serta menyediakan filter/ringkasan per sumber reservasi.
- **Batas kewenangan operasional Admin (`TBD`):** Verifikasi/penolakan bukti DP, konfirmasi/penolakan reservasi, pembatalan administratif, perpanjangan batas `no_show`, pencatatan pelunasan 70%, dan check-in/out oleh Admin masih berstatus **`TBD`** (*Sesuai kebijakan* di Spec §3.2) — **secara default tombol aksi operasional tersebut TIDAK ditampilkan pada Dashboard Admin** agar tidak memberikan kewenangan baru tanpa keputusan bisnis. Penetapan unit kamar oleh Admin tercantum `Ya` di Spec §3.2 (`CONFIRMED`).
- Detail: `/admin/reservations/[reservationId]` (baca + pratinjau bukti DP + ledger transaksi + timeline `USER`/`SYSTEM`).

## 9.9 Monitoring Pembayaran & Persetujuan Refund — `/admin/payments`
- Tabs pil: `Semua` · `Antrean Persetujuan Refund` (`pending_approval`) · `DP 30%` · `Pelunasan 70%` · `Refund` · `Void`.
- Tabel: Tanggal, Kode reservasi, Jenis (`DP`/`FINAL_SETTLEMENT`/`REFUND`), Nominal, Metode, Status Transaksi (`pending_verification`/`pending_approval`/`verified`/`rejected`/`void`), Petugas pengaju/verifikasi/penyetuju, Referensi, & Alasan (tolak/refund/void).
- Filter periode/jenis/metode/status; ringkasan total DP, pelunasan, refund, dan saldo bersih.
- **Persetujuan Transaksi `REFUND` 2-Tahap (`CONFIRMED` v1.6; SLA pemrosesan refund `TBD`):** Admin meninjau pengajuan `REFUND` dari Receptionist (`pending_approval`) pada `RefundApprovalDialog` lalu **Menyetujui** (`verified`, mengisi metode, referensi non-tunai, `approved_by`, `approved_at`) atau **Menolak** (`rejected` + alasan wajib), seluruhnya tercatat di **`audit_logs`**. Hanya sah untuk reservasi `cancelled` yang memenuhi syarat refund (**Customer ≥ 24 jam** atau **pembatalan properti** = 100%); **wajib diblokir/ditolak pada `no_show` (DP 30% hangus) dan pembatalan Customer `< 24 jam` (0%)** (`CONFIRMED`).
- **Koreksi `void` (`PROPOSED`):** Khusus Admin dengan alasan wajib (tanpa hard delete).

## 9.10 Pengaturan Properti — `/admin/settings` (**`TBD`**)
Isi pengaturan belum final (Spec §13.3). Kandidat (`PROPOSED`/`TBD`, tidak dikarang atau dikunci): profil properti (nama, alamat `[ISI ...]`, WhatsApp `[ISI ...]`), rekening transfer & QRIS properti (`[ISI ...]`), **konfigurasi jam check-in/check-out** (nilai resmi `TBD`, bukan hardcoded), serta **konfigurasi batas kedatangan `no_show`** (usulan awal `23.00` waktu lokal properti `PROPOSED`). Halaman tidak dibangun sebelum disetujui.

## 9.11 Perbedaan Receptionist vs Admin (Ringkas)
| Aspek | Receptionist | Admin |
|---|---|---|
| Fokus | Operasional harian: antrean verifikasi DP 30%, kedatangan/pelunasan 70%, kamar hari ini | Pengawasan periode, tren, monitoring kas/refund, data master & pengguna |
| Stat utama | Verifikasi DP, Menunggu DP 6 jam, Kedatangan, Keberangkatan | Total reservasi, Verifikasi DP, Total pembayaran terverifikasi, Unit aktif |
| Grafik | Opsional (kedatangan vs keberangkatan) | Grafik reservasi, rasio `expired`/`cancelled`/`no_show`, & laporan |
| Kalender | Operasional (aksi kedatangan/keberangkatan & `no_show`) | Monitoring (baca) |
| Data master | Tidak (ubah status operasional unit: `TBD`) | Penuh (tipe kamar & harga, unit kamar, fasilitas, pengguna) |
| Aksi reservasi & pembayaran | Verifikasi/tolak bukti DP (`CONFIRMED`), tetapkan unit (`CONFIRMED`), pelunasan 70% & check-in (`CONFIRMED`), check-out, batal administratif, perpanjang `no_show` | Monitoring penuh, tetapkan unit (`CONFIRMED`), transaksi `REFUND` khusus `cancelled` & `void` (`PROPOSED`); aksi operasional harian lainnya **`TBD`** (disembunyikan default) |

---

# 10. NAVIGATION AND ROUTE STRUCTURE

> Seluruh route berikut adalah **rancangan (`PROPOSED`)**. Tidak ada file route yang dibuat. Landing page `/` tetap seperti sekarang; tautan "Login petugas" di Footer tetap kosong sampai diputuskan.

## 10.1 Struktur Folder App Router (Rancangan)
```text
app/
  page.js                      ← landing page (TIDAK DIUBAH)
  (auth)/login/page.js         → /login
  (auth)/register/page.js      → /register
  (auth)/forgot-password/...   → /forgot-password   (TBD)
  customer/layout.js           ← shell Customer + guard role
  customer/dashboard/...       receptionist/layout.js  admin/layout.js
```

## 10.2 Route Publik & Autentikasi
| Route | Role | Halaman | Tujuan | Navigasi dari | Auth |
|---|---|---|---|---|---|
| `/` | Semua | Landing page | Informasi publik | — | Tidak |
| `/login` | Visitor | Login | Masuk semua role, redirect sesuai role | Landing (penempatan tautan `TBD`), Footer "Login petugas" (`TBD`) | Tidak (pengguna login diarahkan ke dashboard) |
| `/register` | Visitor | Registrasi | Daftar sebagai `customer` | `/login` | Tidak |
| `/forgot-password`, `/reset-password` | Visitor | Reset password | — | `/login` | Tidak — **`TBD`** |

Redirect setelah login (`PROPOSED`): `customer` → `/customer/dashboard`, `receptionist` → `/receptionist/dashboard`, `admin` → `/admin/dashboard`.

## 10.3 Route Customer
| Route | Halaman | Tujuan | Navigasi dari | Auth |
|---|---|---|---|---|
| `/customer/dashboard` | Dashboard | Overview | Rail/bottom nav "Beranda" | Ya (`customer`) |
| `/customer/reservations` | Reservasi Aktif | Daftar reservasi berjalan | Nav "Reservasi" | Ya |
| `/customer/reservations/new` | Buat Reservasi | Ajukan permintaan | CTA "Buat Reservasi", nav "Buat" | Ya |
| `/customer/reservations/[reservationId]` | Detail Reservasi | Detail milik sendiri | Kartu reservasi, notifikasi | Ya + kepemilikan |
| `/customer/history` | Riwayat Reservasi | Reservasi selesai | Tab di Reservasi | Ya |
| `/customer/payments` | Informasi & Unggah Bukti Pembayaran | Ringkasan DP 30%/sisa 70%, unggah bukti DP, & riwayat transaksi | Rail "Pembayaran", tab Detail | Ya |
| `/customer/notifications` | Notifikasi | Hasil konfirmasi | Lonceng, nav | Ya — tabel `notifications` `CONFIRMED` |
| `/customer/profile` | Profil | Kelola profil | Avatar, nav "Profil" | Ya |

## 10.4 Route Receptionist
| Route | Halaman | Tujuan | Navigasi dari | Auth |
|---|---|---|---|---|
| `/receptionist/dashboard` | Ringkasan | Operasional hari ini | Top nav | Ya (`receptionist`) |
| `/receptionist/reservations` | Manajemen Reservasi | Daftar & filter (termasuk sumber `ONLINE`/`WALK_IN`/`WHATSAPP`) | Top nav, stat card | Ya |
| `/receptionist/reservations/new` | Buat Reservasi Tamu | Buat reservasi `WALK_IN` / `WHATSAPP` single-room (`CONFIRMED` `BR-17`) | Tombol di Manajemen Reservasi | Ya |
| `/receptionist/reservations/[reservationId]` | Detail Reservasi | Verifikasi DP/tolak/unit/pelunasan/batal/perpanjang `no_show` | Tabel, daftar antrean | Ya |
| `/receptionist/calendar` | Kalender | Kedatangan/keberangkatan per tanggal | Top nav | Ya |
| `/receptionist/arrivals` | Jadwal Check-in | Proses kedatangan | Top nav "Jadwal" | Ya |
| `/receptionist/departures` | Jadwal Check-out | Proses keberangkatan | Top nav "Jadwal" | Ya |
| `/receptionist/rooms` | Status Kamar | Status & ketersediaan unit | Top nav, gauge | Ya |
| `/receptionist/guests` | Data Tamu | Data pelanggan sesuai izin | Lainnya | Ya — cakupan `TBD` |
| `/receptionist/payments` | Pembayaran | Catat pembayaran | Lainnya, Detail | Ya — kebijakan `TBD` |
| `/receptionist/notifications` | Notifikasi | Notifikasi operasional | Lonceng | Ya — tabel `notifications` `CONFIRMED` |
| `/receptionist/profile` | Profil | Profil sendiri | Avatar | Ya — "sesuai kebijakan" `TBD` |

## 10.5 Route Admin
| Route | Halaman | Tujuan | Navigasi dari | Auth |
|---|---|---|---|---|
| `/admin/dashboard` | Ringkasan | Pengawasan | Top nav | Ya (`admin`) |
| `/admin/reports` | Laporan & Statistik | Reservasi, pendapatan, pelanggan, okupansi | Top nav, shortcut card | Ya |
| `/admin/reservations` | Monitoring Reservasi | Pantau reservasi | Top nav | Ya |
| `/admin/reservations/[reservationId]` | Detail Reservasi | Detail + timeline | Tabel | Ya |
| `/admin/payments` | Monitoring Pembayaran | Pantau pembayaran | Top nav | Ya |
| `/admin/users` | Manajemen Pengguna | Semua akun (filter role) | Top nav | Ya |
| `/admin/users/new` | Tambah Pengguna | Buat akun staf | Tombol tambah | Ya |
| `/admin/users/[userId]` | Detail Pengguna | Lihat/ubah/nonaktifkan | Tabel | Ya |
| `/admin/room-types` | Tipe Kamar | CRUD tipe kamar | Menu Kamar | Ya |
| `/admin/room-types/[roomTypeId]` | Detail/Ubah Tipe | Form tipe kamar | Kartu tipe | Ya |
| `/admin/rooms` | Unit Kamar | CRUD unit | Menu Kamar | Ya |
| `/admin/facilities` | Fasilitas | CRUD fasilitas | Menu Kamar | Ya |
| `/admin/notifications` | Notifikasi | — | Lonceng | Ya — tabel `notifications` `CONFIRMED` |
| `/admin/settings` | Pengaturan | — | Lainnya | Ya — **`TBD`** |
| `/admin/profile` | Profil | Profil sendiri | Avatar | Ya |

## 10.6 Diagram Navigasi
```mermaid
flowchart TD
    L["/ Landing (tidak diubah)"] --> LG["/login"]
    LG --> RG["/register"]
    LG -->|customer| CD["/customer/dashboard"]
    LG -->|receptionist| RD["/receptionist/dashboard"]
    LG -->|admin| AD["/admin/dashboard"]

    CD --> CR["/customer/reservations"]
    CD --> CN["/customer/reservations/new"]
    CR --> CX["/customer/reservations/[id]"]
    CR --> CH["/customer/history"]
    CD --> CP["/customer/payments"]
    CD --> CPF["/customer/profile"]

    RD --> RR["/receptionist/reservations"]
    RR --> RX["/receptionist/reservations/[id]"]
    RX --> MC["Modal Verifikasi DP & Tetapkan Unit"]
    RX --> MT["Modal Tolak Bukti DP / Tolak Reservasi"]
    RD --> RA["/receptionist/arrivals"]
    RD --> RE["/receptionist/departures"]
    RD --> RK["/receptionist/rooms"]
    RD --> RC["/receptionist/calendar"]

    AD --> AR["/admin/reports"]
    AD --> AU["/admin/users"]
    AD --> AT["/admin/room-types"]
    AD --> AM["/admin/rooms"]
    AD --> AF["/admin/facilities"]
    AD --> AV["/admin/reservations"]
    AD --> AP["/admin/payments"]
```

## 10.7 Aturan Akses Route (`PROPOSED`, prinsip `CONFIRMED`)
- Semua route `/customer/*`, `/receptionist/*`, `/admin/*` membutuhkan database-backed session yang valid (HTTP-only cookie).
- Role yang salah → halaman **403 "Anda tidak memiliki akses ke halaman ini."** dengan tombol ke dashboard role sendiri.
- Tidak login → redirect ke `/login?next={route}`.
- Guard di UI **tidak menggantikan** otorisasi backend (Spec §3.2 `CONFIRMED`).

---

# 11. ROLE AND PERMISSION MATRIX

Sumber: Spec §3.2, §3.3, §5.1, FR-017–FR-021. "Sesuai kebijakan" di Spec dicatat sebagai **`TBD`**.

## 11.1 Menu yang Dapat Diakses
| Menu | Customer | Receptionist | Admin |
|---|---|---|---|
| Dashboard role sendiri | Ya | Ya | Ya |
| Buat Reservasi (`ONLINE` vs `WALK_IN`/`WHATSAPP`) | Ya (`ONLINE` saja, `CONFIRMED`) | Ya (`WALK_IN` & `WHATSAPP`, `CONFIRMED` `BR-17`) | Backup `WALK_IN`/`WHATSAPP`: `TBD` |
| Reservasi | Milik sendiri | Seluruh reservasi | Seluruh reservasi (monitoring) |
| Kalender / Jadwal check-in/out | Tidak | Ya | Kalender baca `PROPOSED`; aksi `TBD` |
| Status Kamar | Tidak | Ya (baca) | Ya (kelola via Unit Kamar) |
| Data Tamu / Pelanggan | Tidak | Sesuai izin `TBD` | Ya |
| Pembayaran & Refund | Milik sendiri (lihat & unggah bukti DP 30%) | Verifikasi DP, pelunasan 70%, & ajukan `REFUND` (`CONFIRMED`) | Monitoring, setujui/tolak `REFUND` (`CONFIRMED`), & `void` (`PROPOSED`) |
| Tipe Kamar / Fasilitas | Tidak (lihat publik) | Tidak | Ya |
| Unit Kamar (kelola) | Tidak | Sesuai kebijakan `TBD` | Ya |
| Pengguna | Tidak | Tidak | Ya |
| Laporan keseluruhan | Tidak | Terbatas/`TBD` | Ya |
| Pengaturan Sistem | Tidak | Tidak | `TBD` |
| Profil sendiri | Ya | Sesuai kebijakan `TBD` | Sesuai kebijakan `TBD` |

## 11.2 Operasi Data (Lihat / Buat / Ubah / Hapus)
| Data | Customer | Receptionist | Admin |
|---|---|---|---|
| Reservasi | L: milik sendiri (`CONFIRMED`) · B: permintaan `ONLINE` single-room berstatus awal `pending`, DP 30%, tenggat 6 jam (`CONFIRMED`) · Batal: ajukan batal sebelum menginap pada `pending`/`confirmed` meski DP sudah dibayar (`CONFIRMED`, `CUSTOMER`) · U status lain/H: tidak (`CONFIRMED`) | L: semua (`CONFIRMED`) · B: `WALK_IN` & `WHATSAPP` single-room (`CONFIRMED` `BR-17`, `user_id` nullable, identitas tamu wajib, `created_by = receptionist.id`) · U: verifikasi DP & tetapkan maks. 1 unit (`CONFIRMED`), tolak (`CONFIRMED`), batal administratif (`PROPOSED`), perpanjang `no_show` (`PROPOSED`), check-in 70% (`CONFIRMED`) & check-out (`PROPOSED`) · H: tidak | L: semua + filter `booking_source` (`CONFIRMED`) · U: penetapan maks. 1 unit (`CONFIRMED` Spec §3.2); aksi operasional harian lain (`TBD` — disembunyikan default) · H: tidak |
| Unit pada reservasi | L: setelah ditetapkan (`CONFIRMED`) | B/U: Ya (`CONFIRMED` — anti-*double booking*) | B/U: Ya (`CONFIRMED` — anti-*double booking*) |
| Pembayaran & Refund | L: milik sendiri (`CONFIRMED`) · B: unggah/unggah ulang bukti DP 30% non-tunai (`PROPOSED`, `pending_verification`, Cloudflare R2 `CONFIRMED`, bukan terverifikasi) · U/H: tidak | L: semua (`CONFIRMED`) · Verifikasi/tolak DP manual: Ya (`CONFIRMED`) · Catat pelunasan 70% saat check-in (atau 2 transaksi `DP`+`70%` pada `WALK_IN`): Ya (`CONFIRMED`) · **Ajukan permohonan `REFUND`**: Ya (`CONFIRMED`, khusus `cancelled` yang memenuhi syarat Customer ≥ 24 jam atau properti; ditolak pada `no_show` & `< 24 jam`) · Setujui `REFUND`/Void/H: tidak | L: semua (`CONFIRMED`) · **Setujui/tolak permohonan `REFUND`** (`CONFIRMED`, khusus `cancelled` yang memenuhi syarat refund 100%, ditolak pada `no_show` & `< 24 jam`, tercatat di `audit_logs`) & `void` (`PROPOSED`) · Verifikasi DP/pelunasan: `TBD` · H: tidak |
| Profil/akun | L/U: milik sendiri | L/U: sendiri `TBD` | L/B/U/nonaktif: semua akun · Hapus permanen: tidak (`PROPOSED`) |
| Tipe kamar | L: publik | L | L/B/U/nonaktif |
| Unit kamar | — | L · U status: `TBD` | L/B/U/nonaktif |
| Fasilitas | L: publik | L | L/B/U/hapus-nonaktif |
| Riwayat status | L: milik sendiri | L | L |
| Laporan | — | `TBD` | L (ekspor `TBD`) |

L = lihat, B = buat, U = ubah, H = hapus. \* status `checked_in`/`checked_out` `PROPOSED`.

## 11.3 Batasan Akses Utama (`CONFIRMED`)
- Customer tidak dapat melihat data pelanggan lain (anti-IDOR) dan tidak memilih nomor kamar.
- Customer tidak dapat mengubah status reservasi secara langsung.
- Hanya Admin yang membuat akun `receptionist`/`admin`; registrasi publik hanya `customer`.
- Setiap tindakan penting menyimpan identitas petugas dan waktu.
- Semua batasan ditegakkan di backend; UI hanya menyembunyikan aksi yang tidak diizinkan.

---

# 12. UI COMPONENTS SPECIFICATION

| Komponen | Varian / properti utama | Dipakai oleh | Catatan |
|---|---|---|---|
| `DashboardShell` | `role` (customer/staff), `nav`, `children` | Semua | Menyusun top bar + navigasi sesuai breakpoint |
| `TopBar` | judul, aksi ikon, avatar menu | Semua | Sticky, `shadow-xs` saat scroll |
| `SideRail` | item ikon + label tooltip, logout | Customer desktop/tablet | Ref. 1 |
| `PillNav` | item, item aktif, overflow "Lainnya" | Staff desktop | Ref. 2 |
| `BottomNav` | 4–5 item, tombol tengah opsional | Customer & Receptionist mobile | Safe-area |
| `NavDrawer` | grup menu | Admin mobile/tablet | Fokus terkunci |
| `PageHeader` | judul, deskripsi, breadcrumb (staff), aksi | Semua | — |
| `StatCard` | ikon, nilai, label, href, state | Semua | Nilai `—` saat tidak ada data, bukan 0 palsu |
| `ReservationCard` | ukuran `lg`/`md`, data reservasi | Customer, Receptionist | — |
| `SummaryPanel` | baris label-nilai, total, aksi | Customer | Sticky desktop |
| `StatusBadge` | `type` (`reservation`/`payment_aggregate`/`payment_tx`/`room`), `value` | Semua | Label teks wajib; 4 kelompok status §5.7 |
| `CountdownDueBadge` | `dueAt`, `isHold` (`awaiting_verification`), `isOverdue` | Customer, Receptionist | Hitung mundur tenggat DP 6 jam (`CONFIRMED`) & label *verification hold* |
| `PaymentProofUploader` | metode (`bank_transfer`/`qris`), file upload + pratinjau, `reference_number`, `idempotency_key` | Customer | Unggah/unggah ulang bukti DP 30% (target storage **Cloudflare R2 `CONFIRMED`** — kredensial & integrasi upload belum dilakukan); teks tegas unggahan ≠ terverifikasi |
| `PaymentProofPreview` | `proofUrl`, metadata transaksi, riwayat percobaan `rejected` | Receptionist, Admin | Pratinjau bukti DP non-tunai untuk verifikasi manual (`CONFIRMED`) |
| `FinalSettlementPanel` | `dpAmount`, `remainingAmount` (70%), metode (`cash`/`bank_transfer`/`qris`), `reference_number` | Receptionist | Pencatatan pelunasan 70% terintegrasi pada Modal Check-in (`CONFIRMED`) |
| `CancellationDialog` | `source` (`CUSTOMER`/`RECEPTIONIST_ADMIN`), alasan wajib, ringkasan aturan refund `CONFIRMED` | Customer, Receptionist | Membedakan pengajuan Customer (≥ 24 jam = refund 100%, < 24 jam = 0%) vs pembatalan properti (refund 100%) (`CONFIRMED`; SLA proses refund `TBD`) |
| `ExtendDeadlineDialog` | `currentDeadline`, `newDeadline`, alasan wajib | Receptionist | Perpanjangan `arrival_deadline_at` sebelum `no_show` dengan audit (`PROPOSED`) |
| `RefundRequestDialog` | `maxRefundable`, nominal usulan, alasan wajib | Receptionist | **Receptionist mengajukan** permohonan transaksi `REFUND` (`pending_approval`, khusus `cancelled`; terblokir pada `no_show` — `CONFIRMED` `C-NEW-9`) |
| `RefundApprovalDialog` | detail pengajuan Receptionist, metode, referensi, aksi `Setujui`/`Tolak` | Admin | **Admin menyetujui/menolak** transaksi `REFUND` (`verified`/`rejected` — `CONFIRMED` `C-NEW-9`) |
| `DataTable` | kolom, sort, aksi baris, mode kartu mobile | Staff, riwayat Customer | — |
| `FilterBar` | search, chip, rentang tanggal, reset | Semua daftar | Sinkron ke query URL |
| `Pagination` | halaman, ukuran halaman, total | Semua daftar | — |
| `DateRangeInput` | Dua native `<input type="date">` (Check-in & Check-out), atribut `min` & validasi rentang | Customer, Staff | Tanpa custom date picker kompleks / dependency baru (`CONFIRMED` D9) |
| `GuestStepper` | min, max (kapasitas) | Customer | — |
| `RoomTypeOption` | foto, kapasitas, fasilitas, harga, tersedia | Customer | Tanpa nomor kamar (`CONFIRMED`) |
| `RoomUnitPicker` | unit tersedia, alasan nonaktif | Receptionist, Admin | Tangani 409 / anti-*double booking* (`CONFIRMED`) |
| `CalendarMonth` | event dots, selected, onSelect | Staff | Keyboard grid (`PROPOSED`) |
| `ChartBar` | seri, legend, periode, angka & label alternatif | Admin, Receptionist (opsional) | SVG/CSS internal tanpa dependency chart baru; responsif (`CONFIRMED` D8) |
| `Gauge` | nilai, total, label & angka | Staff | SVG/CSS internal tanpa dependency baru (`CONFIRMED` D8) |
| `Icon` | `name`, ukuran (`18/20/24px`), `aria-label` / `aria-hidden` | Semua | SVG buatan sendiri; aturan konsistensi ukuran & stroke §5.15 (`CONFIRMED` D7) |
| `ActivityList` | item histori | Staff | — |
| `Timeline` | riwayat status | Semua detail reservasi | — |
| `ConfirmDialog` | judul, dampak, varian danger | Semua | Bottom sheet di mobile |
| `FormField` | label, helper, error, required | Semua form | — |
| `Toast` | success/error/info | Semua | `aria-live` |
| `EmptyState`, `ErrorState`, `Skeleton` | — | Semua | — |
| `ForbiddenPage`, `NotFoundPage` | — | Semua | — |

Komponen diletakkan terpisah dari komponen landing page (usulan folder `components/dashboard/` dan `components/ui/` — `PROPOSED`, dibuat hanya saat Phase 5 disetujui).

---

# 13. INTERACTION AND UI STATES

## 13.1 Interaksi Komponen
| Komponen | Interaksi & feedback |
|---|---|
| Button | Hover/active/focus terlihat; saat proses → spinner + label "Menyimpan…", tombol terkunci untuk mencegah submit ganda; hasil → toast |
| Navigation | Item aktif jelas (pil `--accent` / garis bawah / ikon terisi) + `aria-current="page"`; badge jumlah dibacakan ("3 menunggu") |
| Dropdown | Klik/Enter membuka, panah navigasi, Esc menutup, klik luar menutup |
| Search | Debounce 300ms, minimal 2 karakter, tombol bersihkan, kata kunci tersimpan di URL, hasil "N hasil untuk '…'" |
| Filter | Chip aktif dapat dihapus satu per satu; `Reset filter`; jumlah filter aktif tampil di tombol filter mobile |
| Pagination | Prev/next + nomor halaman (desktop), "Muat lebih banyak" (mobile Customer); scroll ke atas daftar setelah pindah |
| Table | Sort via header, hover baris, klik baris membuka detail (tombol eksplisit tetap tersedia untuk keyboard) |
| Form | Validasi saat blur & submit; fokus ke field error pertama; data tidak hilang saat error server |
| Modal konfirmasi | Menjelaskan dampak; aksi utama di kanan; Esc/batal menutup; selama proses tidak dapat ditutup |
| Calendar | Klik/Enter memilih tanggal; panah memindah fokus; PageUp/PageDown ganti bulan; `Hari ini` |
| Notification | Lonceng menampilkan titik + jumlah belum dibaca; klik item → tujuan + tandai dibaca |
| Chart | Grafik SVG/CSS responsif (`CONFIRMED` D8); hover/fokus batang menampilkan nilai; wajib memiliki informasi alternatif berupa angka/label atau tabel data ringkas |
| Status badge | Statis (bukan tombol); tooltip penjelasan status opsional |

## 13.2 Kondisi Halaman/Komponen
| Kondisi | Tampilan | Feedback |
|---|---|---|
| Initial / Loading | Skeleton sesuai bentuk konten (bukan spinner layar penuh); `aria-busy="true"` | — |
| Empty | Ikon garis + judul + deskripsi + CTA relevan | Membedakan "belum ada data" vs "tidak ada hasil filter" |
| Success | Toast hijau/netral + perubahan UI langsung (badge, timeline) | Pesan spesifik menyebut kode/objek |
| Error | Kartu/banner `--danger-soft` + pesan manusiawi + `Coba lagi`; error validasi di bawah field | Tidak menampilkan stack trace |
| Disabled | Opacity 0.45 + alasan (tooltip/teks helper), contoh "Tidak ada unit tersedia" | — |
| Unauthorized (401) | Redirect `/login?next=…` + pesan "Sesi Anda berakhir. Silakan masuk kembali." | — |
| Forbidden (403) | Halaman "Anda tidak memiliki akses ke halaman ini." + tombol ke dashboard sendiri | — |
| Not Found (404) | "Halaman atau data tidak ditemukan." + tombol kembali | Data milik orang lain ditampilkan sebagai 404 |
| Conflict (409) | Banner "Data telah berubah. Muat ulang untuk melihat kondisi terbaru." | Khusus konfirmasi/penetapan unit |

## 13.3 Contoh Pesan Feedback (`PROPOSED`)
| Tindakan | Pesan sukses | Pesan gagal |
|---|---|---|
| Kirim reservasi | "Permintaan reservasi {kode} terkirim. Bayar DP 30% dan unggah bukti sebelum {tenggat 6 jam}." | "Permintaan gagal dikirim. Periksa kembali data Anda." |
| Unggah bukti DP 30% | "Bukti pembayaran DP terkirim dan menunggu verifikasi manual resepsionis." | "Bukti gagal diunggah. Periksa format/ukuran file atau tenggat pembayaran." |
| Verifikasi DP & konfirmasi | "DP 30% untuk {kode} terverifikasi. Reservasi dikonfirmasi dengan unit {nomor}." | "Unit {nomor} tidak lagi tersedia atau status reservasi sudah berubah (409)." |
| Tolak bukti DP | "Bukti pembayaran ditolak. Pelanggan diberi tahu untuk mengunggah ulang." | "Alasan penolakan wajib diisi." |
| Ajukan pembatalan (Customer) | "Pembatalan untuk {kode} tercatat. Jika DP sudah dibayar, tindak lanjut refund mengikuti kebijakan pembatalan penginapan." | "Reservasi yang sudah check-in tidak dapat dibatalkan." |
| Pelunasan 70% & Check-in | "Pelunasan 70% tercatat dan tamu {kode} berhasil check-in di unit {nomor}." | "Unit belum siap (`cleaning`/`maintenance`) atau nominal tidak sesuai." |
| Perpanjang batas `no_show` | "Batas kedatangan {kode} diperpanjang hingga {waktu} (tercatat di audit)." | "Alasan perpanjangan wajib diisi atau reservasi sudah berstatus `no_show`." |
| Catat transaksi `REFUND` | "Transaksi refund Rp{nominal} untuk {kode} tercatat." | "Refund ditolak: reservasi berstatus `no_show` (DP 30% hangus) atau nominal melebihi dana terverifikasi." |
| Simpan profil | "Profil berhasil diperbarui." | "Email sudah digunakan akun lain." |

---

# 14. ACCESSIBILITY AND USABILITY

| Aspek | Ketentuan |
|---|---|
| Kontras | Teks normal ≥ 4.5:1, teks besar & ikon ≥ 3:1 (WCAG 2.2 AA) pada **light mode dan dark mode** (`CONFIRMED` D3). `--ink` di `--surface` dan `--on-night` di `--accent` lolos; `--muted` `#6B6B68` di `--bg` ±5:1 — dipakai untuk teks pendukung, bukan teks kecil < 12px. Warna semantik `--success`/`--danger` (`CONFIRMED` D2) serta border & shadow wajib tetap jelas di kedua tema. Tint aksen (`--accent-soft`) **tidak** dipakai sebagai warna teks |
| Ukuran teks | Minimum 12px (caption), 14px untuk isi di mobile; mendukung zoom 200% tanpa kehilangan konten |
| Focus state | Ring `2px solid var(--accent)` offset 2px pada semua elemen interaktif (`:focus-visible`); tidak dihilangkan |
| Keyboard | Seluruh fitur dapat dijalankan tanpa mouse; urutan tab logis; tautan "Lewati ke konten utama"; pola ARIA untuk tabs, menu, dialog, grid kalender |
| Label form | Label terlihat (bukan placeholder saja), penanda wajib "(wajib)", `aria-describedby` untuk helper/error |
| Error message | Spesifik, berbahasa Indonesia, menjelaskan cara memperbaiki; diumumkan via `aria-live` |
| Touch target | ≥ 44×44px; jarak antartarget ≥ 8px; aksi utama di jangkauan ibu jari (bottom nav, CTA sticky) |
| Ikon | SVG internal buatan sendiri dengan konsistensi ukuran & stroke §5.15 (`CONFIRMED` D7); ikon tanpa teks wajib `aria-label`; ikon dekoratif `aria-hidden` |
| Kejelasan status | Badge selalu berteks; urutan timeline kronologis; status `pending` menjelaskan langkah berikutnya ("Menunggu konfirmasi resepsionis") |
| Informasi penting | Kode reservasi monospace-like `tabular-nums` + tombol salin; tanggal format panjang yang jelas; total biaya menonjol |
| Grafik | Grafik sederhana SVG/CSS responsif (`CONFIRMED` D8) dengan informasi alternatif berupa angka, label, atau tabel ringkas; tidak hanya membedakan seri dengan warna |
| Motion | `prefers-reduced-motion` dihormati; tidak ada animasi yang menghalangi interaksi |
| Bahasa | `lang="id"`; format angka & tanggal `id-ID` |

---

# 15. DESIGN ACCEPTANCE CRITERIA

Desain/implementasi dashboard dinyatakan sesuai jika:

- [ ] Customer Dashboard mengikuti bahasa visual **Referensi 1** (rail ikon, panel ringkasan, tabs garis bawah, galeri) tanpa elemen payment gateway/promo/diskon.
- [ ] Receptionist & Admin mengikuti **Referensi 2 terbaru** (top pill navigation, stat cards, chart, kalender, daftar bergambar, gauge) dengan aksen `--accent`, bukan oranye baru.
- [ ] Referensi 2 versi lama tidak dipakai.
- [ ] Menu, statistik, tabel, dan aksi Receptionist berbeda dari Admin sesuai §9.11 dan §11.
- [ ] Token warna berasal dari `DESIGN.md`; token semantik **D2** (`--success: #2F6B4F`, `--danger: #A3362A` — `CONFIRMED`) dipakai **hanya** untuk status keberhasilan/kegagalan/peringatan/feedback dan bukan dekoratif utama; token turunan D1 (`PROPOSED`) dipakai setelah disetujui.
- [ ] Dashboard memakai `Manrope`; `DM Serif Display` tidak digunakan di dashboard (`CONFIRMED`).
- [ ] Ikon memakai SVG buatan sendiri yang konsisten ukuran & stroke (**D7** `CONFIRMED`); grafik sederhana memakai SVG/CSS responsif dengan angka/label alternatif (**D8** `CONFIRMED`); input tanggal memakai native HTML `<input type="date">` (**D9** `CONFIRMED`) — tanpa memasang dependency baru untuk ketiganya.
- [ ] **Single-Room (`BR-09` `CONFIRMED`):** Form Customer hanya memilih 1 tipe kamar tanpa input jumlah kamar (disertai keterangan bahwa beberapa kamar memerlukan reservasi terpisah); Receptionist menetapkan maksimal 1 unit (`room_unit_id`); Admin memantau & melaporkan 1 reservasi = 1 unit; tidak ada elemen UI multi-room.
- [ ] **Multi-Channel Reservation (`BR-17` `CONFIRMED`):** Customer hanya membuat `ONLINE` (tanpa pilihan `WALK_IN`/`WHATSAPP`); Receptionist dapat membuat reservasi `WALK_IN` & `WHATSAPP` (identitas tamu wajib, tautan akun Customer opsional, `created_by` tercatat, tetap single-room & aturan DP 30% seragam); Admin dapat memantau & memfilter `ONLINE`, `WALK_IN`, dan `WHATSAPP`.
- [ ] Customer memilih tipe kamar bukan nomor kamar; permintaan awal berstatus `pending` dengan rincian **DP 30%** & **tenggat 6 jam** (`CONFIRMED`).
- [ ] Unggahan bukti pembayaran DP oleh Customer berstatus `pending_verification` / `awaiting_verification` (*verification hold*) dan **tidak** otomatis dianggap terverifikasi (`CONFIRMED`).
- [ ] Verifikasi/penolakan bukti DP dilakukan manual oleh Receptionist; penetapan maksimal 1 unit dilakukan setelah DP terverifikasi dengan pencegahan *double booking* interval `[check_in_date, check_out_date)` dan penanganan konflik 409 (`CONFIRMED`).
- [ ] Pelunasan **sisa 70%** dicatat saat check-in (`CONFIRMED`); Customer dapat mengajukan pembatalan sebelum menginap meski DP sudah dibayar (`CONFIRMED`), terpisah dari pembatalan administratif Receptionist (`PROPOSED`).
- [ ] Pada **`no_show`**, unit dilepaskan dan **DP 30% hangus & tidak dikembalikan (`CONFIRMED`)** (tombol/transaksi `REFUND` diblokir pada `no_show`); usulan batas `23.00` tetap **`PROPOSED`** dan dapat diperpanjang dengan alasan & audit.
- [ ] Tidak ada angka bisnis, harga resmi, jam check-in/out resmi, SLA pemrosesan refund, alamat, nomor WhatsApp, atau statistik yang dikarang; harga contoh berlabel `DUMMY` di seeder (`CONFIRMED`).
- [ ] Rekomendasi **`PROPOSED`** (`14.00`/`12.00`/`Asia/Jakarta`/`23.00`, SLA pemeriksaan bukti 2 jam, *grace window* 2 jam) dan item **`TBD`** (SLA pemrosesan refund, ekspor CSV, reset password, sisa sel RBAC Admin) tidak dikunci sebagai keputusan operasional final sebelum disetujui.
- [ ] Rapi pada `360px`, `768px`, `1440px`; tidak ada horizontal overflow halaman; tabel mobile berbentuk kartu (`CONFIRMED`).
- [ ] **Dark mode** (termasuk versi awal) dan **light mode** (tema alternatif) keduanya berfungsi dengan kontras WCAG 2.2 AA, border, shadow, dan status yang jelas (**D3** `CONFIRMED`).
- [ ] Semua halaman memiliki state loading, empty, success, error; route memiliki 401/403/404.
- [ ] Navigasi keyboard, focus state, label form, dan touch target ≥ 44px terpenuhi.
- [ ] Landing page tidak mengalami regresi.

---

# 16. OPEN QUESTIONS AND TBD

## 16.1 Keputusan Bisnis/Teknis yang Masih `TBD` / `PROPOSED` (Sinkron dengan Decision Register v1.7 — Tidak Diubah Menjadi `CONFIRMED`)
| No. | Keputusan | Status | Dampak pada dashboard |
|---|---|---|---|
| 1 | **SLA pemrosesan/transfer dana refund** (`BR-13`) *(aturan refund 24 jam = 100%, < 24 jam = 0%, pembatalan properti = 100%, `no_show` = DP hangus, transaksi `REFUND` tersendiri Receptionist → Admin, & `audit_logs` sudah **`CONFIRMED`**)* | `TBD` | Informasi estimasi waktu transfer dana refund pada UI Customer & Admin |
| 2 | Rekomendasi **SLA pemeriksaan bukti 2 jam** & ***grace window* 2 jam setelah penolakan** (`BR-11`/`BR-12`) | `PROPOSED` | Indikator eskalasi antrean verifikasi & batas unggah ulang bukti DP (bukan keputusan operasional final) |
| 3 | Rekomendasi **jam check-in `14.00`, check-out `12.00`, zona waktu `Asia/Jakarta`** (`BR-14`) | `PROPOSED` | Disimpan di tabel `property_settings` (`CONFIRMED`, bukan hardcoded); nilai operasional resmi menunggu pengesahan |
| 4 | Kebijakan kedatangan terlambat & rekomendasi ***no-show cutoff* pukul `23.00`** (`BR-06`/`BR-14`) | `PROPOSED` / `TBD` | Penanda waktu `no_show` pada jadwal kedatangan Receptionist (bukan keputusan operasional final) |
| 5 | **Konfigurasi kredensial & integrasi upload Cloudflare R2** (`BR-11`, Spec §20 No. 17) | `CONFIRMED` *(pilihan)* / **Belum diintegrasikan** | Pilihan **Cloudflare R2** telah ditetapkan; kredensial & endpoint upload `PaymentProofUploader` + foto kamar diimplementasikan pada fase backend/storage |
| 6 | Harga resmi kamar & data properti asli (`BR-08`, `BR-19`) | `TBD` / `DUMMY` | Menggantikan harga contoh & placeholder `[ISI ...]` (alamat, WA, rekening/QRIS) |
| 7 | Sisa sel `Sesuai kebijakan` matriks RBAC (`BR-16`: backup operasional Admin, Data Tamu, profil staf) | `TBD` | Aksi operasional Admin (disembunyikan default), profil staf, Data Tamu |
| 8 | Mekanisme reset password melalui Admin (`BR-18`) *(penundaan verifikasi email sudah **`CONFIRMED`**)* | `PROPOSED` / `TBD` | Tombol reset password oleh Admin |
| 9 | Format ekspor laporan CSV (`BR-20`) *(tabel `notifications` sudah **`CONFIRMED`**)* | `PROPOSED` / `TBD` | Tombol ekspor CSV di `/admin/reports` |
| 10 | Hosting bisnis produksi & biaya operasional, serta penempatan Login/Daftar di landing page | `TBD` / Ditunda | Non-UI / akses `/login` dari publik |

*(Catatan: `BR-09` Single-Room [v1.3], `BR-17` Multi-Channel [v1.4], pembagian refund & `WALK_IN` 2 transaksi [v1.5], serta aturan refund 24 jam/properti 100%, `expired`, `cleaning`, `notifications`, `property_settings`, harga nett MVP, verifikasi email ditunda, & Cloudflare R2 [v1.6] telah berstatus **`CONFIRMED`** sehingga tidak lagi berada pada daftar `TBD`.)*

## 16.2 Keputusan Desain yang Sudah Disetujui (`CONFIRMED`)
| No. | Keputusan Desain | Ketetapan Final | Status |
|---|---|---|---|
| D2 | Semantic Colors | `--success: #2F6B4F` dan `--danger: #A3362A` disetujui **khusus** untuk status keberhasilan, kegagalan, peringatan terkait tindakan, dan feedback sistem — dilarang sebagai warna dekoratif utama | `CONFIRMED` |
| D3 | Dark Mode & Light Mode | Dark mode termasuk rancangan versi awal dengan light mode sebagai tema alternatif; berbasis token warna InapKu dengan kontras, keterbacaan, border, shadow, dan status jelas pada kedua tema | `CONFIRMED` |
| D7 | Icons | Menggunakan SVG buatan sendiri terlebih dahulu dengan aturan konsistensi ukuran, stroke, dan penggunaan (§5.15); tanpa dependency library ikon baru | `CONFIRMED` |
| D8 | Charts | Menggunakan SVG atau CSS untuk grafik sederhana tanpa dependency chart baru; responsif dan wajib memiliki informasi alternatif berupa angka atau label | `CONFIRMED` |
| D9 | Date Picker | Menggunakan native HTML date input (`<input type="date">`) terlebih dahulu; tanpa custom date picker kompleks atau dependency baru | `CONFIRMED` |

## 16.3 Usulan Desain yang Masih Menunggu Persetujuan (`PROPOSED`)
| No. | Usulan | Status |
|---|---|---|
| D1 | Token turunan (`--accent-soft`, `--line`, dst.) via `color-mix` | `PROPOSED` |
| D4 | Lebar konten dashboard `1440px` | `PROPOSED` |
| D5 | Pola navigasi: rail + bottom floating (Customer), pill nav + bottom nav (Receptionist), pill nav + drawer (Admin) | `PROPOSED` |
| D6 | Struktur route §10 | `PROPOSED` |
| D10 | Count-up angka statistik di dashboard | `PROPOSED` |
| D11 | Admin tidak dapat menonaktifkan diri sendiri; tanpa hapus permanen | `PROPOSED` |

---

# 17. IMPLEMENTATION NOTES

1. **Belum ada implementasi.** Dokumen ini adalah pedoman rancangan (berisi keputusan `CONFIRMED` dan usulan `PROPOSED`); implementasi menunggu persetujuan dan mengikuti urutan Phase (Phase 2 → 3 → 4 → 5).
2. **Lindungi landing page.** Shell dashboard memakai `layout.js` per segmen (`customer/`, `receptionist/`, `admin/`) agar tidak memengaruhi `app/page.js`, Navbar, Hero, atau animasi landing.
3. **Token & tema.** Token semantik **D2** (`--success`, `--danger`) dan dukungan **D3** (dark mode + light mode) sudah `CONFIRMED`; penerapannya ke `app/globals.css` (dan sinkronisasi ke `DESIGN.md` bila disetujui) dilakukan pada tahap implementasi. Token turunan **D1** tetap menunggu persetujuan (`PROPOSED`).
4. **Font.** Gunakan variabel font `Manrope` yang sudah ada di `app/layout.js`; tidak menambah font (`CONFIRMED`).
5. **Tanpa dependency UI tambahan (`CONFIRMED` D7, D8, D9).** Ikon memakai SVG buatan sendiri (§5.15), grafik sederhana & gauge memakai SVG/CSS internal dengan angka/label alternatif, dan input tanggal memakai native HTML `<input type="date">`. Jangan memasang library ikon, chart, atau date picker pada tahap ini.
6. **Caching Next.js 16.** `next.config.mjs` mengaktifkan `cacheComponents` dan `partialPrefetching`; halaman dashboard berisi data per sesi harus dinamis dan tidak boleh di-cache lintas pengguna. Baca panduan di `node_modules/next/dist/docs/` sebelum menulis kode (blok Next.js di `AGENTS.md`).
7. **Otorisasi.** Guard di `layout.js` hanya untuk UX; otorisasi sesungguhnya di Route Handlers + database-backed session (`CONFIRMED`).
8. **Data jujur.** Stat card menampilkan `—` + keterangan saat data belum ada; seeder harga berlabel `DUMMY`.
9. **Konflik bersamaan.** UI konfirmasi & penetapan unit wajib menangani respons 409 dan memuat ulang data unit.
10. **Gambar.** Foto tipe kamar memakai `next/image` + `alt` deskriptif; foto ilustratif landing (`public/img/`) tidak diklaim sebagai foto asli kamar.
11. **Motion.** Gunakan `lib/motion.js` & `components/MotionPrimitives.js` bila relevan; tanpa parallax/floating di dashboard.
12. **Pengujian per halaman.** `npm run lint`, `npm run build`, uji `360/768/1440px`, uji lintas role (403), uji keyboard, `prefers-reduced-motion`, dan regression check landing page.

---

# 18. CATATAN SINKRONISASI PHASE 2B & IMPLEMENTASI PHASE 3 (2026-12-16)

1. **Akses Masuk Tunggal & Tanpa Registrasi Publik (`CONFIRMED` Phase 2B):** Navbar landing page hanya menampilkan **satu tombol `Login`** yang mengarah ke `/login`. Tidak ada halaman `/register` publik; akun `CUSTOMER` dan `RECEPTIONIST` dibuat oleh `ADMIN` melalui `/admin/users`.
2. **Isolasi Tema & CSS Dashboard:** Token tema terang & gelap (`D3`) serta warna semantik (`D2`: `--success: #2F6B4F`, `--danger: #A3362A`) diterapkan secara terisolasi pada segmen dashboard (`components/dashboard/dashboard.css` yang dimuat oleh `app/customer/layout.js`, `app/receptionist/layout.js`, dan `app/admin/layout.js`) sehingga tidak memengaruhi CSS landing page (`app/globals.css`).
3. **Referensi Visual Phase 3:**
   - **Customer Dashboard (`/customer/*`):** Mengikuti struktur navigasi rail desktop + bottom nav mobile dengan halaman eksplorasi kamar (`/customer/explore`) yang mengadaptasi referensi galeri detail penginapan + ringkasan kalkulasi estimasi DP 30% & sisa 70% tanpa tombol transaksi palsu (alur booking penuh pada Phase 4).
   - **Receptionist (`/receptionist/*`) & Admin (`/admin/*`):** Mengadopsi bahasa visual referensi kedua (top horizontal pill navigation beraksen `--accent: #9A5B23`, kartu radius `18px`, 4 stat cards, grafik SVG/CSS, kalender operasional, daftar reservasi terbaru, dan gauge ketersediaan kamar SVG) dengan pemisahan ketat konten dan otorisasi per role.
4. **Penyederhanaan Navigasi Dashboard Customer (2026-12-17):** Navigasi utama Customer disederhanakan menjadi tepat **4 menu utama** — `Beranda` (`/customer`), `Cari Kamar` (`/customer/explore`), `Reservasi Saya` (`/customer/reservations`), dan `Riwayat Menginap` (`/customer/history`). Menu pendukung dipindahkan tanpa menghapus halaman/fungsinya: **Notifikasi** (`/customer/notifications`) pada ikon lonceng kanan atas, **Profil** (`/customer/profile`), **Pengaturan Akun** (`/customer/settings`), dan **Logout** pada dropdown akun kanan atas, serta informasi **Pembayaran** diakses melalui detail reservasi (`/customer/reservations/[id]`, dengan tautan ke `/customer/payments`). Navigasi Receptionist dan Admin tidak berubah.
