# INAPKU — BUSINESS RULES DECISION REGISTER
## Audit dan Finalisasi Aturan Bisnis Pra-Perancangan Database (Phase 1)

**Nama Produk:** InapKu — Hotel / Guesthouse Reservation Management System  
**Jenis Dokumen:** Business Rules Decision Register, Technical Analysis, & Cross-Document Consistency Audit  
**Versi:** 1.7 — Koreksi Final Pra-Phase 2 (Aturan Refund `CONFIRMED`, Finalisasi Skema MVP, & Cloudflare R2)  
**Tanggal:** 15 Desember 2026  
**Lokasi:** `docs/BUSINESS_RULES_DECISION_REGISTER.md`  
**Dokumen Acuan:**
- `AGENTS.md`
- `docs/INAPKU_SYSTEM_SPECIFICATION.md` (v1.6)
- `docs/DASHBOARD_DESIGN_SPECIFICATION.md` (v1.6)
- `docs/phase1_requirement_analysis.md` *(dokumen historis)*

---

## Riwayat Dokumen & Tata Kelola Status

| Versi | Tanggal | Perubahan |
|---|---|---|
| 1.0 | 15 Desember 2026 | Audit awal 20 keputusan bisnis (`BR-01`–`BR-20`) dan 12 konflik antar-dokumen (`CF-01`–`CF-12`) |
| 1.1 | 15 Desember 2026 | Pendalaman rekomendasi siap tinjau untuk `BR-05`–`BR-20`, state machine eksplisit reservasi & pembayaran, siklus 5 status unit kamar, matriks izin per role, serta daftar hal wajib konfirmasi pemilik penginapan |
| 1.2 | 15 Desember 2026 | Penetapan 3 keputusan **`CONFIRMED`** terbaru pemilik proyek (DP 30%, verifikasi DP manual oleh Receptionist, tenggat DP 6 jam sejak dibuat); pembaruan `BR-05`, `BR-06`, `BR-07`, `BR-10`, `BR-11`, `BR-12`, `BR-13`; penambahan Bagian 4 **Analisis Teknis**; pembaruan audit konflik (`CF-01`–`CF-14`) |
| 1.3 | 15 Desember 2026 | Revisi konsistensi pembatalan, refund, dan `no_show`: penetapan **`CONFIRMED`** untuk DP 30% hangus saat `no_show`, perhitungan DP & pelunasan 70% saat check-in, dan hak Customer mengajukan pembatalan sebelum menginap meski DP sudah dibayar; pemisahan tegas `cancelled` vs `no_show`, pemisahan pembatalan Customer vs administratif Receptionist, pencatatan transaksi `REFUND` tersendiri ber-audit, serta penyelarasan state machine reservasi & pembayaran |
| 1.4 | 15 Desember 2026 | Finalisasi **`BR-09` (Single-Room Reservation)** dari `TBD` menjadi **`CONFIRMED`**: satu reservasi = satu tipe kamar = maksimal satu unit kamar; pemesanan beberapa kamar dilakukan melalui reservasi terpisah independen; group booking atomik (*all-or-nothing*) & tabel `reservation_items` tidak termasuk MVP (`OUT OF SCOPE`) |
| 1.5 | 15 Desember 2026 | Finalisasi **`BR-17` (Multi-Channel Reservation)** dari `TBD` menjadi **`CONFIRMED`**: tiga sumber reservasi resmi (`ONLINE`, `WALK_IN`, `WHATSAPP`) pada satu tabel `reservations`, `user_id` nullable (`WALK_IN`/`WHATSAPP`), identitas tamu wajib pada record reservasi, atribusi `created_by` (FK `users.id`), keseragaman aturan pembayaran & single-room `BR-09`, serta pencatatan edge case `WALK_IN` hari yang sama sebagai pertanyaan terbuka (`TBD`) |
| 1.6 | 15 Desember 2026 | Finalisasi pra-Phase 2: penetapan **`CONFIRMED`** pembagian kewenangan refund (Receptionist mengajukan, Admin menyetujui), aturan `WALK_IN` (DP 30% & pelunasan 70% dapat diselesaikan sekaligus saat kedatangan sebagai **dua transaksi terpisah**), `WHATSAPP` (DP 30% tenggat 6 jam), rumus & immutability snapshot harga; pencatatan rekomendasi **`PROPOSED`** (jam check-in `14.00`/check-out `12.00` `Asia/Jakarta`, *no-show cutoff* `23.00`, SLA verifikasi 2 jam & *grace window* 2 jam); penyeragaman penamaan tabel `rooms` & FK `room_unit_id` |
| 1.7 | 15 Desember 2026 | Koreksi final pra-Phase 2: (1) penetapan **`CONFIRMED`** aturan refund lengkap (Customer batal ≥ 24 jam sebelum check-in = refund 100%, < 24 jam = tidak ada refund, pembatalan properti = refund 100%, `no_show` DP 30% hangus, transaksi `REFUND` tersendiri, Receptionist mengajukan → Admin menyetujui/menolak, tercatat di `audit_logs`; SLA pemrosesan refund tetap `TBD`); (2) finalisasi keputusan skema MVP **`CONFIRMED`** (status reservasi `expired`, status kamar `cleaning`, tabel `notifications`, tabel `property_settings`, harga *nett* tanpa pajak/biaya tambahan, verifikasi email ditunda, **Cloudflare R2** sebagai pilihan object storage — kredensial & integrasi belum dilakukan); (3) mempertahankan status **`PROPOSED`** untuk jam `14.00`/`12.00`, `Asia/Jakarta`, *no-show cutoff* `23.00`, SLA pemeriksaan bukti 2 jam, & *grace window* 2 jam |

### Penanda Status
- **`CONFIRMED`**: Sudah ditetapkan secara eksplisit oleh pemilik proyek/produk atau berstatus `CONFIRMED` di `INAPKU_SYSTEM_SPECIFICATION.md` v1.1. **Dipertahankan utuh dan tidak boleh diubah menjadi `PROPOSED`/`TBD`.**
- **`PROPOSED`**: Rekomendasi rancangan yang sudah dirinci dan siap ditinjau, namun **belum menjadi keputusan final** sebelum disetujui.
- **`TBD` (*To Be Determined*)**: Belum diputuskan oleh pemilik produk/penginapan. Tidak boleh dikarang atau dikunci berdasarkan asumsi kerja.
- **`OUT OF SCOPE`**: Fitur di luar ruang lingkup MVP saat ini (termasuk payment gateway otomatis, aplikasi native, OTA, dynamic pricing, multi-cabang, smart lock, chatbot AI, akuntansi lengkap).

---

## Ringkasan Eksekutif Status Keputusan (v1.7)

| Kategori Status | Jumlah BR | Kode BR | Rincian |
|---|---:|---|---|
| **`CONFIRMED` (Penuh)** | **7** | `BR-01` – `BR-04`, `BR-09`, `BR-15`, `BR-17` | Baseline final + Single-Room (`BR-09`) + 5 status unit termasuk `cleaning` (`BR-15`) + Multi-Channel Reservation (`BR-17`) |
| **Parsial `CONFIRMED` + `PROPOSED`/`TBD`** | **11** | `BR-05`, `BR-06`, `BR-07`, `BR-10`, `BR-11`, `BR-12`, `BR-13`, `BR-14`, `BR-18`, `BR-19`, `BR-20` | Ketetapan inti MVP sudah **`CONFIRMED`** (DP 30%, tenggat 6 jam, verifikasi manual, pelunasan 70%, aturan refund 24 jam/properti/2-tahap + audit log, `no_show` DP hangus, `expired`, `property_settings`, harga *nett* & snapshot, tunda verifikasi email, tabel `notifications`, Cloudflare R2); rincian operasional (`14.00`/`12.00`/`Asia/Jakarta`/`23.00`, SLA bukti 2 jam, *grace window* 2 jam) tetap **`PROPOSED`**, dan SLA pemrosesan refund / harga resmi tetap **`TBD`** |
| **`PROPOSED`** | **1** | `BR-08` | Model satu properti & ubah harga khusus Admin (`PROPOSED`); harga resmi kamar tetap `TBD` |
| **`TBD`** | **1** | `BR-16` | Matriks hak akses 3 role (sisa sel `Sesuai kebijakan` menunggu konfirmasi final) |
| **Total** | **20** | **`BR-01` – `BR-20`** | Seluruh fondasi skema & transaksi inti MVP telah **`CONFIRMED`** dan siap masuk Phase 2 |

---

# 1. KEPUTUSAN YANG SUDAH `CONFIRMED`

> Seluruh ketetapan di bawah ini berstatus **`CONFIRMED`** dan **wajib dipertahankan** dalam seluruh perancangan database, API, dan UI.

## 1.1 Baseline `CONFIRMED` Sebelumnya (`BR-01` – `BR-04`)

### BR-01 — Pemilihan Tipe Kamar oleh Customer & Penetapan Unit oleh Receptionist
- **Kondisi & Ketetapan:** Customer memilih **`room_type_id` + tanggal** (bukan nomor kamar); **Receptionist menetapkan `room_unit_id`** saat menyetujui/mengonfirmasi reservasi (Spec §5.3, §6.3, §9.4, §20 No. 1).
- **Dampak:** `reservations.room_type_id NOT NULL`, `reservations.room_unit_id NULLABLE` saat `pending` dan wajib terisi saat `confirmed`.
- **Status:** **`CONFIRMED`**

### BR-02 — Status Awal `pending` & Konfirmasi Manual oleh Receptionist
- **Kondisi & Ketetapan:** Permintaan reservasi baru tersimpan dengan status awal **`pending`**. Receptionist memeriksa dan menyetujui atau menolak secara **manual** tanpa konfirmasi otomatis (Spec §5.3, §5.4, §6.4, §20 No. 2).
- **Dampak:** Default `reservations.status = 'pending'`, pencatatan `confirmed_by` dan `reservation_status_histories` wajib.
- **Status:** **`CONFIRMED`**

### BR-03 — Pencegahan *Double Booking* & Keamanan Reservasi Bersamaan (*Concurrency-Safe*)
- **Kondisi & Ketetapan:** Pengecekan kuota tipe kamar (saat buat `pending`) dan validasi bentrok unit kamar (saat penetapan/perubahan `room_unit_id`) wajib berjalan ulang di backend dalam transaksi PostgreSQL + locking (*concurrency-safe* via Prisma) (Spec §5.3, §9.4, §19.5).
- **Dampak:** Indeks komposit tanggal/status/unit, transaksi terkunci, dan penanganan `409 Conflict` di API/UI.
- **Status:** **`CONFIRMED`**

### BR-04 — Anti-IDOR, Registrasi Publik Khusus `customer`, & Kewajiban Notifikasi Hasil Konfirmasi
- **Kondisi & Ketetapan:** Registrasi publik selalu menghasilkan role `customer`; autentikasi memakai database-backed session (`sessions`) + HTTP-only cookie + `bcrypt`; Customer hanya mengakses data miliknya; hasil konfirmasi wajib menghasilkan notifikasi ke Customer (kanal notifikasi di `BR-20` masih `TBD`).
- **Status:** **`CONFIRMED`**

## 1.2 Keputusan Bisnis yang Disetujui Pemilik Proyek (`CONFIRMED` — v1.2 & v1.3)

| No. | Ketetapan (`CONFIRMED`) | Terkait | Status |
|---|---|---|---|
| **C-NEW-1** | **Persentase DP reservasi adalah 30% dari total harga reservasi** (dihitung dari `total_price` berbasis *price snapshot*). | `BR-10` | **`CONFIRMED`** |
| **C-NEW-2** | **Verifikasi pembayaran DP dilakukan secara manual oleh Receptionist** (unggahan bukti bukan pembayaran terverifikasi). | `BR-05`, `BR-10`, `BR-11` | **`CONFIRMED`** |
| **C-NEW-3** | **Tenggat pembayaran DP adalah 6 jam sejak reservasi dibuat** (`created_at + 6 jam`). | `BR-12` | **`CONFIRMED`** |
| **C-NEW-4** | **Jika Customer datang, DP 30% diperhitungkan dan sisa 70% dibayar saat check-in.** | `BR-10`, `BR-14` | **`CONFIRMED`** |
| **C-NEW-5** | **Jika Customer tidak datang sampai batas waktu kedatangan yang berlaku (`no_show`), DP 30% hangus dan tidak dikembalikan.** | `BR-06`, `BR-07`, `BR-13` | **`CONFIRMED`** |
| **C-NEW-6** | **Aturan pembatalan & refund (`CONFIRMED` v1.7):** (1) Pembatalan oleh Customer **minimal 24 jam sebelum check-in** → **refund 100%** dari pembayaran yang telah diterima; (2) Pembatalan oleh Customer **kurang dari 24 jam sebelum check-in** → **tidak ada refund (0%)**; (3) Pembatalan oleh **properti** (administratif) → **refund 100%** dari pembayaran yang telah diterima; (4) `no_show` tetap berbeda dari `cancelled` (**DP 30% hangus**); (5) Refund dicatat sebagai transaksi `REFUND` tersendiri; (6) Seluruh proses dicatat dalam **`audit_logs`**. *(SLA pemrosesan/transfer dana refund tetap **`TBD`**.)* | `BR-06`, `BR-07`, `BR-13` | **`CONFIRMED`** *(SLA proses refund `TBD`)* |
| **C-NEW-7** | **Satu reservasi hanya berlaku untuk satu unit kamar (*Single-Room Reservation*)**: Customer memilih 1 tipe kamar, Receptionist menetapkan maksimal 1 unit kamar (`room_unit_id`) setelah DP 30% terverifikasi; pemesanan beberapa kamar dilakukan melalui reservasi terpisah independen; group booking atomik (*all-or-nothing*) & tabel `reservation_items` tidak termasuk MVP (`OUT OF SCOPE`). | `BR-09` | **`CONFIRMED`** |
| **C-NEW-8** | **Multi-Channel Reservation (`booking_source`: `ONLINE`, `WALK_IN`, `WHATSAPP`)** dalam satu sistem & satu tabel `reservations`: `user_id` nullable (`WALK_IN`/`WHATSAPP`), identitas tamu (`guest_name`, `guest_phone`, `guest_email` opsional) wajib tersimpan, `created_by` (FK `users.id`) mencatat akun pembuat, sumber permanen/tidak diubah sembarangan, mengikuti single-room `BR-09` & aturan pembayaran MVP yang sama. | `BR-17` | **`CONFIRMED`** |
| **C-NEW-9** | **Pembagian kewenangan refund & audit log:** **Receptionist mengajukan** permohonan refund (khusus `cancelled` yang memenuhi syarat refund dan sudah memiliki pembayaran terverifikasi), **Admin menyetujui atau menolak** transaksi `REFUND` tersendiri tersebut, dan **seluruh proses dicatat dalam `audit_logs`**. | `BR-07`, `BR-13`, `BR-16` | **`CONFIRMED`** |
| **C-NEW-10** | **Aturan pembayaran per kanal (`WALK_IN` & `WHATSAPP`):** Pada **`WALK_IN`**, pembayaran DP 30% dan pelunasan 70% **dapat diselesaikan sekaligus saat kedatangan sebagai dua transaksi terpisah** (`DP` + `FINAL_SETTLEMENT`); pada **`WHATSAPP`**, berlaku DP 30% dengan tenggat 6 jam sejak reservasi dibuat. | `BR-10`, `BR-12`, `BR-17` | **`CONFIRMED`** |
| **C-NEW-11** | **Aturan perhitungan, snapshot, & harga nett MVP:** Total harga kamar = **harga per malam × jumlah malam**, disimpan sebagai **snapshot harga ketika reservasi dibuat**, **harga reservasi lama tidak berubah** ketika tarif tipe kamar diperbarui oleh Admin, dan untuk MVP berlaku **harga nett tanpa pajak dan biaya tambahan**. | `BR-08`, `BR-19` | **`CONFIRMED`** *(harga resmi pengganti `DUMMY` tetap `TBD`)* |
| **C-NEW-12** | **Finalisasi keputusan skema MVP & object storage (`CONFIRMED` v1.7):** Gunakan status reservasi **`expired`** (`BR-06`), status fisik kamar **`cleaning`** (`BR-15`), tabel **`notifications`** (`BR-20`), tabel **`property_settings`** untuk konfigurasi properti & jam operasional (`BR-14`), **verifikasi email ditunda** untuk MVP (`BR-18`), dan **Cloudflare R2** sebagai pilihan object storage untuk implementasi upload bukti pembayaran berikutnya *(konfigurasi kredensial dan integrasi upload belum dilakukan)*. | `BR-06`, `BR-11`, `BR-14`, `BR-15`, `BR-18`, `BR-20` | **`CONFIRMED`** |

---

# 2. RINCIAN KEPUTUSAN PEMBAYARAN, RESERVASI, & NO-SHOW (`BR-05` – `BR-13`)

### BR-05 — Metode Pembayaran & Verifikasi Manual per Tahap
- **Permasalahan:** Menetapkan metode pembayaran pada tahap DP (sebelum kedatangan) vs pelunasan saat check-in, serta peran verifikasi manual Receptionist.
- **Kondisi saat ini:** Verifikasi pembayaran DP manual oleh Receptionist kini **`CONFIRMED`** (`C-NEW-2`); payment gateway otomatis tetap **`OUT OF SCOPE`** (Spec §2.2); pemetaan metode per tahap dirinci sebagai **`PROPOSED`**.
- **Aturan & Rekomendasi:**
  - **Tahap DP 30% (sebelum kedatangan):** hanya metode non-tunai — **`bank_transfer`** (transfer bank) dan **`qris`**.
  - **Tahap Pelunasan 70% (saat check-in):** **`cash`** (tunai), **`bank_transfer`**, atau **`qris`** sesuai operasional penginapan.
  - **Verifikasi:** Receptionist memverifikasi seluruh pembayaran secara **manual** (`CONFIRMED` untuk DP; `PROPOSED` untuk pelunasan).
  - **Payment gateway otomatis:** **`OUT OF SCOPE`** pada MVP.
- **Alasan & Konsekuensi:**
  - *Alasan:* Tamu yang memesan dari jarak jauh sebelum kedatangan membayar DP lewat transfer/QRIS, sementara saat tiba di lokasi tamu dapat melunasi dengan tunai maupun non-tunai.
  - *Konsekuensi:* Staf wajib memeriksa mutasi bank/QRIS secara manual sebelum menekan verifikasi; enum metode tetap 3 nilai (`CASH`, `BANK_TRANSFER`, `QRIS`), namun validasi backend membatasi `CASH` hanya untuk pelunasan di lokasi (atau *walk-in* `BR-17`), bukan DP online.
- **Dampak:** DB (enum `PaymentMethod`: `CASH`, `BANK_TRANSFER`, `QRIS`); API (validasi metode per `transaction_type`); UI (Customer hanya melihat opsi transfer bank/QRIS untuk DP 30%; Receptionist melihat 3 metode saat pelunasan check-in); Operasional (verifikasi kas terpisah antara pra-kedatangan dan front-desk).
- **Status:** **Parsial `CONFIRMED`** (verifikasi manual DP oleh Receptionist `CONFIRMED`; payment gateway `OUT OF SCOPE`; pemetaan metode per tahap **`PROPOSED`**)

---

### BR-06 — Definisi & State Machine Status Reservasi (Termasuk Analisis `expired` & Aturan `no_show`)
- **Permasalahan:** (1) Menentukan apakah kedaluwarsa tenggat DP 6 jam memerlukan status baru `expired` atau memakai status `cancelled`; (2) menetapkan aturan `no_show` beserta perpanjangan deadline dan pelepasan unit; (3) menjaga pemisahan ketat antara `reservations.status` dan `reservations.payment_status`.
- **Kondisi saat ini:** `pending`, `confirmed`, `rejected` sudah **`CONFIRMED`**; `cancelled`, `checked_in`, `checked_out`, `no_show` berstatus **`PROPOSED`**. Aturan kedaluwarsa 6 jam (`BR-12`) memunculkan evaluasi status `expired`.

#### Analisis: Apakah Status Baru `expired` Diperlukan atau Menggunakan `cancelled`?
| Kriteria Evaluasi | Opsi A — Menambah Status `expired` (8 Status) *(Rekomendasi)* | Opsi B — Menggunakan `cancelled` + `cancel_source = SYSTEM_EXPIRED` (7 Status) |
|---|---|---|
| **Kejelasan Semantik & UI** | Sangat jelas: Customer & staf langsung membedakan "Kedaluwarsa (DP tidak dibayar dalam 6 jam)" vs "Dibatalkan (keputusan eksplisit Customer/staf)" tanpa membaca catatan alasan. | Memerlukan logika tambahan di UI untuk membedakan label pembatalan vs kedaluwarsa dari kolom `cancellation_reason`/`cancel_source`. |
| **Pemisahan Risiko Refund** | Reservasi `expired` **dijamin** belum pernah diverifikasi DP-nya (`unpaid`), sehingga tidak pernah memicu proses refund; sedangkan `cancelled` bisa berasal dari `confirmed` (sudah bayar DP 30% → perlu cek refund). | Laporan & query audit refund harus selalu memfilter `status = 'cancelled' AND cancel_source != 'SYSTEM_EXPIRED'`. |
| **Analitik Funnel Bisnis** | Laporan Admin langsung menampilkan rasio *unpaid timeout* (`expired`) vs pembatalan nyata (`cancelled`) tanpa *grouping* kolom tambahan. | Memerlukan query kondisional pada kolom alasan/sumber. |
| **Dampak Perubahan Enum** | Menambah 1 nilai pada enum `ReservationStatus` Spec §5.4 (dari 7 menjadi 8); perubahan ringan karena schema Prisma belum dibuat (masih Phase 1). | Tidak mengubah daftar 7 status di Spec §5.4. |

**Keputusan Final (`CONFIRMED` v1.7):** **Opsi A — Menambahkan `expired` sebagai status terminal ke-8 telah `CONFIRMED`** sebagai keputusan implementasi skema MVP. Status `expired` memisahkan secara bersih *unpaid timeout* 6 jam dari pembatalan eksplisit (`cancelled`).

#### Definisi 8 Status Reservasi (Terpisah dari Status Pembayaran)
| Status Reservasi | Label UI | Status Keputusan | Memblokir Kuota/Unit? | Terminal? | Makna Operasional |
|---|---|---|---|---|---|
| `pending` | Menunggu Konfirmasi | `CONFIRMED` | **Ya** (kuota tipe kamar) | Tidak | Permintaan baru dikirim Customer; mencakup masa tunggu kirim bukti DP (6 jam) **dan** masa penahanan sementara saat bukti menunggu verifikasi Receptionist (`payment_status = awaiting_verification`) |
| `confirmed` | Dikonfirmasi | `CONFIRMED` | **Ya** (unit spesifik `room_unit_id`) | Tidak | Pembayaran DP 30% sudah diverifikasi manual oleh Receptionist **dan** unit kamar (`room_unit_id`) telah ditetapkan |
| `rejected` | Ditolak | `CONFIRMED` | Tidak | **Ya** | Permintaan ditolak manual oleh Receptionist dengan alasan wajib (mis. ketersediaan tidak memungkinkan) |
| `expired` | Kedaluwarsa | **`CONFIRMED`** *(v1.7)* | Tidak | **Ya** | Customer belum mengirim bukti DP 30% hingga melewati tenggat 6 jam (`dp_due_at`), sehingga kuota tipe kamar otomatis dilepas |
| `cancelled` | Dibatalkan | **`CONFIRMED`** *(v1.7)* | Tidak | **Ya** | Dibatalkan sebelum menginap: **pengajuan Customer** (`cancellation_source = CUSTOMER`: ≥ 24 jam sebelum check-in = refund 100%, < 24 jam = tidak ada refund) atau **pembatalan properti/administratif oleh Receptionist** (`cancellation_source = RECEPTIONIST_ADMIN`, wajib alasan, refund 100% dari pembayaran diterima) |
| `checked_in` | Sedang Menginap | `PROPOSED` *(pelunasan 70% `CONFIRMED`)* | **Ya** (unit spesifik + fisik) | Tidak | Tamu tiba, DP 30% diperhitungkan & pelunasan sisa 70% dibayar saat check-in, dan unit fisik berubah `occupied` |
| `checked_out` | Selesai | `PROPOSED` | Tidak | **Ya** | Tamu selesai menginap; unit masuk status `cleaning` (`BR-15` **`CONFIRMED`**) |
| `no_show` | Tidak Hadir | `PROPOSED` *(DP 30% hangus `CONFIRMED`)* | Tidak | **Ya** | Tamu berstatus `confirmed` tidak check-in sampai melewati `arrival_deadline_at` (usulan awal `23.00` waktu lokal properti `PROPOSED`, dapat diperpanjang staf dengan audit); **unit dilepaskan** dan **DP 30% hangus serta tidak dikembalikan (`CONFIRMED`)** |

#### Pemisahan Tegas `cancelled` vs `no_show`
| Aspek Perbedaan | `cancelled` (Dibatalkan) | `no_show` (Tidak Hadir) |
|---|---|---|
| **Pemicu** | Pengajuan pembatalan eksplisit oleh **Customer** sebelum menginap **atau** pembatalan oleh **properti/administratif Receptionist** | Tamu `confirmed` tidak hadir hingga melewati `arrival_deadline_at` (tanpa pembatalan sebelumnya) |
| **Status Asal yang Sah** | `pending` atau `confirmed` *(tidak boleh dari `checked_in`)* | Hanya `confirmed` |
| **Pelepasan Kuota / Unit** | Kuota/unit dilepaskan seketika saat pembatalan | Unit dilepaskan seketika setelah `no_show` agar dapat dijual kembali bila tidak konflik |
| **Status DP 30% & Refund (`CONFIRMED`)** | Customer batal **≥ 24 jam** sebelum check-in: **refund 100%** dari pembayaran diterima; Customer batal **< 24 jam**: **tidak ada refund (0%)**; pembatalan oleh **properti**: **refund 100%** dari pembayaran diterima. Dicatat sebagai transaksi `REFUND` tersendiri (Receptionist mengajukan → Admin menyetujui/menolak) + `audit_logs` | **DP 30% hangus dan tidak dikembalikan (`CONFIRMED`)**; sistem **menolak** pencatatan `REFUND` untuk `no_show` |
| **Jejak Audit** | Wajib membedakan `cancellation_source` (`CUSTOMER` vs `RECEPTIONIST_ADMIN`), `cancelled_by`, `cancelled_at`, `cancellation_reason`, dan `audit_logs` | Wajib mencatat `arrival_deadline_at` (termasuk audit perpanjangan jika pernah diperpanjang staf) dan aktor transisi (`SYSTEM` / `USER`) |

#### Aturan `no_show`
1. Setiap reservasi `confirmed` memiliki `arrival_deadline_at` pada tanggal `check_in`.
2. **Usulan awal (`PROPOSED`, bukan keputusan operasional final):** pukul **23.00 waktu lokal properti** (disimpan di konfigurasi `property_settings`, bukan nilai hardcoded). Kebijakan kedatangan terlambat tetap **`TBD`**.
3. Jika tamu belum check-in melewati `arrival_deadline_at`, sistem mengubah `reservations.status` menjadi **`no_show`** (dengan aktor sistem tercatat pada histori).
4. **Perpanjangan deadline oleh Receptionist (`PROPOSED`):** Sebelum `no_show` terjadi, Receptionist dapat memperpanjang `arrival_deadline_at` dengan **alasan wajib** dan **jejak audit** (`deadline_extended_by`, `deadline_extended_at`, `deadline_extension_reason` + catatan histori).
5. **Pelepasan unit (`PROPOSED`):** Begitu reservasi menjadi `no_show`, `room_unit_id` dilepas dari jadwal blokir aktif sehingga unit dapat dijual/ditetapkan kembali ke tamu lain jika tidak ada konflik jadwal.
6. **Status dana DP 30% saat `no_show` (`CONFIRMED`):** **DP 30% hangus dan tidak dikembalikan.** `reservations.payment_status` tetap `dp_paid` (tanpa hak transisi ke `partially_refunded`/`refunded`), dan backend **wajib menolak** pencatatan transaksi `REFUND` pada reservasi berstatus `no_show`.

#### Matriks Transisi State Machine Reservasi Eksplisit (v1.3)
| Dari Status | Ke Status | Aktor | Prasyarat / Validasi Backend | Efek Samping & Audit |
|---|---|---|---|---|
| *(baru)* | `pending` | Customer (`CONFIRMED`) | Tanggal valid, tamu ≤ kapasitas, kuota tipe tersedia (*concurrency-safe*) | Hitung snapshot `total_price`, `dp_amount` (30%), `remaining_amount` (70%), set `dp_due_at = created_at + 6 jam` (`CONFIRMED`), `payment_status = unpaid`, catat histori |
| `pending` | `expired` | Sistem (Scheduled Job / *Lazy Check*) | `NOW() > dp_due_at` **DAN** `payment_status === 'unpaid'` (*skip* jika `awaiting_verification`) | Lepas kuota tipe kamar, catat histori (`actor_type = SYSTEM`, alasan kedaluwarsa DP 6 jam), picu notifikasi |
| `pending` | `confirmed` | Receptionist (`CONFIRMED`) | Bukti DP 30% **diverifikasi (`verified`)** dalam transaksi yang sama + `room_unit_id` valid & bebas bentrok (*concurrency-safe*) | Set `room_unit_id`, `confirmed_by`, `arrival_deadline_at` (konfigurasi, usulan awal `23.00` `PROPOSED`), `payment_status = dp_paid`, catat histori, picu notifikasi |
| `pending` | `rejected` | Receptionist (`CONFIRMED`) | Alasan penolakan wajib | Lepas kuota tipe kamar, catat `confirmed_by`/histori + alasan, picu notifikasi |
| `pending` | `cancelled` | **Customer** (milik sendiri, `CONFIRMED`) atau **Receptionist** (administratif, `PROPOSED`) | Jika `awaiting_verification`, transaksi DP `pending_verification` ditutup/ditolak agar tidak race condition dengan verifikasi staf; alasan wajib untuk pembatalan administratif | Lepas kuota tipe kamar; catat `cancellation_source` (`CUSTOMER` / `RECEPTIONIST_ADMIN`), `cancelled_by`, `cancelled_at`, `cancellation_reason`, histori |
| `confirmed` | `checked_in` | Receptionist (`PROPOSED`) | `room_unit_id` terisi, unit fisik `available`; DP 30% diperhitungkan & pelunasan sisa 70% dicatat saat check-in (`CONFIRMED`) → `payment_status = paid` | Catat `checked_in_at`/`checked_in_by`, ubah `rooms.status -> occupied`, catat histori |
| `confirmed` | `cancelled` | **Customer** (pengajuan pembatalan sebelum menginap, `CONFIRMED`) atau **Receptionist** (pembatalan properti/administratif, `CONFIRMED`) | Reservasi belum `checked_in`; alasan pembatalan wajib; bila DP 30% sudah `verified`: Customer batal ≥ 24 jam sebelum check-in atau pembatalan properti → memenuhi syarat **refund 100%** (diajukan Receptionist → disetujui/ditolak Admin); Customer batal < 24 jam → **tidak ada refund (0%)** (`CONFIRMED`) | Lepas `room_unit_id` dari jadwal aktif; catat `cancellation_source` (`CUSTOMER` / `RECEPTIONIST_ADMIN`), `cancelled_by`, `cancelled_at`, `cancellation_reason`, histori, `audit_logs`, picu notifikasi |
| `confirmed` | `no_show` | Sistem (Scheduled Job / *Lazy Check*) atau Receptionist | `NOW() > arrival_deadline_at` dan belum `checked_in` | Lepas `room_unit_id` agar dapat dijual kembali bila tidak konflik, catat histori; **DP 30% hangus & tidak dikembalikan (`CONFIRMED`)** |
| `checked_in` | `checked_out` | Receptionist (`PROPOSED`) | Reservasi `checked_in` | Catat `checked_out_at`/`checked_out_by`, ubah `rooms.status -> cleaning` (`BR-15` **`CONFIRMED`**), catat histori |

```mermaid
stateDiagram-v2
    [*] --> pending : Customer kirim permintaan [CONFIRMED]\n(dp_due_at = created_at + 6 jam)
    pending --> expired : Lewat 6 jam & unpaid [CONFIRMED]\n(Skip jika awaiting_verification)
    pending --> confirmed : Receptionist verifikasi DP 30% + tetapkan unit [CONFIRMED]
    pending --> rejected : Receptionist tolak permintaan + alasan [CONFIRMED]
    pending --> cancelled : Customer (pengajuan) / Receptionist (properti) batal\n[cancellation_source wajib tercatat]
    confirmed --> checked_in : Tamu datang + DP diperhitungkan & sisa 70% dibayar [CONFIRMED]
    confirmed --> cancelled : Customer batal (>=24j refund 100%, <24j 0%)\natau Properti batal (refund 100%) [CONFIRMED]\n(Unit dilepas; refund 2-tahap + audit_logs)
    confirmed --> no_show : Lewat arrival_deadline_at (usulan 23.00 PROPOSED)\n(Unit dilepas; DP 30% HANGUS CONFIRMED)
    checked_in --> checked_out : Check-out -> unit cleaning [CONFIRMED]
    expired --> [*]
    rejected --> [*]
    cancelled --> [*]
    no_show --> [*]
    checked_out --> [*]
```

- **Status:** **Parsial `CONFIRMED`** (`pending`/`confirmed`/`rejected`/`expired`/`cancelled`, aturan refund 24 jam & pembatalan properti, pelunasan 70% saat check-in, & DP 30% hangus saat `no_show` **`CONFIRMED`**; batas awal `23.00` & perpanjangan deadline **`PROPOSED`**; kebijakan kedatangan terlambat & SLA pemrosesan refund **`TBD`**)

---

### BR-07 — Pemisahan Payment Record, Verifikasi, & Agregat `payment_status` (Termasuk Refund Sebagian/Penuh)
- **Permasalahan:** Memisahkan secara tegas antara (1) catatan transaksi pembayaran individual (`payments`), (2) status verifikasi masing-masing transaksi, dan (3) status pembayaran agregat pada `reservations`, serta mendukung status menunggu verifikasi dan refund sebagian/penuh.
- **Kondisi saat ini:** Spec §5.5 mengusulkan `unpaid`/`partial`/`paid`/`refunded`/`failed`, namun belum memiliki status menunggu verifikasi bukti transfer maupun pemisahan 2 lapis (`CF-04`).

#### Lapis 1 — Payment Record Individual (`payments` — Immutable Ledger)
Setiap aksi pembayaran atau pengembalian dana membuat **1 baris baru** (tidak menimpa record lama demi jejak audit):
- **`payments.transaction_type` (`PROPOSED`):**
  - `DP`: pembayaran uang muka 30% (`amount === reservation.dp_amount_snapshot`).
  - `FINAL_SETTLEMENT`: pelunasan sisa 70% saat check-in (`amount === reservation.remaining_amount_snapshot`).
  - `REFUND`: **transaksi refund tersendiri (`CONFIRMED`)** (bukan menimpa/menghapus baris `DP` atau `FINAL_SETTLEMENT`) dengan `0 < amount <= total_paid - total_refunded`. **Field wajib transaksi `REFUND`:** nominal (`amount`), alasan (`refund_reason`/`notes`), petugas pengaju (`requested_by` — Receptionist), petugas penyetuju (`approved_by`, `approved_at` — Admin), serta waktu pencatatan (`recorded_at`/`paid_at`), metode, nomor referensi untuk non-tunai, dan entri **`audit_logs`**. **Validasi ketat (`CONFIRMED`):** transaksi `REFUND` hanya diizinkan pada reservasi berstatus `cancelled` yang memenuhi aturan refund (Customer batal ≥ 24 jam sebelum check-in = 100%, pembatalan properti = 100%; Customer batal < 24 jam = 0%/ditolak) dan **wajib ditolak pada reservasi berstatus `no_show`** karena DP 30% hangus.
- **`payments.verification_status`:**
  - `pending_verification`: bukti pembayaran non-tunai dikirim oleh Customer, **belum terverifikasi** (`verified_by = NULL`, **tidak** dihitung sebagai uang masuk).
  - `pending_approval` (**`CONFIRMED`** untuk `REFUND`): pengajuan transaksi `REFUND` oleh Receptionist yang menunggu persetujuan atau penolakan Admin (`requested_by` terisi, `approved_by = NULL`, belum memotong saldo).
  - `verified`: diverifikasi manual oleh Receptionist (`DP`/`FINAL_SETTLEMENT`) atau disetujui oleh Admin (`REFUND`, `approved_by` & `approved_at` wajib terisi); **dihitung** dalam `total_paid` / `total_refunded`.
  - `rejected`: bukti pembayaran DP ditolak oleh Receptionist atau pengajuan `REFUND` ditolak oleh Admin (`rejection_reason` wajib terisi); **tidak** dihitung dalam saldo.
  - `void`: pembatalan entri yang sudah terlanjur `verified` karena salah input oleh Admin (`void_reason` wajib, tanpa hard delete).

#### Lapis 2 — Status Pembayaran Agregat pada Reservasi (`reservations.payment_status`)
Diperbarui secara **atomik di dalam transaksi PostgreSQL** mengikuti formula:
- `total_paid = SUM(amount WHERE type IN ('DP','FINAL_SETTLEMENT') AND verification_status = 'verified')`
- `total_refunded = SUM(amount WHERE type = 'REFUND' AND verification_status = 'verified')`
- `has_pending_dp = EXISTS(payments WHERE type = 'DP' AND verification_status = 'pending_verification')`

| `reservations.payment_status` | Label UI | Kondisi Penentuan | Makna pada Alur MVP |
|---|---|---|---|
| `unpaid` | Belum Dibayar | `total_paid == 0` dan `!has_pending_dp` | Awal reservasi dibuat, atau bukti DP ditolak dan Customer belum unggah ulang |
| `awaiting_verification` | Menunggu Verifikasi DP | `total_paid == 0` dan `has_pending_dp` | Customer sudah mengirim bukti DP 30% sebelum tenggat; **menahan** reservasi dari `expired` otomatis sementara menunggu pemeriksaan Receptionist |
| `dp_paid` *(pemetaan `partial`)* | DP 30% Terverifikasi | `total_paid == dp_amount` (`0 < total_paid < total_price`) dan `total_refunded == 0` | DP 30% valid & terverifikasi Receptionist; sisa 70% dibayar saat check-in (`CONFIRMED`). **Jika `reservation.status === 'no_show'`, DP 30% hangus & tidak dapat direfund (`CONFIRMED`)** |
| `paid` | Lunas | `total_paid == total_price` dan `total_refunded == 0` | DP 30% diperhitungkan + pelunasan 70% saat check-in telah terverifikasi (`CONFIRMED`) |
| `partially_refunded` | Refund Sebagian | `total_paid > 0` dan `0 < total_refunded < total_paid` | Sebagian dana terverifikasi dikembalikan melalui transaksi `REFUND` tersendiri yang disetujui Admin *(dukungan ledger untuk skenario koreksi/kebijakan masa depan)* |
| `refunded` | Dikembalikan Penuh | `total_paid > 0` dan `total_refunded == total_paid` | Seluruh (100%) pembayaran yang telah diterima dikembalikan melalui transaksi `REFUND` tersendiri yang diajukan Receptionist & disetujui Admin (**`CONFIRMED`**: Customer batal ≥ 24 jam sebelum check-in atau pembatalan properti) |

#### State Machine Pembayaran Eksplisit (v1.7 — Konsisten dengan Aturan Refund `CONFIRMED` & `no_show`)
```mermaid
stateDiagram-v2
    [*] --> unpaid : Reservasi pending dibuat
    unpaid --> awaiting_verification : Customer unggah bukti DP 30%\n[payments DP: pending_verification]
    awaiting_verification --> dp_paid : Receptionist verifikasi DP 30% [CONFIRMED]\n[payments DP: verified]
    awaiting_verification --> unpaid : Bukti ditolak (tidak valid + alasan)\natau reservasi pending dibatalkan sebelum verifikasi
    dp_paid --> paid : Customer datang & sisa 70% dibayar saat check-in [CONFIRMED]\n[payments FINAL_SETTLEMENT: verified]
    dp_paid --> refunded : status=cancelled & memenuhi syarat refund 100% [CONFIRMED]\n(Customer >=24j sebelum check-in / Pembatalan properti)\n[REFUND: pending_approval (Receptionist) -> verified (Admin) + audit_logs]
    dp_paid --> partially_refunded : Skenario koreksi/refund parsial [dukungan ledger]\n[REFUND tersendiri disetujui Admin]
    paid --> refunded : Pembatalan properti/koreksi pasca-lunas [CONFIRMED]\n[REFUND 100% diajukan Receptionist -> disetujui Admin + audit_logs]
    paid --> partially_refunded : Koreksi parsial pasca-lunas [dukungan ledger]
    partially_refunded --> refunded : Catat sisa transaksi REFUND hingga penuh
    dp_paid --> [*] : Jika status=no_show (DP 30% HANGUS) atau\nCustomer batal <24j (0% refund) [CONFIRMED]\n(Transaksi REFUND WAJIB DITOLAK)
    refunded --> [*]
```

- **Aturan Konsistensi Wajib (`BR-06` ↔ `BR-07`):**
  - Jika `reservation.status === 'no_show'` → **tidak boleh** membuat transaksi `REFUND`; `payment_status` berhenti di `dp_paid` (DP 30% hangus **`CONFIRMED`**).
  - Jika `reservation.status === 'cancelled'` dengan `cancellation_source === 'CUSTOMER'` dan selisih waktu `< 24 jam` sebelum check-in → **tidak ada refund (0%)** (`CONFIRMED`); sistem menolak pengajuan `REFUND`.
  - Jika `reservation.status === 'cancelled'` dengan (`cancellation_source === 'CUSTOMER'` dan selisih waktu `>= 24 jam` sebelum check-in) **atau** `cancellation_source === 'RECEPTIONIST_ADMIN'` (pembatalan properti) → memenuhi syarat **refund 100%** dari pembayaran diterima (`CONFIRMED`); Receptionist mengajukan `REFUND` (`pending_approval`) → Admin menyetujui (`verified`) atau menolak (`rejected`), seluruhnya tercatat di `audit_logs`.
  - Jika `reservation.status === 'cancelled'` saat `payment_status === 'awaiting_verification'` → record `DP` `pending_verification` ditutup/ditolak agar `payment_status` kembali `unpaid` (tanpa saldo terbayar), dan `needs_payment_reconciliation = true` (`PROPOSED`).
- **Alasan & Konsekuensi:** Memisahkan `payments` (ledger), status verifikasi/approval, dan `reservations.payment_status` mencegah bukti transfer yang belum diperiksa dianggap sebagai dana masuk, memastikan DP `no_show` maupun pembatalan `< 24 jam` tidak salah direfund, dan menjaga setiap refund memiliki transaksi tersendiri + persetujuan Admin + `audit_logs`.
- **Dampak:** DB (kolom `reservations.payment_status`, `payments.transaction_type`, `payments.verification_status`, `verified_by`, `verified_at`, `requested_by`, `approved_by`, `approved_at`, `recorded_by`, `recorded_at`, `rejection_reason`, `refund_reason`, `idempotency_key`, + `audit_logs`); API (semua perubahan saldo dalam `prisma.$transaction`, menolak `REFUND` pada `no_show` & pembatalan Customer `< 24 jam` dengan HTTP `400/422`); UI (Customer melihat status "Menunggu Verifikasi DP" / "DP 30% Terverifikasi" / "Bukti Ditolak + alasan" / "Refund Menunggu Persetujuan Admin" / "Dikembalikan Penuh"; pada `no_show` tampil keterangan "DP 30% hangus sesuai ketentuan"); Operasional (audit kas, pembatalan, & verifikasi akurat).
- **Status:** **Parsial `CONFIRMED`** *(verifikasi manual DP, pelunasan 70% saat check-in, DP 30% hangus saat `no_show`, aturan refund 100% / 0%, transaksi `REFUND` tersendiri, alur Receptionist mengajukan → Admin menyetujui/menolak, & `audit_logs` **`CONFIRMED`**; SLA pemrosesan refund tetap **`TBD`**; `void` tetap **`PROPOSED`**)*

---

### BR-08 — Model Satu Properti & Kewenangan Admin Mengubah Harga
- **Permasalahan:** Mengunci skala satu properti tunggal dan pembatasan ubah harga hanya untuk Admin.
- **Kondisi saat ini:** Multi-cabang **`OUT OF SCOPE`**; satu properti & ubah harga khusus Admin **`PROPOSED`** (Spec §20 No. 19–20). Harga di landing page tetap `DUMMY`.
- **Rekomendasi, Alasan, & Konsekuensi:** Satu properti tunggal; hanya Admin mengubah `room_types.price_per_night`; transaksi lama terlindungi `price_per_night_snapshot` (`BR-19`). Konsekuensi: skema tanpa tabel `properties`; perubahan harga tidak pernah mengubah `dp_amount_snapshot` maupun `remaining_amount_snapshot` pada reservasi lama.
- **Status:** **`PROPOSED`** *(harga kamar resmi tetap **`TBD`**)*

---

### BR-09 — Satu Reservasi untuk Satu Unit Kamar (*Single-Room Reservation*)
- **Permasalahan:** Apakah satu reservasi berlaku untuk satu unit kamar (*single-room*) atau multi-kamar dalam satu transaksi.
- **Kondisi saat ini:** **Final (`CONFIRMED` pada v1.4)** — disetujui oleh pemilik proyek.
- **Ketetapan Final (`CONFIRMED`):**
  1. **Satu reservasi hanya berlaku untuk satu unit kamar** (1 record `reservations` = 1 pemesanan 1 kamar).
  2. Customer hanya memilih **satu tipe kamar** (`room_type_id`) dan rentang tanggal check-in/check-out dalam satu reservasi.
  3. Receptionist menetapkan **maksimal satu unit kamar** (`room_unit_id`, `NULL` selama belum ditetapkan) setelah DP 30% terverifikasi secara *concurrency-safe*.
  4. Jika Customer membutuhkan beberapa kamar, Customer membuat **reservasi terpisah** untuk setiap kamar.
  5. Setiap reservasi bersifat **independen** — memiliki nomor/kode reservasi, status, DP 30%, pelunasan 70%, pembatalan, refund, `no_show`, dan riwayat transaksi masing-masing.
  6. **Group booking atomik (*all-or-nothing*) tidak termasuk ruang lingkup MVP (`OUT OF SCOPE`)** — reservasi-reservasi terpisah tidak dijamin berhasil secara atomik sebagai satu paket.
- **Dampak:**
  - *Database:* Tidak membutuhkan tabel `reservation_items` untuk MVP; `reservations.room_type_id` (`NOT NULL`) dan `reservations.room_unit_id` (`NULLABLE`, FK `rooms.id`) berada langsung pada `reservations`. Validasi overlap memakai interval *half-open* `[check_in_date, check_out_date)`.
  - *API:* Payload flat 1 kamar per request (`POST /api/customer/reservations`, verifikasi DP & penetapan 1 unit).
  - *UI:* Form reservasi Customer hanya memilih 1 tipe kamar tanpa input jumlah kamar, disertai keterangan bahwa pemesanan beberapa kamar memerlukan reservasi terpisah; Receptionist menetapkan maksimal 1 unit per reservasi; Admin memantau & melaporkan 1 reservasi = 1 unit.
- **Status:** **`CONFIRMED`** *(berubah dari `TBD` pada v1.4)*

---

### BR-10 — Skema Pembayaran DP 30% + Pelunasan 70% Saat Check-in (Tanpa Cicilan Tambahan) `[Blocker Phase 2]`
- **Permasalahan:** Mengunci skema pembayaran DP, pelunasan sisa saat check-in, dan larangan cicilan tambahan untuk MVP.
- **Kondisi saat ini:**
  - **DP 30% dari total harga reservasi:** **`CONFIRMED`** (`C-NEW-1`).
  - **Verifikasi pembayaran DP manual oleh Receptionist:** **`CONFIRMED`** (`C-NEW-2`).
  - **Jika Customer datang, DP 30% diperhitungkan dan sisa 70% dibayar saat check-in:** **`CONFIRMED`** (`C-NEW-4`).
  - **Tanpa cicilan tambahan di MVP:** **`PROPOSED`**.
- **Aturan & Rekomendasi:**
  1. Customer wajib membayar **DP 30%** dari `total_price` snapshot reservasi (`CONFIRMED`) untuk dapat dikonfirmasi oleh Receptionist.
  2. Jika Customer datang, **DP 30% diperhitungkan** dan **sisa 70%** (`remaining_amount = total_price - dp_amount`) dibayar serta dicatat oleh Receptionist **saat check-in** (`CONFIRMED`).
  3. **Tidak ada cicilan tambahan** untuk MVP — hanya 2 tahap pembayaran valid (`DP 30%` dan `FINAL_SETTLEMENT 70%`) (`PROPOSED`).
- **Alasan & Konsekuensi:**
  - *Alasan:* Sesuai praktik umum penginapan lokal (mengikat keseriusan tamu dengan DP 30% sambil memberi kenyamanan melunasi 70% saat tiba), tanpa kerumitan melacak cicilan ke-1/2/3/dst.
  - *Konsekuensi:* Setiap reservasi harus menyimpan snapshot `dp_amount_snapshot` dan `remaining_amount_snapshot` agar konsisten saat check-in; saat check-in Receptionist mencatat pelunasan 70%.
- **Dampak:** DB (`reservations.dp_amount_snapshot`, `reservations.remaining_amount_snapshot`, `payments.transaction_type` `DP`/`FINAL_SETTLEMENT`); API (validasi exact amount untuk `DP` 30% dan `FINAL_SETTLEMENT` 70%); UI (Summary Panel Customer menampilkan rincian Total, DP 30% sekarang, dan Sisa 70% saat check-in; Modal Check-in Receptionist menyertakan pencatatan pelunasan 70%); Operasional (alur kas 2 tahap terstandar).
- **Status:** **Parsial `CONFIRMED`** (DP 30%, verifikasi manual Receptionist, & DP diperhitungkan + sisa 70% dibayar saat check-in **`CONFIRMED`**; tanpa cicilan tambahan MVP **`PROPOSED`**)

---

### BR-11 — Bukti Pembayaran Non-Tunai Wajib, Penanganan Bukti Tidak Valid, & Object Storage Cloudflare R2
- **Permasalahan:** Menetapkan kewajiban kirim bukti pembayaran non-tunai oleh Customer, jaminan bahwa unggahan bukti ≠ terverifikasi, pilihan object storage, serta alur penolakan bukti tidak valid.
- **Kondisi saat ini:** Verifikasi DP manual oleh Receptionist **`CONFIRMED`**; pilihan object storage **Cloudflare R2** **`CONFIRMED` (v1.7)** *(konfigurasi kredensial dan integrasi upload belum dilakukan)*; kewajiban unggah bukti non-tunai oleh Customer, alur bukti tidak valid, & *grace window* **2 jam** setelah penolakan tetap **`PROPOSED`**.
- **Aturan & Rekomendasi:**
  1. **Wajib bukti untuk non-tunai:** Customer wajib mengirim bukti pembayaran (gambar/PDF tervalidasi MIME & ukuran + opsional nomor referensi/nama pengirim) untuk pembayaran DP 30% via `bank_transfer` atau `qris`. Untuk pelunasan 70% non-tunai saat check-in, Receptionist wajib mengisi `reference_number` (dan opsional melampirkan bukti).
  2. **Unggahan bukti ≠ terverifikasi:** Ketika Customer mengunggah bukti, sistem hanya membuat record `payments` (`type = DP`, `verification_status = pending_verification`) dan mengubah `reservations.payment_status -> awaiting_verification`. Status reservasi **tetap `pending`** (tidak menjadi `confirmed` dan unit belum dikunci final).
  3. **Bukti valid:** Receptionist memverifikasi manual → `payments.verification_status = verified` (`verified_by`, `verified_at`), `reservations.payment_status = dp_paid`, `reservations.status = confirmed`, dan `room_unit_id` ditetapkan dalam satu transaksi atomik.
  4. **Bukti tidak valid:** Receptionist menolak transaksi pembayaran tersebut (`payments.verification_status = rejected` + `rejection_reason` wajib). Record lama disimpan untuk audit. `reservations.payment_status` kembali ke `unpaid` dan Customer menerima notifikasi berisi alasan penolakan.
  5. **Kesempatan perbaikan Customer:**
     - Jika penolakan terjadi **sebelum `dp_due_at`**: Customer dapat langsung mengunggah bukti baru hingga `dp_due_at` (membuat record `payments` baru).
     - Jika penolakan terjadi **setelah `dp_due_at`** (karena pemeriksaan staf baru selesai lewat jam ke-6): direkomendasikan (**`PROPOSED`**, menunggu persetujuan eksplisit) pemberian ***grace window* 2 jam** sejak waktu penolakan agar Customer tidak langsung kehilangan reservasi akibat keterlambatan pemeriksaan staf; batasi percobaan unggah ulang wajar (mis. maks 3 kali, `PROPOSED`).
- **Alasan & Konsekuensi:**
  - *Alasan:* Melindungi penginapan dari bukti transfer palsu/kurang nominal sekaligus menjaga pengalaman adil bagi tamu yang salah unggah gambar.
  - *Konsekuensi Teknis:* Pilihan object storage untuk implementasi upload bukti pembayaran berikutnya telah ditetapkan pada **Cloudflare R2 (`CONFIRMED` v1.7)**. **Catatan:** konfigurasi kredensial (access key, bucket, endpoint) dan integrasi upload **belum dilakukan** pada tahap dokumentasi ini.
- **Dampak:** DB (`payments.proof_image_url`, `reference_number`, `verification_status`, `verified_by`, `verified_at`, `rejection_reason`, `attempt_number`); API (endpoint submit bukti DP Customer ke Cloudflare R2 + endpoint verify/reject bukti DP Receptionist); UI (form upload bukti DP pada Detail/Pembayaran Customer; pratinjau bukti & tombol Terima/Tolak pada Detail Receptionist); Operasional (antrean verifikasi DP menjadi tugas harian utama Receptionist).
- **Status:** **Parsial `CONFIRMED`** *(verifikasi manual DP oleh Receptionist & pilihan object storage **Cloudflare R2** **`CONFIRMED`**; *grace window* 2 jam setelah penolakan tetap **`PROPOSED`**)*

---

### BR-12 — Tenggat Pembayaran DP 6 Jam & Mekanisme Penahanan Sementara Saat Verifikasi `[Blocker Phase 2]`
- **Permasalahan:** Menetapkan tenggat DP 6 jam sejak dibuat, mencegah kedaluwarsa otomatis ketika bukti sudah dikirim sebelum tenggat, dan mengatur batas penyelesaian verifikasi.
- **Kondisi saat ini:**
  - **Tenggat pembayaran DP = 6 jam sejak reservasi dibuat:** **`CONFIRMED`** (`C-NEW-3`).
  - **Mekanisme penahanan sementara saat menunggu verifikasi & aturan *same-day*:** **`PROPOSED`**.
  - **Batas waktu (SLA) penyelesaian verifikasi Receptionist:** **`TBD`** (butuh konfirmasi pemilik penginapan).
- **Aturan & Rekomendasi:**
  1. Saat reservasi `pending` dibuat, sistem menetapkan **`dp_due_at = created_at + 6 jam`** (`CONFIRMED`). *(Untuk pemesanan hari yang sama / same-day booking bila `created_at + 6 jam` melewati batas kedatangan hari check-in, diusulkan `dp_due_at = MIN(created_at + 6 jam, arrival_deadline_at)` — `PROPOSED`.)*
  2. Jika hingga `dp_due_at` Customer **belum** mengirim bukti DP (`payment_status = unpaid`), reservasi otomatis menjadi **`expired`** (`BR-06`) dan kuota tipe kamar dilepaskan.
  3. **Mekanisme Penahanan Sementara (*Verification Hold*):**
     - Begitu Customer mengirim bukti DP **sebelum `dp_due_at`**, `reservations.payment_status` berubah menjadi `awaiting_verification` dan `verification_hold_started_at` dicatat.
     - Selama `payment_status === 'awaiting_verification'`, proses kedaluwarsa otomatis **WAJIB melewatkan (skip)** reservasi tersebut — reservasi **tidak boleh otomatis `expired`** meskipun jam melewati `dp_due_at`.
     - Kuota tipe kamar tetap ditahan (*soft hold* pada level kuota tipe, bukan mengunci nomor unit spesifik sebelum `confirmed`) sampai Receptionist menyelesaikan verifikasi (`verified` → `confirmed` atau `rejected` → `unpaid`).
  4. **Batas Penyelesaian Verifikasi Receptionist (SLA):**
     - **Rekomendasi (`PROPOSED`, belum `CONFIRMED`):** SLA verifikasi bukti maksimal **2 jam** sejak bukti dikirim, dan *grace window* **2 jam** setelah penolakan bukti bila penolakan terjadi melewati `dp_due_at`.
     - Indikator eskalasi internal di Dashboard Receptionist & Admin muncul jika bukti `pending_verification` melewati ambang 2 jam (dikonfigurasi di `property_settings`, tanpa auto-expire sepihak yang merugikan Customer).
- **Alasan & Konsekuensi:**
  - *Alasan:* Melindungi tamu yang sudah patuh membayar sebelum jam ke-6 dari pembatalan sistem akibat antrean verifikasi staf (terutama malam hari), sekaligus menjaga kuota tetap aman dari *ghost booking* bagi yang tidak membayar.
  - *Konsekuensi:* Membutuhkan sinkronisasi ketat antara *verification hold*, scheduled job kedaluwarsa, dan verifikasi Receptionist (dirinci pada Bagian 4 Analisis Teknis).
- **Dampak:** DB (`reservations.dp_due_at NOT NULL`, `verification_hold_started_at NULLABLE`); API (pengecekan `NOW() <= dp_due_at` saat submit bukti DP); UI (hitung mundur tenggat 6 jam di Customer; status "Bukti diterima — reservasi Anda ditahan selama pemeriksaan resepsionis"; antrean "Menunggu Verifikasi DP" di Receptionist); Operasional (disiplin respon verifikasi staf).
- **Status:** **Parsial `CONFIRMED`** (tenggat DP 6 jam sejak dibuat & status `expired` **`CONFIRMED`**; mekanisme *verification hold*, *same-day*, SLA pemeriksaan bukti **2 jam**, & *grace window* **2 jam** tetap **`PROPOSED`** — belum keputusan operasional final)

---

### BR-13 — Aturan Pembatalan Customer vs Properti, `no_show`, & Refund (`CONFIRMED`)
- **Permasalahan:** Membedakan secara tegas pembatalan oleh Customer (≥ 24 jam vs < 24 jam sebelum check-in), pembatalan oleh properti (administratif Receptionist), `no_show` (DP hangus), serta pencatatan & persetujuan transaksi `REFUND` tersendiri ber-audit.
- **Kondisi saat ini:**
  - **Aturan pembatalan & refund lengkap:** **`CONFIRMED`** (v1.7).
  - **SLA pemrosesan/transfer dana refund:** tetap **`TBD`**.
- **Aturan Final (`CONFIRMED` v1.7):**
  1. **Pemisahan Pembatalan Customer vs Pembatalan oleh Properti (Administratif):**
     - **Pengajuan Pembatalan oleh Customer (`cancellation_source = CUSTOMER`):** Customer dapat mengajukan pembatalan **sebelum menginap** — baik saat `pending` (`unpaid` maupun `awaiting_verification`) **maupun saat `confirmed` (meskipun DP 30% sudah dibayar/terverifikasi)**. Setelah `checked_in`, pembatalan oleh Customer tidak lagi diizinkan.
       - **Minimal 24 jam sebelum waktu check-in (`>= 24 jam`):** berhak **refund 100%** dari pembayaran yang telah diterima (**`CONFIRMED`**).
       - **Kurang dari 24 jam sebelum waktu check-in (`< 24 jam`):** **tidak ada refund (0%)** (**`CONFIRMED`**).
     - **Pembatalan oleh Properti / Administratif oleh Receptionist (`cancellation_source = RECEPTIONIST_ADMIN`):** Receptionist dapat membatalkan reservasi `pending` atau `confirmed` atas alasan properti/operasional dengan **alasan pembatalan wajib** → berhak **refund 100%** dari pembayaran yang telah diterima (**`CONFIRMED`**).
     - Keduanya wajib menyimpan `cancellation_source` (`CUSTOMER` / `RECEPTIONIST_ADMIN`), `cancelled_by` (FK `users`), `cancelled_at`, `cancellation_reason`, entri `reservation_status_histories`, dan **`audit_logs`**.
  2. **Efek Pembatalan pada Kuota/Unit & Pembayaran:**
     - Kuota tipe kamar (saat `pending`) atau unit `room_unit_id` (saat `confirmed`) langsung dilepaskan agar dapat dijual kembali.
     - Jika pembatalan terjadi saat `awaiting_verification`, transaksi DP `pending_verification` ditutup agar tidak diverifikasi setelah reservasi batal, dan `needs_payment_reconciliation = true` (`PROPOSED`, `INC-05`) untuk pengecekan mutasi bank.
     - Jika pembatalan terjadi saat pembayaran sudah terverifikasi (`dp_paid`/`paid`) dan memenuhi syarat refund (`Customer >= 24 jam` atau `pembatalan properti`), reservasi masuk antrean tindak lanjut refund 100%.
  3. **Pencatatan, Persetujuan, & Audit Transaksi `REFUND` Tersendiri (`CONFIRMED`):**
     - **Alur 2-tahap wajib (`C-NEW-9`):** **Receptionist mengajukan** permohonan refund (`verification_status = 'pending_approval'`, memuat nominal usulan, alasan wajib, dan petugas pengaju `requested_by`), lalu **Admin menyetujui** (`verified`, mencatat `approved_by`, `approved_at`, metode, referensi) atau **menolak** (`rejected`, alasan wajib) pengajuan refund tersebut.
     - Setiap pengembalian dana tercatat sebagai **baris transaksi `REFUND` tersendiri** pada tabel `payments` (tidak mengubah atau menghapus transaksi `DP`/`FINAL_SETTLEMENT` awal), dengan **nominal (`amount`)**, **alasan (`refund_reason`)**, **petugas pengaju & penyetuju**, serta **waktu pencatatan** wajib.
     - **Seluruh proses** (pembatalan, pengajuan refund, persetujuan/penolakan refund) **wajib dicatat dalam `audit_logs`** (`CONFIRMED`).
     - Hanya diizinkan untuk reservasi berstatus `cancelled` yang memenuhi syarat refund; **wajib ditolak** pada `no_show` dan pembatalan Customer `< 24 jam`.
  4. **Pemisahan Tegas dengan `no_show` (`CONFIRMED`):**
     - Pada `no_show` (tamu tidak datang hingga melewati `arrival_deadline_at`, usulan awal `23.00` **`PROPOSED`**), unit dilepaskan dan **DP 30% hangus serta tidak dikembalikan (`CONFIRMED`)**. Tidak ada hak maupun transaksi `REFUND` untuk `no_show`.
- **Ketentuan yang Masih `TBD`:**
  - **SLA pemrosesan/transfer dana refund** (mis. berapa hari kerja dana dikembalikan ke rekening Customer setelah disetujui Admin).
- **Dampak:** DB (`reservations.cancellation_source`, `cancelled_at`, `cancelled_by`, `cancellation_reason`, `needs_payment_reconciliation`; `payments.transaction_type = 'REFUND'`, `verification_status = 'pending_approval'`, `requested_by`, `approved_by`, `approved_at`, `refund_reason`, `recorded_by`, `recorded_at`; `audit_logs`); API (`POST /api/customer/reservations/{id}/cancel`, `POST /api/receptionist/reservations/{id}/cancel`, `POST /api/receptionist/reservations/{id}/refund-requests`, `POST /api/admin/refunds/{paymentId}/approve`, `POST /api/admin/refunds/{paymentId}/reject`); UI (Customer melihat ketentuan refund 24 jam/0%/properti 100% secara transparan; Receptionist mengajukan refund; Admin menyetujui/menolak refund).
- **Status:** **`CONFIRMED`** *(aturan refund 24 jam, pembatalan properti 100%, `no_show` hangus, transaksi `REFUND` tersendiri, alur Receptionist → Admin, & `audit_logs` **`CONFIRMED`**; hanya **SLA pemrosesan refund** yang tetap **`TBD`**)*

---

# 3. RINGKASAN KEPUTUSAN LAINNYA (`BR-14` – `BR-20`, Dipertahankan dari v1.1)

> Keputusan `BR-14`–`BR-20` mempertahankan rincian v1.1 dengan penyelarasan terhadap alur DP 30% & `no_show` terbaru.

### BR-14 — Jam Check-in/Check-out sebagai Konfigurasi Properti (`property_settings` `CONFIRMED`) & Prosedur Operasional
- **Ketetapan Skema (`CONFIRMED` v1.7):** Gunakan tabel **`property_settings`** untuk konfigurasi properti dan jam operasional (bukan nilai hardcoded). Audit check-in/out memakai 4 kolom langsung pada `reservations` (`checked_in_at`, `checked_in_by`, `checked_out_at`, `checked_out_by`). Saat check-in, Receptionist mencatat pelunasan sisa **70%** (`BR-10` `CONFIRMED`).
- **Nilai Rekomendasi (`PROPOSED`, BUKAN keputusan operasional final):** Jam check-in **`14.00`**, jam check-out **`12.00`**, zona waktu **`Asia/Jakarta`**, dan *no-show cutoff* pukul **`23.00`** tetap berstatus **`PROPOSED`** hingga disahkan pemilik penginapan. Syarat pengecualian bila tamu belum melunasi saat check-in tetap **`TBD`**.
- **Status:** **Parsial `CONFIRMED`** *(tabel `property_settings` **`CONFIRMED`**; nilai default `14.00`/`12.00`/`Asia/Jakarta`/`23.00` tetap **`PROPOSED`**, bukan keputusan operasional final)*

### BR-15 — Siklus Lima Status Unit Kamar: `available`, `occupied`, `cleaning`, `maintenance`, `inactive`
- **Ketetapan Final (`CONFIRMED` v1.7):** 5 status pada `rooms.status`: `available` → `occupied` (otomatis check-in) → **`cleaning`** (otomatis check-out) → `available` (manual Receptionist/Admin), plus `maintenance` (Receptionist/Admin) dan `inactive` (khusus Admin). Status fisik saat ini (`occupied`/`cleaning`) terpisah dari ketersediaan tanggal mendatang berbasis overlap `reservations`.
- **Status:** **`CONFIRMED`** *(v1.7 — penggunaan status fisik kamar `cleaning` difinalisasi untuk MVP)*

### BR-16 — Matriks Hak Akses Terperinci Customer, Receptionist, & Admin `[Blocker Phase 2/3]`
- **Rekomendasi (Pemisahan Tugas Praktis — diperbarui untuk alur DP 30% & `no_show`):**

| Modul / Aksi | Customer | Receptionist | Admin | Status |
|---|---:|---:|---:|---|
| Buat reservasi mandiri (`pending`, tipe kamar) & lihat milik sendiri | **Ya** | Tidak | Tidak | `CONFIRMED` |
| Unggah bukti pembayaran DP 30% non-tunai (milik sendiri) | **Ya** | Tidak | Tidak | `PROPOSED` (`BR-11`) |
| Verifikasi / tolak bukti DP 30% manual + tetapkan unit (`confirmed`) | Tidak | **Ya** | Ya *(backup)* | Receptionist `CONFIRMED` / Admin `TBD` |
| Catat pelunasan 70% saat check-in & proses check-in/check-out | Tidak | **Ya** | Ya *(backup)* | Receptionist `PROPOSED` / Admin `TBD` |
| Perpanjang batas `no_show` (`arrival_deadline_at`) + alasan & audit | Tidak | **Ya** | Ya *(backup)* | `PROPOSED` (`BR-06`) |
| Ajukan pembatalan reservasi sebelum menginap (`pending`/`confirmed`, `CUSTOMER`) | **Ya** *(milik sendiri)* | Tidak *(pakai administratif)* | Tidak *(pakai administratif)* | **`CONFIRMED`** (`BR-13`) |
| Pembatalan administratif reservasi (`pending`/`confirmed`, `RECEPTIONIST_ADMIN`, wajib alasan) | Tidak | **Ya** | Ya *(backup)* | `PROPOSED` (`BR-13`) |
| Ajukan permohonan `REFUND` tersendiri (khusus `cancelled` yang memenuhi syarat refund; dilarang pada `no_show` & batal Customer `< 24 jam`) | Tidak | **Ya** (`CONFIRMED`) | Ya *(atau langsung)* | **`CONFIRMED`** (`C-NEW-6`, `C-NEW-9`) |
| Setujui / tolak transaksi `REFUND` tersendiri & `void` salah input | Tidak | Tidak | **Ya** (`CONFIRMED` refund / `PROPOSED` void) | **`CONFIRMED`** (`C-NEW-9`) / `void` `PROPOSED` |
| Buat reservasi `WALK_IN` / `WHATSAPP` (`BR-17`) | Tidak | **Ya** (`CONFIRMED`) | Backup: `TBD` | Receptionist **`CONFIRMED`** (`BR-17`) / Admin `TBD` |
| Ubah status operasional unit (`cleaning -> available`, `maintenance`) | Tidak | **Ya** | **Ya** | Status `cleaning` **`CONFIRMED`** (`BR-15`) / RBAC staf `PROPOSED` |
| CRUD master tipe kamar (termasuk harga), unit (`inactive`), fasilitas, & pengguna | Tidak | Tidak | **Ya** | `CONFIRMED` (FR-017–020) |
| Lihat Data Tamu (*read-only*) & ringkasan operasional harian | Tidak | **Ya** | **Ya** | `TBD` |
| Laporan periode penuh + ekspor CSV & Pengaturan Properti (`property_settings`) | Tidak | Tidak | **Ya** | Laporan `CONFIRMED` / Ekspor & Settings `TBD` |
| Reset password pengguna lain (`BR-18`) | Tidak | Tidak | **Ya** | `TBD` (`BR-18`) |
| Profil sendiri (nama, telepon, password — bukan ubah `role`/`is_active`) | **Ya** | **Ya** | **Ya** | Customer `CONFIRMED` / Staf `TBD` |

- **Status:** **`TBD`** *(Rekomendasi matriks siap tinjau)*

### BR-17 — Multi-Channel Reservation (`ONLINE`, `WALK_IN`, `WHATSAPP`)
- **Permasalahan:** Bagaimana InapKu mendukung pemesanan mandiri lewat website, tamu datang langsung (*walk-in*), dan pemesanan melalui WhatsApp dalam satu sistem terpadu.
- **Kondisi saat ini:** **Final (`CONFIRMED` pada v1.5)** — disetujui oleh pemilik proyek.
- **Ketetapan Final (`CONFIRMED`):**
  1. **Tiga sumber reservasi resmi (`booking_source`):**
     - `ONLINE`: Customer melakukan reservasi sendiri melalui website (terautentikasi sebagai `customer`).
     - `WALK_IN`: Tamu datang langsung ke penginapan dan Receptionist membuat reservasi melalui dashboard.
     - `WHATSAPP`: Tamu menghubungi WhatsApp penginapan dan Receptionist membuat reservasi melalui dashboard.
  2. **Satu sistem & satu model data:** Ketiga sumber disimpan pada satu tabel `reservations` tunggal (tidak membuat tabel reservasi terpisah untuk `WALK_IN` atau `WHATSAPP`) dan mengikuti model **single-room `BR-09`** (`CONFIRMED`: 1 tipe kamar, maks. 1 unit `room_unit_id`, beberapa kamar = reservasi terpisah).
  3. **`reservations.user_id` bersifat `NULLABLE`:**
     - `ONLINE`: wajib terhubung ke akun Customer yang terautentikasi (`user_id NOT NULL`).
     - `WALK_IN` & `WHATSAPP`: boleh `NULL` (atau opsional dikaitkan ke akun Customer terdaftar bila ada, tetapi tidak wajib).
  4. **Identitas tamu wajib tersimpan di setiap reservasi:** `guest_name` (`NOT NULL`), `guest_phone` (`NOT NULL`), dan `guest_email` (`NULLABLE` / opsional) wajib disimpan langsung pada record `reservations` — tidak bergantung sepenuhnya pada tabel `users`.
  5. **Atribusi pembuat (`created_by`, FK → `users.id`, `NOT NULL`):**
     - `ONLINE`: akun Customer pembuat (`created_by = user_id`).
     - `WALK_IN` & `WHATSAPP`: akun Receptionist pembuat (`created_by = receptionist.id`).
     - Konsisten dengan konvensi `*_by` ERD (`confirmed_by`, `checked_in_by`, `cancelled_by`); **dilarang membuat akun sistem palsu** untuk mengisi kolom ini.
  6. **Keseragaman aturan pembayaran & ketersediaan MVP:** Ketiga sumber menggunakan validasi ketersediaan `[check_in_date, check_out_date)`, pencegahan *double booking* *concurrency-safe*, dan aturan pembayaran MVP yang **sama** (**DP 30%**, **tenggat DP 6 jam sejak reservasi dibuat**, **pelunasan 70% saat check-in**, **verifikasi pembayaran DP manual oleh Receptionist**, tanpa payment gateway otomatis `OUT OF SCOPE`).
  7. **Immutability `booking_source`:** Nilai `booking_source` bersifat permanen setelah reservasi dibuat dan tidak boleh diubah sembarangan.
- **Aturan `WALK_IN` & `WHATSAPP` (`CONFIRMED` — `C-NEW-10`):**
  - **`WALK_IN` (saat kedatangan):** Pembayaran **DP 30%** dan **pelunasan 70%** dapat diselesaikan sekaligus saat kedatangan, **tetap dicatat sebagai dua transaksi terpisah** (`transaction_type = 'DP'` 30% dan `transaction_type = 'FINAL_SETTLEMENT'` 70%) demi konsistensi ledger pembayaran dan audit.
  - **`WHATSAPP`:** Mengikuti aturan **DP 30% dengan tenggat 6 jam sejak reservasi dibuat** (seragam dengan `ONLINE`).
- **Dampak:** DB (`reservations.booking_source` enum `ONLINE`/`WALK_IN`/`WHATSAPP` immutable, `user_id NULLABLE`, `created_by NOT NULL` FK `users.id`, `guest_name`/`guest_phone NOT NULL`, `guest_email NULLABLE`; seluruh query `JOIN users` wajib `LEFT JOIN`); API (`POST /api/customer/reservations` khusus `ONLINE`; `POST /api/receptionist/reservations` khusus `WALK_IN`/`WHATSAPP`); UI (Customer tidak melihat pilihan sumber; Receptionist memiliki form buat reservasi `WALK_IN`/`WHATSAPP` dengan pencarian akun Customer opsional; Admin memiliki kolom & filter `booking_source`); Operasional (satu sumber kebenaran okupansi lintas semua kanal).
- **Status:** **`CONFIRMED`** *(berubah dari `TBD` pada v1.5; aturan `WALK_IN` 2 transaksi terpisah saat kedatangan & `WHATSAPP` DP 6 jam **`CONFIRMED`** pada v1.6)*

### BR-18 — Reset Password Melalui Admin untuk MVP; Verifikasi Email Ditunda
- **Ketetapan MVP (`CONFIRMED` v1.7):** **Verifikasi email ditunda** untuk MVP (akun baru langsung aktif).
- **Rekomendasi (`PROPOSED` / `TBD`):** Reset password dilakukan oleh Admin (`bcrypt` + pencabutan seluruh `sessions` aktif + opsi `must_change_password`), tanpa ketergantungan SMTP.
- **Status:** **Parsial `CONFIRMED`** *(penundaan verifikasi email **`CONFIRMED`** v1.7; mekanisme reset password via Admin tetap **`PROPOSED` / `TBD`**)*

### BR-19 — Formula Harga, *Price Snapshot*, & Harga *Nett* MVP
- **Ketetapan `CONFIRMED` (`C-NEW-11`):** Total harga kamar dihitung berdasarkan **harga per malam dikalikan jumlah malam** (`total_price = price_per_night_snapshot × jumlah_malam`), disimpan sebagai **snapshot harga ketika reservasi dibuat** (`price_per_night_snapshot`, `total_price`, `dp_amount_snapshot`, `remaining_amount_snapshot`), **harga reservasi lama tidak berubah** ketika harga tipe kamar diperbarui, dan untuk MVP berlaku **harga *nett* tanpa pajak dan biaya tambahan** (**`CONFIRMED`** v1.7).
- **Tetap `TBD`:** Harga resmi kamar pengganti nilai `DUMMY` (Rp250.000 / Rp400.000 / Rp600.000).
- **Status:** **Parsial `CONFIRMED`** *(formula, immutability snapshot, & harga nett tanpa pajak/biaya tambahan MVP **`CONFIRMED`**; harga resmi kamar pengganti `DUMMY` tetap **`TBD`**)*

### BR-20 — Tabel Notifikasi *In-App* (`notifications`) & Ekspor Laporan
- **Ketetapan Skema (`CONFIRMED` v1.7):** Siapkan tabel **`notifications`** untuk notifikasi *in-app* MVP (mencakup notifikasi DP terverifikasi/`confirmed`, bukti DP ditolak + alasan, `expired`, `cancelled`, refund disetujui/ditolak, dan `no_show`).
- **Rekomendasi (`PROPOSED` / `TBD`):** Ekspor laporan Admin format **CSV** (+ cetak browser rapi) untuk MVP.
- **Status:** **Parsial `CONFIRMED`** *(tabel `notifications` **`CONFIRMED`** v1.7; format ekspor laporan CSV tetap **`PROPOSED` / `TBD`**)*

---

# 4. ANALISIS TEKNIS (DESAIN ARSITEKTUR PRA-IMPLEMENTASI)

> Bagian ini menjelaskan rancangan teknis untuk mendukung alur DP 30% (6 jam), verifikasi manual, penahanan sementara, dan `no_show` pada stack `CONFIRMED` (**Next.js 16 Route Handlers + PostgreSQL + Prisma + Prisma Postgres + Vercel Hobby**) **tanpa membuat implementasi kode/schema pada tahap ini**.

### 4.1 Perhitungan DP (30%) dan Sisa Pembayaran (70%) Berdasarkan *Price Snapshot*
- Saat reservasi dibuat di backend (Route Handler), sistem membaca `room_types.price_per_night` dari database (bukan dari payload client) lalu menghitung:
  - `nights = (check_out - check_in)` dalam hari (wajib `>= 1`).
  - `price_per_night_snapshot = room_type.price_per_night`.
  - `total_price = nights × price_per_night_snapshot` (dalam satuan bulat Rupiah / `DECIMAL(12,0)` atau `DECIMAL(12,2)` konsisten).
  - `dp_amount_snapshot = Math.round(total_price × 0.30)` *(pembulatan konsisten ke bilangan bulat IDR terdekat; persentase `30%` `CONFIRMED`)*.
  - `remaining_amount_snapshot = total_price - dp_amount_snapshot`.
- **Invarian wajib:** Selalu gunakan pengurangan `total_price - dp_amount_snapshot` untuk menghitung sisa 70% (bukan `Math.round(total_price × 0.70)` terpisah) agar **`dp_amount_snapshot + remaining_amount_snapshot === total_price` selalu tepat 100%** tanpa risiko selisih Rp1 akibat pembulatan.
- Ketiga nilai (`total_price`, `dp_amount_snapshot`, `remaining_amount_snapshot`) disimpan permanen sebagai snapshot pada baris `reservations` sehingga perubahan tarif oleh Admin tidak pernah mengubah kewajiban DP maupun sisa 70% reservasi lama.

### 4.2 Pemisahan Payment Record, Verifikasi, dan Agregat `payment_status`
- **Prinsip 3 tanggung jawab terpisah:**
  1. `payments` bertindak sebagai **buku besar transaksi (*immutable ledger*)** yang menyimpan setiap upaya pengiriman bukti DP, pelunasan check-in, maupun refund (`transaction_type`, `amount`, `method`, `proof_image_url`, `reference_number`).
  2. Kolom verifikasi pada `payments` (`verification_status`: `pending_verification`/`verified`/`rejected`/`void`, `verified_by`, `verified_at`, `rejection_reason`) menyimpan **hasil pemeriksaan manusia** (Receptionist/Admin).
  3. `reservations.payment_status` menyimpan **ringkasan agregat** (`unpaid`/`awaiting_verification`/`dp_paid`/`paid`/`partially_refunded`/`refunded`) yang **hanya boleh dihitung ulang oleh service layer di dalam `prisma.$transaction`** setiap kali baris `payments` berubah.
- **Konsekuensi teknis:** Frontend tidak pernah mengirim `payment_status` secara langsung; saldo `total_paid` dan `total_refunded` hanya menghitung baris dengan `verification_status === 'verified'`.

### 4.3 Status Menunggu Verifikasi (`pending_verification` / `awaiting_verification`)
- Ketika Customer mengirim bukti transfer DP sebelum `dp_due_at`:
  - Validasi backend: `reservation.status === 'pending'`, `NOW() <= dp_due_at`, belum ada record `DP` lain yang berstatus `pending_verification` atau `verified` (mencegah spam unggah ganda bersamaan).
  - Buat record baru di `payments` dengan `transaction_type = 'DP'`, `amount = reservation.dp_amount_snapshot`, `verification_status = 'pending_verification'`, `proof_image_url = <url object storage>`, `submitted_at = NOW()`.
  - Perbarui `reservations.payment_status = 'awaiting_verification'` dan `verification_hold_started_at = NOW()`.
  - **`reservations.status` tetap `pending`** — tidak berubah menjadi `confirmed` dan `room_unit_id` tetap `NULL`.

### 4.4 Penanganan Bukti Transfer Tidak Valid
- Saat Receptionist menemukan bukti tidak cocok (nominal kurang, gambar buram/palsu, rekening tujuan salah, atau mutasi tidak ditemukan):
  - Receptionist memicu aksi Tolak Bukti dengan `rejection_reason` wajib.
  - Di dalam transaksi PostgreSQL: ubah record `payments` terkait dari `pending_verification` → `rejected` (isi `verified_by`, `verified_at`, `rejection_reason`). **Jangan menghapus atau menimpa record tersebut** agar riwayat bukti ditolak tetap tersimpan.
  - Rekalkulasi `reservations.payment_status` kembali menjadi `unpaid` (karena tidak ada `DP` yang `pending_verification` maupun `verified`).
  - Evaluasi tenggat:
    - Jika `NOW() < dp_due_at`: Customer tetap bisa mengunggah bukti baru (membuat record `payments` baru dengan `attempt_number + 1`) sampai `dp_due_at`.
    - Jika `NOW() >= dp_due_at`: perpanjangan *grace window* atau penutupan mengikuti keputusan `TBD` pada `BR-11`/`BR-12` (jika ada *grace window*, backend memperbarui `dp_due_at` ke batas baru + mencatat log audit agar scheduled job tidak langsung meng-`expire` reservasi pada detik yang sama).

### 4.5 Masa Penahanan Kuota/Unit Selama Pembayaran dan Verifikasi
- **Fase 1 (`pending` + `unpaid`, `0 – 6 jam`):** Sistem menahan **kuota pada level tipe kamar** (`total unit aktif tipe X - jumlah reservasi overlap berstatus pending/confirmed/checked_in`). Nomor unit spesifik (`room_unit_id`) **belum** dikunci (`BR-01`).
- **Fase 2 (`pending` + `awaiting_verification`, *Verification Hold*):** Kuota tipe kamar **terus ditahan** melewati `dp_due_at` selama bukti DP menunggu pemeriksaan Receptionist. Scheduled job kedaluwarsa wajib mengabaikan baris ini.
- **Fase 3 (`confirmed` + `dp_paid`):** Nomor unit spesifik (`room_unit_id`) dikunci pada rentang `[check_in, check_out)` secara *concurrency-safe*.
- **Pelepasan otomatis & seketika:**
  - `pending -> expired` / `rejected` / `cancelled`: kuota tipe kamar langsung bebas kembali.
  - `confirmed -> cancelled` / `no_show`: `room_unit_id` langsung bebas dari jadwal overlap dan dapat dijual kembali bila tidak konflik dengan reservasi lain.

### 4.6 Scheduled Job untuk Kedaluwarsa DP (`expired`) dan `no_show`
- **Kendala Infrastruktur Penting (Vercel Hobby `CONFIRMED`):** Paket **Vercel Hobby** membatasi Cron Jobs bawaan (maksimal eksekusi harian / resolusi jam tidak sepresisi cron per menit). Karena tenggat DP adalah **6 jam sejak reservasi dibuat**, mengandalkan cron harian saja akan membuat reservasi baru kadaluarsa terlambat berjam-jam!
- **Rekomendasi Arsitektur Hibrida (2 Lapisan — tanpa dependency berat):**
  1. **Lapisan 1 — *Lazy Expiration / Just-In-Time Sweep* (Akurasi Real-Time):** Sebelum menjalankan query ketersediaan kamar (`/api/public/availability`), pembuatan reservasi (`/api/customer/reservations`), dan saat memuat daftar/detail reservasi, backend menjalankan fungsi idempotent ringan untuk menandai `pending` (`unpaid`, `dp_due_at < NOW()`) menjadi `expired` dan `confirmed` (`arrival_deadline_at < NOW()`) menjadi `no_show`. Hasilnya: kuota kamar selalu akurat hingga hitungan detik **bahkan pada Vercel Hobby**.
  2. **Lapisan 2 — Endpoint Scheduled Job Terproteksi (`/api/internal/jobs/sweep-reservations`):** Dipanggil berkala (mis. setiap 5–15 menit via external scheduler aman ber-`CRON_SECRET` pada produksi, atau Vercel Cron harian sebagai jaring pengaman) untuk membersihkan reservasi yang tidak sedang diakses pengguna dan memicu notifikasi `expired`/`no_show` tepat waktu.

### 4.7 Penanganan *Race Condition* antara Scheduled Job dan Verifikasi Receptionist
- **Skenario konflik:**
  1. *Skenario A (Submit bukti di detik terakhir):* Pada menit `5:59:59`, Customer menekan "Kirim Bukti DP" bersamaan dengan scheduled job yang mengecek `dp_due_at <= NOW()`.
  2. *Skenario B (Verifikasi vs kedaluwarsa / `no_show`):* Receptionist menekan "Verifikasi & Konfirmasi" (atau "Check-in" pada pukul `23:00`) tepat saat scheduled job mengubah status menjadi `expired` / `no_show`.
- **Mekanisme mitigasi wajib (PostgreSQL + Prisma):**
  - **Row-Level Locking (`SELECT ... FOR UPDATE`):** Baik scheduled job, submit bukti Customer, verifikasi Receptionist, maupun check-in wajib mengunci baris `reservations` target di dalam `prisma.$transaction` sebelum memeriksa status dan melakukan `UPDATE`.
  - **Conditional Update (Guard Status Atomik):** Scheduled job kedaluwarsa **harus** memakai klausa syarat ketat:
    `WHERE id = $1 AND status = 'pending' AND payment_status = 'unpaid' AND dp_due_at <= NOW()` (serta memverifikasi `NOT EXISTS` record `payments` `pending_verification`/`verified`).
  - Scheduled job `no_show` **harus** memakai klausa syarat ketat:
    `WHERE id = $1 AND status = 'confirmed' AND arrival_deadline_at <= NOW()`.
  - **Aturan pemenang tunggal:** Jika transaksi Customer/Receptionist mengunci baris lebih dulu dan mengubah `payment_status -> awaiting_verification` atau `status -> checked_in`, maka conditional update scheduled job akan menghasilkan `0 rows affected` dan batal tanpa error. Sebaliknya, jika scheduled job lebih dulu mengubah ke `expired`/`no_show`, aksi Receptionist mengembalikan HTTP `409 Conflict` ("Reservasi sudah berstatus kedaluwarsa / no-show").

### 4.8 Audit Petugas dan Waktu Verifikasi
- Setiap tindakan kritis wajib menyimpan **siapa, kapan, apa yang berubah, dan mengapa**:
  - **Verifikasi / Penolakan DP (`payments`):** `submitted_at`, `verified_by` (FK `users`), `verified_at`, `rejection_reason`, `recorded_by` (untuk pelunasan check-in / refund).
  - **Konfirmasi & Penetapan Unit (`reservations`):** `confirmed_by`, `confirmed_at`, `room_unit_id`.
  - **Perpanjangan Batas `no_show`:** `arrival_deadline_at`, plus audit perubahan deadline (`extended_by`, `extended_at`, `previous_deadline`, `new_deadline`, `reason` — baik pada tabel audit/histori maupun kolom khusus).
  - **Transaksi `REFUND` Tersendiri (`payments`):** `transaction_type = 'REFUND'`, `amount` (nominal), `refund_reason` (alasan wajib), `recorded_by` (petugas pencatat), `recorded_at`/`paid_at` (waktu pencatatan), `payment_method`, dan `reference_number` (non-tunai).
  - **Check-in / Check-out / Pembatalan:** `checked_in_by/at`, `checked_out_by/at`, `cancellation_source` (`CUSTOMER` vs `RECEPTIONIST_ADMIN`), `cancelled_by/at`, `cancellation_reason`.
  - **Riwayat Status (`reservation_status_histories`):** Menambahkan pembeda `actor_type` (`USER` vs `SYSTEM`) agar transisi otomatis scheduled job (`expired`, `no_show`) jelas terlihat dilakukan oleh sistem (`changed_by = NULL`, `actor_type = 'SYSTEM'`).

### 4.9 Idempotency Agar Transaksi Tidak Diproses Ganda
- **Risiko:** Double-click tombol, retry jaringan mobile saat upload bukti DP, klik ganda "Verifikasi & Konfirmasi" atau "Catat Pelunasan 70%" oleh Receptionist, atau eksekusi paralel dua scheduled job.
- **Strategi mitigasi:**
  1. **`idempotency_key` (`UNIQUE` pada `payments` / tabel request):** Setiap form submit pembayaran/verifikasi/pelunasan dari client mengirim `idempotency_key` (UUID yang dibuat per sesi form). Jika request identik diterima ulang akibat retry jaringan, backend mengembalikan hasil transaksi sebelumnya (bukan membuat baris `payments` kedua).
  2. **Constraint Unik Parsial di PostgreSQL:**
     - Maksimal **1** baris `payments` berstatus `verified` untuk `(reservation_id, transaction_type = 'DP')`.
     - Maksimal **1** baris `payments` berstatus `pending_verification` untuk `(reservation_id, transaction_type = 'DP')`.
     - Maksimal **1** baris `payments` berstatus `verified` untuk `(reservation_id, transaction_type = 'FINAL_SETTLEMENT')`.
  3. **Idempotency Scheduled Job:** Karena job memakai *conditional update* berbasis status (`WHERE status = 'pending' ...` / `WHERE status = 'confirmed' ...`) dan hanya menulis entri `reservation_status_histories` jika `updatedCount === 1`, menjalankan job 2× berturut-turut tidak akan menduplikasi histori maupun notifikasi.

---

# 5. KEPUTUSAN YANG MASIH `TBD` (WAJIB KONFIRMASI PEMILIK PENGINAPAN)

> Item di bawah ini **tidak boleh dikarang atau dikunci** sebelum pemilik penginapan/proyek memberikan keputusan eksplisit:

| No. | Keputusan yang Masih `TBD` | Terkait | Catatan |
|---|---|---|---|
| **P1** | **SLA pemrosesan/transfer dana refund** *(berapa hari kerja dana dikirim ke rekening Customer setelah disetujui Admin)* | `BR-13` | Aturan kelayakan refund (`Customer >= 24 jam` = 100%, `< 24 jam` = 0%, pembatalan properti = 100%, `no_show` = DP hangus, 2-tahap Receptionist → Admin + `audit_logs`) sudah **`CONFIRMED`** v1.7; hanya SLA pemrosesan refund yang tetap **`TBD`** |
| **P2** | **Pengesahan SLA pemeriksaan bukti DP & *grace window* pasca-penolakan** | `BR-11`, `BR-12` | Rekomendasi SLA pemeriksaan bukti **2 jam** & *grace window* **2 jam** setelah penolakan berstatus **`PROPOSED`** (bukan keputusan operasional final) |
| **P3** | **Pengesahan jam check-in, check-out, & zona waktu resmi penginapan** | `BR-14` | Tabel `property_settings` sudah **`CONFIRMED`**; rekomendasi **`14.00`**, **`12.00`**, dan **`Asia/Jakarta`** tetap **`PROPOSED`** (bukan keputusan operasional final) |
| **P4** | **Kebijakan kedatangan terlambat (*late arrival*) & pengesahan *no-show cutoff*** | `BR-06`, `BR-14` | Rekomendasi *no-show cutoff* **`23.00`** tetap **`PROPOSED`**, bukan keputusan operasional final *(DP 30% hangus saat `no_show` sudah **`CONFIRMED`**)* |
| **P5** | **Harga resmi kamar & data properti** (pengganti harga `DUMMY` Rp250k/400k/600k, alamat `[ISI ...]`, WhatsApp `[ISI ...]`, fasilitas nyata, jumlah unit aktual) | `BR-08`, `BR-19` | Tetap berlabel `DUMMY`/`TBD` hingga data asli diberikan |
| **P6** | **Kredensial & integrasi upload Cloudflare R2** | `BR-11`, Spec §20 No. 22 | Pilihan object storage **Cloudflare R2** sudah **`CONFIRMED`** (v1.7); **konfigurasi kredensial dan integrasi upload belum dilakukan** |
| **P7** | **Sisa rincian operasional non-blocker skema:** sisa sel `Sesuai kebijakan` di matriks RBAC `BR-16` (backup operasional Admin, Data Tamu, profil staf), mekanisme reset password via Admin (`BR-18`), & format ekspor CSV (`BR-20`) | `BR-16`, `BR-18`, `BR-20` | Seluruh keputusan skema MVP (`expired`, `cleaning`, `notifications`, `property_settings`, harga *nett*, tunda verifikasi email, Cloudflare R2) sudah **`CONFIRMED`** pada v1.7 |

---

# 6. AUDIT KONSISTENSI ANTAR-DOKUMEN (`CF-01` – `CF-14`)

> Dokumen sumber (`INAPKU_SYSTEM_SPECIFICATION.md`, `DASHBOARD_DESIGN_SPECIFICATION.md`, `AGENTS.md`, `DESIGN.md`) **belum diubah**. Konflik berikut wajib disinkronkan pada Spec v1.2 & Dashboard Spec v1.2 setelah keputusan disetujui.

| Kode | Bagian yang Berkonflik | Temuan Konflik / Celah | Terkait | Rekomendasi Penyelesaian |
|---|---|---|---|---|
| **CF-01** | Business Rules §5.6 & FR-015/016 **vs** ERD §9.3 & Data Dictionary §10.6 | Wajib mencatat waktu & petugas check-in/out, tetapi `reservations` di ERD belum punya `checked_in_at/by`, `checked_out_at/by`, dan belum ada `property_settings`. | `BR-14` | Tambah 4 kolom audit check-in/out pada `reservations` + tabel `property_settings`. |
| **CF-02** | Matriks §3.2 **vs** ERD §9.3 & API §12.5 | **SELESAI (v1.5):** `BR-17` Multi-Channel Reservation telah `CONFIRMED` (`booking_source`: `ONLINE`/`WALK_IN`/`WHATSAPP`, `user_id` nullable, `created_by NOT NULL`, & `POST /api/receptionist/reservations` diselaraskan di Spec v1.4). | `BR-17` | Terselesaikan pada v1.5 / Spec v1.4. |
| **CF-03** | ERD §9.3, Activity Diagram §8, & API §12 **vs** Open Question No. 11 | **SELESAI (v1.4):** `BR-09` (single-room) telah `CONFIRMED`; ERD (`reservations.room_type_id` & `reservations.room_unit_id`, tanpa `reservation_items`) dan Spec v1.3 telah diselaraskan. | `BR-09` | Terselesaikan pada v1.4 / Spec v1.3. |
| **CF-04** | Aturan DP 30% (6 jam), verifikasi manual, & transaksi `REFUND` tersendiri **vs** ERD `reservations`/`payments` §9.3 | ERD belum memiliki `dp_amount_snapshot`, `remaining_amount_snapshot`, `dp_due_at`, `verification_hold_started_at`, `arrival_deadline_at`, `cancellation_source`, `reservations.payment_status` (`awaiting_verification`/`dp_paid`/dll.), serta kolom verifikasi, refund (`refund_reason`, `recorded_at`), & `idempotency_key` pada `payments`. | `BR-07`, `BR-10`, `BR-11`, `BR-12`, `BR-13` | Perbarui ERD §9.3 & Data Dictionary §10.6–10.7 secara menyeluruh saat sinkronisasi v1.2. |
| **CF-05** | Rules §5.2 & Data Dictionary §10.3 **vs** User Flow §6.6 & Dashboard Spec §5.7 | Spec §5.2 & §10.3 hanya memuat 4 status unit tanpa `cleaning`, sedangkan User Flow §6.6 menyebut pembersihan pasca check-out. | `BR-15` | Samakan enum 5 status (`available`, `occupied`, `cleaning`, `maintenance`, `inactive`) di seluruh dokumen. |
| **CF-06** | Use Case Diagram §7 **vs** SRS, Matriks §3.2, API §12, & alur DP baru | (a) Login terpisah `UC4` & `UC16` padahal terpadu `/api/auth/login`. (b) Belum ada UC Unggah Bukti DP (Customer), Verifikasi/Tolak Bukti DP (Receptionist), Perpanjang Deadline `no_show`, Pembatalan, Status Kamar, *Walk-in*, Monitoring Admin, & Pengaturan. (c) Admin belum terhubung ke `UC12`. | `BR-06`, `BR-11`, `BR-13`, `BR-16`, `BR-17` | Perbarui Use Case §7 agar sinkron dengan alur DP 30% & matriks izin final. |
| **CF-07** | **Activity Diagram §8 (Spec v1.1) vs Keputusan `CONFIRMED` DP 30% (Kritis!)** | Activity Diagram §8 saat ini menempatkan konfirmasi & penetapan unit **sebelum** pembayaran (pembayaran hanya `note right` setelah `confirmed`), padahal keputusan terbaru menempatkan **Customer bayar/kirim bukti DP 30% dalam 6 jam → Receptionist verifikasi manual → `confirmed` + tetapkan unit → pelunasan 70% saat check-in**, serta cabang `expired` dan `no_show`. | `BR-06`, `BR-10`, `BR-11`, `BR-12` | **Wajib menyusun ulang Activity Diagram §8** dan User Flow §6.3–6.5 pada Spec v1.2 agar mencerminkan urutan DP 30% sebelum `confirmed`. |
| **CF-08** | API Spec §12 & **Dashboard Spec §7.3/§7.5/§7.9** **vs** Alur Bukti DP, Pembatalan Customer, & `no_show` | (a) Dashboard Spec §7.9 saat ini menyatakan Pembayaran Customer bersifat *read-only* tanpa unggah bukti, dan §7.3/§7.5 menunda tombol pembatalan Customer; kini Customer wajib mengirim bukti DP 30% non-tunai dan berhak mengajukan pembatalan sebelum menginap meski DP sudah dibayar. (b) API §12 belum mencantumkan endpoint submit bukti DP Customer, verifikasi/tolak bukti DP, perpanjang batas `no_show`, pencatatan `REFUND` tersendiri, pembatalan administratif Receptionist, status kamar/tamu/*walk-in*, monitoring/reset-password/settings Admin, notifikasi, dan internal sweep job. | `BR-06`, `BR-11`, `BR-13`, `BR-15`, `BR-16`, `BR-17`, `BR-20` | Sinkronkan API §12 dan perbarui Dashboard Spec §7.3, §7.5, §7.9, §8.5, §8.6, §8.10, §8.14 pada v1.2. |
| **CF-09** | Data Dictionary §10.1 (`users.role`) **vs** Rules §5.1 | §10.1 masih menuliskan `visitor` dalam daftar nilai `users.role`. | `BR-04` | Kunci enum Prisma `Role` hanya `CUSTOMER`, `RECEPTIONIST`, `ADMIN`. |
| **CF-10** | ERD §9.3 & Data Dictionary §10 **vs** SRS & Prinsip §9.1 | Belum masuk ERD §9.3: `room_images`, `notifications`, `property_settings`, kolom pembatalan & audit perpanjangan deadline `no_show`, `actor_type` pada `reservation_status_histories`, dan timestamp pada `facilities`. | `BR-06`, `BR-13`, `BR-14`, `BR-20` | Lengkapi ERD §9.3 & Data Dictionary §10 pada Spec v1.2. |
| **CF-11** | Dashboard Spec §9.8 **vs** Spec §3.2 & Data Dictionary §10.6 | Ketidaksinkronan kewenangan operasional Admin (`Sesuai kebijakan` di §3.2 vs disembunyikan default di Dashboard Spec §9.8). | `BR-16` | Selaraskan setelah `BR-16` disetujui. |
| **CF-12** | Spec §13.2–13.3 & `DESIGN.md` **vs** `AGENTS.md` §3 & Dashboard Spec §5.2 | Spec §13.2 (`DM Serif Display` tanpa pengecualian dashboard), §13.3 (`Login`/`Daftar` di navigasi visitor), dan `DESIGN.md` §6.7 (`14.00`/`12.00` & harga `DUMMY`). | `BR-08`, `BR-14` | Selaraskan catatan Spec §13.2–13.3 pada v1.2 (perubahan `DESIGN.md` menunggu persetujuan eksplisit). |
| **CF-13** | **Kewajiban Unggah Bukti DP (`BR-11`) vs Penyedia Object Storage** | **SELESAI (v1.7):** **Cloudflare R2** telah ditetapkan (`CONFIRMED`) sebagai pilihan object storage untuk implementasi upload bukti pembayaran berikutnya. **Catatan:** konfigurasi kredensial dan integrasi upload belum dilakukan. | `BR-11`, Spec §20 No. 22 | Terapkan integrasi SDK S3-compatible Cloudflare R2 & env kredensial pada tahap implementasi backend/upload. |
| **CF-14** | **Tenggat DP 6 Jam & `no_show` 23.00 vs Limitasi Cron Vercel Hobby** | Vercel Hobby membatasi frekuensi Cron Jobs bawaan, sehingga job kedaluwarsa 6 jam tidak dapat bergantung pada cron harian saja. | `BR-12`, `BR-06`, Spec §11.1 | Adopsi pola hibrida *Lazy Sweep* + endpoint job terproteksi (`§4.6`) dan dokumentasikan pada Architecture Spec §11 saat v1.2. |

---

# 7. RINGKASAN STATUS TERBARU SELURUH KEPUTUSAN (`BR-01` – `BR-20`)

| Kode | Topik | Ringkasan Ketetapan / Rekomendasi | Status Terbaru |
|---|---|---|---|
| `BR-01` | Pilih tipe kamar & penetapan unit | Customer pilih tipe kamar; Receptionist tetapkan unit saat konfirmasi | **`CONFIRMED`** |
| `BR-02` | Status awal `pending` & konfirmasi manual | Awal `pending`; konfirmasi/penolakan manual oleh Receptionist | **`CONFIRMED`** |
| `BR-03` | Anti-*double booking* & *concurrency-safe* | Validasi ulang backend + transaksi & locking PostgreSQL/Prisma | **`CONFIRMED`** |
| `BR-04` | Anti-IDOR, registrasi publik, & wajib notifikasi | Registrasi publik = `customer`; DB session + HTTP-only + `bcrypt`; wajib notifikasi hasil konfirmasi | **`CONFIRMED`** |
| `BR-05` | Metode pembayaran & verifikasi manual | Verifikasi DP manual Receptionist (`CONFIRMED`); payment gateway `OUT OF SCOPE`; DP via transfer/QRIS & pelunasan via cash/transfer/QRIS (`PROPOSED`) | **Parsial `CONFIRMED` / `PROPOSED`** |
| `BR-06` | Status & state machine reservasi + `no_show` | Inti `pending`/`confirmed`/`rejected`, **`expired`**, `cancelled` (aturan refund 24 jam & properti 100%), & **DP 30% hangus saat `no_show` (`CONFIRMED`)**; batas awal `23.00` & perpanjangan ber-audit (`PROPOSED`); kebijakan *late arrival* (`TBD`) | **Parsial `CONFIRMED` / `PROPOSED` / `TBD`** |
| `BR-07` | Payment record, verifikasi, & agregat `payment_status` | 2 lapis (`payments` ledger + `reservations.payment_status`), `awaiting_verification`, `pending_approval`, transaksi `REFUND` tersendiri ber-audit khusus `cancelled` sesuai aturan refund (`CONFIRMED`; ditolak pada `no_show` & batal Customer `< 24 jam`); `void` (`PROPOSED`); SLA proses refund (`TBD`) | **Parsial `CONFIRMED` / `PROPOSED` / `TBD`** |
| `BR-08` | Satu properti & ubah harga Admin | 1 properti tunggal; ubah harga khusus Admin + snapshot (`PROPOSED`); harga resmi (`TBD`) | **`PROPOSED`** |
| `BR-09` | Single-room reservation | **1 reservasi = 1 tipe kamar = maksimal 1 unit kamar (`room_unit_id`)**; beberapa kamar = reservasi terpisah independen; group booking atomik & `reservation_items` `OUT OF SCOPE` MVP | **`CONFIRMED`** *(v1.4)* |
| `BR-10` | Skema DP 30% + pelunasan 70% | **DP 30%, verifikasi manual Receptionist, & DP diperhitungkan + sisa 70% dibayar saat check-in (`CONFIRMED`)**; tanpa cicilan tambahan MVP (`PROPOSED`) | **Parsial `CONFIRMED` / `PROPOSED`** |
| `BR-11` | Bukti pembayaran non-tunai, bukti tidak valid, & Cloudflare R2 | Verifikasi manual DP & pilihan object storage **Cloudflare R2 (`CONFIRMED` v1.7 — kredensial/integrasi belum dilakukan)**; Customer wajib kirim bukti non-tunai, unggahan ≠ terverifikasi, tolak + alasan, & *grace window* 2 jam (`PROPOSED`) | **Parsial `CONFIRMED` / `PROPOSED`** |
| `BR-12` | Tenggat DP 6 jam & *verification hold* | **Tenggat DP 6 jam sejak dibuat & status `expired` (`CONFIRMED`)**; penahanan sementara saat `awaiting_verification`, *same-day*, SLA pemeriksaan bukti 2 jam, & *grace window* 2 jam (`PROPOSED`) | **Parsial `CONFIRMED` / `PROPOSED`** |
| `BR-13` | Pembatalan Customer vs Properti, `no_show`, & Refund | **Aturan refund `CONFIRMED` (v1.7):** Customer batal ≥ 24 jam = refund 100%, < 24 jam = 0%, pembatalan properti = refund 100%, `no_show` DP 30% hangus, transaksi `REFUND` tersendiri, Receptionist mengajukan → Admin menyetujui/menolak, dicatat di `audit_logs` *(SLA pemrosesan refund tetap `TBD`)* | **`CONFIRMED`** *(SLA proses refund `TBD`)* |
| `BR-14` | Jam check-in/out sebagai konfigurasi properti | **Tabel `property_settings` (`CONFIRMED` v1.7)** + 4 kolom audit check-in/out; nilai **`14.00`/`12.00`/`Asia/Jakarta`/`23.00` tetap `PROPOSED`** (bukan final) | **Parsial `CONFIRMED` / `PROPOSED`** |
| `BR-15` | 5 status unit kamar | `available`, `occupied`, **`cleaning`**, `maintenance`, `inactive`; terpisah dari ketersediaan tanggal | **`CONFIRMED`** *(v1.7)* |
| `BR-16` | Matriks hak akses 3 role | Matriks izin eksplisit (§3 `BR-16`; kewenangan refund Receptionist → Admin **`CONFIRMED`**; sisa sel `Sesuai kebijakan` masih `TBD`) | **`TBD`** *(refund & inti `CONFIRMED`)* |
| `BR-17` | Multi-Channel Reservation (`ONLINE`, `WALK_IN`, `WHATSAPP`) | Satu tabel `reservations`, `booking_source` permanen (`ONLINE`/`WALK_IN`/`WHATSAPP`), `user_id` nullable (`WALK_IN`/`WHATSAPP`), `guest_name`/`guest_phone` wajib + `guest_email` opsional, `created_by` FK `users.id`, `WALK_IN` 2 transaksi sekaligus saat kedatangan, `WHATSAPP` DP 6 jam | **`CONFIRMED`** *(v1.5–v1.6)* |
| `BR-18` | Reset password & verifikasi email | **Verifikasi email ditunda (`CONFIRMED` v1.7)**; reset password via Admin (`bcrypt` + revoke sesi) tetap `PROPOSED`/`TBD` | **Parsial `CONFIRMED` / `TBD`** |
| `BR-19` | Harga *nett* & *price snapshot* | **Formula harga × malam, immutability snapshot, & harga *nett* tanpa pajak/biaya tambahan MVP (`CONFIRMED` v1.7)**; harga resmi kamar pengganti `DUMMY` (`TBD`) | **Parsial `CONFIRMED` / `TBD`** |
| `BR-20` | Notifikasi & ekspor laporan | **Tabel `notifications` (`CONFIRMED` v1.7)**; ekspor CSV (+ cetak browser) untuk MVP tetap `PROPOSED`/`TBD` | **Parsial `CONFIRMED` / `TBD`** |

---

## Catatan Sinkronisasi Phase 2B, Phase 3, & Phase 3F (2026-12-17)

- **Pendaftaran Publik Khusus Customer & Provisioning Staf (`CONFIRMED` Phase 3F):**
  - **Customer** diperbolehkan melakukan pendaftaran mandiri secara publik melalui `/register` (`POST /api/auth/register`) menggunakan penyedia email umum apa pun (Gmail, Outlook, Yahoo, dsb.) tanpa verifikasi email pada tahap ini.
  - **Role `CUSTOMER` ditetapkan secara eksplisit di server**; permintaan yang mencoba menyisipkan field `role` ditolak/tidak dipercaya. Setelah pendaftaran berhasil, sistem **tidak** membuat sesi otomatis melainkan mengarahkan pengguna ke `/login`.
  - **Staff (`RECEPTIONIST` dan `ADMIN`) dilarang mendaftar melalui halaman publik.** Pembuatan akun staf tetap dilakukan secara terkontrol oleh `ADMIN` melalui manajemen pengguna (atau CLI internal).
  - Satu halaman `/login` terpadu tetap melayani seluruh role dan mendeteksi role langsung dari database (bukan domain email).
- **Keamanan Password (`CONFIRMED` Phase 2B):** Password di-hash menggunakan `bcryptjs` (cost 12); tersedia alur `/change-password`, `/forgot-password`, dan `/reset-password` berbasis tabel `password_reset_tokens` (Migration #2). Verifikasi email publik tetap ditunda (`CONFIRMED`).
- **Status Lain Tidak Berubah:** Seluruh keputusan `CONFIRMED`, `PROPOSED` (jam check-in `14.00`, check-out `12.00`, `Asia/Jakarta`, no-show cutoff `23.00`, SLA verifikasi `2 jam`, grace window `2 jam`), dan `TBD` (SLA refund, harga resmi, integrasi kredensial Cloudflare R2) tetap dipertahankan sesuai statusnya.
