# INAPKU — SYSTEM SPECIFICATION
## Dokumen Spesifikasi Produk, Kebutuhan, dan Rancangan Sistem

**Nama Produk:** InapKu  
**Jenis Dokumen:** Product & System Specification  
**Versi:** 1.6 — Koreksi Final Pra-Phase 2 (Aturan Refund `CONFIRMED`, Finalisasi Skema MVP, Cloudflare R2, & Entitas `audit_logs`)  
**Status:** Keputusan inti teknologi, single-room (`BR-09`), multi-channel (`BR-17`), DP 30% (6 jam), verifikasi manual, pelunasan 70% saat check-in, `WALK_IN` 2 transaksi terpisah saat kedatangan, `WHATSAPP` DP 30% 6 jam, rumus & immutability snapshot harga + harga *nett* MVP, DP hangus saat `no_show`, aturan pembatalan & refund lengkap (Customer ≥ 24 jam = 100%, < 24 jam = 0%, pembatalan properti = 100%, transaksi `REFUND` tersendiri, Receptionist mengajukan → Admin menyetujui/menolak, dicatat di `audit_logs`), serta keputusan skema MVP (`expired`, `cleaning`, `notifications`, `property_settings`, verifikasi email ditunda, Cloudflare R2) telah **`CONFIRMED`**; rekomendasi operasional (`14.00`/`12.00`/`Asia/Jakarta`/`23.00`, SLA pemeriksaan bukti 2 jam, *grace window* 2 jam) tetap **`PROPOSED`**, dan SLA pemrosesan refund / data resmi tetap **`TBD`**  
**Bahasa:** Indonesia  
**Dokumen Utama:** `docs/INAPKU_SYSTEM_SPECIFICATION.md`  
**Dokumen Pendamping:** `docs/BUSINESS_RULES_DECISION_REGISTER.md` (v1.7 — sumber kebenaran aturan bisnis), `docs/DASHBOARD_DESIGN_SPECIFICATION.md` (v1.6), `docs/phase1_requirement_analysis.md` *(dokumen historis)*

---

# Riwayat Dokumen

| Versi | Tanggal | Perubahan |
|---|---|---|
| 1.0 | 15 Desember 2026 | Penyusunan spesifikasi terpadu awal InapKu |
| 1.1 | 15 Desember 2026 | Sinkronisasi keputusan `CONFIRMED` Phase 1 (stack teknologi Next.js 16 JS / Route Handlers / PostgreSQL / Prisma / Prisma Postgres / Vercel Hobby awal / database-backed session + HTTP-only cookie + bcrypt / object storage [penyedia TBD], serta alur reservasi & konfirmasi manual Resepsionis) |
| 1.2 | 15 Desember 2026 | Sinkronisasi penuh dengan `BUSINESS_RULES_DECISION_REGISTER.md` v1.3 dan `DASHBOARD_DESIGN_SPECIFICATION.md` v1.1: ketetapan `CONFIRMED` DP 30%, verifikasi DP manual Receptionist, tenggat 6 jam, pelunasan 70% saat check-in, DP 30% hangus saat `no_show`, & hak Customer mengajukan pembatalan sebelum menginap; pembaruan Use Case, Activity Diagram, ERD & Data Dictionary, State Machine Reservasi & Pembayaran, API Endpoints, Keamanan, & Penjadwalan Otomatis (`expired`/`no_show`) |
| 1.3 | 15 Desember 2026 | Finalisasi **`BR-09` (Single-Room Reservation `CONFIRMED`)**: 1 record `reservations` = 1 tipe kamar = maksimal 1 unit (`room_unit_id`), tanpa tabel `reservation_items` & tanpa group booking atomik di MVP; penetapan aturan overlap interval tanggal *half-open* `[check_in_date, check_out_date)`; pembaruan SRS, Business Rules, Use Case, Activity Diagram, ERD, Data Dictionary, API, Test Cases, dan §20 |
| 1.4 | 15 Desember 2026 | Finalisasi **`BR-17` (Multi-Channel Reservation `CONFIRMED`)**: penambahan 3 nilai resmi `booking_source` (`ONLINE`, `WALK_IN`, `WHATSAPP`, permanen) pada satu tabel `reservations`, `user_id` nullable (`WALK_IN`/`WHATSAPP`), identitas tamu wajib pada record reservasi, atribusi `created_by` (FK `users.id`), keseragaman single-room & aturan pembayaran MVP, serta pencatatan edge case `WALK_IN` hari yang sama sebagai Open Question (`TBD`) |
| 1.5 | 15 Desember 2026 | Finalisasi dokumentasi pra-Phase 2: pembagian kewenangan refund (**Receptionist mengajukan, Admin menyetujui** — `CONFIRMED`), aturan `WALK_IN` (DP 30% & pelunasan 70% sekaligus saat kedatangan sebagai **2 transaksi terpisah** — `CONFIRMED`), `WHATSAPP` DP 30% 6 jam (`CONFIRMED`), rumus & immutability snapshot harga (`CONFIRMED`), rekomendasi `PROPOSED` (jam `14.00`/`12.00` `Asia/Jakarta`, `no_show` `23.00`, SLA verifikasi 2 jam, *grace window* 2 jam), penambahan Data Dictionary §10.10–10.12, serta penyeragaman nama tabel `rooms` & FK `room_unit_id` |
| 1.6 | 15 Desember 2026 | Koreksi final pra-Phase 2 (sinkron `BUSINESS_RULES_DECISION_REGISTER.md` v1.7): (1) aturan refund lengkap **`CONFIRMED`** (Customer batal ≥ 24 jam = refund 100%, < 24 jam = 0%, pembatalan properti = refund 100%, `no_show` DP 30% hangus, transaksi `REFUND` tersendiri, Receptionist mengajukan → Admin menyetujui/menolak, tercatat di `audit_logs`; SLA pemrosesan refund tetap `TBD`); (2) finalisasi skema MVP **`CONFIRMED`** (status reservasi `expired`, status unit `cleaning`, tabel `notifications`, tabel `property_settings`, harga *nett* tanpa pajak/biaya tambahan, verifikasi email ditunda, **Cloudflare R2** sebagai object storage — kredensial & integrasi upload belum dilakukan); (3) penambahan entitas **`audit_logs`** pada ERD §9.3 & Data Dictionary §10.13; (4) mempertahankan status **`PROPOSED`** untuk `14.00`/`12.00`/`Asia/Jakarta`/`23.00`, SLA pemeriksaan bukti 2 jam, & *grace window* 2 jam |

## Cara Membaca Dokumen Ini

Dokumen ini menjadi sumber acuan utama untuk perencanaan dan pengembangan sistem InapKu. Seluruh AI Agent dan developer wajib membaca dokumen ini sebelum mengubah atau menambahkan fitur.

Gunakan penanda berikut:

- **CONFIRMED**: keputusan yang sudah ditetapkan dalam percakapan/proyek.
- **PROPOSED**: rekomendasi rancangan yang belum mendapat persetujuan final.
- **TBD** (*To Be Determined*): keputusan yang masih harus ditentukan.
- **OUT OF SCOPE**: fitur yang tidak termasuk dalam tahap pengerjaan saat ini.

**Aturan penting:** AI Agent tidak boleh mengubah status `TBD` menjadi keputusan final berdasarkan asumsi sendiri. Jika keputusan tersebut memengaruhi struktur database, alur transaksi, keamanan, atau biaya, hentikan bagian pekerjaan terkait dan minta persetujuan pengguna.

---

# DAFTAR ISI

1. Product Overview (PRD)
2. Ruang Lingkup Produk
3. Pengguna, Role, dan Hak Akses
4. System Requirements (SRS)
5. Business Rules
6. User Flows
7. Use Case Diagram
8. Activity Diagram Transaksi
9. Database Design dan ERD
10. Data Dictionary
11. System Architecture
12. API Specification
13. UI/UX Guidelines
14. Wireframe dan Page Requirements
15. Security Requirements
16. Non-Functional Requirements
17. Testing Plan
18. Implementation Plan
19. Acceptance Criteria
20. Open Questions dan Keputusan TBD
21. Instruksi untuk AI Agent

---

# 1. PRODUCT OVERVIEW (PRD)

## 1.1 Ringkasan Produk

InapKu adalah aplikasi web untuk menampilkan informasi penginapan dan mengelola proses reservasi kamar secara terpusat. Sistem dirancang untuk melayani pengunjung, pelanggan, resepsionis, dan admin melalui hak akses yang berbeda.

Website InapKu memiliki dua area utama:

1. **Website publik / landing page** untuk menampilkan informasi penginapan, tipe kamar, fasilitas, lokasi, dan kontak.
2. **Sistem internal dan pelanggan** untuk autentikasi, pengelolaan akun, reservasi, pembayaran, operasional kamar, serta laporan.

Landing page telah dibuat lebih dahulu menggunakan **Next.js 16 (App Router, JavaScript)** (`CONFIRMED`). Pengembangan berikutnya berfokus pada sistem reservasi menggunakan **Next.js Route Handlers**, **PostgreSQL**, dan **Prisma** (`CONFIRMED`) tanpa membangun ulang landing page yang sudah ada.

Alur inti reservasi dan pembayaran telah disepakati (`CONFIRMED`): pelanggan memilih tipe kamar dan tanggal menginap (bukan nomor kamar) lalu mengirim permintaan berstatus `pending`; pelanggan membayar **DP 30%** dari total harga reservasi dalam tenggat **6 jam sejak reservasi dibuat**; resepsionis melakukan **verifikasi pembayaran DP secara manual** dan menetapkan unit/nomor kamar (`confirmed`) secara *concurrency-safe*; jika pelanggan datang, **DP 30% diperhitungkan dan sisa 70% dibayar saat check-in**; jika pelanggan tidak datang hingga batas kedatangan yang berlaku (`no_show`), **DP 30% hangus dan tidak dikembalikan**; jika pelanggan membatalkan **minimal 24 jam sebelum check-in**, berhak **refund 100%** dari pembayaran diterima (jika **< 24 jam**, **tidak ada refund**); jika **properti membatalkan**, berhak **refund 100%** dari pembayaran diterima; refund dicatat sebagai transaksi `REFUND` tersendiri (**Receptionist mengajukan → Admin menyetujui/menolak**) dan seluruh proses dicatat dalam **`audit_logs`** *(SLA pemrosesan refund tetap `TBD`)*. Pelanggan menerima notifikasi hasil konfirmasi melalui tabel `notifications` (`CONFIRMED` untuk MVP).

## 1.2 Latar Belakang

Pengelolaan informasi kamar, ketersediaan unit, data pelanggan, reservasi, dan pembayaran yang dilakukan secara terpisah berpotensi menyebabkan pencatatan ganda, kesalahan informasi ketersediaan, serta kesulitan memantau transaksi.

InapKu dirancang untuk menyatukan proses tersebut dalam satu sistem berbasis web. Pelanggan dapat melihat informasi dan mengajukan reservasi, resepsionis menangani operasional harian, sedangkan admin mengelola data utama dan memantau laporan.

## 1.3 Permasalahan yang Diselesaikan

- Informasi tipe kamar dan fasilitas belum tentu tersaji dalam satu sumber.
- Pencatatan reservasi berpotensi tersebar di beberapa media.
- Pemeriksaan ketersediaan kamar dapat mengalami keterlambatan atau ketidaksesuaian.
- Status reservasi dan pembayaran perlu dipantau secara terstruktur.
- Pengelola membutuhkan rekap reservasi dan pendapatan berdasarkan periode.

## 1.4 Tujuan Produk

- Menyediakan informasi penginapan secara online.
- Memungkinkan pelanggan membuat akun dan mengajukan reservasi.
- Menampilkan status dan riwayat reservasi milik pelanggan.
- Membantu resepsionis mengelola reservasi, pembayaran, check-in, dan check-out.
- Membantu admin mengelola pengguna, kamar, tipe kamar, fasilitas, dan laporan.
- Mengurangi kesalahan pencatatan dan meningkatkan keterlacakan transaksi.

## 1.5 Indikator Keberhasilan

| Indikator | Target / Kriteria |
|---|---|
| Pengunjung dapat melihat informasi publik | Seluruh halaman publik utama dapat diakses |
| Pelanggan dapat mendaftar dan login | Proses validasi dan autentikasi berjalan |
| Pelanggan dapat membuat reservasi | Data tersimpan dan memperoleh kode reservasi |
| Ketersediaan kamar diperiksa berdasarkan tanggal | Sistem mencegah penetapan unit yang bentrok |
| Resepsionis dapat memproses reservasi | Status dan petugas pemroses tercatat |
| Pembayaran dapat dicatat | Nominal, metode, waktu, dan petugas tercatat |
| Check-in dan check-out dapat dicatat | Waktu dan petugas tercatat |
| Admin dapat mengelola data master | Operasi sesuai hak akses |
| Laporan dapat difilter berdasarkan periode | Data laporan sesuai rentang tanggal |

Target kuantitatif seperti waktu respons, jumlah pengguna bersamaan, dan tingkat ketersediaan layanan masih `TBD`.

## 1.6 Target Pengguna

- Pengunjung: orang yang belum login dan mencari informasi penginapan.
- Pelanggan: pengguna terdaftar yang dapat mengelola profil dan reservasinya sendiri.
- Resepsionis: petugas yang menjalankan operasional reservasi dan tamu.
- Admin: pengelola sistem yang mengatur data master, akun, dan laporan.

## 1.7 Asumsi Produk

- Sistem berbasis web (Next.js 16 JavaScript, Route Handlers, PostgreSQL + Prisma) dan dapat digunakan melalui desktop maupun perangkat mobile (`CONFIRMED`).
- Pelanggan harus memiliki akun dan sesi terautentikasi (database-backed session via HTTP-only cookie) untuk membuat dan memantau reservasi (`CONFIRMED`).
- Landing page yang sudah ada dipertahankan dan tidak dibangun ulang (`CONFIRMED`).
- Sistem harus menggunakan otorisasi berbasis role di backend (`CONFIRMED`).
- Konfigurasi lingkungan **Development** dan **Production** harus dipisahkan (`CONFIRMED`). Hosting awal memakai **Vercel Hobby** (untuk penggunaan personal/nonkomersial) dan **Prisma Postgres** (`CONFIRMED`), object storage memakai **Cloudflare R2** (`CONFIRMED` — konfigurasi kredensial dan integrasi upload belum dilakukan), sedangkan hosting bisnis produksi masih `TBD`.
- Detail operasional yang belum diputuskan tetap ditandai `PROPOSED` atau `TBD`.

---

# 2. RUANG LINGKUP PRODUK

## 2.1 Termasuk dalam Ruang Lingkup

### Website Publik
- Menampilkan landing page.
- Menampilkan informasi penginapan.
- Menampilkan tipe kamar, deskripsi, foto, harga, kapasitas, dan fasilitas.
- Menampilkan lokasi dan informasi kontak.
- Menyediakan akses menuju registrasi dan login.

### Akun dan Autentikasi
- Registrasi pelanggan.
- Login dan logout.
- Pengelolaan profil pelanggan.
- Pengelolaan akun oleh admin.
- Pemulihan kata sandi (`TBD`: mekanisme email atau metode lain).

### Reservasi
- Pencarian ketersediaan kamar berdasarkan tanggal.
- Pemilihan tipe kamar oleh pelanggan (`CONFIRMED`; pelanggan tidak memilih nomor kamar secara langsung).
- Pengisian data tamu dan jumlah tamu.
- Perhitungan harga.
- Pembuatan kode reservasi dengan status awal `pending` (`CONFIRMED`).
- Pemantauan status reservasi dan penerimaan notifikasi hasil konfirmasi (`CONFIRMED`; kanal notifikasi masih `TBD`).
- Riwayat reservasi pelanggan.
- Pemeriksaan dan konfirmasi manual (setujui/tolak) oleh resepsionis (`CONFIRMED`; tanpa konfirmasi otomatis).

### Operasional Resepsionis
- Melihat daftar reservasi.
- Memeriksa detail reservasi dan ketersediaan kamar.
- Menyetujui atau menolak reservasi secara manual (`CONFIRMED`).
- Menentukan unit/nomor kamar saat reservasi disetujui dengan pencegahan bentrok/concurrency (`CONFIRMED`).
- Mencatat pembayaran (`PROPOSED`: manual; skema DP/penuh & batas waktu masih `TBD`).
- Melakukan check-in dan check-out (kebijakan jam & syarat masih `TBD`).
- Melihat data operasional yang diperlukan.

### Administrasi
- Mengelola pengguna.
- Mengelola tipe kamar.
- Mengelola unit kamar.
- Mengelola fasilitas.
- Memantau reservasi.
- Melihat laporan reservasi dan pembayaran.

## 2.2 Di Luar Ruang Lingkup Tahap Awal

Fitur berikut tidak boleh dibuat tanpa persetujuan:

- Integrasi payment gateway otomatis.
- Aplikasi native Android/iOS.
- Program loyalitas dan poin.
- Integrasi OTA seperti Traveloka, Agoda, atau Booking.com.
- Dynamic pricing otomatis.
- Multi-cabang atau multi-properti.
- Integrasi perangkat smart lock.
- Chatbot atau rekomendasi berbasis AI.
- Akuntansi dan pembukuan lengkap.

## 2.3 Batasan

- Jangan menghapus atau membangun ulang landing page yang telah selesai.
- Jangan mengganti stack teknologi tanpa persetujuan.
- Jangan membuat data kamar, harga, alamat, nomor telepon, atau kebijakan penginapan sebagai data nyata jika belum diberikan pemilik proyek.
- Data contoh harus diberi label sebagai data dummy/seeder.

---

# 3. PENGGUNA, ROLE, DAN HAK AKSES

## 3.1 Role

| Role | Keterangan |
|---|---|
| `visitor` | Pengunjung tanpa autentikasi |
| `customer` | Pelanggan terdaftar |
| `receptionist` | Petugas operasional |
| `admin` | Administrator sistem |

## 3.2 Matriks Hak Akses

| Fitur | Visitor | Customer | Receptionist | Admin | Status |
|---|---:|---:|---:|---:|---|
| Melihat landing page | Ya | Ya | Ya | Ya | `CONFIRMED` |
| Melihat tipe kamar dan fasilitas | Ya | Ya | Ya | Ya | `CONFIRMED` |
| Registrasi (menghasilkan role `customer`) | Ya | Tidak perlu | Tidak | Tidak | `CONFIRMED` |
| Login/logout (database-backed session) | Tidak | Ya | Ya | Ya | `CONFIRMED` |
| Mengelola profil sendiri | Tidak | Ya | Sesuai kebijakan (`TBD`) | Sesuai kebijakan (`TBD`) | Customer `CONFIRMED` / Staf `TBD` |
| Membuat reservasi mandiri (`ONLINE`, `pending`, 1 tipe kamar) | Tidak | **Ya** | Tidak | Tidak | `CONFIRMED` (`BR-09`, `BR-17`) |
| Membuat reservasi `WALK_IN` / `WHATSAPP` via dashboard | Tidak | Tidak | **Ya** | Sesuai kebijakan (`TBD`) | Receptionist **`CONFIRMED`** (`BR-17`) / Admin `TBD` |
| Mengunggah bukti pembayaran DP 30% non-tunai | Tidak | Ya *(milik sendiri)* | Tidak | Tidak | `PROPOSED` |
| Melihat reservasi & pembayaran sendiri | Tidak | Ya | Ya | Ya | `CONFIRMED` |
| Melihat seluruh reservasi & pembayaran | Tidak | Tidak | Ya | Ya | `CONFIRMED` |
| Memverifikasi/menolak bukti DP 30% secara manual | Tidak | Tidak | **Ya** | Sesuai kebijakan (`TBD`) | Receptionist `CONFIRMED` / Admin `TBD` |
| Mengonfirmasi/menolak reservasi secara manual | Tidak | Tidak | **Ya** | Sesuai kebijakan (`TBD`) | Receptionist `CONFIRMED` / Admin `TBD` |
| Menentukan/mengubah unit kamar (`room_unit_id`) | Tidak | Tidak | **Ya** | **Ya** | `CONFIRMED` |
| Mengajukan pembatalan sebelum menginap (`pending`/`confirmed`, ≥ 24 jam = refund 100%, < 24 jam = 0%) | Tidak | **Ya** *(milik sendiri)* | Tidak *(pakai pembatalan properti)* | Tidak *(pakai pembatalan properti)* | **`CONFIRMED`** |
| Pembatalan oleh properti / administratif reservasi (`pending`/`confirmed`, wajib alasan, refund 100%) | Tidak | Tidak | **Ya** | Sesuai kebijakan (`TBD`) | **`CONFIRMED`** *(Receptionist)* / Admin `TBD` |
| Memperpanjang batas kedatangan `no_show` (wajib alasan & audit) | Tidak | Tidak | Ya | Sesuai kebijakan (`TBD`) | `PROPOSED` |
| Mencatat pelunasan 70% & check-in/check-out | Tidak | Tidak | Ya | Sesuai kebijakan (`TBD`) | Pelunasan 70% `CONFIRMED` / Admin `TBD` |
| Mengajukan permohonan transaksi `REFUND` tersendiri *(khusus `cancelled` yang memenuhi syarat refund; dilarang pada `no_show` & batal Customer `< 24 jam`)* | Tidak | Tidak | **Ya** | Ya *(atau langsung)* | **`CONFIRMED`** (`C-NEW-6`, `C-NEW-9`) |
| Menyetujui / menolak transaksi `REFUND` tersendiri *(khusus `cancelled` yang memenuhi syarat refund; dicatat di `audit_logs`)* | Tidak | Tidak | Tidak | **Ya** | **`CONFIRMED`** (`C-NEW-6`, `C-NEW-9`) |
| Melihat status kamar & Data Tamu | Tidak | Tidak | Status kamar: Ya / Data Tamu: `TBD` | Ya | `PROPOSED` / `TBD` |
| Mengelola pengguna | Tidak | Tidak | Tidak | Ya | `CONFIRMED` |
| Mengelola tipe kamar (termasuk harga) | Tidak | Tidak | Tidak | Ya | `CONFIRMED` / Harga `PROPOSED` |
| Mengelola unit kamar (CRUD master vs status operasional termasuk `cleaning`) | Tidak | Tidak | Status operasional: `PROPOSED` | Ya | CRUD Admin & status `cleaning` **`CONFIRMED`** |
| Mengelola fasilitas | Tidak | Tidak | Tidak | Ya | `CONFIRMED` |
| Melihat laporan keseluruhan & ekspor | Tidak | Tidak | Terbatas (`TBD`) | Ya *(ekspor `TBD`)* | Laporan Admin `CONFIRMED` / Ekspor `TBD` |
| Mengelola pengaturan properti (`property_settings`) | Tidak | Tidak | Tidak | **Ya** | Tabel `property_settings` **`CONFIRMED`** |

Hak akses harus diterapkan di backend (Next.js Route Handlers), bukan hanya dengan menyembunyikan tombol di frontend. Seluruh sel bertanda `Sesuai kebijakan` / `TBD` menunggu persetujuan final sebelum implementasi RBAC Phase 3.

## 3.3 Aturan Kepemilikan Data

- Pelanggan hanya dapat membaca reservasi yang terkait dengan akun miliknya.
- Pelanggan tidak boleh mengubah status reservasi secara langsung.
- Resepsionis hanya dapat menjalankan tindakan operasional sesuai kewenangan.
- Admin dapat mengakses data administrasi sesuai kebijakan.
- Setiap tindakan penting harus menyimpan identitas petugas yang melakukannya.

---

# 4. SYSTEM REQUIREMENTS SPECIFICATION (SRS)

## 4.1 Kebutuhan Fungsional

### FR-001 — Melihat Website Publik
Sistem harus menampilkan informasi penginapan yang dapat diakses tanpa login.

**Kriteria:**
- Pengunjung dapat membuka halaman utama.
- Pengunjung dapat melihat informasi kamar, fasilitas, lokasi, dan kontak.
- Konten publik tidak menampilkan data pribadi pelanggan.

### FR-002 — Registrasi Pelanggan
Sistem harus memungkinkan pengunjung membuat akun pelanggan.

**Input minimum yang diusulkan:**
- Nama lengkap.
- Email.
- Nomor telepon.
- Kata sandi.
- Konfirmasi kata sandi.

**Validasi:**
- Email wajib valid dan unik.
- Kata sandi memenuhi kebijakan keamanan.
- Konfirmasi kata sandi harus cocok.
- Data wajib tidak boleh kosong.

Status verifikasi email: **Ditunda untuk MVP (`CONFIRMED` v1.6)** — akun baru langsung aktif.

### FR-003 — Login
Sistem harus mengautentikasi pengguna menggunakan verifikasi password `bcrypt` dan membuat **database-backed session** yang dikirim melalui **HTTP-only cookie**, lalu mengarahkan pengguna sesuai role (`CONFIRMED`).

**Kriteria:**
- Kredensial valid dapat masuk dan sesi tersimpan pada tabel session database.
- Kredensial salah menampilkan pesan yang aman.
- Pengguna yang belum login tidak dapat mengakses halaman terlindungi.
- Pengguna tidak dapat membuka dashboard role lain.

### FR-004 — Logout
Sistem harus mengakhiri/mencabut (*revoke*) database-backed session pengguna dan menghapus HTTP-only cookie secara aman (`CONFIRMED`).

### FR-005 — Mengelola Profil
Pelanggan dapat melihat dan memperbarui informasi profil yang diizinkan.

### FR-006 — Melihat Tipe Kamar
Sistem menampilkan tipe kamar yang aktif, termasuk nama, deskripsi, foto, kapasitas, harga, dan fasilitas yang tersedia.

### FR-007 — Memeriksa Ketersediaan
Sistem memeriksa ketersediaan berdasarkan rentang check-in dan check-out serta jumlah tamu.

Kriteria:
- Check-out harus setelah check-in.
- Tanggal yang tidak valid harus ditolak.
- Sistem memperhitungkan reservasi yang masih memblokir unit.
- Unit yang sedang perawatan tidak boleh ditawarkan sebagai tersedia.

### FR-008 — Membuat Reservasi (Multi-Channel & Single-Room)
Sistem mendukung pembuatan reservasi melalui **tiga sumber resmi (`booking_source`, `CONFIRMED` — `BR-17`)** pada satu tabel `reservations` dengan model **single-room (`CONFIRMED` — `BR-09`)**:
- **`ONLINE`:** hanya dapat dibuat oleh Customer terautentikasi (`user_id NOT NULL`, `created_by = customer.id`).
- **`WALK_IN` & `WHATSAPP`:** hanya dapat dibuat oleh Receptionist yang memiliki izin melalui dashboard (`created_by = receptionist.id`; `user_id` boleh `NULL` atau opsional dikaitkan ke akun Customer terdaftar).
- Identitas tamu (`guest_name`, `guest_phone`, dan `guest_email` opsional) wajib disimpan pada setiap record reservasi. `booking_source` bersifat permanen dan tidak boleh diubah setelah reservasi dibuat.
- Satu reservasi hanya memilih **satu tipe kamar** (`room_type_id`) untuk **satu unit kamar** dan rentang `[check_in_date, check_out_date)` (tanpa pilih nomor kamar oleh Customer). Jika membutuhkan beberapa kamar, dibuat beberapa reservasi terpisah independen tanpa jaminan *all-or-nothing* (*group booking* atomik `OUT OF SCOPE` MVP). Seluruh sumber menggunakan validasi ketersediaan dan aturan pembayaran MVP yang sama (DP 30%, tenggat 6 jam, verifikasi manual, pelunasan 70% saat check-in).

Data minimal:
- Tipe kamar.
- Tanggal check-in.
- Tanggal check-out.
- Jumlah tamu.
- Nama dan kontak tamu jika berbeda dari profil.
- Catatan tambahan opsional.

Sistem harus:
- Memvalidasi tanggal dan kapasitas.
- Memeriksa ketersediaan secara aman terhadap permintaan bersamaan (*concurrent requests*).
- Menghitung jumlah malam dan snapshot harga (`price_per_night_snapshot`, `total_price`).
- Menghitung snapshot **DP 30%** (`dp_amount_snapshot`) dan **sisa 70%** (`remaining_amount_snapshot = total_price - dp_amount_snapshot`) (`CONFIRMED`).
- Menetapkan tenggat pembayaran DP **6 jam sejak reservasi dibuat** (`dp_due_at = created_at + 6 jam`) (`CONFIRMED`).
- Membuat kode reservasi unik.
- Menyimpan reservasi dengan status awal `pending` (`CONFIRMED`) dan `payment_status = unpaid`.

### FR-009 — Melihat Detail Reservasi
Pelanggan dapat melihat detail reservasi miliknya, termasuk kode, tanggal, tipe kamar, jumlah tamu, total biaya, status, dan informasi pembayaran yang diizinkan.

### FR-010 — Melihat Riwayat Reservasi
Pelanggan dapat melihat daftar reservasi miliknya, baik yang aktif maupun selesai/batal.

### FR-011 — Mengelola Reservasi oleh Resepsionis
Resepsionis dapat melihat daftar reservasi dan memeriksa detailnya.

### FR-012 — Konfirmasi atau Penolakan & Verifikasi DP Manual
Resepsionis memiliki kewenangan melakukan **verifikasi pembayaran DP 30% secara manual** (`CONFIRMED`) serta menyetujui atau menolak permintaan reservasi secara **manual** (`CONFIRMED`; tidak menggunakan konfirmasi otomatis).

Setiap perubahan harus:
- Memvalidasi status reservasi sebelumnya (`pending`) dan status bukti pembayaran DP (harus `verified` sebelum menjadi `confirmed`).
- Menyimpan petugas yang memverifikasi/mengubah (`verified_by`, `confirmed_by`).
- Menyimpan waktu verifikasi dan perubahan (`verified_at`, `confirmed_at`).
- Mencatat alasan wajib jika bukti pembayaran atau reservasi ditolak (`rejection_reason`).
- Memicu pencatatan/pengiriman notifikasi hasil konfirmasi atau penolakan bukti ke pelanggan (`CONFIRMED`; saluran notifikasi masih `TBD`).

### FR-013 — Penetapan Unit Kamar
Jika pembayaran DP 30% valid dan reservasi disetujui, Resepsionis menetapkan **maksimal satu unit/nomor kamar** (`room_unit_id`) yang sesuai dengan tipe kamar dan rentang menginap `[check_in_date, check_out_date)` (`CONFIRMED` — `BR-01`, `BR-09`).

Sistem harus mencegah *double booking* (dua reservasi aktif tidak boleh memakai unit yang sama pada interval `[check_in_date, check_out_date)` yang bertabrakan; check-out pada tanggal yang sama dengan check-in reservasi berikutnya **tidak** dianggap overlap) dan aman terhadap reservasi/penetapan bersamaan (*concurrency-safe* melalui transaksi dan locking PostgreSQL via Prisma).

### FR-014 — Pencatatan Pembayaran, Verifikasi DP, Pelunasan 70%, & Transaksi Refund
Sistem memisahkan payment record individual (`payments`), proses verifikasi manual, dan status pembayaran agregat (`reservations.payment_status`):
- **DP 30% (`CONFIRMED`):** Pelanggan mengirim bukti pembayaran non-tunai (`bank_transfer`/`qris`, `PROPOSED`) yang dicatat sebagai `pending_verification` (**bukan** pembayaran terverifikasi); Resepsionis memverifikasi atau menolak secara manual (`CONFIRMED`).
- **Pelunasan 70% (`CONFIRMED`):** Jika pelanggan datang, DP 30% diperhitungkan dan sisa 70% dibayar serta dicatat oleh Resepsionis saat check-in (`cash`/`bank_transfer`/`qris`, `PROPOSED`).
- **Transaksi `REFUND` Tersendiri (`CONFIRMED` v1.6; SLA pemrosesan refund `TBD`):** Khusus reservasi `cancelled` yang memiliki pembayaran terverifikasi dan memenuhi aturan refund (Customer batal **≥ 24 jam** sebelum check-in = **refund 100%**; pembatalan oleh **properti** = **refund 100%**; Customer batal **< 24 jam** = **tidak ada refund / 0%**), pengembalian dana dicatat sebagai baris transaksi `REFUND` tersendiri (**Receptionist mengajukan** `pending_approval` → **Admin menyetujui** `verified` atau **menolak** `rejected`) dengan **nominal, alasan, petugas pengaju & penyetuju, waktu pencatatan, serta entri `audit_logs`**. Transaksi `REFUND` **wajib ditolak** pada reservasi `no_show` (DP 30% hangus `CONFIRMED`) dan pembatalan Customer `< 24 jam`.

Data pembayaran:
- Reservasi (`reservation_id`) & jenis transaksi (`DP` / `FINAL_SETTLEMENT` / `REFUND`).
- Nominal (`amount`) & metode (`cash` / `bank_transfer` / `qris`).
- Status verifikasi (`pending_verification` / `pending_approval` / `verified` / `rejected` / `void`).
- Bukti pembayaran (`proof_image_url`, object storage **Cloudflare R2 `CONFIRMED`** — konfigurasi kredensial & integrasi upload belum dilakukan) & nomor referensi (`reference_number`).
- Waktu kirim (`submitted_at`), waktu verifikasi/pencatatan (`verified_at`/`paid_at`), petugas (`requested_by`/`verified_by`/`approved_by`/`recorded_by`), alasan tolak/refund/void, dan `idempotency_key`.

### FR-015 — Check-in & Penanganan No-Show
- Resepsionis memproses check-in untuk reservasi `confirmed` dengan mencatat pelunasan sisa 70% (`CONFIRMED`), waktu aktual (`checked_in_at`), dan petugas (`checked_in_by`), serta mengubah status fisik unit menjadi `occupied`.
- Jika tamu tidak hadir melewati batas kedatangan (`arrival_deadline_at`, usulan awal pukul `23.00` waktu lokal properti `PROPOSED`), reservasi berubah menjadi `no_show`, unit dilepaskan agar dapat dijual kembali bila tidak konflik, dan **DP 30% hangus serta tidak dikembalikan (`CONFIRMED`)**. Resepsionis dapat memperpanjang `arrival_deadline_at` dengan alasan wajib dan jejak audit (`PROPOSED`).

### FR-016 — Check-out
Resepsionis memproses check-out pada reservasi `checked_in`, mencatat waktu aktual (`checked_out_at`) dan petugas (`checked_out_by`), menyelesaikan status reservasi (`checked_out`), serta memindahkan status unit ke **`cleaning`** → `available` (`BR-15` **`CONFIRMED`**).

### FR-017 — Mengelola Pengguna
Admin dapat melihat, menambah, mengubah, menonaktifkan, dan mengatur role akun sesuai kebijakan.

### FR-018 — Mengelola Tipe Kamar
Admin dapat mengelola nama, deskripsi, harga, kapasitas, foto, dan status tipe kamar.

### FR-019 — Mengelola Unit Kamar
Admin dapat mengelola nomor kamar, tipe kamar, dan status operasional unit.

### FR-020 — Mengelola Fasilitas
Admin dapat menambah, mengubah, dan menghapus/menonaktifkan data fasilitas.

### FR-021 — Laporan
Admin dapat melihat laporan reservasi dan pembayaran berdasarkan rentang tanggal dan filter yang disediakan.

### FR-022 — Riwayat Status
Sistem harus menyimpan perubahan status reservasi secara berurutan dan dapat ditelusuri.

### FR-023 — Notifikasi
Pelanggan harus menerima notifikasi hasil konfirmasi (disetujui/ditolak) atas reservasinya (`CONFIRMED`), serta perubahan status penting (bukti DP ditolak + alasan, `expired`, `cancelled`, dan `no_show`, `PROPOSED`).

Saluran notifikasi final (usulan MVP: *in-app* melalui tabel `notifications`; email/WhatsApp ditunda) masih `TBD`.

### FR-024 — Pencarian dan Filter
Daftar reservasi, pengguna, kamar, dan pembayaran harus menyediakan pencarian/filter yang relevan.

## 4.2 Kebutuhan Nonfungsional

- **NFR-001 Keamanan:** password harus di-hash menggunakan `bcrypt` (`CONFIRMED`), dan sesi dikelola dengan database-backed session melalui HTTP-only cookie (`CONFIRMED`).
- **NFR-002 Otorisasi:** seluruh endpoint privat (Next.js Route Handlers) harus memeriksa sesi autentikasi di database dan role/ownership.
- **NFR-003 Privasi:** data pribadi tidak boleh ditampilkan kepada role yang tidak berwenang.
- **NFR-004 Integritas:** transaksi penting harus menggunakan PostgreSQL transaction melalui Prisma jika melibatkan beberapa perubahan data (`CONFIRMED`).
- **NFR-005 Konsistensi:** sistem harus mencegah *double booking* dan aman terhadap permintaan bersamaan (*concurrency-safe*) pada pemeriksaan ketersediaan maupun penetapan unit kamar (`CONFIRMED`).
- **NFR-006 Usability:** formulir harus memiliki label, validasi, dan pesan kesalahan yang jelas.
- **NFR-007 Responsif:** halaman harus dapat digunakan pada desktop, tablet, dan ponsel.
- **NFR-008 Maintainability:** kode harus modular dan mengikuti konvensi stack yang dipilih.
- **NFR-009 Auditability:** perubahan status dan transaksi penting harus dapat ditelusuri.
- **NFR-010 Performance:** target waktu respons dan kapasitas pengguna bersamaan masih `TBD`.
- **NFR-011 Availability:** target ketersediaan layanan masih `TBD`.
- **NFR-012 Compatibility:** browser yang didukung perlu ditetapkan sebelum rilis.
- **NFR-013 Backup:** strategi backup dan retensi data perlu ditetapkan sebelum produksi.

---

# 5. BUSINESS RULES

Bagian ini berisi aturan operasional. Aturan berstatus `PROPOSED` tidak boleh dianggap final sebelum disetujui.

## 5.1 Akun

- Satu email hanya boleh digunakan oleh satu akun.
- Pelanggan hanya dapat mengakses data reservasi miliknya.
- Role ditentukan oleh sistem/admin, bukan dipilih bebas pada formulir registrasi.
- Registrasi publik hanya menghasilkan role `customer`.
- Pembuatan akun admin dan resepsionis dilakukan oleh admin.

## 5.2 Kamar dan Tipe Kamar

- Satu tipe kamar dapat memiliki banyak unit kamar.
- Setiap unit kamar memiliki nomor unik.
- Unit kamar hanya memiliki satu tipe kamar pada satu waktu.
- Status unit kamar yang diusulkan (`PROPOSED` / `TBD` — `BR-15`): `available`, `occupied`, `cleaning` *(pasca check-out)*, `maintenance`, `inactive`.
- **Pemisahan kondisi fisik vs ketersediaan tanggal (`CONFIRMED`):** `occupied` dan `cleaning` mencerminkan kondisi fisik unit saat ini (memblokir check-in fisik hari ini), sedangkan status ketersediaan untuk rentang tanggal mendatang **wajib** dihitung dari overlap tanggal `reservations` aktif (`pending`, `confirmed`, `checked_in`) dan unit yang tidak berstatus `maintenance`/`inactive`.
- Fasilitas dapat dimiliki bersama oleh beberapa tipe kamar.

## 5.3 Reservasi

**CONFIRMED — Alur & Aturan Inti Reservasi (Sinkron dengan `BUSINESS_RULES_DECISION_REGISTER.md` v1.7):**
1. **Model Single-Room Reservation (`BR-09`, `CONFIRMED`):** Satu reservasi hanya berlaku untuk **satu unit kamar**; pelanggan hanya memilih **satu tipe kamar** (`room_type_id`) dan tanggal check-in/check-out dalam satu reservasi (pelanggan **tidak** memilih nomor kamar secara langsung). Jika membutuhkan beberapa kamar, pelanggan membuat **reservasi terpisah** yang bersifat independen (masing-masing memiliki nomor reservasi, status, pembayaran, DP, pelunasan, pembatalan, refund, dan histori sendiri). **Group booking atomik (*all-or-nothing*) tidak termasuk MVP (`OUT OF SCOPE`).**
2. **Multi-Channel Reservation (`BR-17`, `CONFIRMED`):** InapKu mendukung tiga nilai resmi `booking_source` (`ONLINE`, `WALK_IN`, `WHATSAPP`) pada satu sistem dan satu tabel `reservations` (tanpa tabel terpisah):
   - `ONLINE` dibuat Customer terautentikasi (`user_id NOT NULL`, `created_by = customer.id`).
   - `WALK_IN` & `WHATSAPP` dibuat Receptionist melalui dashboard (`created_by = receptionist.id`; `user_id` boleh `NULL` atau dikaitkan opsional ke akun Customer).
   - Identitas tamu (`guest_name`, `guest_phone`, `guest_email` opsional) wajib disimpan pada setiap record `reservations`; `booking_source` permanen dan tidak boleh diubah sembarangan.
   - Seluruh sumber menggunakan model single-room `BR-09`, validasi ketersediaan *concurrency-safe*, dan aturan pembayaran MVP yang sama (DP 30%, tenggat 6 jam, pelunasan 70% saat check-in, verifikasi manual DP, tanpa payment gateway).
3. Permintaan reservasi disimpan oleh sistem dengan status awal **`pending`** dan `room_unit_id = NULL`.
4. **DP reservasi sebesar 30% dari total harga reservasi** (dihitung dari *price snapshot*) dengan **tenggat pembayaran DP 6 jam sejak reservasi dibuat** (`dp_due_at = created_at + 6 jam`).
5. **Verifikasi pembayaran DP dilakukan secara manual oleh Resepsionis** (tanpa konfirmasi otomatis dan tanpa payment gateway); unggahan bukti transfer oleh pelanggan **bukan** pembayaran terverifikasi.
6. Jika pembayaran DP valid dan disetujui, **Resepsionis menetapkan maksimal satu unit/nomor kamar** (`room_unit_id`, `confirmed`) yang sesuai tipe kamar dan rentang menginap.
7. Jika pelanggan datang, **DP 30% diperhitungkan dan sisa 70% dibayar saat check-in**.
8. Jika pelanggan tidak datang sampai batas waktu kedatangan yang berlaku (**`no_show`**), **DP 30% hangus dan tidak dikembalikan**.
9. **Aturan Pembatalan & Refund (`CONFIRMED` v1.6):**
   - Pembatalan oleh **Customer minimal 24 jam sebelum check-in**: **refund 100%** dari pembayaran yang telah diterima.
   - Pembatalan oleh **Customer kurang dari 24 jam sebelum check-in**: **tidak ada refund (0%)**.
   - Pembatalan oleh **properti** (administratif Receptionist): **refund 100%** dari pembayaran yang telah diterima.
   - `no_show` tetap berbeda dari `cancelled`: **DP 30% hangus dan tidak dikembalikan**.
   - Refund dicatat sebagai transaksi **`REFUND` tersendiri**, **Receptionist mengajukan** dan **Admin menyetujui atau menolak**, dan **seluruh proses dicatat dalam `audit_logs`**. *(SLA pemrosesan refund tetap **`TBD`**.)*
10. Pelanggan menerima notifikasi hasil konfirmasi melalui tabel `notifications` (`CONFIRMED` untuk MVP).
11. **Anti-*double booking* & Aturan Interval Tanggal (`CONFIRMED`):** Dua reservasi aktif tidak boleh menggunakan unit yang sama pada interval menginap **`[check_in_date, check_out_date)`** (*half-open*) yang bertabrakan (`existing.check_in_date < new.check_out_date AND existing.check_out_date > new.check_in_date`), sehingga check-out pada tanggal yang sama dengan check-in reservasi berikutnya **tidak dianggap overlap**. Pemeriksaan ketersediaan dan penetapan unit wajib *concurrency-safe* via transaksi/locking PostgreSQL untuk semua sumber (`ONLINE`, `WALK_IN`, `WHATSAPP`).

**Aturan Tambahan (`PROPOSED` & `TBD`):**
- Tanggal check-out harus setelah tanggal check-in.
- Jumlah tamu tidak boleh melebihi kapasitas tipe kamar, kecuali kebijakan tambahan disetujui.
- Kode reservasi harus unik.
- Harga reservasi disimpan sebagai snapshot (`price_per_night_snapshot`, `total_price`, `dp_amount_snapshot`, `remaining_amount_snapshot`) saat reservasi dibuat agar perubahan tarif berikutnya tidak mengubah transaksi lama.
- Reservasi berstatus `pending` (termasuk selama *verification hold* saat `payment_status = awaiting_verification`) tetap diperhitungkan dalam kuota ketersediaan tipe kamar agar tidak terjadi pemesanan berlebih.
- **Mekanisme penahanan sementara (*Verification Hold*, `PROPOSED`):** Jika bukti pembayaran DP dikirim sebelum tenggat 6 jam tetapi belum diverifikasi Resepsionis, reservasi **tidak boleh otomatis kedaluwarsa** saat menunggu pemeriksaan. Rekomendasi (`PROPOSED`, belum `CONFIRMED`): **SLA verifikasi bukti maksimal 2 jam** sejak bukti dikirim dan ***grace window* 2 jam** setelah penolakan bukti bila penolakan terjadi melewati `dp_due_at`.
- **Pemisahan sumber pembatalan (`PROPOSED`):** Sistem membedakan pembatalan yang diajukan pelanggan (`cancellation_source = CUSTOMER`) dengan pembatalan administratif oleh Resepsionis (`cancellation_source = RECEPTIONIST_ADMIN`), keduanya mencatat `cancelled_by`, `cancelled_at`, dan `cancellation_reason`. Jika pembatalan terjadi saat `awaiting_verification`, tandai `needs_payment_reconciliation = true` (`PROPOSED`) agar staf memeriksa apakah dana transfer benar masuk ke rekening.
- **Aturan `WALK_IN` & `WHATSAPP` (`CONFIRMED` — `C-NEW-10`):** Pada **`WALK_IN`**, pembayaran **DP 30%** dan **pelunasan 70%** dapat diselesaikan sekaligus saat kedatangan sebagai **dua transaksi terpisah** (`DP` + `FINAL_SETTLEMENT`); pada **`WHATSAPP`**, berlaku **DP 30% dengan tenggat 6 jam** sejak reservasi dibuat.
- SLA pemrosesan/transfer dana refund: **`TBD`**.
- Kebijakan kedatangan terlambat (*late arrival*): **`TBD`**.

## 5.4 Status Reservasi (State Machine Eksplisit)

**Status reservasi (`reservations.status`) dan status pembayaran (`reservations.payment_status`) wajib dipisahkan.**

- **CONFIRMED (bagian inti & keputusan MVP v1.6):** `pending`, `confirmed`, `rejected`, **`expired`**, **`cancelled`** (aturan refund 24 jam & pembatalan properti 100%), pelunasan 70% saat check-in, dan DP 30% hangus saat `no_show`.
- **Daftar 8 Status Lengkap & Matriks Transisi (`BR-06`):**
  - `pending` (`CONFIRMED`): permintaan baru; mencakup masa tunggu kirim bukti DP (6 jam) dan *verification hold* saat menunggu pemeriksaan Resepsionis (memblokir kuota tipe kamar).
  - `confirmed` (`CONFIRMED`): DP 30% terverifikasi manual dan unit kamar (`room_unit_id`) ditetapkan (memblokir unit spesifik).
  - `rejected` (`CONFIRMED`): ditolak manual oleh Resepsionis dengan alasan wajib (terminal; melepas kuota).
  - `expired` (**`CONFIRMED`** v1.6): pelanggan belum mengirim bukti DP hingga melewati tenggat 6 jam saat `payment_status = unpaid` (terminal; melepas kuota; *skip* jika `awaiting_verification`).
  - `cancelled` (**`CONFIRMED`** v1.6): dibatalkan sebelum menginap baik oleh Customer (`CUSTOMER`: ≥ 24 jam = refund 100%, < 24 jam = 0%) maupun pembatalan oleh properti (`RECEPTIONIST_ADMIN`, refund 100%) (terminal; melepas kuota/unit; dicatat di `audit_logs`).
  - `checked_in` (`PROPOSED`, pelunasan 70% `CONFIRMED`): pelanggan datang, DP 30% diperhitungkan & sisa 70% dibayar saat check-in, unit fisik menjadi `occupied`.
  - `checked_out` (`PROPOSED`): masa inap selesai; unit masuk status **`cleaning`** (`CONFIRMED` `BR-15`) (terminal).
  - `no_show` (`PROPOSED`, DP hangus `CONFIRMED`): pelanggan `confirmed` tidak datang melewati `arrival_deadline_at` (usulan awal pukul **`23.00` waktu lokal properti `PROPOSED`**, bukan keputusan final; dapat diperpanjang Resepsionis dengan alasan & audit). Unit dilepaskan agar dapat dijual kembali jika tidak konflik; **DP 30% hangus dan tidak dikembalikan (`CONFIRMED`)** (terminal).

| Dari Status | Ke Status | Aktor | Syarat Utama |
|---|---|---|---|
| *(baru)* | `pending` | Customer (`CONFIRMED`) | Tanggal & kapasitas valid, kuota tipe tersedia (*concurrency-safe*); set `dp_due_at = +6 jam` |
| `pending` | `expired` | Sistem (**`CONFIRMED`**) | `NOW() > dp_due_at` & `payment_status = unpaid` (bukan `awaiting_verification`) |
| `pending` | `confirmed` | Receptionist (`CONFIRMED`) | DP 30% diverifikasi manual (`verified`) + `room_unit_id` ditetapkan (*concurrency-safe*) |
| `pending` | `rejected` | Receptionist (`CONFIRMED`) | Alasan penolakan wajib |
| `pending` | `cancelled` | Customer (`CONFIRMED`) / Receptionist (`CONFIRMED`) | Mencatat `cancellation_source` & `audit_logs`; jika `awaiting_verification`, bukti DP ditutup |
| `confirmed` | `checked_in` | Receptionist (`PROPOSED`) | Unit fisik `available`, pelunasan 70% dicatat saat check-in (`CONFIRMED`) |
| `confirmed` | `cancelled` | Customer (`CONFIRMED`) / Receptionist (`CONFIRMED`) | Sebelum `checked_in`, mencatat `cancellation_source`, alasan, & `audit_logs`; unit dilepas; Customer ≥ 24 jam atau properti = refund 100%, Customer < 24 jam = 0% |
| `confirmed` | `no_show` | Sistem / Receptionist (`PROPOSED`) | Lewat `arrival_deadline_at` (usulan `23.00` `PROPOSED`); unit dilepas; **DP 30% hangus (`CONFIRMED`)** |
| `checked_in` | `checked_out` | Receptionist (`PROPOSED`) | Reservasi `checked_in`; unit masuk **`cleaning`** (**`CONFIRMED`**) |

Transisi keluar dari status terminal (`rejected`, `expired`, `cancelled`, `no_show`, `checked_out`) wajib ditolak oleh backend.

## 5.5 Pembayaran (Model 2 Lapis & State Machine Pembayaran)

- **CONFIRMED:** DP sebesar **30%** dari total harga, diverifikasi **manual oleh Resepsionis**, tenggat DP **6 jam sejak dibuat**, sisa **70%** dibayar saat check-in, dan **DP 30% hangus saat `no_show`**. Payment gateway otomatis tetap **`OUT OF SCOPE`**.
- **PROPOSED (`BR-05`, `BR-07`, `BR-10`, `BR-11`):**
  - Tidak ada cicilan tambahan untuk MVP (hanya 2 tahap: `DP 30%` dan `FINAL_SETTLEMENT 70%`).
  - Metode pembayaran: `bank_transfer` dan `qris` untuk DP 30% sebelum kedatangan; `cash`, `bank_transfer`, atau `qris` untuk pelunasan 70% saat check-in.
  - Pelanggan wajib mengirim bukti pembayaran untuk transaksi non-tunai; **unggahan bukti tidak dianggap terverifikasi** sebelum Resepsionis melakukan verifikasi manual.
  - Jika bukti tidak valid, Resepsionis menolak transaksi (`rejected` + alasan wajib); record lama disimpan untuk audit dan pelanggan diberi kesempatan mengunggah bukti baru sebelum tenggat (atau sesuai *grace window* `TBD`).
  - **Lapis 1 — Ledger Transaksi Individual (`payments`):**
    - `transaction_type`: `DP`, `FINAL_SETTLEMENT`, `REFUND`.
    - `verification_status`: `pending_verification`, `verified`, `rejected`, `void` (koreksi salah input tanpa hard delete).
  - **Lapis 2 — Status Pembayaran Agregat (`reservations.payment_status`, diperbarui atomik di backend):**
    - `unpaid`: `total_paid == 0` dan tidak ada bukti DP `pending_verification`.
    - `awaiting_verification`: ada bukti DP `pending_verification` (*verification hold* aktif).
    - `dp_paid` *(pemetaan `partial`)*: DP 30% telah `verified` (`total_paid == dp_amount`).
    - `paid`: DP 30% + pelunasan 70% telah `verified` (`total_paid == total_price`).
    - `partially_refunded`: `0 < total_refunded < total_paid` (khusus `cancelled`, via transaksi `REFUND` tersendiri).
    - `refunded`: `total_refunded == total_paid` (khusus `cancelled`, via transaksi `REFUND` tersendiri).
  - **Transaksi `REFUND` Tersendiri (Alur 2-Tahap — `CONFIRMED` v1.6; SLA proses refund `TBD`):** Khusus reservasi `cancelled` yang memenuhi syarat refund (**Customer batal ≥ 24 jam** = refund 100%; **pembatalan properti** = refund 100%; Customer batal **< 24 jam** = 0%/ditolak), **Receptionist mengajukan** permohonan transaksi `REFUND` tersendiri (`verification_status = pending_approval`, menyimpan `requested_by`, `amount`, `refund_reason`), lalu **Admin menyetujui** (`verified`, menyimpan `approved_by`, `approved_at`) atau **menolak** (`rejected`). Seluruh proses dicatat di **`audit_logs`**. Tidak mengubah/menghapus baris `DP`/`FINAL_SETTLEMENT` awal. Transaksi `REFUND` **wajib ditolak pada reservasi `no_show`** (`CONFIRMED`).
  - **Idempotency:** Pengiriman bukti DP, verifikasi/penolakan, pelunasan, dan pengajuan/persetujuan refund wajib memakai `idempotency_key` unik serta constraint parsial PostgreSQL agar transaksi tidak diproses ganda.
- **PROPOSED / TBD:** SLA pemeriksaan bukti maksimal **2 jam** & *grace window* **2 jam** setelah penolakan tetap **`PROPOSED`** (bukan keputusan operasional final); **SLA pemrosesan/transfer dana refund** tetap **`TBD`**. Object storage menggunakan **Cloudflare R2 (`CONFIRMED` — konfigurasi kredensial & integrasi upload belum dilakukan)**.

## 5.6 Check-in dan Check-out

- Check-in hanya dapat dilakukan oleh resepsionis yang berwenang (Admin backup sesuai kebijakan `TBD`).
- Saat check-in, DP 30% diperhitungkan dan pelunasan sisa 70% dibayar serta dicatat (`CONFIRMED`). Pada tamu **`WALK_IN`** yang langsung check-in saat kedatangan, DP 30% dan pelunasan 70% dapat diselesaikan sekaligus sebagai **dua transaksi terpisah** (`CONFIRMED`).
- Waktu aktual dan petugas check-in/check-out wajib dicatat (`checked_in_at`, `checked_in_by`, `checked_out_at`, `checked_out_by`).
- Check-out menyelesaikan proses menginap dan mengubah status unit menjadi **`cleaning`** → `available` (`BR-15` **`CONFIRMED`**).
- **Tabel Konfigurasi Properti (`property_settings` `CONFIRMED`) & Rekomendasi Nilai (`PROPOSED`, bukan keputusan operasional final):** Jam check-in **`14.00`**, jam check-out **`12.00`**, zona waktu **`Asia/Jakarta`**, dan *no-show cutoff* pukul **`23.00`** disimpan pada tabel `property_settings` (bukan nilai hardcoded) dan tetap berstatus **`PROPOSED`** menunggu pengesahan pemilik penginapan.

## 5.7 Harga

- Harga ditampilkan dalam mata uang Rupiah (IDR), kecuali diputuskan lain.
- Harga per malam disimpan sebagai nilai numerik/decimal, bukan teks berformat.
- **Ketetapan Formula, Snapshot, & Harga *Nett* MVP (`CONFIRMED` — `C-NEW-11`):**
  - Total harga kamar dihitung berdasarkan **harga per malam dikalikan jumlah malam**: `total_price = jumlah_malam × price_per_night_snapshot`.
  - Snapshot harga (`price_per_night_snapshot`, `total_price`, `dp_amount_snapshot = Math.round(total_price × 0.30)`, `remaining_amount_snapshot = total_price - dp_amount_snapshot`) disimpan permanen ketika reservasi dibuat.
  - **Harga reservasi lama tidak berubah** ketika tarif tipe kamar diperbarui.
  - Untuk MVP berlaku **harga *nett* tanpa pajak dan biaya tambahan** (**`CONFIRMED`** v1.6).
- Harga resmi kamar pengganti nilai `DUMMY`: **`TBD`**.
- Total transaksi, DP, dan sisa pelunasan wajib dihitung ulang dan divalidasi di backend.

---

# 6. USER FLOWS

## 6.1 Alur Pengunjung

1. Pengunjung membuka website InapKu.
2. Sistem menampilkan landing page.
3. Pengunjung melihat informasi penginapan, tipe kamar, fasilitas, lokasi, dan kontak.
4. Pengunjung memilih registrasi atau login.
5. Jika registrasi berhasil, akun pelanggan dibuat.
6. Pengunjung dapat login sebagai pelanggan.

## 6.2 Alur Registrasi dan Login Pelanggan

1. Pengunjung membuka halaman registrasi.
2. Pengunjung mengisi data akun.
3. Sistem memvalidasi input.
4. Jika data tidak valid, sistem menampilkan pesan kesalahan.
5. Jika valid, sistem membuat akun dengan role `customer`.
6. Pelanggan login.
7. Sistem memverifikasi password (`bcrypt`), membuat **database-backed session**, dan mengirim **HTTP-only cookie** (`CONFIRMED`).
8. Sistem mengarahkan pelanggan ke dashboard pelanggan.

## 6.3 Alur Reservasi & Pembayaran DP Pelanggan (`CONFIRMED` inti, detail bukti `PROPOSED`)

1. Pelanggan login dan membuka halaman reservasi/cari kamar.
2. Pelanggan memilih tanggal check-in, check-out, dan jumlah tamu.
3. Sistem memvalidasi tanggal & jumlah tamu, lalu menampilkan **tipe kamar** tersedia (pelanggan tidak memilih nomor kamar).
4. Pelanggan memilih tipe kamar; sistem menampilkan ringkasan total harga, nominal **DP 30%**, dan **sisa 70%** saat check-in.
5. Pelanggan mengirim permintaan reservasi.
6. Sistem memeriksa ulang ketersediaan secara *concurrency-safe*, menghitung snapshot harga/DP/sisa, menetapkan **`dp_due_at = created_at + 6 jam`** (`CONFIRMED`), membuat kode reservasi unik, dan menyimpan reservasi berstatus **`pending`** + `payment_status = unpaid`.
7. Pelanggan melakukan pembayaran **DP 30%** (transfer bank / QRIS) dan mengirim bukti pembayaran sebelum `dp_due_at`.
8. Sistem menyimpan record pembayaran berstatus `pending_verification` dan mengubah `payment_status -> awaiting_verification` (**penahanan sementara / *verification hold*** agar tidak otomatis `expired` sementara menunggu pemeriksaan Resepsionis); status reservasi tetap `pending`.
9. Jika pelanggan **tidak** mengirim bukti DP hingga melewati `dp_due_at` saat `unpaid`, sistem mengubah reservasi menjadi **`expired`** (`CONFIRMED`) dan melepas kuota tipe kamar.
10. Setelah Resepsionis memverifikasi atau menolak bukti/reservasi, pelanggan menerima **notifikasi hasil** melalui tabel `notifications` (`CONFIRMED` untuk MVP).
11. Sebelum menginap (`pending` maupun `confirmed`, meskipun DP sudah dibayar), pelanggan **dapat mengajukan pembatalan** (`CONFIRMED`) dengan mengisi alasan; kuota/unit dilepaskan. Jika **≥ 24 jam sebelum check-in**, berhak **refund 100%** dari pembayaran diterima; jika **< 24 jam**, **tidak ada refund (0%)** (`CONFIRMED`; SLA pemrosesan refund tetap `TBD`).

## 6.4 Alur Resepsionis Memverifikasi DP & Memproses Reservasi (`CONFIRMED` inti)

1. Resepsionis login dan membuka antrean reservasi `pending` / menunggu verifikasi DP (`awaiting_verification`).
2. Resepsionis memeriksa detail reservasi, ketersediaan kamar, dan **bukti pembayaran DP 30% secara manual** (`CONFIRMED`).
3. **Jika bukti pembayaran tidak valid:** Resepsionis menolak transaksi pembayaran tersebut (`payments.verification_status = rejected` + alasan wajib). Record lama tersimpan untuk audit, `payment_status` kembali `unpaid`, dan pelanggan menerima notifikasi untuk mengirim ulang bukti sebelum tenggat (atau sesuai *grace window* `TBD`).
4. **Jika pembayaran DP 30% valid & reservasi disetujui:** Resepsionis menetapkan unit/nomor kamar sesuai tipe kamar. Dalam satu transaksi PostgreSQL terkunci (*concurrency-safe* via Prisma), sistem memvalidasi bentrok unit, menyimpan `payments.verification_status = verified` (`verified_by`, `verified_at`), memperbarui `payment_status = dp_paid`, mengubah `status = confirmed` (`confirmed_by`, `room_unit_id`, `arrival_deadline_at` usulan `23.00` `PROPOSED`), mencatat histori, dan memicu notifikasi ke pelanggan.
5. **Jika permintaan reservasi ditolak:** Resepsionis mengisi alasan penolakan; status menjadi `rejected`, kuota dilepas, histori & notifikasi tercatat.
6. Resepsionis juga dapat melakukan **pembatalan administratif** (`cancellation_source = RECEPTIONIST_ADMIN`, alasan wajib) atau **memperpanjang `arrival_deadline_at`** sebelum `no_show` dengan alasan & jejak audit (`PROPOSED`).

## 6.5 Alur Pelunasan 70%, `WALK_IN` Saat Kedatangan, & Persetujuan Refund 2-Tahap

1. **Pelunasan 70% saat check-in (`CONFIRMED`):** Saat tamu tiba (`ONLINE`/`WHATSAPP` yang sudah `dp_paid`), Resepsionis memastikan DP 30% diperhitungkan, mencatat pembayaran `FINAL_SETTLEMENT` sebesar sisa 70% (`cash`/`bank_transfer`/`qris`) beserta `reference_number` (wajib non-tunai) & `idempotency_key`, lalu sistem memperbarui `payment_status -> paid` secara atomik.
2. **Aturan `WALK_IN` saat kedatangan (`CONFIRMED`):** Untuk tamu `WALK_IN` yang datang langsung untuk menginap, Resepsionis dapat menyelesaikan pembayaran **DP 30%** dan **pelunasan 70%** sekaligus saat kedatangan, **tetap dicatat sebagai dua transaksi terpisah** (`DP` 30% + `FINAL_SETTLEMENT` 70%) agar ledger pembayaran dan audit seragam dengan seluruh kanal.
3. **Alur Persetujuan `REFUND` 2-Tahap (`CONFIRMED` v1.6; SLA pemrosesan refund `TBD`):** Khusus reservasi berstatus **`cancelled`** yang memiliki pembayaran terverifikasi dan memenuhi aturan refund (**Customer batal ≥ 24 jam sebelum check-in = refund 100%**; **pembatalan properti = refund 100%**; Customer batal **< 24 jam = tidak ada refund / 0%**): (a) **Receptionist mengajukan** permohonan transaksi `REFUND` tersendiri (`pending_approval`, mengisi nominal, alasan wajib, & `requested_by`); (b) **Admin meninjau dan menyetujui** (`verified`, mencatat `approved_by`, `approved_at`, metode, & referensi) atau **menolak** (`rejected`) pengajuan refund tersebut. Seluruh proses dicatat di **`audit_logs`**. Setelah disetujui Admin, `payment_status` berubah menjadi `refunded` (atau `partially_refunded` pada skenario koreksi parsial). Sistem **wajib menolak** pengajuan/persetujuan `REFUND` pada reservasi **`no_show`** (DP 30% hangus) dan pembatalan Customer `< 24 jam` (`CONFIRMED`).

## 6.6 Alur Check-in, No-Show, dan Check-out

**Check-in**
1. Resepsionis mencari kode reservasi `confirmed` dan memverifikasi data tamu & kesiapan fisik unit (`available`).
2. Resepsionis mencatat pelunasan sisa 70% (`CONFIRMED`) dan memproses check-in.
3. Sistem mencatat `checked_in_at`, `checked_in_by`, mengubah `reservations.status -> checked_in`, dan mengubah `rooms.status -> occupied`.

**No-Show (`PROPOSED` jam batas, `CONFIRMED` DP hangus)**
1. Jika tamu belum check-in melewati `arrival_deadline_at` (usulan awal pukul `23.00` waktu lokal properti `PROPOSED`, dapat diperpanjang Resepsionis dengan alasan & audit), sistem mengubah `reservations.status -> no_show`.
2. Unit kamar (`room_unit_id`) dilepaskan agar dapat dijual kembali bila tidak ada konflik jadwal.
3. **DP 30% hangus dan tidak dikembalikan (`CONFIRMED`)**; transaksi `REFUND` ditolak oleh sistem.

**Check-out**
1. Resepsionis membuka reservasi `checked_in` dan memproses check-out.
2. Sistem mencatat `checked_out_at`, `checked_out_by`, mengubah `reservations.status -> checked_out`, dan mengubah `rooms.status -> cleaning` (usulan `BR-15`, `TBD`) hingga Resepsionis menandai unit `available`.

## 6.7 Alur Admin

1. Admin login.
2. Admin masuk ke dashboard admin.
3. Admin mengelola pengguna, tipe kamar, unit kamar, dan fasilitas.
4. Admin memantau reservasi.
5. Admin melihat laporan berdasarkan periode.
6. Sistem membatasi tindakan sesuai hak akses admin.

---

# 7. USE CASE DIAGRAM

Kode berikut merupakan sumber diagram. Jika tata letak hasil render kurang sesuai, rapikan di draw.io setelah diimpor. Jangan mengubah hubungan aktor/use case tanpa memperbarui spesifikasi.

```plantuml
@startuml
left to right direction
skinparam shadowing false
skinparam packageStyle rectangle
skinparam linetype ortho
skinparam nodesep 30
skinparam ranksep 45
skinparam defaultFontName Arial

actor Pengunjung as Visitor
actor Pelanggan as Customer
actor Resepsionis as Receptionist
actor Admin

rectangle "SISTEM RESERVASI INAPKU (v1.2)" {
  package "Akses Publik & Autentikasi Terpadu" {
    usecase "Melihat Informasi\nPenginapan" as UC1
    usecase "Melihat Tipe Kamar" as UC2
    usecase "Registrasi Akun\n(Customer)" as UC3
    usecase "Login / Logout\n(DB Session)" as UC4
  }

  package "Layanan Pelanggan" {
    usecase "Mengelola Profil" as UC5
    usecase "Melakukan Reservasi\n(1 Tipe Kamar -> pending)" as UC6
    usecase "Memeriksa Ketersediaan Kamar" as UC9
    usecase "Mengunggah Bukti\nPembayaran DP 30%" as UC22
    usecase "Melihat Status &\nRiwayat Reservasi" as UC7
    usecase "Mengajukan Pembatalan\nSebelum Menginap" as UC23
  }

  package "Operasional Resepsionis" {
    usecase "Membuat Reservasi\nWALK_IN / WHATSAPP" as UC27
    usecase "Mengelola Reservasi &\nStatus Kamar" as UC10
    usecase "Verifikasi / Tolak Bukti\nDP 30% (Manual)" as UC11
    usecase "Menetapkan Maks. 1 Unit Kamar\n(Anti-Double Booking)" as UC12
    usecase "Pembatalan Administratif &\nPerpanjang Batas No-Show" as UC24
    usecase "Mencatat Pelunasan 70%\n& Melakukan Check-in" as UC14
    usecase "Melakukan Check-out" as UC15
  }

  package "Administrasi & Pengawasan" {
    usecase "Memantau Reservasi &\nPembayaran" as UC25
    usecase "Mencatat Transaksi REFUND\n(Khusus Cancelled)" as UC26
    usecase "Mengelola Data Pengguna" as UC17
    usecase "Mengelola Tipe Kamar" as UC18
    usecase "Mengelola Unit Kamar" as UC19
    usecase "Mengelola Fasilitas" as UC20
    usecase "Melihat Laporan" as UC21
  }
}

Visitor --> UC1
Visitor --> UC2
Visitor --> UC3

Customer --> UC4
Customer --> UC5
Customer --> UC6
Customer --> UC22
Customer --> UC7
Customer --> UC23
UC6 ..> UC9 : <<include>>

Receptionist --> UC4
Receptionist --> UC27
Receptionist --> UC10
UC27 ..> UC9 : <<include>>
Receptionist --> UC11
Receptionist --> UC12
Receptionist --> UC24
Receptionist --> UC14
Receptionist --> UC15

Admin --> UC4
Admin --> UC12
Admin --> UC25
Admin --> UC26
Admin --> UC17
Admin --> UC18
Admin --> UC19
Admin --> UC20
Admin --> UC21

UC11 ..> UC12 : <<extend>>\n(jika DP valid & disetujui)
@enduml
```

---

# 8. ACTIVITY DIAGRAM TRANSAKSI

Diagram berikut menggambarkan alur utuh reservasi dan pembayaran sesuai `BUSINESS_RULES_DECISION_REGISTER.md` v1.7: pembuatan `pending` + DP 30% dalam 6 jam (`CONFIRMED`), *verification hold* (`PROPOSED`), verifikasi manual DP + penetapan unit oleh Resepsionis (`CONFIRMED`), serta cabang pasca-konfirmasi: pembatalan sebelum menginap (`CONFIRMED`: Customer ≥ 24 jam = refund 100%, < 24 jam = 0%, pembatalan properti = refund 100%, transaksi `REFUND` tersendiri Receptionist → Admin + `audit_logs`; SLA pemrosesan refund `TBD`), `no_show` dengan DP 30% hangus (`CONFIRMED`, jam batas `23.00` `PROPOSED`), dan check-in dengan pelunasan 70% (`CONFIRMED`).

```plantuml
@startuml
title Activity Diagram Reservasi & Pembayaran InapKu (v1.2)
skinparam shadowing false

|Pelanggan|
start
:Login & pilih 1 tipe kamar (bukan nomor kamar), tanggal [check_in_date, check_out_date), & jumlah tamu;
note right
  Untuk WALK_IN & WHATSAPP (BR-17 CONFIRMED),
  Receptionist membuat reservasi via dashboard
  (user_id nullable, guest_name/phone wajib,
  created_by = receptionist.id) dan masuk ke
  validasi ketersediaan & aturan pembayaran
  DP 30% (6 jam) / pelunasan 70% yang sama.
end note

|Sistem|
:Validasi tanggal, kapasitas, & kuota tipe kamar (single-room, concurrency-safe PostgreSQL);
if (Tipe kamar tersedia?) then (Ya)
  :Hitung snapshot total_price, DP 30%, sisa 70%;
  :Simpan 1 record reservasi (status: pending, room_unit_id: NULL, payment_status: unpaid);
  :Tetapkan dp_due_at = created_at + 6 jam (CONFIRMED);
else (Tidak)
  :Tampilkan tipe kamar tidak tersedia;
  stop
endif

|Pelanggan|
if (Kirim bukti DP 30% sebelum 6 jam?) then (Ya)
  :Unggah bukti transfer/QRIS DP 30% (idempotent);

  |Sistem|
  :Simpan record payments (DP: pending_verification);
  :Ubah payment_status -> awaiting_verification;
  :Aktifkan Verification Hold (skip auto-expire; status reservasi tetap pending);

  |Resepsionis|
  :Periksa bukti pembayaran DP 30% & ketersediaan secara manual (CONFIRMED);

  if (Bukti DP valid & disetujui?) then (Ya)
    repeat
      :Tetapkan maksimal 1 unit kamar (room_unit_id) sesuai tipe kamar;
      |Sistem|
      :Validasi overlap [check_in_date, check_out_date) & lock baris (PostgreSQL + Prisma);
    repeat while (Unit valid & tidak bentrok?) is (Tidak)

    :Tandai payments DP -> verified (verified_by, verified_at);
    :Ubah payment_status -> dp_paid;
    :Ubah status -> confirmed + simpan room_unit_id & arrival_deadline_at (usulan 23.00);
    :Catat riwayat status & kirim notifikasi (kanal TBD);

    |Pelanggan|
    if (Ajukan pembatalan sebelum menginap?) then (Ya)
      :Ajukan pembatalan (cancellation_source: CUSTOMER) + alasan;
      |Sistem|
      :Ubah status -> cancelled & lepas unit kamar;
      :Catat audit pembatalan & tandai tindak lanjut REFUND (syarat/persentase TBD);
      stop
    else (Tidak)
      if (Tamu datang sebelum arrival_deadline_at?) then (Ya)
        |Resepsionis|
        :Catat pelunasan sisa 70% saat check-in (CONFIRMED) & proses Check-in;
        |Sistem|
        :Simpan payments FINAL_SETTLEMENT (verified) & payment_status -> paid;
        :Ubah status -> checked_in, unit -> occupied, catat audit check-in;
        |Resepsionis|
        :Proses Check-out saat masa inap selesai;
        |Sistem|
        :Ubah status -> checked_out, unit -> cleaning (PROPOSED), catat audit;
        stop
      else (Tidak / Lewat Batas)
        |Sistem|
        :Scheduled Job / Lazy Sweep (row lock): ubah status -> no_show;
        :Lepas unit kamar agar dapat dijual kembali;
        :DP 30% HANGUS & tidak dikembalikan (CONFIRMED - REFUND ditolak);
        stop
      endif
    endif

  else (Tidak / Bukti Tidak Valid)
    |Resepsionis|
    :Tolak transaksi DP + alasan wajib (atau tolak reservasi -> rejected);
    |Sistem|
    :Tandai record payments -> rejected & payment_status -> unpaid;
    :Kirim notifikasi alasan penolakan (pelanggan boleh unggah ulang sebelum tenggat / grace window TBD);
    stop
  endif

else (Tidak / Lewat 6 Jam)
  |Sistem|
  :Scheduled Job / Lazy Sweep (row lock, WHERE status=pending AND payment_status=unpaid);
  :Ubah status -> expired (PROPOSED) & lepas kuota tipe kamar;
  :Catat histori (actor_type: SYSTEM) & kirim notifikasi;
  stop
endif
@enduml
```

---

# 9. DATABASE DESIGN DAN ERD

## 9.1 Prinsip Perancangan

- Gunakan primary key pada setiap tabel.
- Gunakan foreign key untuk menjaga relasi.
- Gunakan tipe numerik untuk nominal uang.
- Simpan tanggal dan waktu dengan tipe yang sesuai.
- Gunakan timestamp untuk pencatatan pembuatan/perubahan data.
- Hindari menyimpan data turunan yang dapat dihitung ulang, kecuali diperlukan sebagai snapshot transaksi.
- Data transaksi harus tetap dapat ditelusuri meskipun data master berubah atau dinonaktifkan.

## 9.2 Entitas Utama

1. `users`
2. `sessions` *(database-backed session — `CONFIRMED`)*
3. `room_types`
4. `room_images` *(foto tipe kamar pada object storage **Cloudflare R2 `CONFIRMED`** — kredensial & integrasi upload belum dilakukan)*
5. `rooms`
6. `facilities`
7. `room_type_facilities`
8. `reservations`
9. `payments` *(ledger transaksi individual: `DP`, `FINAL_SETTLEMENT`, `REFUND`)*
10. `reservation_status_histories` *(jejak audit transisi `USER` & `SYSTEM`)*
11. `notifications` *(notifikasi in-app MVP — **`CONFIRMED`** v1.6)*
12. `property_settings` *(konfigurasi properti & jam operasional — tabel **`CONFIRMED`** v1.6; nilai default `14.00`/`12.00`/`Asia/Jakarta`/`23.00` tetap **`PROPOSED`**)*
13. `audit_logs` *(jejak audit terpusat untuk pembatalan, pengajuan/persetujuan/penolakan `REFUND`, verifikasi DP, perpanjangan deadline, perubahan status unit, & aksi kritis lainnya — **`CONFIRMED`** v1.6)*

Penentuan migrasi Prisma final dilakukan pada Phase 2 berdasarkan skema MVP yang sudah dikunci.

## 9.3 ERD Awal (v1.6 — Single-Room `BR-09`, Multi-Channel `BR-17`, Refund `CONFIRMED`, & `audit_logs`)

> **Konvensi Penamaan Resmi (`CONFIRMED` untuk konsistensi skema):** Nama tabel unit kamar fisik adalah **`rooms`** (bukan `room_units`), sedangkan kolom foreign key pada tabel `reservations` adalah **`room_unit_id`** (`BIGINT NULLABLE`, FK → `rooms.id`).

```plantuml
@startuml
title ERD Sistem Reservasi InapKu (v1.6)
hide circle
skinparam linetype ortho
skinparam shadowing false

entity "users" as users {
  * id : BIGINT <<PK>>
  --
  name : VARCHAR
  email : VARCHAR <<UNIQUE>>
  password : VARCHAR
  phone : VARCHAR
  address : TEXT
  role : ENUM(customer, receptionist, admin)
  is_active : BOOLEAN
  created_at : TIMESTAMP
  updated_at : TIMESTAMP
}

entity "sessions" as sessions {
  * id : BIGINT <<PK>>
  --
  user_id : BIGINT <<FK>>
  token_hash : VARCHAR <<UNIQUE>>
  expires_at : TIMESTAMP
  revoked_at : TIMESTAMP <<nullable>>
  created_at : TIMESTAMP
}

entity "room_types" as room_types {
  * id : BIGINT <<PK>>
  --
  name : VARCHAR
  description : TEXT
  price_per_night : DECIMAL
  capacity : INT
  is_active : BOOLEAN
  created_at : TIMESTAMP
  updated_at : TIMESTAMP
}

entity "room_images" as room_images {
  * id : BIGINT <<PK>>
  --
  room_type_id : BIGINT <<FK>>
  image_url : VARCHAR
  alt_text : VARCHAR
  sort_order : INT
  created_at : TIMESTAMP
}

entity "rooms" as rooms {
  * id : BIGINT <<PK>>
  --
  room_type_id : BIGINT <<FK>>
  room_number : VARCHAR <<UNIQUE>>
  status : ENUM(available, occupied, cleaning, maintenance, inactive)
  maintenance_notes : TEXT <<nullable>>
  created_at : TIMESTAMP
  updated_at : TIMESTAMP
}

entity "facilities" as facilities {
  * id : BIGINT <<PK>>
  --
  name : VARCHAR
  description : TEXT
  is_active : BOOLEAN
  created_at : TIMESTAMP
  updated_at : TIMESTAMP
}

entity "room_type_facilities" as rtf {
  * id : BIGINT <<PK>>
  --
  room_type_id : BIGINT <<FK>>
  facility_id : BIGINT <<FK>>
}

entity "reservations" as reservations {
  * id : BIGINT <<PK>>
  --
  user_id : BIGINT <<FK -> users.id, nullable (ONLINE: NOT NULL; WALK_IN/WHATSAPP: nullable)>>
  created_by : BIGINT <<FK -> users.id, NOT NULL>>
  booking_source : ENUM(ONLINE, WALK_IN, WHATSAPP) <<immutable>>
  room_type_id : BIGINT <<FK>>
  room_unit_id : BIGINT <<FK -> rooms.id, nullable, maks 1 unit>>
  confirmed_by : BIGINT <<FK, nullable>>
  confirmed_at : TIMESTAMP <<nullable>>
  reservation_code : VARCHAR <<UNIQUE>>
  guest_name : VARCHAR
  guest_phone : VARCHAR
  guest_email : VARCHAR <<nullable>>
  check_in_date : DATE
  check_out_date : DATE
  guest_count : INT
  price_per_night_snapshot : DECIMAL
  total_price : DECIMAL
  dp_amount_snapshot : DECIMAL
  remaining_amount_snapshot : DECIMAL
  status : ENUM
  payment_status : ENUM
  dp_due_at : TIMESTAMP
  verification_hold_started_at : TIMESTAMP <<nullable>>
  arrival_deadline_at : TIMESTAMP <<nullable>>
  deadline_extended_by : BIGINT <<FK, nullable>>
  deadline_extended_at : TIMESTAMP <<nullable>>
  deadline_extension_reason : TEXT <<nullable>>
  checked_in_at : TIMESTAMP <<nullable>>
  checked_in_by : BIGINT <<FK, nullable>>
  checked_out_at : TIMESTAMP <<nullable>>
  checked_out_by : BIGINT <<FK, nullable>>
  cancellation_source : ENUM <<nullable>>
  cancelled_at : TIMESTAMP <<nullable>>
  cancelled_by : BIGINT <<FK, nullable>>
  cancellation_reason : TEXT <<nullable>>
  needs_payment_reconciliation : BOOLEAN <<default false, PROPOSED>>
  notes : TEXT <<nullable>>
  created_at : TIMESTAMP
  updated_at : TIMESTAMP
}

entity "payments" as payments {
  * id : BIGINT <<PK>>
  --
  reservation_id : BIGINT <<FK>>
  transaction_type : ENUM(DP, FINAL_SETTLEMENT, REFUND)
  verification_status : ENUM(pending_verification, pending_approval, verified, rejected, void)
  amount : DECIMAL
  payment_method : ENUM(cash, bank_transfer, qris)
  reference_number : VARCHAR <<nullable>>
  proof_image_url : VARCHAR <<nullable>>
  submitted_at : TIMESTAMP <<nullable>>
  requested_by : BIGINT <<FK -> users.id, nullable (pengaju REFUND)>>
  verified_by : BIGINT <<FK -> users.id, nullable (verifikasi DP)>>
  verified_at : TIMESTAMP <<nullable>>
  approved_by : BIGINT <<FK -> users.id, nullable (penyetuju REFUND Admin)>>
  approved_at : TIMESTAMP <<nullable>>
  recorded_by : BIGINT <<FK -> users.id, nullable>>
  paid_at : TIMESTAMP <<nullable>>
  rejection_reason : TEXT <<nullable>>
  refund_reason : TEXT <<nullable>>
  void_reason : TEXT <<nullable>>
  idempotency_key : VARCHAR <<UNIQUE>>
  notes : TEXT <<nullable>>
  created_at : TIMESTAMP
}

entity "reservation_status_histories" as histories {
  * id : BIGINT <<PK>>
  --
  reservation_id : BIGINT <<FK>>
  actor_type : ENUM(USER, SYSTEM)
  changed_by : BIGINT <<FK, nullable>>
  old_status : VARCHAR <<nullable>>
  new_status : VARCHAR
  notes : TEXT <<nullable>>
  created_at : TIMESTAMP
}

entity "notifications" as notifications {
  * id : BIGINT <<PK>>
  --
  user_id : BIGINT <<FK>>
  reservation_id : BIGINT <<FK, nullable>>
  type : VARCHAR
  title : VARCHAR
  message : TEXT
  is_read : BOOLEAN
  read_at : TIMESTAMP <<nullable>>
  created_at : TIMESTAMP
}

entity "property_settings" as settings {
  * key : VARCHAR <<PK>>
  --
  value : TEXT
  updated_by : BIGINT <<FK -> users.id, nullable>>
  updated_at : TIMESTAMP
}

entity "audit_logs" as audit_logs {
  * id : BIGINT <<PK>>
  --
  actor_type : ENUM(USER, SYSTEM)
  actor_user_id : BIGINT <<FK -> users.id, nullable>>
  entity_type : ENUM(RESERVATION, PAYMENT, ROOM, ROOM_TYPE, USER, PROPERTY_SETTING)
  entity_id : BIGINT
  reservation_id : BIGINT <<FK -> reservations.id, nullable>>
  payment_id : BIGINT <<FK -> payments.id, nullable>>
  room_unit_id : BIGINT <<FK -> rooms.id, nullable>>
  action : VARCHAR
  old_values : JSONB <<nullable>>
  new_values : JSONB <<nullable>>
  reason : TEXT <<nullable>>
  created_at : TIMESTAMP
}

users ||--o{ sessions : memiliki
room_types ||--o{ room_images : memiliki
room_types ||--o{ rooms : memiliki
room_types ||--o{ reservations : dipilih
users |o--o{ reservations : memiliki
rooms |o--o{ reservations : ditetapkan
users |o--o{ reservations : memproses

room_types ||--o{ rtf : memiliki
facilities ||--o{ rtf : tersedia_pada

reservations ||--o{ payments : memiliki
users |o--o{ payments : memverifikasi_mencatat

reservations ||--o{ histories : memiliki
users |o--o{ histories : mengubah

users ||--o{ notifications : menerima
reservations |o--o{ notifications : memicu

users |o--o{ settings : mengubah
users |o--o{ audit_logs : mencatat_aksi
reservations |o--o{ audit_logs : diaudit
payments |o--o{ audit_logs : diaudit
rooms |o--o{ audit_logs : diaudit
@enduml
```

## 9.4 Catatan Penting ERD

ERD di atas diselaraskan dengan `BUSINESS_RULES_DECISION_REGISTER.md` v1.7 dan menjadi acuan rancangan PostgreSQL via Prisma untuk Phase 2.

Keputusan yang sudah **CONFIRMED**:
- **Single-Room Reservation (`BR-09`, `CONFIRMED`):** Satu record `reservations` merepresentasikan satu pemesanan satu kamar. **Tidak membutuhkan tabel `reservation_items` untuk MVP**, dan tidak ada struktur multi-room / group booking atomik (*all-or-nothing* `OUT OF SCOPE` MVP). Pemesanan beberapa kamar berarti beberapa record `reservations` independen.
- **Multi-Channel Reservation (`BR-17`, `CONFIRMED`):** Satu tabel `reservations` melayani tiga nilai resmi `booking_source` (`ONLINE`, `WALK_IN`, `WHATSAPP`, permanen/immutable — tidak ada tabel terpisah untuk `WALK_IN`/`WHATSAPP`). `reservations.user_id` bersifat `NULLABLE` (`ONLINE`: wajib terhubung ke akun Customer; `WALK_IN`/`WHATSAPP`: boleh `NULL`), identitas tamu (`guest_name`, `guest_phone`, `guest_email` opsional) wajib disimpan pada record reservasi, dan `created_by` (`NOT NULL`, FK → `users.id`) mencatat akun pembuat (Customer untuk `ONLINE`; Receptionist untuk `WALK_IN`/`WHATSAPP`) tanpa membuat akun sistem palsu.
- `reservations.room_type_id` merepresentasikan satu tipe kamar pilihan Customer; `reservations.room_unit_id` (FK ke `rooms.id`) merepresentasikan maksimal satu unit fisik yang ditetapkan Receptionist (`NULL` selama belum ditetapkan).
- Permintaan disimpan berstatus `pending` dengan `room_unit_id = NULL`, snapshot harga sendiri (`price_per_night_snapshot`, `total_price`, **DP 30%** `dp_amount_snapshot`, **sisa 70%** `remaining_amount_snapshot`, **harga *nett* tanpa pajak/biaya tambahan**), dan **`dp_due_at = created_at + 6 jam`** untuk `ONLINE`/`WHATSAPP` (sedangkan `WALK_IN` dapat menyelesaikan DP 30% + pelunasan 70% sekaligus saat kedatangan sebagai 2 transaksi terpisah).
- **Verifikasi DP manual oleh Resepsionis** (`verified_by`, `verified_at`) sebelum reservasi menjadi `confirmed` dan **maksimal satu unit kamar ditetapkan** (`room_unit_id`).
- **Aturan Refund & Audit (`CONFIRMED` v1.6):** Customer batal ≥ 24 jam sebelum check-in = refund 100%; < 24 jam = 0%; pembatalan properti = refund 100%; `no_show` = DP 30% hangus; transaksi `REFUND` tersendiri diajukan Receptionist (`requested_by`, `pending_approval`) dan disetujui/ditolak Admin (`approved_by`, `approved_at`); seluruh proses dicatat di **`audit_logs`** (berelasi FK nullable ke `users`, `reservations`, `payments`, dan `rooms`).
- **Keputusan Skema MVP (`CONFIRMED` v1.6):** Status reservasi **`expired`**, status unit **`cleaning`**, tabel **`notifications`**, tabel **`property_settings`**, penundaan **verifikasi email**, serta pilihan object storage **Cloudflare R2** *(konfigurasi kredensial & integrasi upload belum dilakukan)*.
- Autentikasi memakai **database-backed session** (`sessions`) dengan token hash & HTTP-only cookie, serta password hash `bcrypt`.

Hal yang masih **`PROPOSED` / `TBD`** (non-blocking untuk fondasi skema Phase 2):
- Nilai konfigurasi operasional pada `property_settings`: jam check-in `14.00`, check-out `12.00`, zona waktu `Asia/Jakarta`, *no-show cutoff* `23.00`, SLA pemeriksaan bukti `2 jam`, & *grace window* `2 jam` setelah penolakan tetap **`PROPOSED`** (bukan keputusan operasional final).
- SLA pemrosesan/transfer dana refund, kebijakan kedatangan terlambat, sisa sel `Sesuai kebijakan` di matriks RBAC `BR-16`, serta harga resmi kamar pengganti `DUMMY` tetap **`TBD`**.

**Pencegahan *double booking* & Aturan Overlap Interval Tanggal (`CONFIRMED`):**
- Interval menginap menggunakan representasi *half-open* **`[check_in_date, check_out_date)`**.
- Dua reservasi aktif (`status IN ('pending', 'confirmed', 'checked_in')`) dianggap bertabrakan jika dan hanya jika **`existing.check_in_date < new.check_out_date AND existing.check_out_date > new.check_in_date`**.
- Dengan aturan ini, check-out pada tanggal yang sama dengan check-in reservasi berikutnya (mis. `[10 Des, 12 Des)` dan `[12 Des, 14 Des)`) **tidak dianggap overlap**.
- Validasi ketersediaan kuota tipe kamar (saat membuat `pending`) dan validasi bentrok `room_unit_id` (saat menetapkan/mengubah unit) wajib dijalankan ulang di backend dalam transaksi PostgreSQL + *row-level locking* (`SELECT ... FOR UPDATE`) melalui Prisma.

## 9.5 Indeks dan Constraint yang Disarankan

- `users.email`: `UNIQUE`.
- `sessions.token_hash`: `UNIQUE` (dengan indeks pada `user_id` dan `expires_at`).
- `rooms.room_number`: `UNIQUE`.
- `reservations.reservation_code`: `UNIQUE`.
- `room_type_facilities(room_type_id, facility_id)`: `UNIQUE` gabungan.
- `reservations(room_type_id, check_in_date, check_out_date, status)` & `reservations(room_unit_id, check_in_date, check_out_date, status)`: indeks komposit untuk validasi overlap `[check_in_date, check_out_date)`.
- `reservations(status, payment_status, dp_due_at)` & `reservations(status, arrival_deadline_at)`: indeks untuk *sweep* kedaluwarsa DP & `no_show`.
- **Idempotency & Anti-Duplikasi Pembayaran (`PROPOSED`):**
  - `payments.idempotency_key`: `UNIQUE`.
  - *Partial unique index* PostgreSQL: maksimal 1 baris `payments` berstatus `verified` per `(reservation_id, transaction_type = 'DP')`, maksimal 1 baris `pending_verification` per `(reservation_id, transaction_type = 'DP')`, dan maksimal 1 baris `verified` per `(reservation_id, transaction_type = 'FINAL_SETTLEMENT')`.
- Data reservasi dan pembayaran tidak dihapus permanen melalui operasi normal; gunakan status `void`/arsip demi jejak audit.

---

# 10. DATA DICTIONARY

Data dictionary berikut menjelaskan struktur konseptual. Panjang kolom, nullable, default, enum final, dan tipe spesifik database harus ditetapkan saat implementasi.

## 10.1 `users`

| Kolom | Tipe konseptual | Keterangan |
|---|---|---|
| id | BIGINT | Primary key |
| name | VARCHAR | Nama pengguna |
| email | VARCHAR | Email unik untuk login |
| password | VARCHAR | Password hash |
| phone | VARCHAR | Nomor telepon |
| address | TEXT | Alamat |
| role | ENUM | `customer`, `receptionist`, `admin` *(khusus akun terdaftar; `visitor` bukan akun DB)* |
| is_active | BOOLEAN | Status akun |
| created_at | TIMESTAMP | Waktu dibuat |
| updated_at | TIMESTAMP | Waktu diubah |

## 10.2 `room_types`

| Kolom | Tipe konseptual | Keterangan |
|---|---|---|
| id | BIGINT | Primary key |
| name | VARCHAR | Nama tipe kamar |
| description | TEXT | Deskripsi |
| price_per_night | DECIMAL | Harga per malam |
| capacity | INT | Kapasitas tamu |
| is_active | BOOLEAN | Status publikasi/aktif |
| created_at | TIMESTAMP | Waktu dibuat |
| updated_at | TIMESTAMP | Waktu diubah |

## 10.3 `rooms`

| Kolom | Tipe konseptual | Keterangan |
|---|---|---|
| id | BIGINT | Primary key |
| room_type_id | BIGINT | Foreign key tipe kamar |
| room_number | VARCHAR | Nomor unit unik |
| status | ENUM/VARCHAR | `available` / `occupied` / `cleaning` / `maintenance` / `inactive` (**`CONFIRMED`** v1.6 — `BR-15`) |
| maintenance_notes | TEXT nullable | Catatan perawatan unit (`PROPOSED`) |
| created_at | TIMESTAMP | Waktu dibuat |
| updated_at | TIMESTAMP | Waktu diubah |

## 10.4 `facilities`

| Kolom | Tipe konseptual | Keterangan |
|---|---|---|
| id | BIGINT | Primary key |
| name | VARCHAR | Nama fasilitas |
| description | TEXT | Deskripsi |
| is_active | BOOLEAN | Status fasilitas |
| created_at | TIMESTAMP | Waktu dibuat |
| updated_at | TIMESTAMP | Waktu diubah |

## 10.5 `room_type_facilities`

| Kolom | Tipe konseptual | Keterangan |
|---|---|---|
| id | BIGINT | Primary key |
| room_type_id | BIGINT | Foreign key tipe kamar |
| facility_id | BIGINT | Foreign key fasilitas |

## 10.6 `reservations`

| Kolom | Tipe konseptual | Keterangan |
|---|---|---|
| id | BIGINT | Primary key |
| user_id | BIGINT nullable *(FK `users.id`)* | Pelanggan pemilik reservasi: wajib `NOT NULL` untuk `ONLINE`; boleh `NULL` untuk `WALK_IN` & `WHATSAPP` (`CONFIRMED` — `BR-17`) |
| created_by | BIGINT NOT NULL *(FK `users.id`)* | Akun pembuat reservasi: Customer untuk `ONLINE`, Receptionist untuk `WALK_IN`/`WHATSAPP`; dilarang mengisi dengan akun sistem palsu (`CONFIRMED` — `BR-17`) |
| booking_source | ENUM NOT NULL | `ONLINE`, `WALK_IN`, `WHATSAPP` — dicatat permanen & tidak boleh diubah sembarangan setelah reservasi dibuat (`CONFIRMED` — `BR-17`) |
| room_type_id | BIGINT | Satu tipe kamar yang dipesan (`CONFIRMED` — `BR-01`, `BR-09`) |
| room_unit_id | BIGINT nullable | Maksimal satu unit fisik (FK `rooms.id`) yang ditetapkan Resepsionis saat `confirmed`; `NULL` selama belum ditetapkan (`CONFIRMED` — `BR-09`) |
| confirmed_by | BIGINT nullable | User resepsionis/admin yang memverifikasi DP & mengonfirmasi |
| confirmed_at | TIMESTAMP nullable | Waktu konfirmasi |
| reservation_code | VARCHAR | Kode reservasi unik (independen per reservasi) |
| guest_name | VARCHAR NOT NULL | Nama tamu (wajib disimpan pada setiap reservasi, termasuk saat `user_id` `NULL` — `CONFIRMED` `BR-17`) |
| guest_phone | VARCHAR NOT NULL | Nomor telepon tamu (wajib disimpan pada setiap reservasi — `CONFIRMED` `BR-17`) |
| guest_email | VARCHAR nullable | Email tamu opsional (`CONFIRMED` — `BR-17`) |
| check_in_date | DATE | Tanggal mulai menginap — batas bawah inklusif interval `[check_in_date, check_out_date)` |
| check_out_date | DATE | Tanggal selesai menginap — batas atas eksklusif interval `[check_in_date, check_out_date)` (`check_out_date > check_in_date`) |
| guest_count | INT | Jumlah tamu |
| price_per_night_snapshot | DECIMAL | Snapshot harga per malam ketika reservasi dibuat |
| total_price | DECIMAL | Total biaya reservasi (`malam × price_per_night_snapshot`) |
| dp_amount_snapshot | DECIMAL | Snapshot DP 30% (`Math.round(total_price * 0.30)`, `CONFIRMED` 30%) |
| remaining_amount_snapshot | DECIMAL | Snapshot sisa 70% (`total_price - dp_amount_snapshot`, `CONFIRMED`) |
| status | ENUM | `pending`, `confirmed`, `rejected`, `expired` (**`CONFIRMED`** v1.6), `cancelled` (**`CONFIRMED`** v1.6), `checked_in`, `checked_out`, `no_show` |
| payment_status | ENUM | Agregat terkelola backend: `unpaid`, `awaiting_verification`, `dp_paid`, `paid`, `partially_refunded`, `refunded` (`PROPOSED`) |
| dp_due_at | TIMESTAMP | Tenggat pembayaran DP **6 jam sejak reservasi dibuat** (`CONFIRMED`) |
| verification_hold_started_at | TIMESTAMP nullable | Waktu bukti DP dikirim (*verification hold*, `PROPOSED`) |
| arrival_deadline_at | TIMESTAMP nullable | Batas waktu kedatangan sebelum `no_show` (usulan awal `23.00` waktu lokal, `PROPOSED`) |
| deadline_extended_by | BIGINT nullable | Petugas yang memperpanjang `arrival_deadline_at` (`PROPOSED`) |
| deadline_extended_at | TIMESTAMP nullable | Waktu perpanjangan deadline (`PROPOSED`) |
| deadline_extension_reason | TEXT nullable | Alasan wajib perpanjangan deadline (`PROPOSED`) |
| checked_in_at / checked_in_by | TIMESTAMP / BIGINT nullable | Waktu aktual & petugas check-in |
| checked_out_at / checked_out_by | TIMESTAMP / BIGINT nullable | Waktu aktual & petugas check-out |
| cancellation_source | ENUM nullable | `CUSTOMER` vs `RECEPTIONIST_ADMIN` (`PROPOSED`) |
| cancelled_at / cancelled_by | TIMESTAMP / BIGINT nullable | Waktu & aktor pembatalan |
| cancellation_reason | TEXT nullable | Alasan pembatalan |
| notes | TEXT nullable | Catatan tambahan |
| created_at / updated_at | TIMESTAMP | Waktu dibuat & diubah |

## 10.7 `payments`

| Kolom | Tipe konseptual | Keterangan |
|---|---|---|
| id | BIGINT | Primary key |
| reservation_id | BIGINT | Reservasi terkait |
| transaction_type | ENUM | `DP`, `FINAL_SETTLEMENT`, `REFUND` (`CONFIRMED` 2 transaksi terpisah DP & pelunasan; `REFUND` tersendiri) |
| verification_status | ENUM | `pending_verification` (bukti DP), `pending_approval` (pengajuan `REFUND` Receptionist menunggu Admin), `verified` (DP terverifikasi / pelunasan sah / `REFUND` disetujui Admin), `rejected`, `void` (`PROPOSED`) |
| amount | DECIMAL | Nominal transaksi (`> 0`) |
| payment_method | ENUM | `cash`, `bank_transfer`, `qris` (`PROPOSED`) |
| reference_number | VARCHAR nullable | Referensi mutasi (wajib untuk non-tunai, `PROPOSED`) |
| proof_image_url | VARCHAR nullable | URL bukti pembayaran di object storage **Cloudflare R2 (`CONFIRMED`** v1.6 — kredensial & integrasi upload belum dilakukan) |
| submitted_at | TIMESTAMP nullable | Waktu Customer mengirim bukti DP |
| requested_by | BIGINT nullable | Petugas (Receptionist) yang mengajukan permohonan `REFUND` (`CONFIRMED` `C-NEW-9`) |
| verified_by | BIGINT nullable | Petugas yang memverifikasi/menolak DP secara manual (`CONFIRMED`) |
| verified_at | TIMESTAMP nullable | Waktu verifikasi/penolakan DP |
| approved_by | BIGINT nullable | Admin yang menyetujui/menolak permohonan `REFUND` (`CONFIRMED` `C-NEW-9`) |
| approved_at | TIMESTAMP nullable | Waktu persetujuan/penolakan `REFUND` |
| recorded_by | BIGINT nullable | Petugas pencatat pelunasan 70% atau transaksi kas |
| paid_at | TIMESTAMP nullable | Waktu pembayaran/pencatatan transaksi |
| rejection_reason | TEXT nullable | Alasan wajib jika bukti pembayaran ditolak |
| refund_reason | TEXT nullable | Alasan wajib untuk transaksi `REFUND` tersendiri (**`CONFIRMED`** v1.6) |
| void_reason | TEXT nullable | Alasan wajib untuk koreksi `void` (`PROPOSED`) |
| idempotency_key | VARCHAR UNIQUE | Kunci idempotency mencegah pencatatan/verifikasi ganda (`PROPOSED`) |
| notes | TEXT nullable | Catatan tambahan |
| created_at | TIMESTAMP | Waktu record dibuat |

## 10.8 `reservation_status_histories`

| Kolom | Tipe konseptual | Keterangan |
|---|---|---|
| id | BIGINT | Primary key |
| reservation_id | BIGINT | Reservasi terkait |
| actor_type | ENUM | `USER` atau `SYSTEM` (untuk transisi otomatis `expired`/`no_show`, `PROPOSED`) |
| changed_by | BIGINT nullable | User yang mengubah (`NULL` bila `actor_type = SYSTEM`) |
| old_status | VARCHAR nullable | Status sebelumnya |
| new_status | VARCHAR | Status baru |
| notes | TEXT nullable | Alasan/catatan |
| created_at | TIMESTAMP | Waktu perubahan |

## 10.9 `sessions` (`CONFIRMED` — Database-Backed Session)

| Kolom | Tipe konseptual | Keterangan |
|---|---|---|
| id | BIGINT | Primary key |
| user_id | BIGINT | Foreign key pengguna pemilik sesi |
| token_hash | VARCHAR | Hash token sesi unik (token mentah hanya dikirim via HTTP-only cookie) |
| expires_at | TIMESTAMP | Waktu kedaluwarsa sesi |
| revoked_at | TIMESTAMP nullable | Waktu pencabutan sesi saat logout/nonaktif |
| created_at | TIMESTAMP | Waktu sesi dibuat |

## 10.10 `room_images` (`CONFIRMED` Object Storage Cloudflare R2 — Integrasi Belum Dilakukan)

| Kolom | Tipe konseptual | Keterangan |
|---|---|---|
| id | BIGINT | Primary key |
| room_type_id | BIGINT | Foreign key `room_types.id` |
| image_url | VARCHAR | URL gambar di object storage **Cloudflare R2 (`CONFIRMED`** — kredensial & integrasi upload belum dilakukan) |
| alt_text | VARCHAR | Teks alternatif aksesibilitas |
| sort_order | INT | Urutan tampilan galeri |
| created_at | TIMESTAMP | Waktu unggah |

## 10.11 `notifications` (`CONFIRMED` v1.6 — Tabel Notifikasi *In-App* MVP)

| Kolom | Tipe konseptual | Keterangan |
|---|---|---|
| id | BIGINT | Primary key |
| user_id | BIGINT | Foreign key `users.id` penerima notifikasi |
| reservation_id | BIGINT nullable | Foreign key `reservations.id` terkait |
| type | VARCHAR | Jenis notifikasi (`DP_VERIFIED`, `DP_REJECTED`, `EXPIRED`, `CANCELLED`, `NO_SHOW`, `REFUND_REQUESTED`, `REFUND_APPROVED`, `REFUND_REJECTED`, dll.) |
| title | VARCHAR | Judul singkat notifikasi |
| message | TEXT | Isi pesan notifikasi |
| is_read | BOOLEAN | Status baca (default `false`) |
| read_at | TIMESTAMP nullable | Waktu dibaca |
| created_at | TIMESTAMP | Waktu dibuat |

## 10.12 `property_settings` (`CONFIRMED` v1.6 — Nilai Default Tetap `PROPOSED`)

| Kolom | Tipe konseptual | Keterangan |
|---|---|---|
| key | VARCHAR | Primary key nama konfigurasi (mis. `check_in_time`, `check_out_time`, `timezone`, `no_show_cutoff_time`, `dp_verification_sla_hours`, `dp_rejection_grace_hours`) |
| value | TEXT | Nilai konfigurasi (rekomendasi awal tetap **`PROPOSED`**, bukan keputusan operasional final: `14:00`, `12:00`, `Asia/Jakarta`, `23:00`, `2`, `2` — bukan nilai hardcoded) |
| updated_by | BIGINT nullable | Foreign key `users.id` (Admin pengubah terakhir) |
| updated_at | TIMESTAMP | Waktu pembaruan terakhir |

## 10.13 `audit_logs` (`CONFIRMED` v1.6 — Jejak Audit Terpusat)

| Kolom | Tipe konseptual | Keterangan |
|---|---|---|
| id | BIGINT | Primary key |
| actor_type | ENUM | `USER` atau `SYSTEM` (scheduled job) |
| actor_user_id | BIGINT nullable | Foreign key `users.id` (`NULL` bila `actor_type = SYSTEM`) |
| entity_type | ENUM | `RESERVATION`, `PAYMENT`, `ROOM`, `ROOM_TYPE`, `USER`, `PROPERTY_SETTING` |
| entity_id | BIGINT | ID entitas target utama |
| reservation_id | BIGINT nullable | Foreign key `reservations.id` (memudahkan penelusuran audit per reservasi) |
| payment_id | BIGINT nullable | Foreign key `payments.id` (memudahkan penelusuran audit transaksi DP/pelunasan/`REFUND`) |
| room_unit_id | BIGINT nullable | Foreign key `rooms.id` (memudahkan penelusuran audit penetapan/status unit kamar) |
| action | VARCHAR | Nama aksi eksplisit (mis. `RESERVATION_CANCELLED`, `REFUND_REQUESTED`, `REFUND_APPROVED`, `REFUND_REJECTED`, `DP_VERIFIED`, `DP_REJECTED`, `DEADLINE_EXTENDED`, `NO_SHOW_MARKED`) |
| old_values | JSONB nullable | Snapshot nilai sebelum perubahan |
| new_values | JSONB nullable | Snapshot nilai sesudah perubahan |
| reason | TEXT nullable | Alasan tindakan (wajib untuk pembatalan, penolakan, refund, perpanjangan deadline, & void) |
| created_at | TIMESTAMP | Waktu kejadian audit (append-only, tidak dihapus) |

---

# 11. SYSTEM ARCHITECTURE

## 11.1 Teknologi yang Ditetapkan dan Statusnya

| Area | Teknologi | Status |
|---|---|---|
| Framework | Next.js 16 (App Router) | `CONFIRMED` |
| Bahasa | JavaScript | `CONFIRMED` |
| Styling | Tailwind CSS v4 | `CONFIRMED` |
| Animasi | GSAP, ScrollTrigger, `@gsap/react` | `CONFIRMED` |
| Backend sistem reservasi | Next.js Route Handlers (`app/api/*`) | `CONFIRMED` |
| Database | PostgreSQL | `CONFIRMED` |
| ORM | Prisma | `CONFIRMED` |
| Database hosting awal | Prisma Postgres | `CONFIRMED` |
| Application hosting awal | Vercel Hobby *(personal & nonkomersial)* | `CONFIRMED` |
| Hosting produksi & biaya operasional | Belum ditentukan | `TBD` |
| Autentikasi | Database-backed session | `CONFIRMED` |
| Session cookie | HTTP-only cookie | `CONFIRMED` |
| Password hashing | `bcrypt` | `CONFIRMED` |
| File storage | **Cloudflare R2** *(object storage — konfigurasi kredensial & integrasi upload belum dilakukan)* | `CONFIRMED` *(v1.6)* |

**Catatan Penting Lingkungan & Hosting (`CONFIRMED`):**
- Pertahankan project Next.js 16 yang sudah ada; jangan mengganti framework atau membangun ulang landing page.
- **Vercel Hobby** ditujukan untuk penggunaan **personal dan nonkomersial** pada tahap awal; dokumen ini tidak menyatakan bahwa paket Vercel Hobby cocok untuk operasional bisnis produksi. Evaluasi hosting produksi dan biaya operasional tetap berstatus `TBD`.
- Konfigurasi lingkungan **Development** dan **Production** wajib dipisahkan secara tegas (termasuk database URL, secret sesi, cookie flags, dan environment variables).
- Penyedia **object storage** telah ditetapkan menggunakan **Cloudflare R2 (`CONFIRMED` v1.6)** untuk implementasi upload bukti pembayaran berikutnya *(catatan: konfigurasi kredensial dan integrasi upload belum dilakukan)*.

## 11.2 Prinsip Arsitektur

- Landing page yang sudah ada harus dipertahankan.
- Area publik dan dashboard harus menggunakan identitas visual yang konsisten (`Manrope` untuk dashboard; `DM Serif Display` khusus Hero landing page).
- Backend (Next.js Route Handlers + service layer) menjadi sumber kebenaran untuk validasi bisnis dan otorisasi.
- Frontend tidak boleh menjadi satu-satunya lapisan pengaman.
- Rute dan data privat/dinamis tidak boleh ter-cache lintas sesi oleh `cacheComponents` Next.js 16.
- Data reservasi, pembayaran, dan status harus memiliki jejak perubahan.
- Rahasia aplikasi disimpan melalui environment variables yang terpisah antara Development dan Production.
- API dan struktur data harus konsisten serta terdokumentasi.

## 11.3 Gambaran Arsitektur (`CONFIRMED` — Next.js Full-Stack)

```text
Pengunjung / Pelanggan / Resepsionis / Admin
                    |
                    v
              Web Browser
        (HTTP-only Session Cookie)
                    |
                    v
      Next.js 16 App Router (JavaScript)
     /        |          |              \
Public     Customer   Staff/Admin     Next.js Route Handlers
Landing    Dashboard   Dashboard         (/api/*)
                                            |
                                    Service & Validation Layer
                                    (bcrypt, DB Session, RBAC)
                                            |
                                        Prisma ORM
                                       /          \
                                      v            v
                         PostgreSQL              Object Storage
                       (Prisma Postgres)         (Penyedia: TBD)
```

Arsitektur aplikasi berjalan terpadu pada Next.js 16 (JavaScript) dengan Next.js Route Handlers, Prisma ORM, PostgreSQL, dan **Cloudflare R2** untuk object storage (`CONFIRMED` — konfigurasi kredensial & integrasi upload belum dilakukan), sementara hosting bisnis produksi masih `TBD`.

## 11.4 Prinsip Struktur Kode

- Pisahkan komponen UI, business logic, validasi, dan akses data.
- Hindari menaruh aturan transaksi penting hanya di komponen halaman.
- Gunakan komponen bersama untuk elemen UI yang berulang.
- Gunakan penamaan konsisten.
- Hindari duplikasi proses validasi.
- Jangan menambahkan dependency baru tanpa alasan teknis dan persetujuan.
- Ikuti struktur dan konvensi repository yang sudah ada.

## 11.5 Penjadwalan Otomatis (`expired` & `no_show`), Concurrency, & Idempotency (`PROPOSED`)

Karena hosting awal menggunakan **Vercel Hobby** (`CONFIRMED`) yang memiliki batasan frekuensi Cron bawaan (maksimal harian), sistem menggunakan pendekatan **hibrida 2 lapis** untuk menjaga ketepatan tenggat DP **6 jam** (`CONFIRMED`) dan batas **`no_show`** (usulan awal pukul `23.00` waktu lokal properti `PROPOSED`):

1. **Lapis 1 — *Lazy Sweep / Just-In-Time Evaluation*:** Sebelum perhitungan ketersediaan kamar (`/api/public/availability`), pembuatan reservasi, dan pembacaan daftar/detail reservasi, service layer menjalankan fungsi *sweep* ringan dan idempotent untuk mengubah:
   - `pending` (`payment_status = unpaid`, `dp_due_at < NOW()`, bukan `awaiting_verification`) → **`expired`** (melepas kuota).
   - `confirmed` (`arrival_deadline_at < NOW()`, belum `checked_in`) → **`no_show`** (melepas unit; DP 30% hangus `CONFIRMED`).
2. **Lapis 2 — Endpoint Scheduled Job Terproteksi (`/api/internal/jobs/sweep-reservations`):** Dipanggil berkala dengan header secret (`CRON_SECRET`) untuk membersihkan reservasi yang tidak sedang diakses pengguna serta memicu notifikasi `expired`/`no_show`.
3. **Mitigasi *Race Condition* (Scheduled Job vs Verifikasi Receptionist / Submit Bukti Customer):**
   - Seluruh operasi mutasi (`sweep`, submit bukti DP, verifikasi/tolak DP, pembatalan, check-in) wajib mengunci baris `reservations` di dalam `prisma.$transaction` (`SELECT ... FOR UPDATE`) dan memakai *conditional update* berbasis status.
   - Scheduled job kedaluwarsa **wajib** mensyaratkan `WHERE status = 'pending' AND payment_status = 'unpaid' AND dp_due_at <= NOW()` (sehingga reservasi yang masuk *verification hold* / `awaiting_verification` tidak pernah ter-`expire`).
   - Jika salah satu transaksi selesai lebih dulu, transaksi yang kalah mengembalikan `0 rows affected` atau HTTP `409 Conflict`.
4. **Idempotency:** Pengiriman bukti DP, verifikasi/penolakan, pelunasan 70%, dan pencatatan `REFUND` menggunakan `idempotency_key` (`UNIQUE`) dan *partial unique index* PostgreSQL agar retry jaringan atau klik ganda tidak memproses transaksi dua kali.

---

# 12. API SPECIFICATION

Bagian ini adalah rancangan endpoint untuk **Next.js Route Handlers (`app/api/*`)** (`CONFIRMED`). Payload final dan endpoint tambahan yang bergantung pada kebijakan `PROPOSED`/`TBD` akan dikunci setelah keputusan bisnis tersisa disetujui.

## 12.1 Konvensi Umum

- Implementasi menggunakan Next.js Route Handlers (`JavaScript`) dengan format JSON untuk request/response API, kecuali upload file ke object storage **Cloudflare R2 (`CONFIRMED`** — konfigurasi kredensial & integrasi upload belum dilakukan).
- Gunakan HTTP status code sesuai kondisi.
- Validasi seluruh input di backend.
- Endpoint privat memeriksa **database-backed session** melalui **HTTP-only cookie** (`CONFIRMED`).
- Endpoint admin/resepsionis memerlukan otorisasi role di backend.
- Pelanggan hanya dapat mengakses resource miliknya (anti-IDOR).
- Jangan mengirim password hash (`bcrypt`), token sesi mentah, atau data sensitif ke frontend.

## 12.2 Endpoint Publik

| Method | Endpoint konseptual | Fungsi |
|---|---|---|
| GET | `/api/public/room-types` | Daftar tipe kamar aktif |
| GET | `/api/public/room-types/{id}` | Detail tipe kamar |
| GET | `/api/public/facilities` | Daftar fasilitas publik |
| GET | `/api/public/availability` | Memeriksa ketersediaan berdasarkan tanggal |

## 12.3 Endpoint Autentikasi

| Method | Endpoint konseptual | Fungsi |
|---|---|---|
| POST | `/api/auth/register` | Registrasi pelanggan (`bcrypt` password hash) |
| POST | `/api/auth/login` | Login (`bcrypt` + buat database-backed session + set HTTP-only cookie) |
| POST | `/api/auth/logout` | Logout (cabut session di database + hapus HTTP-only cookie) |
| GET | `/api/auth/me` | Profil pengguna login berdasarkan HTTP-only session cookie |
| POST | `/api/auth/forgot-password` | Memulai reset password (`TBD`) |
| POST | `/api/auth/reset-password` | Menyelesaikan reset password (`TBD`) |

## 12.4 Endpoint Pelanggan

| Method | Endpoint konseptual | Fungsi |
|---|---|---|
| GET | `/api/customer/profile` | Melihat profil |
| PUT/PATCH | `/api/customer/profile` | Memperbarui profil |
| POST | `/api/customer/reservations` | Membuat **1 permintaan reservasi `ONLINE` single-room** khusus Customer terautentikasi (`booking_source = ONLINE` ditetapkan server, `user_id = created_by = session.userId`; 1 `room_type_id` & `[check_in_date, check_out_date)`, tanpa pilih nomor kamar, tanpa input jumlah kamar, tanpa group booking atomik; status awal `pending`, `room_unit_id = NULL`, `dp_due_at = +6 jam`, snapshot DP 30% & sisa 70%, *concurrency-safe* — `CONFIRMED` `BR-09`, `BR-17`) |
| GET | `/api/customer/reservations` | Daftar reservasi sendiri |
| GET | `/api/customer/reservations/{id}` | Detail reservasi sendiri |
| POST | `/api/customer/reservations/{id}/payments/dp-proof` | Mengunggah/mengirim bukti pembayaran DP 30% non-tunai (`pending_verification` -> `awaiting_verification` / *verification hold*, idempotent; target storage **Cloudflare R2 `CONFIRMED`** — kredensial & integrasi upload belum dilakukan) |
| POST | `/api/customer/reservations/{id}/cancel` | Mengajukan pembatalan sebelum menginap pada `pending`/`confirmed` (`cancellation_source = CUSTOMER`, dicatat di `audit_logs`; ≥ 24 jam sebelum check-in = syarat refund 100%, < 24 jam = 0% — **`CONFIRMED`**) |
| GET / PATCH | `/api/notifications` | Daftar notifikasi *in-app* & tandai dibaca (tabel `notifications` **`CONFIRMED`** v1.6) |

## 12.5 Endpoint Resepsionis

| Method | Endpoint konseptual | Fungsi |
|---|---|---|
| GET | `/api/receptionist/reservations` | Daftar reservasi & filter (termasuk `booking_source`: `ONLINE`/`WALK_IN`/`WHATSAPP`, antrean `awaiting_verification`, & overdue) |
| GET | `/api/receptionist/reservations/{id}` | Detail reservasi (termasuk `booking_source`, `created_by`, identitas tamu, riwayat bukti pembayaran, & histori status) |
| POST | `/api/receptionist/reservations` | Membuat **1 reservasi single-room `WALK_IN` atau `WHATSAPP`** khusus Receptionist terautentikasi (`booking_source IN ('WALK_IN','WHATSAPP')` permanen, `created_by = session.userId`, `user_id` opsional/nullable, `guest_name` & `guest_phone` wajib, `guest_email` opsional; validasi ketersediaan & aturan pembayaran MVP DP 30% / 6 jam / pelunasan 70% yang sama — `CONFIRMED` `BR-09`, `BR-17`) |
| POST | `/api/receptionist/reservations/{id}/payments/{paymentId}/verify` | Verifikasi manual bukti DP 30% (`CONFIRMED`) + penetapan **maksimal 1 unit kamar** (`room_unit_id`) secara atomik & *concurrency-safe* dengan validasi overlap `[check_in_date, check_out_date)` → `confirmed` + `dp_paid` |
| POST | `/api/receptionist/reservations/{id}/payments/{paymentId}/reject` | Penolakan manual bukti DP tidak valid dengan alasan wajib (`payments -> rejected`, `payment_status -> unpaid`, `PROPOSED`) |
| POST | `/api/receptionist/reservations/{id}/reject` | Penolakan manual permintaan reservasi dengan alasan wajib (`status -> rejected`, `CONFIRMED`) |
| POST | `/api/receptionist/reservations/{id}/assign-room` | Penetapan/penyesuaian maksimal 1 unit kamar (`room_unit_id`) oleh Resepsionis dengan validasi anti-*double booking* `[check_in_date, check_out_date)` (`CONFIRMED`) |
| POST | `/api/receptionist/reservations/{id}/cancel` | Pembatalan oleh properti / administratif oleh Resepsionis (`cancellation_source = RECEPTIONIST_ADMIN`, alasan wajib, refund 100% dari pembayaran diterima, dicatat di `audit_logs` — **`CONFIRMED`**) |
| POST | `/api/receptionist/reservations/{id}/extend-deadline` | Memperpanjang `arrival_deadline_at` sebelum `no_show` dengan alasan wajib & jejak `audit_logs` (`PROPOSED`) |
| POST | `/api/receptionist/reservations/{id}/check-in` | Mencatat pelunasan sisa 70% (`FINAL_SETTLEMENT`, `CONFIRMED`; atau pada `WALK_IN` saat kedatangan dapat mencatat 2 transaksi terpisah `DP` 30% + `FINAL_SETTLEMENT` 70% sekaligus) & memproses check-in (`status -> checked_in`, unit -> `occupied`) |
| POST | `/api/receptionist/reservations/{id}/check-out` | Memproses check-out (`status -> checked_out`, unit -> **`cleaning`** **`CONFIRMED`**) |
| POST | `/api/receptionist/reservations/{id}/refund-requests` | **Receptionist mengajukan** permohonan transaksi `REFUND` tersendiri (`pending_approval`, nominal, alasan wajib, `requested_by`, tercatat di `audit_logs`; khusus `cancelled` yang memenuhi syarat Customer ≥ 24 jam atau pembatalan properti; **wajib ditolak pada `no_show` & batal Customer < 24 jam** — **`CONFIRMED`**) |
| GET | `/api/receptionist/rooms` | Melihat status & ketersediaan seluruh unit kamar (`PROPOSED`) |
| PATCH | `/api/receptionist/rooms/{id}/status` | Mengubah status operasional unit (`cleaning -> available`, `maintenance` — status `cleaning` **`CONFIRMED`** `BR-15`) |
| GET | `/api/receptionist/guests` | Daftar & detail tamu *read-only* (`TBD` `BR-16`) |

## 12.6 Endpoint Admin & Internal Job

| Method | Endpoint konseptual | Fungsi |
|---|---|---|
| GET/POST | `/api/admin/users` | Daftar/tambah pengguna |
| GET/PUT/DELETE | `/api/admin/users/{id}` | Detail/ubah/nonaktifkan pengguna (`is_active = false`) |
| POST | `/api/admin/users/{id}/reset-password` | Reset password pengguna oleh Admin (`bcrypt` + revoke seluruh sesi — `TBD` `BR-18`) |
| GET/POST | `/api/admin/room-types` | Daftar/tambah tipe kamar |
| GET/PUT/DELETE | `/api/admin/room-types/{id}` | Detail/ubah/nonaktifkan tipe kamar |
| GET/POST | `/api/admin/rooms` | Daftar/tambah unit kamar |
| GET/PUT/DELETE | `/api/admin/rooms/{id}` | Detail/ubah/nonaktifkan unit |
| GET/POST | `/api/admin/facilities` | Daftar/tambah fasilitas |
| GET/PUT/DELETE | `/api/admin/facilities/{id}` | Detail/ubah/nonaktifkan fasilitas |
| GET | `/api/admin/reservations` & `/api/admin/reservations/{id}` | Monitoring reservasi keseluruhan (mendukung filter `booking_source`: `ONLINE`, `WALK_IN`, `WHATSAPP` — `CONFIRMED` `BR-17` / UI `PROPOSED`) |
| GET | `/api/admin/payments` | Monitoring seluruh transaksi pembayaran & refund (`PROPOSED`) |
| POST | `/api/admin/refunds/{paymentId}/approve` | **Admin menyetujui** permohonan transaksi `REFUND` yang diajukan Receptionist (`pending_approval -> verified`, `approved_by`, `approved_at`, metode, referensi, dicatat di `audit_logs`; khusus `cancelled` yang memenuhi syarat refund 100%; ditolak pada `no_show` & batal Customer `< 24 jam` — **`CONFIRMED`**) |
| POST | `/api/admin/refunds/{paymentId}/reject` | **Admin menolak** permohonan transaksi `REFUND` dengan alasan wajib (`pending_approval -> rejected`, `approved_by`, `approved_at`, `rejection_reason`, dicatat di `audit_logs` — **`CONFIRMED`**) |
| POST | `/api/admin/payments/{paymentId}/void` | Membatalkan catatan pembayaran salah input (`void`, alasan wajib, dicatat di `audit_logs` — `PROPOSED`) |
| GET | `/api/admin/reports` | Laporan periode (parameter `format=csv` — `TBD` `BR-20`) |
| GET/PUT | `/api/admin/settings` | Pengaturan properti (`property_settings` **`CONFIRMED`**, menyimpan konfigurasi jam check-in/out & batas `no_show` yang nilai default-nya tetap `PROPOSED`) |
| POST | `/api/internal/jobs/sweep-reservations` | Endpoint terjadwal terproteksi `CRON_SECRET` untuk transisi otomatis `expired` & `no_show` secara idempotent & *row-locked* (`PROPOSED`) |

## 12.7 Format Error Konseptual

```json
{
  "success": false,
  "message": "Permintaan tidak dapat diproses.",
  "errors": {
    "check_out": [
      "Tanggal check-out harus setelah tanggal check-in."
    ]
  }
}
```

Format final mengikuti framework/backend yang dipilih. Jangan membuat dua format response berbeda untuk kasus yang sama.

---

# 13. UI/UX GUIDELINES

## 13.1 Prinsip Umum

- Konsisten dengan identitas visual landing page InapKu.
- Utamakan keterbacaan dan kejelasan tindakan.
- Tampilkan status transaksi secara jelas.
- Formulir harus memiliki label, petunjuk, dan pesan validasi.
- Sediakan loading, empty, success, dan error states.
- Layout responsif untuk desktop, tablet, dan mobile.
- Jangan membuat elemen interaktif yang hanya dekoratif.
- Jangan menggunakan data dummy seolah-olah data operasional nyata.

## 13.2 Identitas Visual yang Sudah Digunakan

| Token | Nilai |
|---|---|
| Background | `#F6F6F4` |
| Surface | `#FFFFFF` |
| Ink | `#141414` |
| Muted | `#6B6B68` |
| Accent | `#9A5B23` |
| Night | `#17100A` |
| On Night | `#FFF8EE` |
| Heading font (Hero landing page) | DM Serif Display *(khusus Hero landing page; tidak digunakan di dashboard)* |
| Body & Dashboard font | Manrope *(seluruh teks dashboard & elemen non-Hero)* |
| Semantic Success (`CONFIRMED` D2) | `#2F6B4F` *(khusus status keberhasilan/feedback, bukan warna dekoratif utama)* |
| Semantic Danger (`CONFIRMED` D2) | `#A3362A` *(khusus status gagal/tolak/aksi destruktif, bukan warna dekoratif utama)* |

Acuan desain visual dashboard secara terperinci (termasuk dukungan Dark Mode & Light Mode `CONFIRMED` D3, SVG ikon internal `CONFIRMED` D7, grafik SVG/CSS `CONFIRMED` D8, dan native `<input type="date">` `CONFIRMED` D9) terdapat pada `docs/DASHBOARD_DESIGN_SPECIFICATION.md` (v1.6).

## 13.3 Navigasi

### Visitor
- Beranda
- Kamar
- Fasilitas
- Lokasi
- Kontak
- *(Penempatan tautan Login dan Daftar pada Navbar landing page ditunda hingga perancangan autentikasi sesuai `AGENTS.md` §3.4)*

### Pelanggan
- Dashboard
- Buat Reservasi
- Reservasi Saya
- Riwayat Reservasi
- Profil
- Logout

### Resepsionis
- Dashboard
- Reservasi
- Data Tamu/Pelanggan (sesuai izin)
- Pembayaran
- Check-in
- Check-out
- Logout

### Admin
- Dashboard
- Manajemen Pengguna
- Tipe Kamar
- Data Kamar
- Fasilitas
- Reservasi
- Laporan
- Pengaturan (TBD)
- Logout

## 13.4 Komponen UI Bersama

- Header/navbar.
- Sidebar dashboard.
- Breadcrumb.
- Page title.
- Button.
- Input dan select.
- Date picker.
- Modal/dialog konfirmasi.
- Status badge.
- Table dengan pagination.
- Filter dan search.
- Alert/toast.
- Empty state.
- Loading skeleton.
- Error state.

## 13.5 Status UI

Status harus memiliki label teks, bukan hanya warna.

Contoh:
- Menunggu Konfirmasi (`pending`).
- Dikonfirmasi (`confirmed`).
- Ditolak (`rejected`).
- Kedaluwarsa (`expired` — `PROPOSED`).
- Dibatalkan (`cancelled`).
- Sedang Menginap (`checked_in`).
- Selesai (`checked_out`).
- Tidak Hadir (`no_show` — DP 30% hangus `CONFIRMED`).
- Belum Dibayar (`unpaid`).
- Menunggu Verifikasi DP (`awaiting_verification` — `PROPOSED`).
- DP 30% Terverifikasi (`dp_paid` / `partial`).
- Lunas (`paid`).
- Refund Sebagian (`partially_refunded`) / Dikembalikan Penuh (`refunded`).

---

# 14. WIREFRAME DAN PAGE REQUIREMENTS

> **Catatan Sinkronisasi (v1.5):** Wireframe konseptual pada Bagian 14 ini merupakan ringkasan awal. **Rancangan antarmuka, komponen, alur DP 30% / pelunasan 70% / verifikasi manual / pembatalan Customer / refund 2-tahap / `WALK_IN` / `no_show` yang berlaku dan paling mutakhir mengacu pada `docs/DASHBOARD_DESIGN_SPECIFICATION.md` (v1.5).**

## 14.1 Login

Elemen:
- Logo/nama InapKu.
- Input email.
- Input password.
- Tombol login.
- Link registrasi pelanggan.
- Link lupa password (`TBD`).
- Pesan error validasi.

## 14.2 Registrasi

Elemen:
- Nama lengkap.
- Email.
- Nomor telepon.
- Password.
- Konfirmasi password.
- Tombol daftar.
- Link menuju login.
- Persetujuan kebijakan privasi/syarat jika diwajibkan.

## 14.3 Dashboard Pelanggan

Elemen:
- Sapaan pelanggan.
- Ringkasan reservasi aktif.
- Status reservasi terbaru.
- Tombol buat reservasi.
- Daftar reservasi mendatang.
- Riwayat reservasi.
- Informasi pembayaran yang relevan.

## 14.4 Form Pencarian dan Reservasi

Elemen:
- Check-in.
- Check-out.
- Jumlah tamu.
- Tombol cari kamar.
- Daftar tipe kamar tersedia.
- Foto dan deskripsi tipe kamar.
- Kapasitas.
- Fasilitas.
- Harga per malam.
- Ringkasan total biaya.
- Form data tamu.
- Tombol kirim reservasi.

## 14.5 Detail Reservasi Pelanggan

Elemen:
- Kode reservasi.
- Status reservasi.
- Nama tamu.
- Tanggal check-in/check-out.
- Jumlah malam.
- Tipe kamar.
- Unit kamar jika telah ditetapkan.
- Rincian harga.
- Ringkasan pembayaran.
- Riwayat status.
- Tombol pembatalan jika kebijakan mengizinkan.

## 14.6 Dashboard Resepsionis

Elemen:
- Ringkasan reservasi hari ini.
- Permintaan menunggu konfirmasi.
- Daftar kedatangan.
- Daftar keberangkatan.
- Status kamar.
- Akses cepat pencarian kode reservasi.

## 14.7 Manajemen Reservasi Resepsionis

Elemen:
- Tabel reservasi.
- Filter tanggal/status.
- Pencarian kode/nama pelanggan.
- Detail reservasi.
- Konfirmasi/tolak.
- Penetapan unit kamar.
- Riwayat perubahan status.

## 14.8 Pembayaran

Elemen:
- Kode reservasi.
- Total tagihan.
- Total terbayar.
- Sisa tagihan.
- Nominal pembayaran baru.
- Metode pembayaran.
- Referensi/bukti jika diperlukan.
- Status pembayaran.
- Riwayat pembayaran.

## 14.9 Check-in dan Check-out

Elemen:
- Pencarian kode reservasi.
- Data tamu.
- Tipe dan nomor kamar.
- Status pembayaran.
- Status reservasi.
- Tombol check-in/check-out sesuai status.
- Catatan petugas.

## 14.10 Dashboard Admin

Elemen:
- Ringkasan jumlah reservasi.
- Ringkasan pendapatan.
- Ringkasan unit kamar dan statusnya.
- Reservasi terbaru.
- Grafik/rekap sesuai periode.
- Navigasi pengelolaan data.

## 14.11 Manajemen Tipe Kamar dan Unit Kamar

Elemen tipe kamar:
- Nama tipe.
- Deskripsi.
- Harga per malam.
- Kapasitas.
- Foto.
- Fasilitas.
- Status aktif.

Elemen unit kamar:
- Nomor kamar.
- Tipe kamar.
- Status operasional.
- Catatan perawatan.

## 14.12 Laporan

Elemen:
- Filter periode.
- Filter status.
- Jumlah reservasi.
- Total pembayaran diterima.
- Total tagihan.
- Daftar transaksi.
- Ekspor/cetak (`TBD`: format dan kebutuhan).

---

# 15. SECURITY REQUIREMENTS

- Password harus di-hash menggunakan **`bcrypt`** (`CONFIRMED`).
- Jangan pernah menyimpan password plaintext.
- Autentikasi menggunakan **database-backed session** dengan **HTTP-only cookie** (`CONFIRMED`); simpan hanya hash token sesi pada tabel `sessions`, serta set atribut `HttpOnly`, `SameSite=Lax`, dan `Secure` (di Production).
- Validasi dan sanitasi input di backend (Next.js Route Handlers).
- Gunakan proteksi CSRF / verifikasi `Origin` untuk endpoint mutasi berbasis cookie.
- Terapkan rate limiting pada login dan endpoint sensitif.
- Terapkan otorisasi berbasis role pada setiap endpoint privat di backend.
- Cegah IDOR dengan memeriksa kepemilikan resource pada setiap query.
- Pisahkan konfigurasi dan environment variables antara **Development** dan **Production** (`CONFIRMED`).
- Gunakan HTTPS pada deployment.
- Simpan secret/API key/database URL di environment variables.
- Jangan commit file `.env` atau secret ke Git.
- Batasi tipe dan ukuran file upload (bukti pembayaran DP non-tunai & foto tipe kamar) serta validasi MIME type di server sebelum disimpan ke **Cloudflare R2 (`CONFIRMED`** — konfigurasi kredensial & integrasi upload belum dilakukan).
- Lindungi endpoint scheduled job internal (`/api/internal/jobs/sweep-reservations`) menggunakan secret header (`CRON_SECRET`) yang tersimpan di environment variables dan tolak akses publik tanpa otorisasi.
- Terapkan **`idempotency_key`** unik serta *row-level locking* (`SELECT ... FOR UPDATE`) pada mutasi reservasi, unggah bukti DP, verifikasi/penolakan DP, pelunasan 70%, transaksi `REFUND`, dan scheduled job untuk mencegah *race condition* dan pemrosesan transaksi ganda.
- Catat tindakan penting beserta aktor & waktunya: pembuatan reservasi (`booking_source` permanen & `created_by` akun nyata tanpa akun sistem palsu), verifikasi/penolakan bukti DP, konfirmasi/penolakan reservasi, penetapan unit, pembatalan (`cancellation_source`: `CUSTOMER` vs `RECEPTIONIST_ADMIN`), perpanjangan batas `no_show`, pelunasan 70%, transaksi `REFUND` tersendiri, `void`, dan check-in/out.
- Jangan menampilkan stack trace atau detail internal kepada pengguna.
- Terapkan backup database dan prosedur pemulihan sebelum produksi.

---

# 16. NON-FUNCTIONAL & OPERATIONAL REQUIREMENTS

## 16.1 Responsivitas
- Layout harus dapat digunakan pada lebar desktop, tablet, dan mobile.
- Tabel kompleks harus memiliki strategi tampilan mobile yang jelas.
- Form reservasi harus nyaman digunakan pada layar kecil.

## 16.2 Aksesibilitas
- Gunakan label pada setiap input.
- Pastikan kontras teks memadai.
- Semua fungsi utama dapat digunakan dengan keyboard.
- Gunakan heading secara hierarkis.
- Jangan mengandalkan warna saja untuk menunjukkan status.

## 16.3 Logging dan Monitoring
- Catat error aplikasi tanpa menyimpan password/token.
- Catat tindakan transaksi penting.
- Tentukan mekanisme monitoring produksi sebelum rilis.

## 16.4 Backup
- Frekuensi backup: `TBD`.
- Retensi backup: `TBD`.
- Lokasi backup: `TBD`.
- Prosedur restore harus diuji sebelum produksi.

---

# 17. TESTING PLAN

## 17.1 Unit Testing

Uji fungsi:
- Validasi tanggal reservasi.
- Perhitungan jumlah malam.
- Perhitungan total harga.
- Validasi kapasitas.
- Transisi status reservasi.
- Perhitungan total pembayaran dan sisa tagihan.
- Pemeriksaan hak akses.

## 17.2 Integration Testing

Uji integrasi:
- Registrasi dengan database.
- Login dan session/token.
- Pembuatan reservasi.
- Pemeriksaan ketersediaan.
- Konfirmasi reservasi.
- Penetapan unit kamar.
- Pencatatan pembayaran.
- Check-in dan check-out.
- Pembuatan laporan.

## 17.3 Authorization Testing

Pastikan:
- Visitor tidak dapat mengakses dashboard.
- Pelanggan tidak dapat membaca reservasi pelanggan lain.
- Pelanggan tidak dapat mengakses endpoint resepsionis/admin.
- Resepsionis tidak dapat mengubah role admin.
- Admin dapat mengakses fungsi administrasi sesuai kebijakan.

## 17.4 Reservation Testing

Kasus wajib:
1. Check-out sebelum check-in harus ditolak.
2. Jumlah tamu melebihi kapasitas harus ditolak.
3. Tipe kamar tanpa unit tersedia tidak boleh dianggap tersedia.
4. Dua permintaan bersamaan tidak boleh menyebabkan unit yang sama terjual ganda (*concurrency-safe*).
5. Unit maintenance/inactive tidak boleh ditetapkan.
6. Reservasi yang ditolak, `expired`, `cancelled`, atau `no_show` tidak boleh diproses check-in.
7. Reservasi `pending` dengan `payment_status = unpaid` yang melewati tenggat 6 jam harus berubah menjadi `expired` dan melepas kuota.
8. Reservasi `pending` dengan `payment_status = awaiting_verification` (bukti DP terkirim sebelum 6 jam) **tidak boleh** otomatis menjadi `expired`.
9. *Race condition* antara scheduled job `expired`/`no_show` dan verifikasi/check-in Receptionist hanya menghasilkan 1 pemenang yang konsisten tanpa data korup.
10. Customer dapat mengajukan pembatalan pada `pending` maupun `confirmed` (meski DP sudah dibayar) sebelum `checked_in`, tercatat sebagai `cancellation_source = CUSTOMER` dan melepas unit.
11. Reservasi `confirmed` yang melewati `arrival_deadline_at` menjadi `no_show`, melepas unit, dan dapat diperpanjang sebelumnya oleh Receptionist dengan alasan & audit.
12. **Single-room (`BR-09`):** Satu reservasi tidak dapat memilih >1 tipe kamar atau menerima >1 `room_unit_id`; pemesanan 2 kamar menghasilkan 2 record independen tanpa jaminan *all-or-nothing*.
13. **Interval `[check_in_date, check_out_date)`:** Check-out pada tanggal yang sama dengan check-in reservasi berikutnya (mis. `[10 Des, 12 Des)` dan `[12 Des, 14 Des)`) pada `room_unit_id` yang sama **harus diizinkan** (tidak dianggap overlap), sedangkan `[10 Des, 13 Des)` dan `[12 Des, 14 Des)` **wajib ditolak** (`409 Conflict`).
14. **Multi-Channel Reservation (`BR-17`):**
    - `ONLINE` hanya bisa dibuat Customer terautentikasi (`user_id = created_by = customer.id`); `WALK_IN` & `WHATSAPP` hanya bisa dibuat Receptionist (`created_by = receptionist.id`, `user_id` boleh `NULL`, `guest_name` & `guest_phone` wajib tersimpan).
    - Upaya mengubah `booking_source` setelah reservasi dibuat wajib ditolak.
    - Validasi anti-*double booking* bekerja lintas semua sumber (`ONLINE` vs `WALK_IN` vs `WHATSAPP`).
15. **Aturan `WALK_IN` Saat Kedatangan (`CONFIRMED` — `C-NEW-10`):** Uji bahwa tamu `WALK_IN` yang langsung menginap saat kedatangan dapat menyelesaikan pembayaran DP 30% dan pelunasan 70% sekaligus, tetapi **tetap tercatat sebagai 2 baris transaksi terpisah** (`DP` 30% dan `FINAL_SETTLEMENT` 70%) di tabel `payments`.

## 17.5 Payment Testing

- Nominal kosong/negatif ditolak; nominal DP harus tepat 30% (`dp_amount_snapshot`) dan pelunasan tepat sisa 70% (`remaining_amount_snapshot`).
- Perubahan `room_types.price_per_night` oleh Admin **tidak** mengubah `price_per_night_snapshot`, `total_price`, `dp_amount_snapshot`, maupun `remaining_amount_snapshot` pada reservasi yang sudah dibuat (`CONFIRMED`).
- Unggahan bukti pembayaran DP oleh Customer hanya membuat `pending_verification` / `awaiting_verification` dan **tidak** langsung mengubah reservasi menjadi `confirmed` atau `dp_paid`.
- Penolakan bukti tidak valid oleh Receptionist menyimpan record lama sebagai `rejected` + alasan dan mengembalikan `payment_status -> unpaid`.
- **Aturan & Alur Refund 2-Tahap (`CONFIRMED`):**
  - Customer batal **≥ 24 jam sebelum check-in** → memenuhi syarat **refund 100%** dari pembayaran diterima; Receptionist dapat mengajukan `REFUND` (`pending_approval`) dan hanya **Admin** yang dapat menyetujui (`verified`) atau menolak (`rejected`).
  - Customer batal **< 24 jam sebelum check-in** → **tidak ada refund (0%)**; pengajuan `REFUND` wajib ditolak.
  - Pembatalan oleh **properti** (`RECEPTIONIST_ADMIN`) → memenuhi syarat **refund 100%** dari pembayaran diterima melalui alur Receptionist → Admin.
  - Pengajuan/persetujuan `REFUND` pada reservasi **`no_show` wajib ditolak** (DP 30% hangus `CONFIRMED`).
  - Seluruh aksi pembatalan, pengajuan, persetujuan, & penolakan refund **wajib menghasilkan entri di `audit_logs`**.
- Pengiriman ulang request dengan `idempotency_key` sama tidak membuat transaksi ganda.
- Pelanggan tidak dapat mengubah catatan pembayaran yang sudah diverifikasi; riwayat pembayaran tidak pernah dihapus permanen.

## 17.6 UI Testing

Uji:
- Desktop.
- Tablet.
- Mobile.
- Loading state.
- Empty state.
- Error state.
- Form validation.
- Navigasi sesuai role.
- Modal konfirmasi tindakan penting.

## 17.7 Regression Testing

Setiap perubahan sistem tidak boleh merusak:
- Landing page.
- Navigasi publik.
- Animasi Hero yang sudah disetujui.
- Tampilan responsif.
- Fitur yang sudah lulus pengujian.

## 17.8 Definition of Done

Fitur dinyatakan selesai jika:
- Implementasi sesuai spesifikasi.
- Validasi frontend dan backend tersedia sesuai kebutuhan.
- Hak akses telah diuji.
- Tidak ada error kritis.
- UI memiliki loading, success, empty, dan error state yang relevan.
- Pengujian yang relevan lulus.
- Dokumentasi diperbarui.
- Tidak merusak fitur yang sudah ada.

---

# 18. IMPLEMENTATION PLAN

Pengerjaan harus bertahap. AI Agent tidak boleh mengerjakan semua modul sekaligus tanpa checkpoint.

## Phase 0 — Audit dan Persiapan

- Baca seluruh repository.
- Baca `AGENTS.md`, `DESIGN.md`, dan dokumen ini.
- Identifikasi stack dan struktur yang benar-benar ada.
- Jalankan lint/build yang tersedia.
- Catat kondisi awal dan masalah yang ditemukan.
- Jangan mengubah kode pada tahap audit kecuali diminta.

**Output:** laporan audit repository dan daftar keputusan teknis yang masih TBD.

## Phase 1 — Finalisasi Requirement *(Selesai — Sinkronisasi v1.6 / Business Rules v1.7)*

- **Sudah `CONFIRMED` (siap masuk Phase 2):**
  - Stack teknologi (Next.js 16 JavaScript, Route Handlers, PostgreSQL, Prisma, Prisma Postgres, Vercel Hobby awal personal/nonkomersial, database-backed session + HTTP-only cookie + `bcrypt`, **Cloudflare R2** untuk object storage [konfigurasi kredensial & integrasi upload belum dilakukan], pemisahan env Development & Production).
  - **Model Single-Room (`BR-09`) & Multi-Channel Reservation (`BR-17`):** 1 reservasi = 1 tipe kamar = maksimal 1 unit (`room_unit_id`), 3 sumber permanen (`ONLINE`, `WALK_IN`, `WHATSAPP`) pada satu tabel `reservations`, `user_id` nullable (`WALK_IN`/`WHATSAPP`), identitas tamu wajib, `created_by` FK `users.id`, interval `[check_in_date, check_out_date)`, `WALK_IN` 2 transaksi terpisah saat kedatangan, `WHATSAPP` DP 6 jam.
  - **Alur Pembayaran, Harga, Pembatalan, Refund, & Audit:** DP 30%, tenggat 6 jam, verifikasi manual Receptionist, pelunasan 70% saat check-in, rumus & immutability snapshot harga + **harga *nett* tanpa pajak/biaya tambahan MVP**, Customer batal ≥ 24 jam = refund 100%, < 24 jam = 0%, pembatalan properti = refund 100%, `no_show` = DP 30% hangus, transaksi `REFUND` tersendiri (**Receptionist mengajukan → Admin menyetujui/menolak**), tercatat di **`audit_logs`**.
  - **Keputusan Skema MVP:** Status reservasi **`expired`**, status fisik kamar **`cleaning`**, tabel **`notifications`**, tabel **`property_settings`**, penundaan **verifikasi email**.
  - Keputusan desain dashboard D2, D3, D7, D8, D9.
- **Tetap `PROPOSED` / `TBD` (non-blocking untuk fondasi skema Phase 2):** rekomendasi nilai `property_settings` (`14.00`/`12.00`/`Asia/Jakarta`/`23.00`, SLA pemeriksaan bukti 2 jam, *grace window* 2 jam — tetap **`PROPOSED`**, bukan keputusan operasional final), **SLA pemrosesan refund** (`TBD`), kebijakan kedatangan terlambat (`TBD`), sisa sel `Sesuai kebijakan` matriks RBAC `BR-16` (`TBD`), reset password via Admin (`PROPOSED`/`TBD`), ekspor CSV (`PROPOSED`/`TBD`), harga resmi kamar & data properti (`TBD`), serta hosting bisnis produksi (`TBD`).

**Output:** dokumen spesifikasi berstatus disetujui penuh sebelum migrasi database.

## Phase 2 — Arsitektur dan Database

- Siapkan konfigurasi **Prisma + PostgreSQL (Prisma Postgres)** dengan pemisahan environment **Development** dan **Production** (`CONFIRMED`).
- Finalisasi ERD (termasuk tabel `sessions` untuk database-backed session serta entitas/kolom dari keputusan `TBD` yang telah disetujui).
- Buat Prisma schema & migration.
- Buat model/repository layer di `lib/` dan relasi.
- Buat seeder data dummy terlabel `DUMMY`.
- Uji constraint, relasi, dan transaksi anti-*double booking*.

**Output:** database siap diuji.

## Phase 3 — Autentikasi dan Otorisasi

- Registrasi pelanggan (`bcrypt` password hash) melalui Next.js Route Handlers.
- Login/logout berbasis **database-backed session** + **HTTP-only cookie** (`CONFIRMED`).
- Verifikasi email **ditunda untuk MVP (`CONFIRMED`)**; reset password via Admin hanya jika disepakati (`PROPOSED`/`TBD`).
- Role dan middleware/helper proteksi route & API.
- Pengujian akses antar-role (termasuk anti-IDOR).

**Output:** autentikasi dan hak akses berfungsi.

## Phase 4 — Data Master

- CRUD tipe kamar.
- CRUD unit kamar.
- CRUD fasilitas.
- Pengelolaan pengguna.
- Upload dan pengelolaan gambar jika sudah ditetapkan.

**Output:** data master dapat dikelola.

## Phase 5 — Dashboard

- Dashboard pelanggan.
- Dashboard resepsionis.
- Dashboard admin.
- Navigasi sesuai role.
- Komponen UI bersama.

**Output:** seluruh role memiliki dashboard sesuai kewenangan.

## Phase 6 — Reservasi

- Pencarian ketersediaan.
- Perhitungan harga.
- Pembuatan reservasi.
- Kode reservasi.
- Konfirmasi/penolakan.
- Penetapan unit kamar.
- Riwayat status.
- Pencegahan double booking.

**Output:** alur reservasi end-to-end berfungsi.

## Phase 7 — Pembayaran dan Operasional

- Pencatatan pembayaran.
- Status pembayaran.
- Check-in.
- Check-out.
- Riwayat transaksi.

**Output:** proses operasional reservasi dapat dijalankan.

## Phase 8 — Laporan dan Notifikasi

- Laporan reservasi.
- Laporan pembayaran.
- Filter periode.
- Notifikasi in-app atau kanal yang disetujui.

**Output:** admin dapat memantau operasional dan pelanggan menerima informasi status.

## Phase 9 — Testing dan Deployment

- Unit/integration testing.
- Authorization testing.
- Reservation/payment testing.
- Regression testing landing page.
- Build production.
- Konfigurasi environment.
- Deployment.
- Backup dan monitoring.

**Output:** sistem siap digunakan sesuai lingkungan rilis.

## Aturan Checkpoint

Pada akhir setiap phase, AI Agent wajib:
1. Menyebutkan file yang dibuat/diubah.
2. Menjelaskan implementasi yang selesai.
3. Menjalankan pengujian yang relevan.
4. Menyampaikan hasil pengujian secara faktual.
5. Menyebutkan masalah dan keputusan yang masih dibutuhkan.
6. Berhenti dan menunggu persetujuan sebelum masuk phase berikutnya.

---

# 19. ACCEPTANCE CRITERIA

## 19.1 Website Publik
- Landing page lama tetap berfungsi.
- Informasi publik dapat dibuka tanpa login.
- Navigasi publik berfungsi.
- Tampilan responsif.

## 19.2 Pelanggan
- Dapat registrasi (`bcrypt`) dan login (database-backed session via HTTP-only cookie).
- Dapat melihat dan memperbarui profil yang diizinkan.
- Dapat mencari ketersediaan berdasarkan tipe kamar dan tanggal.
- Dapat mengirim permintaan reservasi valid (tanpa memilih nomor kamar) tersimpan berstatus awal `pending` dengan snapshot DP 30%, sisa 70%, dan tenggat DP 6 jam (`CONFIRMED`).
- Dapat mengunggah bukti pembayaran DP 30% non-tunai (berstatus `awaiting_verification`, tidak otomatis terverifikasi) dan mengunggah ulang jika ditolak.
- Dapat mengajukan pembatalan sebelum menginap pada `pending` maupun `confirmed` (`CONFIRMED`: ≥ 24 jam sebelum check-in = refund 100%, < 24 jam = 0%; SLA pemrosesan refund `TBD`).
- Mendapat kode reservasi, notifikasi *in-app* hasil konfirmasi/penolakan (`notifications` `CONFIRMED`), dan dapat melihat riwayat reservasi sendiri tanpa bisa melihat data pelanggan lain.

## 19.3 Resepsionis
- Dapat melihat daftar reservasi, antrean verifikasi DP (`awaiting_verification`), dan memeriksa ketersediaan kamar.
- Dapat memverifikasi atau menolak bukti pembayaran DP 30% secara manual (`CONFIRMED`) dan menetapkan unit kamar tanpa bentrok secara *concurrency-safe* (`confirmed`).
- Dapat mencatat pelunasan sisa 70% saat check-in (`CONFIRMED`), memproses check-in & check-out, melakukan pembatalan administratif, serta memperpanjang batas kedatangan `no_show` dengan alasan & audit.
- Setiap tindakan penting tercatat bersama petugas dan waktunya.

## 19.4 Admin
- Dapat mengelola akun sesuai kebijakan.
- Dapat mengelola tipe kamar, unit kamar, dan fasilitas.
- Dapat memantau reservasi dan pembayaran, serta **menyetujui/menolak permohonan transaksi `REFUND`** yang diajukan Receptionist (khusus `cancelled` yang memenuhi syarat refund; ditolak pada `no_show` & batal Customer `< 24 jam`; tercatat di `audit_logs` — **`CONFIRMED`**).
- Dapat melihat laporan berdasarkan periode.

## 19.5 Sistem
- Validasi bisnis berjalan di backend (Next.js Route Handlers).
- Autentikasi database-backed session (HTTP-only cookie) dan role/ownership terlindungi.
- *Double booking* dicegah secara *concurrency-safe* di PostgreSQL via Prisma.
- Kedaluwarsa DP 6 jam (`expired`, *skip* saat `awaiting_verification`) dan `no_show` (unit dilepas, DP 30% hangus `CONFIRMED`) berjalan aman terhadap *race condition* dan idempotent.
- Konfigurasi Development dan Production terpisah.
- Data transaksi memiliki jejak audit.
- Pengujian kritis lulus dan landing page tidak mengalami regresi.

---

# 20. OPEN QUESTIONS DAN KEPUTUSAN TBD

Daftar berikut disinkronkan 100% dengan `docs/BUSINESS_RULES_DECISION_REGISTER.md` (v1.7):

| No. | Pertanyaan | Keputusan / Rekomendasi | Status |
|---|---|---|---|
| 1 | Pelanggan memilih tipe kamar atau nomor kamar? | Customer memilih **tipe kamar** (bukan nomor kamar langsung); unit ditetapkan **Receptionist** saat disetujui (`BR-01`) | `CONFIRMED` |
| 2 | Siapa yang mengonfirmasi reservasi & verifikasi DP? | Konfirmasi reservasi & **verifikasi pembayaran DP 30% dilakukan secara manual oleh Receptionist** tanpa otomatis (`BR-02`, `BR-05`, `BR-10`) | `CONFIRMED` |
| 3 | Skema pembayaran DP, pelunasan, & cicilan? | **DP 30% dari total harga** (`CONFIRMED`) + **sisa 70% dibayar saat check-in** (`CONFIRMED`); tanpa cicilan tambahan di MVP & metode per tahap (`PROPOSED`, `BR-05`/`BR-10`); payment gateway `OUT OF SCOPE` | Parsial `CONFIRMED` / `PROPOSED` |
| 4 | Tenggat pembayaran DP, *verification hold*, SLA pemeriksaan bukti, & *grace window*? | **Tenggat DP 6 jam sejak reservasi dibuat** untuk `ONLINE` & `WHATSAPP` (`CONFIRMED`); penahanan sementara saat `awaiting_verification`, **SLA pemeriksaan bukti 2 jam**, & ***grace window* 2 jam setelah penolakan** tetap **`PROPOSED`** (bukan keputusan operasional final) | Parsial `CONFIRMED` / `PROPOSED` |
| 5 | Kebijakan pembatalan oleh Customer & properti? | **Customer batal ≥ 24 jam sebelum check-in = refund 100%**; **Customer batal < 24 jam = tidak ada refund (0%)**; **pembatalan oleh properti = refund 100%** (`BR-13`) | **`CONFIRMED`** |
| 6 | Alur transaksi, kewenangan, audit, & SLA refund? | Transaksi **`REFUND` tersendiri**, **Receptionist mengajukan → Admin menyetujui/menolak**, seluruh proses dicatat di **`audit_logs`** (`CONFIRMED`); **SLA pemrosesan/transfer dana refund** tetap `TBD` | **`CONFIRMED`** *(SLA proses refund `TBD`)* |
| 7 | Kebijakan `no_show` & status DP 30%? | **`no_show` berbeda dari `cancelled`: DP 30% hangus dan tidak dikembalikan** (`CONFIRMED`); rekomendasi ***no-show cutoff* pukul `23.00`** & perpanjangan ber-audit tetap **`PROPOSED`** (bukan keputusan operasional final); kebijakan kedatangan terlambat tetap `TBD` | Parsial `CONFIRMED` / `PROPOSED` / `TBD` |
| 8 | Apakah perlu verifikasi email & bagaimana reset password? | **Verifikasi email ditunda untuk MVP (`CONFIRMED`)**; reset password melalui Admin (`BR-18`) tetap `PROPOSED`/`TBD` | Parsial `CONFIRMED` / `TBD` |
| 9 | Apakah satu reservasi dapat memesan multi-kamar? | **Tidak — Single-Room Reservation (`BR-09`):** 1 reservasi = 1 tipe kamar = maksimal 1 unit kamar (`room_unit_id`); tanpa `reservation_items`; pemesanan beberapa kamar = reservasi terpisah independen; group booking atomik `OUT OF SCOPE` MVP | **`CONFIRMED`** |
| 10 | Tabel pengaturan & jam check-in/check-out/zona waktu? | Tabel **`property_settings` (`CONFIRMED`)** untuk konfigurasi properti & jam operasional (bukan hardcoded); rekomendasi **check-in `14.00`, check-out `12.00`, zona waktu `Asia/Jakarta`** tetap **`PROPOSED`** (bukan keputusan operasional final) | Parsial `CONFIRMED` / `PROPOSED` |
| 11 | Formula harga, snapshot, & pajak/biaya tambahan? | **Rumus `harga_per_malam × jumlah_malam`, snapshot saat reservasi dibuat, harga reservasi lama tidak berubah, & harga *nett* tanpa pajak/biaya tambahan untuk MVP (`CONFIRMED`)**; harga resmi kamar pengganti `DUMMY` tetap `TBD` | Parsial `CONFIRMED` / `TBD` |
| 12 | Tabel notifikasi MVP? | Siapkan tabel **`notifications` (`CONFIRMED`)** untuk notifikasi *in-app* MVP (`BR-20`) | **`CONFIRMED`** |
| 13 | Backend, Database, ORM, & Autentikasi? | **Next.js 16 Route Handlers (JS)**, **PostgreSQL**, **Prisma ORM**, **Prisma Postgres**, **database-backed session + HTTP-only cookie + `bcrypt`** | `CONFIRMED` |
| 14 | Hosting, domain, & biaya operasional? | Hosting aplikasi awal: **Vercel Hobby** *(personal & nonkomersial, `CONFIRMED`)* + pisah env Dev/Prod; **hosting bisnis produksi, domain, & biaya operasional** belum ditentukan | `TBD` *(Produksi)* |
| 15 | Apakah laporan perlu ekspor dan formatnya? | Usulan MVP: ekspor **CSV** + cetak browser (`BR-20`) | `PROPOSED` / `TBD` |
| 16 | Skala properti & kewenangan ubah harga kamar? | Satu properti tunggal & ubah harga khusus Admin (`BR-08`); **harga resmi kamar & data properti asli** masih `TBD`/`DUMMY` | `PROPOSED` / `TBD` |
| 17 | Penyedia File Storage (Object Storage)? | **Cloudflare R2 (`CONFIRMED` v1.6)** sebagai pilihan object storage untuk implementasi upload bukti pembayaran berikutnya *(catatan: konfigurasi kredensial & integrasi upload belum dilakukan)* | **`CONFIRMED`** *(integrasi belum)* |
| 18 | Siklus status fisik unit kamar (`cleaning`)? | Gunakan 5 status: `available`, `occupied`, **`cleaning`**, `maintenance`, `inactive` (`BR-15`) | **`CONFIRMED`** |
| 19 | Multi-Channel Reservation (`ONLINE`, `WALK_IN`, `WHATSAPP`) (`BR-17`)? | Satu tabel `reservations`, 3 nilai permanen `booking_source` (`ONLINE`/`WALK_IN`/`WHATSAPP`), `user_id` nullable (`WALK_IN`/`WHATSAPP`), `guest_name`/`guest_phone` wajib + `guest_email` opsional, `created_by` FK `users.id`, **`WALK_IN` dapat menyelesaikan DP 30% & pelunasan 70% sekaligus saat kedatangan sebagai 2 transaksi terpisah**, **`WHATSAPP` DP 30% tenggat 6 jam** | **`CONFIRMED`** |
| 20 | Hak akses terperinci setiap role (`BR-16`, sel `Sesuai kebijakan` di §3.2)? | Pembagian refund Receptionist → Admin sudah `CONFIRMED`; sisa sel `Sesuai kebijakan` (backup operasional Admin, Data Tamu, profil staf) masih `TBD` | `TBD` |
| 21 | Status reservasi `expired`? | Gunakan status reservasi **`expired`** sebagai status terminal ke-8 (`BR-06`) | **`CONFIRMED`** |

Keputusan yang masih berstatus `PROPOSED` atau `TBD` wajib dikonfirmasi oleh pemilik produk sebelum menjadi aturan final.

---

# 21. INSTRUKSI UNTUK AI AGENT

## 21.1 Wajib Dibaca

Sebelum melakukan pekerjaan apa pun pada InapKu, baca:

1. `AGENTS.md`
2. `DESIGN.md`
3. `docs/INAPKU_SYSTEM_SPECIFICATION.md`
4. File terkait yang sudah ada di repository.

Jika isi dokumen berbeda dengan kondisi kode aktual, jangan langsung menimpa salah satunya. Laporkan perbedaan dan minta arahan jika berdampak pada keputusan produk/arsitektur.

## 21.2 Prinsip Kerja

- Jangan mengarang requirement.
- Jangan mengubah keputusan `CONFIRMED`.
- Jangan menganggap `PROPOSED` atau `TBD` sebagai keputusan final.
- Jangan membuat fitur di luar ruang lingkup.
- Jangan menghapus fitur landing page yang sudah selesai.
- Jangan mengganti dependency atau framework tanpa alasan dan persetujuan.
- Jangan melakukan refactor besar yang tidak terkait dengan tugas.
- Jangan mengubah skema database tanpa memperbarui bagian Database Design.
- Jangan mengubah API tanpa memperbarui API Specification.
- Jangan membuat tombol palsu atau interaksi dekoratif yang seolah berfungsi.
- Jangan mengklaim pengujian berhasil jika belum benar-benar dijalankan.
- Jangan memasukkan secret, credential, atau `.env` ke repository.

## 21.3 Cara Mengerjakan Task

Untuk setiap task:
1. Baca requirement yang berkaitan.
2. Audit file yang relevan.
3. Jelaskan rencana perubahan secara singkat.
4. Implementasikan hanya ruang lingkup task.
5. Jalankan lint, test, atau build yang relevan.
6. Periksa dampak terhadap fitur lain.
7. Laporkan file yang berubah dan hasil pengujian.
8. Tunggu persetujuan untuk checkpoint berikutnya.

## 21.4 Aturan Perubahan Requirement

Jika ada perubahan kebutuhan:
- Perbarui dokumen ini terlebih dahulu atau bersamaan dengan implementasi yang disetujui.
- Cantumkan bagian yang berubah.
- Jelaskan dampak pada database, API, UI, dan testing.
- Jangan membiarkan dokumentasi dan implementasi berbeda tanpa catatan.

## 21.5 Prioritas Keputusan

Urutan prioritas:
1. Keputusan terbaru yang secara eksplisit disetujui pemilik produk.
2. Requirement berstatus `CONFIRMED` dalam dokumen.
3. Requirement yang sudah disetujui dalam issue/task proyek.
4. Rekomendasi `PROPOSED`.
5. Asumsi AI Agent tidak boleh menjadi dasar implementasi fitur kritis.

---

# PENUTUP

Dokumen ini merupakan spesifikasi awal terpadu untuk pengembangan InapKu. Dokumen belum berarti semua kebijakan bisnis dan keputusan teknis telah final.

Sebelum implementasi backend dan database dimulai, selesaikan keputusan pada bagian 20, audit repository aktual, dan perbarui `AGENTS.md` agar tidak lagi membatasi proyek hanya pada landing page.

**Prinsip utama pengembangan:** implementasikan sistem berdasarkan requirement yang disetujui, pertahankan landing page yang telah selesai, kerjakan secara bertahap, dan validasi setiap phase sebelum melanjutkan.

---

# CATATAN SINKRONISASI PHASE 2B, PHASE 3, & PHASE 3F (2026-12-17)

Bagian ini mencatat penyesuaian autentikasi dan rute aktual yang telah disetujui dan diimplementasikan pada Phase 2B, Phase 3 (Dashboard System), dan Phase 3F (Customer Self-Registration) tanpa mengubah aturan bisnis lainnya:

1. **Pendaftaran Publik Khusus Customer (Phase 3F `CONFIRMED`):**
   - Pelanggan (`CUSTOMER`) diperbolehkan mendaftar secara mandiri melalui `/register` (`POST /api/auth/register`) menggunakan email penyedia umum (Gmail, Outlook, Yahoo, dsb.) tanpa verifikasi email pada tahap ini.
   - **Role `CUSTOMER` ditetapkan secara eksplisit di server** dan tidak pernah diambil dari input pengguna (request body/query dengan `role` ditolak).
   - Registrasi tidak membuat session secara otomatis; pengguna diarahkan ke `/login` untuk masuk.
   - **Staff (`RECEPTIONIST` dan `ADMIN`) tidak diperbolehkan mendaftar melalui halaman publik**; akun staf tetap dibuat secara internal oleh Admin melalui `/admin/users` atau CLI internal `scripts/create-user.mjs`.
2. **Satu Halaman Login Tunggal (`/login`):** Satu form login melayani `CUSTOMER`, `RECEPTIONIST`, dan `ADMIN` serta memuat tautan pendaftaran pelanggan menuju `/register`. Role dibaca langsung dari tabel `users` di database (bukan domain email atau pilihan frontend) dan pengguna diarahkan otomatis ke `/customer`, `/receptionist`, atau `/admin`.
3. **Alur Lupa & Ubah Password (`PasswordResetToken` — Migration #2):** Tersedia tabel `password_reset_tokens` (token sekali pakai, di-hash SHA-256, kedaluwarsa 60 menit) untuk `/forgot-password`, `/reset-password`, dan `/change-password`.
4. **Tombol Login Landing Page (Phase 3A `CONFIRMED`):** Satu tautan `Login` (`/login`) ditambahkan pada Navbar landing page tanpa mengubah desain, struktur, atau animasi landing page.
5. **Batas Scope Phase 3:** Halaman eksplorasi kamar Customer menampilkan data nyata dari `room_types`, `room_images`, dan `facilities` beserta simulasi estimasi DP 30% dan sisa 70%, namun transaksi pembuatan reservasi dan unggah bukti pembayaran penuh dikerjakan pada Phase 4.
