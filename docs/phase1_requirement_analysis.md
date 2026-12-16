# Laporan Phase 1 — Finalisasi Requirement InapKu

> [!WARNING]
> **DOKUMEN HISTORIS (`SUPERSEDED`):** Dokumen ini adalah *snapshot* analisis awal Phase 1 (berbasis `INAPKU_SYSTEM_SPECIFICATION.md` v1.1). Beberapa rekomendasi lama di bawah ini (seperti DP fleksibel/cicilan, tenggat pembayaran 24 jam, pembatalan Customer hanya saat `pending`, serta penamaan `room_id` / `CUSTOMER_ONLINE`) **sudah tidak berlaku** dan telah digantikan oleh keputusan terbaru pada:
> - [BUSINESS_RULES_DECISION_REGISTER.md](file:///d:/Projects/inapku/docs/BUSINESS_RULES_DECISION_REGISTER.md) (**v1.6** — sumber kebenaran aturan bisnis)
> - [INAPKU_SYSTEM_SPECIFICATION.md](file:///d:/Projects/inapku/docs/INAPKU_SYSTEM_SPECIFICATION.md) (**v1.5**)
> - [DASHBOARD_DESIGN_SPECIFICATION.md](file:///d:/Projects/inapku/docs/DASHBOARD_DESIGN_SPECIFICATION.md) (**v1.5**)
>
> Isi historis di bawah ini dipertahankan utuh sebagai arsip audit.

> [!IMPORTANT]
> Dokumen ini adalah hasil analisis **Phase 1 — Finalisasi Requirement** berdasarkan [AGENTS.md](file:///d:/Projects/inapku/AGENTS.md), [DESIGN.md](file:///d:/Projects/inapku/DESIGN.md), dan [INAPKU_SYSTEM_SPECIFICATION.md](file:///d:/Projects/inapku/docs/INAPKU_SYSTEM_SPECIFICATION.md) (v1.1).
> Status pada dokumen ini telah **disinkronkan dengan keputusan Phase 1 yang disetujui pengguna** (stack teknologi inti, autentikasi database-backed session + HTTP-only cookie + `bcrypt`, serta alur reservasi & konfirmasi manual oleh Resepsionis). Keputusan lain yang belum disetujui tetap dipertahankan pada status `PROPOSED` atau `TBD`.

---

## 1. Ringkasan Kondisi Project

| Aspek | Kondisi Aktual (Terverifikasi Phase 0) | Status |
|---|---|---|
| **Area 1 — Landing Page Publik** | Selesai penuh (Tahap 1–5 + revisi desain, Hero scroll-video `0–5` dtk Opsi C, 7 section sesuai `DESIGN.md`, sistem animasi global, `prefers-reduced-motion`, 19 foto ilustratif sementara). | `CONFIRMED` (Dilindungi, tidak dibangun ulang) |
| **Stack Frontend** | Next.js `16.5.1` (App Router, **JavaScript**, Turbopack), React `19.3.1`, Tailwind CSS `4.3.3`, GSAP `3.15.1`, `@gsap/react` `2.1.2`, font self-host `DM Serif Display` (Hero) & `Manrope` (lainnya & dashboard). | `CONFIRMED` |
| **Baseline Kualitas** | `npm run lint` (`0` error), `npm run build` lulus (`3.7s`), `0` console error, responsif `360px`/`768px`/`1440px`. | Terverifikasi |
| **Area 2 — Sistem Reservasi** | Keputusan teknologi inti (Next.js 16 JS, Route Handlers, PostgreSQL, Prisma, Prisma Postgres, Vercel Hobby awal personal/nonkomersial, database-backed session + HTTP-only cookie + `bcrypt`, object storage [penyedia TBD]) serta alur reservasi & konfirmasi manual Resepsionis sudah `CONFIRMED`. Kebijakan bisnis lain masih `PROPOSED`/`TBD`. Belum ada implementasi backend/DB. | Sinkronisasi Parsial Phase 1 |
| **Keputusan Aktif Tersimpan (`AGENTS.md` §3)** | Jam check-in/out (`14.00`/`12.00`) = `TBD`; harga 3 tipe kamar (`Rp250k`/`Rp400k`/`Rp600k`) = `DUMMY`/seeder; font dashboard = `Manrope`; Navbar landing page belum diubah untuk Login/Daftar. | Dipertahankan |

---

## 2. & 3. Daftar Keputusan `PROPOSED` & `TBD` Beserta Analisis & Rekomendasi (15 Kelompok)

Seluruh 20 pertanyaan pada **Bagian 20** [INAPKU_SYSTEM_SPECIFICATION.md](file:///d:/Projects/inapku/docs/INAPKU_SYSTEM_SPECIFICATION.md#L1773-L1800) serta keputusan implisit di Bagian 3–16 dipetakan utuh ke dalam 15 kelompok berikut:

### Kelompok 1 — Aturan Bisnis Reservasi (Spec §20 No. 13, 19, 20 & §5.3, §5.7)
- **Mencakup:** Jumlah properti (No. 19), kewenangan ubah harga (No. 20), pajak/biaya tambahan (No. 13), snapshot harga & aturan *no-show*.
- **Kondisi saat ini:** Satu properti (`PROPOSED`), harga hanya diubah Admin (`PROPOSED`), pajak/biaya tambahan (`TBD`), harga landing page berstatus `DUMMY`.
- **Pilihan yang tersedia:**
  - *Properti:* (A) Tunggal / 1 properti; (B) Multi-properti.
  - *Ubah harga:* (A) Khusus Admin; (B) Admin & Resepsionis.
  - *Pajak/biaya tambahan:* (A) Harga nett/all-in tanpa pajak terpisah untuk tahap awal; (B) Tambahan pajak/biaya layanan persenan (mis. PB1 10%).
- **Rekomendasi terbaik:** **Satu properti** (selaras `OUT OF SCOPE` §2.2), **harga hanya diubah Admin** dengan *price snapshot* di reservasi, dan **harga nett tanpa pajak/biaya tambahan terpisah** pada tahap awal (namun tetap menyiapkan struktur formula di service layer).
- **Alasan pemilihan:** Menjaga kompleksitas tetap fokus pada inti sistem reservasi tugas kuliah/MVP, menghindari manipulasi harga oleh staf operasional, dan membuat perhitungan total transparan (`jumlah_malam × price_per_night_snapshot`).
- **Kelebihan & kekurangan:**
  - *Kelebihan:* Skema DB sederhana, perhitungan harga cepat & minim selisih pembulatan, kontrol keuangan ketat.
  - *Kekurangan:* Jika kelak butuh PB1/service charge atau cabang baru, perlu migrasi kolom pajak/properti tambahan.
- **Dampak terhadap sistem:** Menentukan apakah tabel `properties` dan kolom `tax_amount` / `service_fee` / `discount_amount` perlu dibuat pada tabel `reservations` di Phase 2.
- **Status saat ini:** No. 19 `PROPOSED` | No. 20 `PROPOSED` | No. 13 `TBD`.

---

### Kelompok 2 — Pemilihan Tipe Kamar & Penetapan Unit Kamar (Spec §20 No. 1 & §5.3, §9.4)
- **Mencakup:** Apakah pelanggan memilih tipe kamar atau nomor kamar (No. 1), serta kapan unit ditetapkan (saat dibuat, saat konfirmasi, atau saat check-in).
- **Kondisi saat ini:** Pelanggan memilih tipe kamar, unit ditetapkan Resepsionis (`PROPOSED`); waktu penetapan unit saat konfirmasi vs check-in masih terbuka di §9.4.
- **Pilihan yang tersedia:**
  - (A) Pelanggan pilih **tipe kamar**, Resepsionis menetapkan **nomor unit** saat konfirmasi reservasi (`confirmed`).
  - (B) Pelanggan pilih **tipe kamar**, Resepsionis menetapkan unit saat **check-in**.
  - (C) Pelanggan langsung memilih **nomor kamar** (seperti pilih kursi bioskop).
- **Rekomendasi terbaik:** **Opsi A** — Pelanggan memilih **tipe kamar**, dan Resepsionis menetapkan **nomor unit** saat mengonfirmasi reservasi (dengan opsi ubah unit sebelum check-in jika unit mendadak maintenance).
- **Alasan pemilihan:** Sesuai standar operasional perhotelan nyata, mencegah fragmentasi jadwal (*tetris gap*), serta selaras langsung dengan Activity Diagram (§8) dan ERD (`reservations.room_id` nullable saat `pending`, terisi saat `confirmed`).
- **Kelebihan & kekurangan:**
  - *Kelebihan:* Operasional fleksibel, mencegah konflik kamar rusak, UX pelanggan lebih sederhana.
  - *Kekurangan:* Ketersediaan harus dihitung pada level kuota tipe kamar (`total unit aktif - reservasi aktif [pending+confirmed+checked_in]`) agar tidak terjadi *overbooking* sebelum unit ditetapkan.
- **Dampak terhadap sistem:** Menentukan logika query ketersediaan (`availability`), aturan nullable `reservations.room_id`, dan alur form konfirmasi Resepsionis.
- **Status saat ini:** No. 1 **`CONFIRMED`** (Customer pilih tipe kamar, bukan nomor kamar; unit ditetapkan Receptionist saat disetujui) | Waktu penetapan unit **`CONFIRMED`** (saat persetujuan manual oleh Receptionist).

---

### Kelompok 3 — Konfirmasi & Pembatalan Reservasi (Spec §20 No. 2, 6 & §5.4)
- **Mencakup:** Siapa yang mengonfirmasi (No. 2), apakah pelanggan boleh membatalkan (No. 6), dan matriks transisi status reservasi (§5.4).
- **Kondisi saat ini:** Resepsionis mengonfirmasi (`PROPOSED`); pembatalan pelanggan (`TBD`); 7 status usulan (`pending`, `confirmed`, `rejected`, `cancelled`, `checked_in`, `checked_out`, `no_show`) berstatus `PROPOSED`.
- **Pilihan yang tersedia:**
  - *Konfirmasi:* (A) Resepsionis (Admin dapat mengawasi/backup sesuai kebijakan); (B) Otomatis oleh sistem.
  - *Pembatalan pelanggan:* (A) Pelanggan boleh batal mandiri **hanya saat `pending`** (atau sebelum H-1 jika belum dibayar), sedangkan pembatalan sesudah `confirmed`/terbayar diproses Resepsionis; (B) Pelanggan tidak boleh batal mandiri (harus hubungi Resepsionis); (C) Bebas batal kapan saja sebelum check-in.
- **Rekomendasi terbaik:** **Konfirmasi oleh Resepsionis** (dengan Admin memiliki izin backup), dan **pelanggan boleh membatalkan mandiri hanya saat berstatus `pending`** (belum ada pembayaran tervalidasi); untuk pembatalan setelah `confirmed` dilakukan oleh Resepsionis agar penanganan dana/kamar terkontrol. Pertahankan 7 status dengan state machine ketat di backend:
  - `pending` → `confirmed` | `rejected` | `cancelled`
  - `confirmed` → `checked_in` | `cancelled` | `no_show`
  - `checked_in` → `checked_out`
- **Alasan pemilihan:** Menjaga konsistensi stok kamar, mencegah pelanggan membatalkan sepihak transaksi yang sudah terbayar tanpa proses refund yang jelas, dan memastikan setiap transisi terekam di `reservation_status_histories`.
- **Kelebihan & kekurangan:**
  - *Kelebihan:* Alur audit bersih, mengurangi beban Resepsionis untuk pesanan yang belum diproses, mencegah penyalahgunaan pembatalan.
  - *Kekurangan:* Memerlukan validasi state machine ketat di backend dan pencatatan alasan pembatalan/penolakan.
- **Dampak terhadap sistem:** Menentukan endpoint `POST /api/customer/reservations/{id}/cancel`, tombol aksi di Dashboard Customer & Receptionist, dan validasi enum status.
- **Status saat ini:** No. 2 **`CONFIRMED`** (konfirmasi manual oleh Receptionist: setujui/tolak, tanpa otomatis; status awal `pending`) | No. 6 `TBD` | Detail status lengkap & matriks transisi final `PROPOSED`/`TBD`.

---

### Kelompok 4 — Aturan Pembayaran, Deposit, Cicilan, & Refund (Spec §20 No. 3, 4, 5, 7 & §5.5)
- **Mencakup:** Manual vs otomatis (No. 3), wajib deposit (No. 4), boleh dicicil (No. 5), aturan refund (No. 7), metode bayar & bukti transfer.
- **Kondisi saat ini:** Pembayaran manual dicatat Resepsionis (`PROPOSED`), payment gateway otomatis `OUT OF SCOPE`; deposit (`TBD`), cicilan (`TBD`), refund (`TBD`), bukti bayar (`TBD`).
- **Pilihan yang tersedia:**
  - *Skema bayar:* (A) Manual oleh Resepsionis, mendukung pembayaran penuh atau DP + pelunasan (maksimal cicilan bertahap via multi-record di tabel `payments`), tanpa wajib DP kaku di sistem atau DP minimal (mis. 50% / 1 malam); (B) Wajib bayar lunas 1× sekaligus di muka; (C) Bayar di tempat saat check-in (*pay at hotel*).
  - *Bukti transfer:* (A) Opsional — Resepsionis mencatat nomor referensi/catatan transfer (dan opsional unggah gambar bukti); (B) Pelanggan wajib mengunggah bukti transfer sebelum Resepsionis verifikasi.
  - *Refund:* (A) Refund dicatat manual oleh Resepsionis/Admin (status pembayaran `refunded` + catatan alasan) tanpa pemrosesan dana otomatis; (B) Tidak ada refund (*non-refundable*).
- **Rekomendasi terbaik:** **Pembayaran manual dicatat Resepsionis** (`tunai`, `transfer_bank`, `qris`), **mengizinkan pembayaran bertahap (DP + pelunasan)** melalui tabel `payments` (status otomatis: `unpaid` jika terbayar = 0, `partial` jika 0 < terbayar < total, `paid` jika terbayar = total), **bukti pembayaran berupa `reference_number` wajib untuk non-tunai (upload file bukti opsional)**, dan **refund dicatat manual sebagai status `refunded` dengan catatan petugas** (bukan transfer otomatis).
- **Alasan pemilihan:** Tabel `payments` pada ERD (§9.3) sudah berbentuk relasi `1-to-many` terhadap `reservations`, sehingga mendukung DP/pelunasan secara natural tanpa menambah tabel baru, sekaligus cocok dengan realitas penginapan lokal.
- **Kelebihan & kekurangan:**
  - *Kelebihan:* Fleksibel untuk bayar penuh maupun DP, tetap sederhana tanpa payment gateway, riwayat transaksi akurat.
  - *Kekurangan:* Perlu penegasan kebijakan apakah deposit wajib sebelum `confirmed` atau sebelum `checked_in`.
- **Dampak terhadap sistem:** Menentukan kebutuhan kolom `proof_image_url` (jika upload bukti diwajibkan), aturan blokir sebelum check-in, dan kalkulasi laporan pendapatan bersih (`paid - refunded`).
- **Status saat ini:** No. 3 `PROPOSED` | No. 4 `TBD` | No. 5 `TBD` | No. 7 `TBD`.

---

### Kelompok 5 — Batas Waktu Pembayaran (Spec §20 No. 8 & §5.3)
- **Mencakup:** Berapa lama batas waktu pembayaran sebelum reservasi dianggap kedaluwarsa/batal.
- **Kondisi saat ini:** `TBD`.
- **Pilihan yang tersedia:**
  - (A) Batas waktu eksplisit (mis. 24 jam setelah reservasi dibuat/dikonfirmasi), ditandai secara visual di dashboard & dibatalkan manual oleh Resepsionis (atau auto-cancel via *lazy check*/cron).
  - (B) Tanpa batas waktu otomatis di sistem (Resepsionis membatalkan manual jika tamu tidak merespons).
- **Rekomendasi terbaik:** **Opsi A (mis. 24 jam setelah konfirmasi, atau sebelum tanggal check-in mana yang lebih dulu)** yang disimpan pada kolom `payment_due_at`, dengan peringatan visual kedaluwarsa untuk Resepsionis + pembatalan otomatis saat *lazy check* atau manual oleh Resepsionis.
- **Alasan pemilihan:** Mencegah kuota kamar tertahan selamanya oleh reservasi `pending`/`confirmed` yang tidak dibayar (*ghost booking*) tanpa mewajibkan infrastruktur background worker/cron yang rumit di tahap awal.
- **Kelebihan & kekurangan:**
  - *Kelebihan:* Kuota kamar terlindungi, kejelasan bagi tamu & resepsionis.
  - *Kekurangan:* Menambah kolom `payment_due_at` pada `reservations` dan logika pengecekan kedaluwarsa.
- **Dampak terhadap sistem:** Memengaruhi kolom `reservations`, ketersediaan kamar, dan tampilan detail reservasi pelanggan.
- **Status saat ini:** No. 8 `TBD`.

---

### Kelompok 6 — Kebijakan Check-in dan Check-out (Spec §20 No. 12 & §5.6, §6.6)
- **Mencakup:** Jam resmi check-in/out (No. 12), syarat pembayaran saat check-in, dan status unit kamar setelah check-out.
- **Kondisi saat ini:** Di `AGENTS.md` §3.1 dan Spec §20 No. 12 masih `TBD` (meski `DESIGN.md` & `Footer.js` menampilkan `14.00` dan `12.00`); status kamar pasca check-out (`cleaning` vs `available`) juga `TBD` (§6.6 L561).
- **Pilihan yang tersedia:**
  - *Jam resmi:* (A) Tetapkan standar umum `Check-in 14.00` & `Check-out 12.00` (selaras dengan tampilan Footer saat ini); (B) Tetapkan jam khusus lain milik properti.
  - *Syarat bayar saat check-in:* (A) Wajib `paid` (lunas) sebelum tombol check-in aktif; (B) Boleh `partial` (DP) atau lunas saat kedatangan.
  - *Status unit pasca check-out:* (A) Langsung kembali `available` (atau `maintenance` jika rusak); (B) Masuk status `cleaning` dulu sampai Resepsionis menandai siap (`available`).
- **Rekomendasi terbaik:** Konfirmasi **`Check-in 14.00` & `Check-out 12.00`** agar konsisten dengan `DESIGN.md`; **syarat check-in minimal reservasi berstatus `confirmed` dengan unit ditetapkan** (kebijakan wajib lunas vs boleh bayar saat check-in perlu diputuskan pemilik); dan untuk tahap awal, **status unit pasca check-out langsung kembali `available`** (dengan opsi manual Resepsionis mengubah ke `maintenance` jika perlu perbaikan/pembersihan khusus).
- **Alasan pemilihan:** Mengurangi gesekan operasional tanpa membuat modul housekeeping terpisah, sambil tetap mencatat waktu aktual `checked_in_at`, `checked_out_at`, dan petugas pemroses.
- **Kelebihan & kekurangan:**
  - *Kelebihan:* Alur cepat, data audit waktu aktual lengkap, selaras dengan Footer.
  - *Kekurangan:* Jika properti butuh pelacakan status kebersihan (*dirty/cleaning*), enum `rooms.status` perlu ditambah `cleaning`.
- **Dampak terhadap sistem:** Menentukan kolom audit check-in/out di ERD (perlu ditambahkan ke `reservations` atau tabel `check_in_outs`), validasi endpoint `/check-in`, dan enum `rooms.status`.
- **Status saat ini:** No. 12 `TBD` | Syarat bayar check-in `TBD` | Status pasca check-out `TBD`.

---

### Kelompok 7 — Verifikasi Email & Reset Password (Spec §20 No. 9, 10 & §4.1 FR-002)
- **Mencakup:** Apakah registrasi memerlukan verifikasi email (No. 9) dan bagaimana mekanisme reset password (No. 10).
- **Kondisi saat ini:** Keduanya `TBD`.
- **Pilihan yang tersedia:**
  - *Verifikasi email:* (A) Tidak diwajibkan pada tahap awal (akun langsung aktif setelah registrasi); (B) Wajib klik tautan verifikasi email (membutuhkan SMTP / layanan email seperti Resend/Mailtrap).
  - *Reset password:* (A) Reset via tautan token email (membutuhkan SMTP/email provider); (B) Reset dibantu Admin melalui Manajemen Pengguna pada tahap awal (tanpa SMTP), dengan skema token siap ditambah kemudian.
- **Rekomendasi terbaik:** Untuk tahap awal (MVP/tugas kuliah tanpa ketergantungan SMTP berbayar): **verifikasi email dinonaktifkan** (akun langsung aktif), dan **reset password via bantuan Admin** (atau email token menggunakan SMTP/Mailtrap jika layanan email tersedia di lingkungan hosting).
- **Alasan pemilihan:** Menghilangkan titik kegagalan eksternal (email masuk spam / konfigurasi DNS SPF-DKIM / kendala jaringan lokal) saat pengembangan & demo, sambil tetap menjaga keamanan hashing password.
- **Kelebihan & kekurangan:**
  - *Kelebihan:* Proses registrasi mulus tanpa hambatan pihak ketiga, tidak butuh kredensial SMTP eksternal.
  - *Kekurangan:* Pelanggan tidak bisa reset mandiri jika tidak ada SMTP; rawan email salah ketik jika tanpa verifikasi.
- **Dampak terhadap sistem:** Menentukan apakah butuh tabel `password_reset_tokens`, kolom `email_verified_at`, library mailer, serta halaman `/forgot-password` & `/reset-password`.
- **Status saat ini:** No. 9 `TBD` | No. 10 `TBD`.

---

### Kelompok 8 — Multi-Kamar dalam Satu Reservasi (Spec §20 No. 11 & §9.4)
- **Mencakup:** Apakah 1 kode reservasi hanya untuk 1 unit kamar, atau dapat memesan beberapa kamar sekaligus.
- **Kondisi saat ini:** `TBD` (namun ERD §9.3 saat ini dimodelkan untuk **1 reservasi = 1 unit kamar**).
- **Pilihan yang tersedia:**
  - (A) **1 reservasi = 1 tipe kamar / 1 unit kamar** (jika butuh 2 kamar, pelanggan membuat 2 reservasi).
  - (B) **Multi-kamar dalam 1 reservasi** (membutuhkan tabel anak `reservation_items`, penetapan banyak unit, partial check-in per unit).
- **Rekomendasi terbaik:** **Opsi A (1 reservasi = 1 unit kamar)** untuk tahap awal.
- **Alasan pemilihan:** Selaras 100% dengan ERD awal (§9.3), Activity Diagram (§8), dan seluruh spesifikasi endpoint (§12). Multi-kamar akan melipatgandakan kompleksitas transaksi, penetapan unit, check-in sebagian, dan perhitungan refund secara signifikan.
- **Kelebihan & kekurangan:**
  - *Kelebihan:* Arsitektur bersih, bug concurrency & *double booking* jauh lebih mudah dicegah dan diuji.
  - *Kekurangan:* Tamu rombongan yang memesan 2 kamar perlu mengirim 2 permintaan terpisah.
- **Dampak terhadap sistem:** **Dampak Arsitektur Sangat Besar** — keputusan ini wajib final sebelum Phase 2 karena langsung menentukan apakah tabel `reservation_items` harus dibuat atau tidak.
- **Status saat ini:** No. 11 `TBD`.

---

### Kelompok 9 — Hak Akses Customer, Receptionist, & Admin (Spec §3.2)
- **Mencakup:** 6 sel dalam Matriks Hak Akses (§3.2) yang masih bertanda `Sesuai kebijakan` / `Terbatas/TBD`, plus menu `Pengaturan` Admin (§13.3).
- **Kondisi saat ini:** Aturan inti RBAC sudah jelas, tetapi detail batas kewenangan antar-staf belum dikunci.
- **Pilihan & rekomendasi terbaik per celah kebijakan:**
  1. *Profil Resepsionis/Admin:* Dapat mengubah nama/telepon/password sendiri, **tidak boleh mengubah role sendiri**.
  2. *Pembuatan reservasi oleh Resepsionis/Admin (walk-in):* **Disarankan diizinkan** (minimal untuk Resepsionis) agar tamu yang datang langsung (*walk-in*) atau pesan lewat WhatsApp tetap tercatat di sistem.
  3. *Konfirmasi, pencatatan pembayaran, check-in/out oleh Admin:* **Disarankan diizinkan sebagai backup operasional**, dengan tetap mencatat identitas petugas (`confirmed_by`, `recorded_by`).
  4. *Pengelolaan unit kamar oleh Resepsionis:* **Hanya ubah status operasional unit** (`available`/`maintenance`), bukan tambah/hapus unit (CRUD unit tetap khusus Admin).
  5. *Akses laporan oleh Resepsionis:* **Terbatas pada ringkasan harian/operasional** (kedatangan, keberangkatan, pembayaran hari ini), sedangkan laporan pendapatan periode penuh khusus **Admin**.
  6. *Pengaturan sistem Admin (`§13.3`):* Simpan pengaturan dasar properti (nama, alamat, nomor WA/telepon, jam check-in/out) agar teks landing page & sistem selaras, atau tunda ke fase lanjutan jika belum diperlukan.
- **Alasan pemilihan:** Mencerminkan pemisahan tugas (*separation of duties*) yang realistis untuk penginapan kecil-menengah tanpa mengunci operasional ketika staf berhalangan.
- **Kelebihan & kekurangan:**
  - *Kelebihan:* Matriks RBAC backend menjadi 100% tegas (ya/tidak) sehingga mudah dibuat unit & authorization test.
  - *Kekurangan:* Menambah fitur reservasi *walk-in* sedikit memperluas form Resepsionis di Phase 6.
- **Dampak terhadap sistem:** Menentukan middleware otorisasi di setiap endpoint API Phase 3–8 dan cakupan tabel `settings`.
- **Status saat ini:** `TBD` / `Sesuai kebijakan`.

---

### Kelompok 10 — Arsitektur Backend (Spec §20 No. 15 & §11.1, §11.3)
- **Mencakup:** Pilihan arsitektur backend untuk sistem reservasi.
- **Kondisi saat ini:** `TBD` (frontend sudah `CONFIRMED` menggunakan Next.js App Router JavaScript; dilarang mengasumsikan Laravel tanpa persetujuan).
- **Pilihan yang tersedia:**
  - (A) **Next.js Full-Stack (App Router Route Handlers `app/api/...` + Service Layer `lib/services/...` dalam 1 repository JavaScript).**
  - (B) **Backend terpisah berbasis Node.js (Express/Fastify)** + frontend Next.js.
  - (C) **Backend terpisah berbasis PHP/Laravel** + frontend Next.js.
- **Rekomendasi terbaik:** **Opsi A — Next.js Full-Stack (Route Handlers `/api/...` + modular service/repository layer di `lib/`)** dalam repository yang sama.
- **Alasan pemilihan:** Menjaga satu bahasa (**JavaScript**), satu repository, satu proses build/deploy, tanpa masalah CORS, tanpa menjalankan dua server terpisah saat development/demo, dan tetap memiliki batas API REST bersih sesuai Spec §12 (`/api/public/*`, `/api/auth/*`, `/api/customer/*`, `/api/receptionist/*`, `/api/admin/*`).
- **Kelebihan & kekurangan:**
  - *Kelebihan:* Cepat dikembangkan, mudah diuji & dideploy, konsisten dengan struktur repo saat ini, berbagi skema validasi frontend-backend.
  - *Kekurangan:* Harus sangat disiplin memisahkan komponen UI vs business logic (`lib/services/`), serta wajib menonaktifkan cache komponen (`cacheComponents`) untuk seluruh rute/data privat dinamis.
- **Dampak terhadap sistem:** Menentukan struktur folder `app/api/`, cara autentikasi cookie bekerja, konfigurasi deployment, dan testing.
- **Status saat ini:** No. 15 **`CONFIRMED`** — **Next.js 16 Route Handlers (`JavaScript`)** pada project yang sudah ada (tanpa membangun ulang landing page).

---

### Kelompok 11 — Database (Spec §20 No. 16 & §11.1)
- **Mencakup:** Pemilihan DBMS dan lapisan akses data (ORM / query builder).
- **Kondisi saat ini:** `TBD`.
- **Pilihan yang tersedia:**
  - (A) **PostgreSQL** (lokal / Neon / Supabase) + **Prisma ORM** (atau Drizzle).
  - (B) **MySQL / MariaDB** (XAMPP/Laragon/hosting lokal) + **Prisma ORM**.
  - (C) **SQLite** (file lokal) + **Prisma ORM** (paling ringan untuk demo lokal, terbatas untuk concurrency/deploy serverless).
- **Rekomendasi terbaik:** **PostgreSQL + Prisma ORM** (atau **MySQL + Prisma ORM** jika lingkungan lokal/kampus sudah terpasang XAMPP/Laragon). *Prisma ORM direkomendasikan karena migrasi deklaratif, dukungan JavaScript penuh, transaksi atomik (`$transaction`), dan mudah berpindah antara PostgreSQL/MySQL jika perlu.*
- **Alasan pemilihan:** PostgreSQL unggul untuk transaksi ketat (*row-level locking* `SELECT ... FOR UPDATE` pencegah *double booking*), tipe `DECIMAL` akurat untuk mata uang IDR, serta didukung luas oleh hosting modern gratis (Neon/Supabase + Vercel). Jika ingin 100% lokal tanpa internet (mengingat kendala TLS Schannel lokal yang teramati saat Phase 0), PostgreSQL/MySQL lokal adalah pasangan paling stabil.
- **Kelebihan & kekurangan:**
  - *Kelebihan (PostgreSQL/MySQL + Prisma):* Integritas relasional kuat, pencegahan *race condition* solid, migrasi & seeder terstruktur.
  - *Kekurangan:* Memerlukan instalasi/layanan DB aktif dan penambahan dependency ORM (harus disetujui sebelum Phase 2).
- **Dampak terhadap sistem:** Menentukan sintaks schema/migration, locking transaksi reservasi, dan opsi hosting.
- **Status saat ini:** No. 16 **`CONFIRMED`** — **PostgreSQL + Prisma ORM**; database hosting awal **Prisma Postgres** (pemisahan env Development & Production wajib).

---

### Kelompok 12 — Mekanisme Autentikasi & Session (Spec §11.1, §12.3, §15)
- **Mencakup:** Strategi autentikasi, manajemen sesi, hashing password, serta penyatuan/pemisahan halaman login.
- **Kondisi saat ini:** `TBD` (menyesuaikan backend).
- **Pilihan yang tersedia:**
  - (A) **Custom Session/JWT Signed HTTP-Only Cookie** (menggunakan `bcryptjs` / `argon2` + `jose` atau session tabel DB dengan HTTP-only, `Secure`, `SameSite=Lax` cookie) + Next.js Middleware/Proxy proteksi route.
  - (B) **Auth.js / NextAuth** (Credentials provider).
  - (C) **Managed Auth (Supabase Auth / Clerk)**.
- **Rekomendasi terbaik:** **Opsi A — Database Session atau Signed HTTP-Only Cookie** (`bcryptjs` untuk password hash + session token tersimpan di DB atau JWT terenkripsi HTTP-only cookie) dengan **1 endpoint `/api/auth/login`** yang otomatis mengarahkan pengguna sesuai role (`customer` → dashboard pelanggan, `receptionist` → dashboard resepsionis, `admin` → dashboard admin), serta menautkan `"Login petugas"` di Footer landing page ke `/login` (atau `/login?role=staff` sebagai petunjuk UI saja, tetap memakai endpoint auth terpadu).
- **Alasan pemilihan:** Transparan untuk proyek kuliah (mudah dijelaskan ke dosen), mendukung *instant logout/revoke* dan penonaktifan akun (`users.is_active = false`) seketika jika memakai DB session, bebas ketergantungan vendor pihak ketiga, serta aman dari XSS (HTTP-only cookie, bukan `localStorage`).
- **Kelebihan & kekurangan:**
  - *Kelebihan:* Kontrol penuh atas RBAC & `is_active`, minim *magic*, mudah diuji secara otomatis.
  - *Kekurangan:* Perlu penulisan kode helper session, CSRF/Origin check, dan rate limiting secara teliti di Phase 3.
- **Dampak terhadap sistem:** Menentukan tabel `sessions` (jika DB session), middleware proteksi route, dan format cookie pada seluruh endpoint API.
- **Status saat ini:** **`CONFIRMED`** — **Database-backed session** (`sessions`), **HTTP-only cookie**, dan **`bcrypt`** password hashing.

---

### Kelompok 13 — File Storage (Spec §11.1 & §15)
- **Mencakup:** Tempat penyimpanan foto tipe kamar (CRUD Admin) dan opsional bukti pembayaran.
- **Kondisi saat ini:** `TBD` (aset landing page saat ini statis di `public/img/`).
- **Pilihan yang tersedia:**
  - (A) **Penyimpanan lokal server** (folder terpisah di disk lokal + endpoint penyaji gambar tervalidasi) — cocok untuk VPS / server lokal / demo lokal.
  - (B) **Cloud Object Storage** (Cloudinary / Supabase Storage / S3-compatible) — wajib jika deploy ke hosting serverless (seperti Vercel) karena filesystem serverless bersifat *ephemeral* (tidak permanen).
- **Rekomendasi terbaik:** **Gunakan abstraksi `lib/storage.js`** yang mendukung penyimpanan lokal untuk pengembangan/demo lokal dan mudah dialihkan ke Cloud Object Storage (Supabase Storage / Cloudinary / S3) bila dideploy ke Vercel/serverless. Validasi MIME type (`image/jpeg`, `image/png`, `image/webp`) dan batas ukuran (maks `2–5 MB`) wajib di server.
- **Alasan pemilihan:** Memisahkan logika upload dari vendor storage agar pilihan hosting di Kelompok 14 tidak memaksa refactor besar.
- **Kelebihan & kekurangan:**
  - *Kelebihan:* Fleksibel, tidak langsung butuh kartu kredit/akun cloud di tahap lokal.
  - *Kekurangan:* Pilihan final sangat bergantung pada keputusan Hosting (Kelompok 14).
- **Dampak terhadap sistem:** Memengaruhi modul CRUD Tipe Kamar (Phase 4) dan upload bukti bayar (Phase 7).
- **Status saat ini:** Konsep **Object storage** `CONFIRMED` | **Penyedia object storage final** `TBD`.

---

### Kelompok 14 — Hosting, Deployment, & Backup (Spec §20 No. 17 & §16.4)
- **Mencakup:** Target lingkungan rilis (No. 17), domain, serta kebijakan backup & monitoring (§16.4).
- **Kondisi saat ini:** `TBD`.
- **Pilihan yang tersedia:**
  - (A) **Vercel (Next.js) + Managed PostgreSQL (Neon/Supabase) + Cloud Storage** (praktis, gratis untuk skala akademik/MVP, HTTPS otomatis).
  - (B) **VPS / Docker tunggal (mis. Ubuntu + Nginx + PM2 + PostgreSQL lokal)** (kendali penuh, mendukung file storage lokal & cron backup).
  - (C) **Deployment lokal saja dulu** (fokus selesai & demo tugas kuliah di localhost sebelum rilis publik).
- **Rekomendasi terbaik:** Kembangkan agar **100% kompatibel lokal terlebih dahulu**, dengan desain yang **siap dideploy ke Vercel + Managed PostgreSQL (atau VPS)** pada Phase 9. Kebijakan backup minimal: `pg_dump` otomatis harian (retensi 7–30 hari) jika naik ke produksi.
- **Alasan pemilihan:** Tidak menghambat pengembangan Phase 2–8 oleh keputusan domain/biaya hosting, namun tetap mencegah arsitektur yang mengunci diri ke satu lingkungan.
- **Kelebihan & kekurangan:**
  - *Kelebihan:* Biaya nol saat pengembangan, jalur rilis jelas.
  - *Kekurangan:* Jika memilih Vercel, file upload **wajib** memakai cloud storage (tidak bisa menyimpan file permanen ke `public/`).
- **Dampak terhadap sistem:** Menentukan pilihan file storage (Kelompok 13) dan kebutuhan konfigurasi environment variables pada Phase 9.
- **Status saat ini:** Hosting aplikasi awal **Vercel Hobby** *(personal & nonkomersial, `CONFIRMED`)* + pemisahan env Development & Production (`CONFIRMED`) | **Hosting produksi bisnis, domain, & biaya operasional** (No. 17) `TBD` | Backup §16.4 `TBD`.

---

### Kelompok 15 — Kanal Notifikasi & Ekspor Laporan (Spec §20 No. 14, 18 & §4.1 FR-021, FR-023)
- **Mencakup:** Kanal notifikasi perubahan status (No. 14) dan format ekspor/cetak laporan Admin (No. 18).
- **Kondisi saat ini:** Notifikasi (`TBD`, rekomendasi awal: in-app), ekspor laporan (`TBD`).
- **Pilihan yang tersedia:**
  - *Notifikasi:* (A) **In-app notification** (tersimpan di DB, tampil di Dashboard Pelanggan); (B) In-app + Email (butuh SMTP); (C) In-app + WhatsApp API (butuh provider berbayar/pihak ketiga).
  - *Ekspor laporan:* (A) **CSV + cetak tampilan browser (`window.print` / print stylesheet)** tanpa dependency berat; (B) Ekspor **CSV + PDF** (memerlukan library PDF); (C) Hanya tampilan web tanpa ekspor.
- **Rekomendasi terbaik:** **Notifikasi in-app** (tabel `notifications` di DB) sebagai tahap awal, dan **ekspor laporan CSV + fitur cetak rapi (`Print / Save as PDF` via CSS print)** sehingga tidak perlu menambah library berat sementara tetap memenuhi kebutuhan rekap Excel & cetak PDF.
- **Alasan pemilihan:** 100% andal tanpa API pihak ketiga berbayar, bebas risiko biaya/kuota WhatsApp API, dan CSV langsung bisa dibuka di Microsoft Excel.
- **Kelebihan & kekurangan:**
  - *Kelebihan:* Zero external cost, cepat, mudah diuji, memenuhi kebutuhan akademik maupun operasional dasar.
  - *Kekurangan:* Pelanggan harus login ke dashboard untuk melihat notifikasi baru (belum ada push/WA otomatis).
- **Dampak terhadap sistem:** Menentukan penambahan tabel `notifications` + endpoint notifikasi di ERD/API, serta utilitas export CSV di Phase 8.
- **Status saat ini:** Kebutuhan notifikasi hasil konfirmasi ke Customer `CONFIRMED` | **Kanal notifikasi final** (No. 14) `TBD` | **Format ekspor laporan** (No. 18) `TBD`.

---

## 4. Validasi Kebutuhan Fungsional Tiga Role (Terhadap PRD & SRS)

Pemeriksaan kesesuaian daftar kebutuhan 3 role (sebagai dasar desain dashboard pada pekerjaan terpisah nanti):

### A. Role `Customer` (Pelanggan)
| Kebutuhan | Kesesuaian PRD & SRS | Status & Catatan |
|---|---|---|
| Registrasi dan login | Sesuai (`FR-002`, `FR-003`, `FR-004`) | Inti siap; verifikasi email & reset password masih `TBD` |
| Melihat dan mencari kamar | Sesuai (`FR-006`, `FR-007`) | Pencarian berdasar tanggal check-in, check-out, jumlah tamu |
| Melihat detail kamar | Sesuai (`FR-006`, `§12.2`) | Termasuk foto, deskripsi, kapasitas, harga, dan daftar fasilitas |
| Membuat reservasi | Sesuai (`FR-008`) | Pilih tipe kamar (`CONFIRMED`), status awal `pending` (`CONFIRMED`), multi-kamar (`TBD`) |
| Melihat status dan detail reservasi | Sesuai (`FR-009`, `FR-022`) | Termasuk kode reservasi, riwayat status, unit jika sudah ditetapkan |
| Melihat pembayaran dan riwayat | Sesuai (`FR-009`, `FR-010`, `§14.3`) | Pembayaran read-only bagi pelanggan; riwayat aktif & selesai/batal |
| Mengelola profil | Sesuai (`FR-005`) | Nama, telepon, alamat, ganti password (email/role dibatasi) |
| *Tambahan di SRS/API:* Pembatalan reservasi & Notifikasi | Tercatat di `FR-023`, `§12.4`, `§14.5` | Kebijakan pembatalan (`TBD` No. 6) & kanal notifikasi (`TBD` No. 14) |

### B. Role `Receptionist` (Resepsionis)
| Kebutuhan | Kesesuaian PRD & SRS | Status & Catatan |
|---|---|---|
| Mengelola reservasi | Sesuai (`FR-011`, `FR-024`) | Daftar, pencarian kode/nama, filter tanggal/status, detail |
| Konfirmasi atau penolakan reservasi | Sesuai (`FR-012`) | Konfirmasi manual Resepsionis tanpa otomatis (`CONFIRMED`); wajib validasi status, alasan tolak, dan jejak petugas |
| Menetapkan unit kamar | Sesuai (`FR-013`) | Penetapan unit oleh Resepsionis saat disetujui dengan proteksi concurrency PostgreSQL (`CONFIRMED`) |
| Memverifikasi dan mencatat pembayaran | Sesuai (`FR-014`) | Manual: nominal, metode, referensi, waktu, petugas (`PROPOSED` No. 3); bukti bayar & DP/cicilan `TBD` |
| Mengelola check-in dan check-out | Sesuai (`FR-015`, `FR-016`) | Mencatat waktu & petugas; jam resmi, syarat bayar, & status pasca check-out masih `TBD` |
| Melihat status kamar | Sesuai (`§14.6`, `§3.2`) | **Gap di API Spec:** belum ada endpoint `GET /api/receptionist/rooms` di §12.5 |
| *Perlu penegasan:* Reservasi walk-in, Data Tamu, Laporan harian | Disebut `Sesuai kebijakan` / `Terbatas` di `§3.2`, `§13.3` | Masih `TBD` — perlu persetujuan di Kelompok 9 |

### C. Role `Admin` (Administrator)
| Kebutuhan | Kesesuaian PRD & SRS | Status & Catatan |
|---|---|---|
| Mengelola pengguna | Sesuai (`FR-017`) | Tambah akun staf/admin, ubah, nonaktifkan (`is_active`), atur role |
| Mengelola tipe kamar dan unit kamar | Sesuai (`FR-018`, `FR-019`) | CRUD tipe kamar (harga khusus Admin `PROPOSED` No. 20) & unit kamar |
| Mengelola fasilitas dan informasi kamar | Sesuai (`FR-020`, `FR-018`) | CRUD fasilitas, pemetaan `room_type_facilities`, foto kamar (storage `TBD`) |
| Memantau reservasi dan pembayaran | Sesuai (`§2.1`, `§3.2`, `§14.10`) | **Gap di Use Case & API Spec:** Admin belum terhubung ke pemantauan reservasi di §7 dan belum ada endpoint `/api/admin/reservations` & `/api/admin/payments` di §12.6 |
| Melihat laporan dan statistik | Sesuai (`FR-021`, `§14.10`, `§14.12`) | Filter periode & status; ekspor PDF/Excel/CSV masih `TBD` (No. 18) |
| Mengelola pengaturan sistem sesuai hak akses | Disebut `Pengaturan (TBD)` di `§13.3` | **Gap di SRS & API Spec:** belum ada FR, ERD `settings` masih opsional, belum ada endpoint di §12.6 — status masih `TBD` |

---

## 5. Ketidaksesuaian Antar-Dokumen (Audit 10 Lapis)

Audit silang antara **PRD, SRS, Business Rules, Use Case, Activity Diagram, ERD, Data Dictionary, API Spec, Implementation Plan, Acceptance Criteria**, serta **`DESIGN.md` & `AGENTS.md`** menemukan **11 ketidaksesuaian/celah** yang perlu diselaraskan sebelum Phase 2:

| No. | Lapis yang Tidak Selaras | Temuan Spesifik | Dampak Jika Tidak Diperbaiki |
|---|---|---|---|
| 1 | **SRS (`FR-015/016`) & Rules (`§5.6`) vs ERD (`§9.3`) & Data Dictionary (`§10.6`)** | Wajib mencatat waktu aktual & petugas check-in/check-out, tetapi tabel `reservations` di ERD belum punya kolom `checked_in_at`, `checked_out_at`, `checked_in_by`, `checked_out_by` (dan `check_in_outs` baru disebut opsional di §9.2). | Audit operasional check-in/out tidak dapat disimpan di Phase 2 & 7. |
| 2 | **SRS (`FR-006/018`) vs ERD (`§9.3`) & Data Dictionary (`§10.2`)** | Tipe kamar wajib memiliki foto, tetapi `room_types` tidak memiliki kolom foto dan `room_images` belum masuk ERD utama. | Skema DB Phase 2 tidak bisa menyimpan foto tipe kamar. |
| 3 | **SRS (`FR-023`) & Phase 8 vs ERD (`§9.3`) & API Spec (`§12.4`)** | Notifikasi pelanggan masuk ruang lingkup & Phase 8, tetapi tabel `notifications` belum ada di ERD/Data Dictionary dan belum ada endpoint notifikasi di API Spec. | Skema & kontrak API tidak lengkap. |
| 4 | **Use Case (`§7`) vs API Spec (`§12.3`) & SRS (`FR-003`)** | Use Case memisahkan `UC4 (Login/Logout)` untuk Customer/Receptionist dan `UC16 (Login/Logout Admin)`, padahal API Spec & SRS menggunakan 1 alur login terpadu (`/api/auth/login`). | Rancu apakah perlu 2 halaman/endpoint login atau 1 login terpadu. |
| 5 | **Use Case (`§7`) vs SRS (`FR-012`) & API Spec (`§12.4–12.5`)** | Use Case belum mencantumkan *Menolak Reservasi*, *Membatalkan Reservasi*, maupun relasi *Admin → Memantau Reservasi*. | Diagram Use Case tidak mencerminkan fitur SRS/API secara utuh. |
| 6 | **Activity Diagram (`§8`) vs Business Rules (`§5.5`)** | Activity Diagram mengasumsikan unit kamar ditetapkan saat konfirmasi lalu pembayaran dicatat setelah `confirmed`, dan cabang unit bentrok berhenti di `stop` (tidak loop memilih unit lain). | Alur pembayaran (DP sebelum konfirmasi vs bayar setelah konfirmasi) bisa bertabrakan dengan diagram. |
| 7 | **Navigasi (`§13.3`) & Wireframe (`§14.6/14.10`) vs API Spec (`§12.5–12.6`)** | Resepsionis perlu melihat *Status Kamar* & *Data Tamu*, Admin perlu memantau *Reservasi*, *Pembayaran*, & *Pengaturan (TBD)* — tetapi endpoint tersebut belum tercantum di API Spec §12.5–12.6. | Frontend dashboard Phase 5–7 kekurangan kontrak API. |
| 8 | **Data Dictionary (`§10.1`) vs Business Rules (`§5.1`)** | `users.role` di Data Dictionary masih mencantumkan `visitor` dalam daftar nilai kolom, padahal `visitor` adalah pengguna tanpa akun. | Berpotensi membuat enum DB memuat nilai tidak valid (`visitor`). |
| 9 | **ERD (`§9.3`) vs Open Question No. 11 (Multi-kamar)** | ERD saat ini mengikat 1 `room_type_id` & 1 `room_id` langsung pada `reservations`. | Jika No. 11 diputuskan mendukung multi-kamar, ERD & API harus dirombak besar memakai `reservation_items`. |
| 10 | **Business Rules (`§5.5`) vs ERD `payments` (`§9.3`)** | Status pembayaran ringkas (`unpaid`/`partial`/`paid`) dan bukti bayar belum tercakup di kolom `reservations` maupun `payments` (`proof_image_url`). | Perlu keputusan apakah status pembayaran dihitung dinamis atau di-cache di `reservations`. |
| 11 | **`DESIGN.md` vs `INAPKU_SYSTEM_SPECIFICATION.md` & `AGENTS.md`** | (a) `DESIGN.md` & Footer menampilkan `14.00/12.00` dan 3 harga kamar tanpa label `TBD`/`DUMMY`; (b) Spec §13.2 menulis *Heading font: DM Serif Display* padahal keputusan aktif `AGENTS.md` §3.3 menetapkan dashboard memakai `Manrope`; (c) Spec §13.3 memasukkan `Login`/`Daftar` di navigasi `visitor` padahal `AGENTS.md` §3.4 menahan perubahan Navbar landing page hingga perancangan autentikasi. | Perlu penyelarasan dokumentasi setelah keputusan Phase 1 disetujui. |

---

## 6. Risiko Teknis dan Bisnis

### Risiko Teknis
1. **Caching Next.js 16 (`cacheComponents: true`, `partialPrefetching: true`) pada data privat/dinamis:** Berisiko membocorkan data sesi antar-pengguna atau menampilkan ketersediaan kamar yang basi jika rute dashboard dan API tidak dieksplisitkan dinamis / `no-store`.
2. **Race Condition & *Double Booking*:** Dua pelanggan memesan tipe kamar terakhir bersamaan atau dua resepsionis menetapkan nomor kamar yang sama — wajib ditangani dengan *database transaction* dan *row-level locking* di backend.
3. **Perubahan Besar ERD akibat Keputusan Multi-Kamar (No. 11) atau Pajak/Deposit (No. 4, 13):** Memulai Phase 2 sebelum 3 keputusan ini final hampir pasti memicu perombakan migrasi dan API.
4. **Ketidakcocokan Storage vs Hosting (No. 17):** Menyimpan upload gambar ke disk lokal akan gagal/hilang jika di Phase 9 memilih hosting serverless (Vercel).
5. **Regresi Landing Page:** Penambahan layout dashboard, auth middleware, atau link login pada Navbar berisiko memengaruhi `HeroScrollVideo` dan `IntersectionObserver` Navbar jika rute publik & dashboard tidak dipisahkan melalui Next.js Route Groups.
6. **Kendala Jaringan / TLS Lokal & Peer Dependency ESLint v10:** Pada Phase 0 teramati error sertifikat Schannel pada koneksi tertentu dan warning peer dependency ESLint v10 saat `npm install` — perlu diuji saat memasang ORM/library backend yang disetujui pada Phase 2.

### Risiko Bisnis & Operasional
1. ***Ghost Booking* (Kamar Terkunci Tanpa Pembayaran):** Tanpa batas waktu pembayaran (No. 8), reservasi `pending`/`confirmed` yang ditelantarkan akan menghabiskan kuota kamar.
2. **Ketidakjelasan Aturan Pembatalan & Refund (No. 6, 7):** Dapat memicu selisih laporan pendapatan jika pembayaran sudah tercatat lalu reservasi dibatalkan.
3. **Data Contoh Terbaca Sebagai Data Resmi:** Harga kamar (`Rp250k`/`Rp400k`/`Rp600k`), 19 foto ilustratif, dan jam `14.00/12.00` belum resmi — harus terus diberi label `DUMMY`/`TBD` hingga pemilik menyediakan data properti asli.

---

## 7. Daftar Keputusan yang Membutuhkan Persetujuan Pemilik Proyek

Untuk mengunci spesifikasi Phase 1 sebelum masuk Phase 2, mohon konfirmasi keputusan Anda pada daftar ringkas berikut (Anda cukup menjawab *"setuju semua rekomendasi"* atau menyebutkan nomor yang ingin diubah):

### A. Keputusan Teknis (Sudah Disinkronkan vs Sisa `TBD`)
| No. | Keputusan | Keputusan / Rekomendasi | Status Saat Ini |
|---|---|---|---|
| **T1** | **Arsitektur Backend** (Spec No. 15) | Next.js 16 Route Handlers (`app/api/`, JavaScript) pada repo yang ada | **`CONFIRMED`** |
| **T2** | **Database & ORM** (Spec No. 16) | PostgreSQL + Prisma ORM; database hosting awal Prisma Postgres | **`CONFIRMED`** |
| **T3** | **Autentikasi & Session** (Spec No. 21) | Database-backed session (`sessions`), HTTP-only cookie, `bcrypt` | **`CONFIRMED`** |
| **T4** | **File Storage** (Spec No. 22) | Konsep **Object storage** (`CONFIRMED`); **penyedia final masih `TBD`** | **Konsep `CONFIRMED` / Penyedia `TBD`** |
| **T5** | **Target Hosting** (Spec No. 17) | Awal: **Vercel Hobby** *(personal/nonkomersial, `CONFIRMED`)* + pisah env Dev/Prod; **hosting bisnis produksi & biaya operasional masih `TBD`** | **Awal `CONFIRMED` / Produksi `TBD`** |

### B. Validasi Aturan Bisnis `PROPOSED` & Terkonfirmasi
| No. | Keputusan | Keputusan / Rekomendasi | Status Saat Ini |
|---|---|---|---|
| **B1** | **Pemilihan Kamar** (Spec No. 1) | Customer pilih **tipe kamar** (bukan nomor kamar); Receptionist tetapkan **unit/nomor kamar** saat disetujui | **`CONFIRMED`** |
| **B2** | **Konfirmasi Reservasi** (Spec No. 2) | Konfirmasi **manual oleh Receptionist** (setujui/tolak, tanpa otomatis); status awal `pending` | **`CONFIRMED`** |
| **B3** | **Metode Pembayaran** (Spec No. 3) | **Manual** dicatat Resepsionis (`tunai`, `transfer_bank`, `qris`); payment gateway tetap `OUT OF SCOPE` | `PROPOSED` |
| **B4** | **Skala Properti** (Spec No. 19) | **Satu properti** tunggal untuk tahap awal | `PROPOSED` |
| **B5** | **Ubah Harga Kamar** (Spec No. 20) | Khusus **Admin** (reservasi lama tetap memakai *price snapshot*) | `PROPOSED` |
| **B6** | **Detail Status & State Machine** (§5.4) | Awal `pending` & persetujuan/penolakan manual `CONFIRMED`; daftar status lengkap & matriks transisi final masih menunggu persetujuan | `PROPOSED` / `TBD` |

### C. Keputusan Bisnis `TBD`
| No. | Keputusan | Rekomendasi | Status Saat Ini |
|---|---|---|---|
| **C1** | **Multi-kamar dalam 1 reservasi** (Spec No. 11) | **Tidak** — 1 reservasi = 1 unit kamar | `TBD` |
| **C2** | **Deposit & Cicilan** (Spec No. 4, 5) | Mendukung bayar penuh maupun bertahap (DP + pelunasan via `payments`), tanpa persentase DP kaku di tahap awal | `TBD` |
| **C3** | **Pembatalan & Refund** (Spec No. 6, 7) | Pelanggan boleh batal mandiri hanya saat `pending`; setelah `confirmed`/terbayar diproses Resepsionis (refund dicatat manual `refunded`) | `TBD` |
| **C4** | **Batas Waktu Pembayaran** (Spec No. 8) | 24 jam setelah konfirmasi (atau sebelum tanggal check-in, mana lebih dulu) | `TBD` |
| **C5** | **Jam Check-in / Check-out & Pasca Check-out** (Spec No. 12) | Konfirmasi `14.00` / `12.00` (atau tetap `TBD` sampai ada data properti); pasca check-out unit kembali `available` | `TBD` |
| **C6** | **Pajak / Biaya Tambahan** (Spec No. 13) | Tanpa pajak/biaya tambahan terpisah (harga nett) | `TBD` |
| **C7** | **Verifikasi Email & Reset Password** (Spec No. 9, 10) | Tanpa verifikasi email wajib; reset password dibantu Admin di tahap awal (tanpa SMTP) | `TBD` |
| **C8** | **Notifikasi & Ekspor Laporan** (Spec No. 14, 18) | Notifikasi **in-app** + ekspor laporan **CSV & cetak browser (PDF)** | `TBD` |
| **C9** | **Celah Hak Akses Staf & Pengaturan** (§3.2, §13.3) | Resepsionis boleh buat reservasi *walk-in*, ubah status unit `available`/`maintenance`, & lihat ringkasan harian; Admin boleh backup operasional & kelola menu `Pengaturan` dasar | `TBD` |

---

## 8. Rekomendasi Urutan Pekerjaan Menuju & Selama Phase 2

Setelah seluruh keputusan pada Bagian 7 disetujui:
1. **Penutupan Phase 1 (Sinkronisasi Dokumen):**
   - Memperbarui `docs/INAPKU_SYSTEM_SPECIFICATION.md` untuk mengunci seluruh keputusan yang disetujui menjadi `CONFIRMED`, melengkapi 11 celah konsistensi (kolom check-in/out aktual, `room_images`, `notifications`, endpoint Resepsionis/Admin, Use Case, dan Activity Diagram), serta mencocokkan catatan font dashboard (`Manrope`).
2. **Pekerjaan Paralel Opsional — Dashboard Design Specification:**
   - Menganalisis dua gambar referensi dashboard Anda (*Referensi 1: Customer Dashboard*, *Referensi 2: Receptionist & Admin Dashboard*) untuk menghasilkan spesifikasi UI dashboard yang selaras dengan token `DESIGN.md` sebelum masuk Phase 5.
3. **Eksekusi Phase 2 — Arsitektur dan Database (dengan Checkpoint Wajib):**
   - Menyiapkan konfigurasi environment (`.env.example`, koneksi DB, isolasi Next.js Route Groups agar landing page 100% terlindungi).
   - Memasang dependency backend/ORM yang telah disetujui secara eksplisit.
   - Membuat schema & migration database final (seluruh tabel + indeks unik + foreign key + constraint).
   - Membuat seeder data dummy terlabel `DUMMY` (akun demo per role, 3 tipe kamar contoh, unit kamar, fasilitas contoh).
   - Menguji migrasi, relasi, constraint unik, transaksi anti-*double booking*, serta *regression check* `npm run lint` + `npm run build` landing page.
