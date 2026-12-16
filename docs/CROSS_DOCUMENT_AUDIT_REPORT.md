# INAPKU — CROSS-DOCUMENT AUDIT REPORT
## Phase 1 Final Review: Audit Konsistensi Lintas Dokumen & Kesiapan Menuju Phase 2

**Nama Produk:** InapKu — Hotel / Guesthouse Reservation Management System  
**Jenis Dokumen:** Cross-Document Audit Report (Phase 1 Final Review)  
**Tanggal:** 15 Desember 2026  
**Lokasi:** `docs/CROSS_DOCUMENT_AUDIT_REPORT.md`  
**Dokumen Utama yang Diaudit:**
1. `docs/BUSINESS_RULES_DECISION_REGISTER.md` — **v1.3** *(sumber kebenaran aturan bisnis)*
2. `docs/INAPKU_SYSTEM_SPECIFICATION.md` — **v1.2** *(spesifikasi fungsional, ERD, API, & arsitektur)*
3. `docs/DASHBOARD_DESIGN_SPECIFICATION.md` — **v1.2** *(spesifikasi desain & interaksi 3 dashboard)*

**Dokumen Pendukung:** `docs/phase1_requirement_analysis.md`, `DESIGN.md`, `AGENTS.md`.

---

# 1. RINGKASAN HASIL AUDIT

## 1.1 Penilaian Umum
Secara fondasional, **seluruh 10 ketetapan inti `CONFIRMED`** (teknologi Next.js 16 JS / Route Handlers / PostgreSQL / Prisma / Prisma Postgres / Vercel Hobby awal / DB session + HTTP-only cookie + `bcrypt` / konsep object storage; alur pilih tipe kamar → `pending` → DP 30% dalam 6 jam → verifikasi manual Receptionist → `confirmed` + penetapan unit *concurrency-safe* → pelunasan 70% saat check-in; DP 30% hangus saat `no_show`; hak Customer mengajukan pembatalan sebelum menginap meski DP sudah dibayar; serta keputusan desain D2, D3, D7, D8, D9) **telah tersinkronisasi secara konsisten pada inti ketiga dokumen utama**.

Namun, audit silang mendalam tetap menemukan **9 celah/inkonsistensi dokumentasi (`INC-01` – `INC-09`)** dan **14 keputusan terbuka (`PROPOSED`/`TBD`)** yang masih memengaruhi skema database, endpoint API, atau kewenangan role.

## 1.2 Rekapitulasi Jumlah Temuan Berdasarkan Kategori

### A. Berdasarkan Status Matriks Konsistensi (24 Topik Diaudit)
| Status Matriks | Jumlah | Topik |
|---|---:|---|
| **`CONSISTENT`** | **10** | `M-01`, `M-02`, `M-03`, `M-04`, `M-07`, `M-08`, `M-11`, `M-18`, `M-22`, `M-24` |
| **`INCONSISTENT`** | **6** | `M-06`, `M-09`, `M-13`, `M-15`, `M-19`, `M-23` |
| **`MISSING`** | **3** | `M-16`, `M-17`, `M-21` |
| **`BLOCKED`** | **2** | `M-05`, `M-10` |
| **`NEEDS DECISION`** | **3** | `M-12`, `M-14`, `M-20` |
| **Total Topik** | **24** | — |

### B. Pemisahan Kesalahan Dokumentasi vs Keputusan Bisnis Belum Dibuat
- **Kesalahan / Ketinggalan Dokumentasi (harus dirapikan tanpa ubah keputusan bisnis):** **9 temuan (`INC-01` – `INC-09`)**.
- **Keputusan Bisnis / Teknis Terbuka (membutuhkan persetujuan pemilik proyek/penginapan):** **14 kelompok keputusan** yang diklasifikasikan ke dalam `BLOCKER` (3), `PRE-MIGRATION` (6), `PRE-BACKEND` (4), `PRE-RELEASE` (5), dan `NON-BLOCKING` (4) *(beberapa keputusan berdampak lintas tahap)*.

---

# 2. MATRIKS KONSISTENSI TIGA DOKUMEN (`M-01` – `M-24`)

| ID | Topik | Business Rules (v1.3) | System Spec (v1.2) | Dashboard Spec (v1.2) | Status | Temuan |
|---|---|---|---|---|---|---|
| **M-01** | Pilih tipe kamar & penetapan unit | `BR-01` (`CONFIRMED`): Customer pilih tipe kamar; Receptionist tetapkan unit | §5.3, §6.3–6.4, §9.4 (`CONFIRMED`) | §2.2, §7.6, §8.6 (`CONFIRMED`) | **`CONSISTENT`** | Alur, validasi, & UI selaras 100% di ketiga dokumen |
| **M-02** | DP 30% & tenggat 6 jam | `BR-10`, `BR-12` (`CONFIRMED`): DP 30% dari snapshot, `dp_due_at = created_at + 6 jam` | §4.1 FR-008, §5.3, §5.7, §10.6 (`CONFIRMED`) | §2.2, §7.5, §7.6, §7.9 (`CONFIRMED`) | **`CONSISTENT`** | Formula bebas selisih Rp1 (`remaining = total - dp`) & tenggat 6 jam konsisten |
| **M-03** | Verifikasi manual DP & unggahan ≠ terverifikasi | `BR-05`, `BR-11` (`CONFIRMED` manual; wajib bukti `PROPOSED`) | §4.1 FR-012/014, §5.5, §6.4 (`CONFIRMED`) | §2.2, §7.9, §8.6 (`CONFIRMED`) | **`CONSISTENT`** | Ketiga dokumen tegas memisahkan `pending_verification` vs `verified` |
| **M-04** | Pelunasan 70% saat check-in | `BR-10`, `C-NEW-4` (`CONFIRMED`); tanpa cicilan tambahan (`PROPOSED`) | §4.1 FR-014/015, §5.5, §6.5–6.6 (`CONFIRMED`) | §2.2, §8.10, §8.14 (`CONFIRMED`) | **`CONSISTENT`** | Selaras pada alur, ledger `FINAL_SETTLEMENT`, dan Modal Check-in |
| **M-05** | Bukti transfer wajib & penyedia Object Storage | `BR-11` (`PROPOSED` wajib bukti; penyedia object storage **`TBD`**) | §5.5, §11.1, §20 No. 17 (konsep `CONFIRMED`, vendor **`TBD`**) | §5.9, §7.9, §12 `PaymentProofUploader`, §16.1 No. 5 (**`TBD`**) | **`BLOCKED`** | Kewajiban unggah bukti DP non-tunai membuat **penyedia object storage final** menjadi blocker aktif pada Vercel Hobby |
| **M-06** | *Verification hold* & penolakan bukti tidak valid | `BR-11`, `BR-12`: hold `PROPOSED`; SLA verifikasi & *grace window* **`TBD`** | §5.3, §5.5, §6.3–6.4, §11.5: hold `PROPOSED`; SLA & grace **`TBD`** | §7.5, §8.6, §16.1 No. 2: hold `PROPOSED`; SLA & grace **`TBD`** | **`INCONSISTENT`** *(edge case)* | Ketiga dokumen konsisten pada *verification hold*, namun **skenario Customer batal saat `awaiting_verification`** berisiko menyembunyikan transfer uang masuk nyata (`INC-05`) |
| **M-07** | DP 30% hangus saat `no_show` | `BR-06`, `BR-07`, `BR-13`, `C-NEW-5` (`CONFIRMED`); `REFUND` ditolak pada `no_show` | §5.3–5.5, §6.6, §12.6, §17.5 (`CONFIRMED`) | §2.2, §5.7, §7.4–7.5, §8.5, §8.10, §9.9 (`CONFIRMED`) | **`CONSISTENT`** | Pemisahan `no_show` vs `cancelled` dan blokir `REFUND` pada `no_show` konsisten di seluruh dokumen |
| **M-08** | Batas kedatangan `no_show` (`23.00`) & perpanjangan | `BR-06`, `BR-14`: `23.00` **`PROPOSED`**, perpanjangan ber-audit **`PROPOSED`**, *late arrival* **`TBD`** | §5.4, §5.6, §10.6, §12.5 (`PROPOSED`/`TBD`) | §8.5, §8.10, §9.10, §12 `ExtendDeadlineDialog` (`PROPOSED`/`TBD`) | **`CONSISTENT`** | Tidak ada dokumen yang mengunci `23.00` sebagai `CONFIRMED` |
| **M-09** | Pembatalan Customer vs Administratif Receptionist | `BR-06`, `BR-13`: hak batal Customer `CONFIRMED`; `cancellation_source` `PROPOSED` | §3.2, §5.3–5.4, §10.6, §12.4–12.5 (`CONFIRMED`/`PROPOSED`) | §7.3, §7.5, §8.4–8.5, §11.2 (`CONFIRMED`/`PROPOSED`); **§11.1 masih tulis Customer Pembayaran `(baca)`** | **`INCONSISTENT`** | Hak pembatalan konsisten, tetapi Dashboard Spec §11.1 & §10.3 masih menyisakan teks lama `(baca)` untuk Pembayaran Customer (`INC-01`) |
| **M-10** | Transaksi `REFUND` tersendiri & kebijakan refund | `BR-07`, `BR-13`: transaksi `REFUND` tersendiri `PROPOSED`; persentase/syarat/aktor **`TBD`** | §4.1 FR-014, §5.5, §10.7, §12.6 (`PROPOSED`/`TBD`) | §8.14, §9.9, §11.2, §12 `RefundRecordDialog` (`PROPOSED`/`TBD`) | **`BLOCKED`** | Mekanisme pencatatan konsisten, tetapi implementasi aturan validasi & UI kebijakan refund terblokir oleh syarat/persentase/aktor refund yang masih **`TBD`** |
| **M-11** | State machine reservasi (8 status) & pembayaran (2 lapis) | `BR-06` (8 status + `expired` `PROPOSED`), `BR-07` (6 agregat + 4 transaksi `PROPOSED`) | §5.4–5.5, §10.6–10.7, §13.5 (8 reservasi + 6 agregat + 4 transaksi) | §5.7.1–5.7.3 (exact match 8 + 6 + 4 enum & penanda status) | **`CONSISTENT`** | Seluruh nama enum, definisi, dan penanda `CONFIRMED`/`PROPOSED` seragam di ketiga dokumen |
| **M-12** | Single-room vs multi-room | `BR-09` (**`TBD`**, rekomendasi single-room) | §9.4, §20 No. 9 (**`TBD`**; ERD dimodelkan single-room) | §7.6, §16.1 No. 9 (**`TBD`**; form 1 tipe kamar) | **`NEEDS DECISION`** | Ketiga dokumen selaras pada status `TBD`, namun wajib dikunci sebelum Phase 2 agar ERD tidak dirombak |
| **M-13** | Hak akses Customer, Receptionist, & Admin | `BR-16` (**`TBD`** matriks praktis: Admin backup operasional `PROPOSED`, Admin `REFUND`/`void`) | §3.2 (`Sesuai kebijakan`/`TBD` untuk aksi operasional Admin & `REFUND` Receptionist) | §9.8 menyembunyikan aksi operasional Admin default; §9.9/§11.2 beri Admin `REFUND`/`void`; **§11.1 hanya tulis `Monitoring`** | **`INCONSISTENT`** | Tidak ada tombol liar untuk kewenangan `TBD` di Admin, tetapi §11.1 vs §9.9/§11.2 Dashboard Spec perlu diselaraskan & `BR-16` masih `TBD` (`INC-08`) |
| **M-14** | Reservasi *walk-in* & WhatsApp oleh staf | `BR-17` (**`TBD`**, usulan `user_id nullable` + `created_by` + `booking_source`) | §3.2, §9.3, §10.6, §12.5 (**`TBD`**) | §8.4, §11.1–11.2, §16.1 No. 10 (**`TBD`**) | **`NEEDS DECISION`** | Selaras pada status `TBD`, namun berdampak langsung pada nullability `reservations.user_id` di Phase 2 |
| **M-15** | Kontrak API & penamaan endpoint | `BR-01`, `BR-02`, `BR-12` masih menyebut `/confirm` & `POST /payments` | §12.5 memakai `/payments/{paymentId}/verify`, `/reject`, `/check-in`, `/extend-deadline` | §10.6 diagram navigasi masih menyebut `Modal Konfirmasi + Unit` & `Modal Tolak` | **`INCONSISTENT`** | Perbedaan penamaan konseptual endpoint/modal antar-dokumen (`INC-04`) |
| **M-16** | ERD vs Data Dictionary (kelengkapan entitas) | `BR-11` (`attempt_number`), `BR-14` (`property_settings`), `BR-18` (`must_change_password`), `BR-20` (`notifications`) | ERD §9.3 memuat `room_images`, `notifications`, `property_settings`, **tetapi §10 Data Dictionary berhenti di §10.9 (`sessions`)**; `attempt_number` & `must_change_password` belum masuk | §7.8, §9.5, §9.10 merujuk entitas tersebut | **`MISSING`** | Data Dictionary §10.10–10.12 untuk 3 tabel baru di ERD belum ditulis (`INC-02`) dan 2 kolom opsional belum disinkronkan (`INC-09`) |
| **M-17** | Wireframe §14 & Referensi Versi di System Spec | Referensi v1.3 | **§13.2 masih merujuk `DASHBOARD_DESIGN_SPECIFICATION.md (v1.1)`**; **§14.3–14.9 Wireframe belum diperbarui** ke alur DP 30%/70%/bukti/`no_show` | Sudah v1.2 penuh | **`MISSING`** | Bagian §13.2 & §14 di System Spec tertinggal 1 iterasi (`INC-03`) |
| **M-18** | Autentikasi, DB session, anti-IDOR, & security | `BR-04` (`CONFIRMED`) | §4.1 FR-003/004, §10.9, §11.1, §15 (`CONFIRMED`) | §2.1, §7.5, §10.7, §11.3 (`CONFIRMED`) | **`CONSISTENT`** | Database-backed session, HTTP-only cookie, `bcrypt`, anti-IDOR, & `CRON_SECRET` selaras |
| **M-19** | Dokumen pendukung (`phase1_requirement_analysis.md` & `DESIGN.md`) | v1.3 (DP 30%, 6 jam, `no_show` hangus, batal Customer) | v1.2 (selaras v1.3) | v1.2 (selaras v1.3) | **`INCONSISTENT`** | `phase1_requirement_analysis.md` masih berisi usulan lama (DP fleksibel, 24 jam, batal hanya `pending`) (`INC-06`); `DESIGN.md` §6.7 belum berlabel `TBD`/`DUMMY` (`INC-07`) |
| **M-20** | Siklus 5 status unit kamar (`cleaning`) | `BR-15` (**`TBD`**, usulan 5 status termasuk `cleaning`) | §5.2, §9.3, §10.3, §20 No. 18 (`PROPOSED`/`TBD`) | §5.7.4, §8.12, §16.1 No. 8 (`PROPOSED`/`TBD`) | **`NEEDS DECISION`** | Enum 5 status sudah seragam, tinggal persetujuan final sebelum enum Prisma dibuat |
| **M-21** | Audit trail & kolom pencatatan | §4.8 mencatat `verified_by/at`, `recorded_by/at`, `cancellation_source`, `deadline_extended_*`, `actor_type` | §9.3, §10.6–10.8, §15 mencantumkan seluruh kolom audit, namun **tabel log riwayat perpanjangan deadline ganda** (jika diperpanjang >1×) hanya tersimpan 1 set kolom di `reservations` | §8.5, §8.10 menampilkan audit perpanjangan deadline di timeline | **`MISSING`** *(catatan desain)* | Jika `arrival_deadline_at` diperpanjang lebih dari 1 kali, kolom tunggal di `reservations` hanya menyimpan perpanjangan terakhir (riwayat sebelumnya wajib masuk `reservation_status_histories` atau log terpisah) |
| **M-22** | Anti-*double booking*, concurrency, & idempotency | `BR-03` (`CONFIRMED`), §4.7 & §4.9 (`SELECT FOR UPDATE`, `idempotency_key`, partial unique index) | §5.3, §9.5, §11.5, §15, §17.4–17.5 (`CONFIRMED`/`PROPOSED`) | §7.6, §8.5–8.6, §13.2 (penanganan `409 Conflict` & `idempotency_key`) | **`CONSISTENT`** | Mekanisme locking, conditional update, & idempotency selaras lintas 3 dokumen |
| **M-23** | Scheduled job (`expired` & `no_show`) vs Vercel Hobby | §4.6 (`PROPOSED`: *Lazy Sweep* + endpoint cron ber-`CRON_SECRET`) | §11.5, §12.6, §15 (`PROPOSED`: pola hibrida 2 lapis) | Tidak merujuk cron langsung (berinteraksi via status & 409) | **`INCONSISTENT`** *(risiko operasional)* | Pola hibrida terdokumentasi rapi, tetapi **notifikasi `expired`/`no_show` tepat waktu saat tidak ada traffic** di Vercel Hobby tetap membutuhkan external scheduler (atau menerima delay hingga cron harian) |
| **M-24** | Keputusan desain UI (`D2`, `D3`, `D7`, `D8`, `D9`, `Manrope`, Referensi 1 & 2) | Tidak bertentangan | §13.2 merujuk `Manrope`, `D2`, `D3`, `D7`, `D8`, `D9` (`CONFIRMED`) | §4, §5, §16.2 (`CONFIRMED`) | **`CONSISTENT`** | Seluruh keputusan desain UI terjaga tanpa pelanggaran aturan `AGENTS.md` |

---

# 3. TEMUAN INKONSISTENSI & CELAH DOKUMENTASI (`INC-01` – `INC-09`)

> Bagian ini memisahkan secara tegas **kesalahan/ketinggalan dokumentasi** dari keputusan bisnis yang memang belum dibuat.

| Kode | Kategori | Lokasi Spesifik | Deskripsi Temuan | Dampak Jika Tidak Diperbaiki | Rekomendasi Perbaikan |
|---|---|---|---|---|---|
| **INC-01** | Kesalahan Dokumentasi | `DASHBOARD_DESIGN_SPECIFICATION.md` §10.3 (L883) & §11.1 (L971) | Masih menuliskan Pembayaran Customer = `Milik sendiri (baca)` / `Status pembayaran (baca)`, bertentangan dengan §7.5, §7.9, & §11.2 (L984) yang mengizinkan Customer mengunggah/mengunggah ulang bukti DP 30%. | Developer frontend dapat salah mengimplementasikan halaman `/customer/payments` sebagai *read-only*. | Ubah teks §10.3 & §11.1 menjadi `Milik sendiri (lihat & unggah bukti DP 30%)`. |
| **INC-02** | Dokumentasi Belum Lengkap | `INAPKU_SYSTEM_SPECIFICATION.md` §10 (setelah L1245) | ERD §9.2–9.3 telah menambahkan tabel `room_images`, `notifications`, dan `property_settings`, tetapi Data Dictionary §10 masih berakhir di §10.9 (`sessions`). | Ambiguitas tipe data, constraint, dan nullability 3 tabel saat menulis `prisma/schema.prisma`. | Tambahkan §10.10 `room_images`, §10.11 `notifications`, dan §10.12 `property_settings` sebelum Phase 2. |
| **INC-03** | Dokumentasi Tertinggal | `INAPKU_SYSTEM_SPECIFICATION.md` §13.2 (L1451) & §14.3–14.9 (L1557–1660) | §13.2 masih merujuk `DASHBOARD_DESIGN_SPECIFICATION.md (v1.1)` (seharusnya `v1.2`), dan Wireframe konseptual §14.3–14.9 belum mencantumkan DP 30%, unggah bukti DP, verifikasi manual DP, pelunasan 70% check-in, perpanjang `no_show`, serta `REFUND` tersendiri. | Pembaca yang hanya membaca §14 mendapat gambaran lama. | Perbarui nomor versi di §13.2 dan selaraskan ringkas §14.3–14.9 (atau tandai §14 merujuk penuh ke Dashboard Spec v1.2). |
| **INC-04** | Perbedaan Penamaan | `BUSINESS_RULES_DECISION_REGISTER.md` (`BR-01`/`BR-02`/`BR-12`) vs `INAPKU_SYSTEM_SPECIFICATION.md` §12.5 vs `DASHBOARD_DESIGN_SPECIFICATION.md` §10.6 | Decision Register masih menyebut `/confirm` & `POST /payments`, sedangkan Spec §12.5 memisahkannya menjadi `/payments/{paymentId}/verify`, `/reject`, & `/check-in`; diagram navigasi Dashboard Spec §10.6 masih menyebut `Modal Konfirmasi + Unit`. | Berisiko menimbulkan duplikasi route handler atau salah kontrak API antara frontend & backend. | Tetapkan daftar endpoint Spec §12.5 sebagai kontrak tunggal dan seragamkan rujukan di Decision Register & Dashboard Spec §10.6. |
| **INC-05** | Celah Edge Case Alur | `BUSINESS_RULES_DECISION_REGISTER.md` (`BR-06` L152, `BR-13` L330) & `INAPKU_SYSTEM_SPECIFICATION.md` §5.4 | Jika Customer sudah benar-benar mentransfer DP 30%, mengunggah bukti (`awaiting_verification`), lalu menekan **Ajukan Pembatalan** sebelum Receptionist sempat memeriksa mutasi bank, menutup bukti secara diam-diam menjadi `unpaid` dapat menyembunyikan dana yang sudah masuk ke rekening penginapan. | Risiko sengketa dana: uang Customer sudah masuk rekening bank, tetapi di sistem `payment_status` tertulis `unpaid` sehingga tidak masuk antrean rekonsiliasi/refund. | Tambahkan aturan edge case: bila pembatalan terjadi saat `awaiting_verification`, beri penanda `needs_payment_reconciliation` (atau wajib tetap diperiksa staf apakah dana benar masuk sebelum ditutup), bukan menghapus/mengabaikan bukti. |
| **INC-06** | Dokumen Pendukung Usang | `docs/phase1_requirement_analysis.md` (Bagian 2, 3, & 7) | Masih memuat rekomendasi v1.1 (DP fleksibel, tenggat 24 jam, pembatalan Customer hanya saat `pending`) yang sudah digantikan keputusan `CONFIRMED` v1.3. | Dapat membingungkan jika dibaca tanpa catatan status historis. | Tambahkan 1 catatan header bahwa dokumen ini adalah *snapshot* analisis awal Phase 1 dan acuan aktif adalah Decision Register v1.3 + Spec v1.2. |
| **INC-07** | Catatan Placeholder | `DESIGN.md` §6.2 & §6.7 | Menampilkan harga `Rp250.000`/`400.000`/`600.000` dan jam `14.00`/`12.00` tanpa label `DUMMY`/`TBD` (sengaja tidak diubah sesuai aturan persetujuan eksplisit). | Risiko kecil pembaca mengira harga/jam landing page sudah resmi. | Pertahankan larangan ubah `DESIGN.md` hingga pemilik memberi data resmi properti & menyetujui pembaruan `DESIGN.md`. |
| **INC-08** | Ketidakselarasan Tabel Internal | `DASHBOARD_DESIGN_SPECIFICATION.md` §11.1 (L971) vs §9.9 & §11.2 (L984) | §11.1 menulis Admin `Pembayaran = Monitoring`, sedangkan §9.9 & §11.2 memberi Admin aksi catat `REFUND` tersendiri & `void` (`PROPOSED`). | Ketidakjelasan cepat saat membaca tabel menu §11.1. | Perbarui sel Admin `Pembayaran` di §11.1 menjadi `Monitoring, catat REFUND (PROPOSED/TBD), & void (PROPOSED)`. |
| **INC-09** | Atribut Opsional Belum Sinkron | `BUSINESS_RULES_DECISION_REGISTER.md` (`BR-11` `attempt_number`, `BR-18` `must_change_password`) vs `INAPKU_SYSTEM_SPECIFICATION.md` §9.3/§10 | Dua kolom opsional yang disebut di Decision Register belum muncul di ERD/Data Dictionary Spec v1.2, dan perpanjangan deadline `no_show` lebih dari 1× hanya tersimpan 1 set kolom di `reservations`. | Potensi perbedaan minor saat implementasi schema Prisma. | Putuskan saat finalisasi Phase 2 apakah `attempt_number` dihitung via `COUNT(*)` atau kolom, apakah `must_change_password` dipakai, dan pastikan setiap perpanjangan deadline juga masuk ke `reservation_status_histories`. |

---

# 4. KEPUTUSAN BISNIS & TEKNIS YANG MASIH TERBUKA

Seluruh item di bawah ini **belum `CONFIRMED`** dan tidak boleh diasumsikan final:

1. **Kebijakan Refund Pembatalan (`BR-07`, `BR-13` — `TBD`):** Persentase refund, batas waktu pembatalan bebas/potongan, syarat refund, serta aktor pencatat `REFUND` (Receptionist vs khusus Admin).
2. **Penyedia Object Storage Final (`BR-11`, Spec §20 No. 17 — `TBD`):** Vendor penyimpanan permanen untuk bukti DP 30% non-tunai (wajib) dan foto tipe kamar.
3. **SLA Verifikasi Receptionist & *Grace Window* (`BR-11`, `BR-12` — `TBD`):** Batas waktu penyelesaian pemeriksaan bukti DP oleh Receptionist dan durasi jendela unggah ulang jika bukti ditolak setelah melewati jam ke-6.
4. **Single-Room vs Multi-Room (`BR-09` — `TBD`):** Usulan MVP adalah 1 reservasi = 1 kamar.
5. **Status `expired` & State Machine Final (`BR-06`, `BR-07` — `PROPOSED`):** Persetujuan akhir 8 status reservasi (termasuk `expired`) dan 6 status pembayaran agregat + 4 status transaksi.
6. **Siklus 5 Status Unit Kamar (`BR-15` — `TBD`):** Persetujuan status `cleaning` pasca check-out serta izin ubah status oleh Receptionist.
7. **Reservasi *Walk-in* & WhatsApp oleh Staf (`BR-17` — `TBD`):** Apakah didukung di MVP (`user_id nullable` + `created_by` + `booking_source`).
8. **Matriks Hak Akses Terperinci (`BR-16` — `TBD`):** Menutup seluruh sel `Sesuai kebijakan` di Spec §3.2 (izin backup operasional Admin, Data Tamu Receptionist, profil staf, laporan harian Receptionist, `/admin/settings`).
9. **Jam Check-in/Check-out Resmi & Kebijakan Kedatangan Terlambat (`BR-06`, `BR-14` — `TBD`/`PROPOSED`):** Nilai resmi jam check-in/out di `property_settings`, penetapan final jam batas `no_show` (`23.00` masih `PROPOSED`), dan apakah sistem memblokir check-in bila pelunasan 70% belum dicatat.
10. **Verifikasi Email & Reset Password (`BR-18` — `TBD`):** Persetujuan menunda verifikasi email dan menjalankan reset password via Admin di MVP.
11. **Harga *Nett* vs Pajak/Biaya Tambahan (`BR-19` — `TBD`) & Skala 1 Properti + Ubah Harga Admin (`BR-08` — `PROPOSED`).**
12. **Kanal Notifikasi & Ekspor Laporan (`BR-20` — `TBD`):** Persetujuan *in-app* (`notifications`) dan ekspor CSV + cetak browser.
13. **Data Asli Properti (`BR-08` — `TBD`/`DUMMY`):** Harga kamar resmi, alamat, nomor WhatsApp/telepon, rekening bank & QRIS properti, daftar fasilitas nyata, dan jumlah unit kamar aktual.
14. **Hosting Bisnis Produksi, Backup, & Penempatan Login di Landing (`§11.1`, `§16.4`, `AGENTS.md` §3.4 — `TBD`).**

---

# 5. KLASIFIKASI IMPLEMENTATION READINESS & BLOCKER

### 1. `BLOCKER` — Wajib Diselesaikan Sebelum Implementasi Modul Terkait
| Item | Alasan Klasifikasi | Dampak Jika Belum Diputuskan |
|---|---|---|
| **Penyedia Object Storage Final (`BR-11` / `CF-13`)** | Customer wajib mengunggah bukti DP 30% non-tunai di MVP, sedangkan Vercel Hobby bersifat *ephemeral* (tidak bisa simpan file ke disk lokal). | Modul upload bukti DP (Phase 6–7) dan foto kamar (Phase 4) tidak dapat dibangun atau akan kehilangan file saat deploy. |
| **Kebijakan Refund & Aktor Pencatat (`BR-07`, `BR-13`)** | Menentukan validasi nominal maksimal refund, teks kebijakan yang tampil di UI Customer saat mengajukan pembatalan, dan RBAC endpoint `REFUND`. | UI Customer tidak dapat menampilkan syarat pembatalan yang benar dan backend tidak tahu apakah Receptionist boleh memanggil endpoint `REFUND`. |
| **SLA Verifikasi & *Grace Window* Bukti Ditolak (`BR-11`, `BR-12`)** | Menentukan perilaku backend ketika Receptionist menolak bukti DP pada menit setelah jam ke-6 (apakah langsung `expired` atau diperpanjang `dp_due_at`). | Risiko bug fatal: Customer yang ditolak buktinya pada jam ke-6 lewat 5 menit langsung ter-`expire` oleh *Lazy Sweep* tanpa kesempatan unggah ulang. |

### 2. `PRE-MIGRATION` — Wajib Diselesaikan Sebelum Schema Prisma & Migration Final (Phase 2)
| Item | Alasan Klasifikasi | Dampak Jika Belum Diputuskan |
|---|---|---|
| **Single-Room vs Multi-Room (`BR-09`)** | Menentukan apakah `room_type_id` & `room_id` berada langsung di `reservations` atau harus dipecah ke tabel `reservation_items`. | Keputusan terlambat memaksa perombakan total ERD, migrasi ulang, dan penulisan ulang seluruh service reservasi. |
| **Enum Final Status Reservasi (`expired`), Pembayaran (2 lapis), & Unit (`cleaning`) (`BR-06`, `BR-07`, `BR-15`)** | PostgreSQL `ENUM` di Prisma sulit diubah/dihapus nilainya setelah migrasi berjalan di database. | Memicu migrasi `ALTER TYPE` berisiko atau ketidaksesuaian nama status antara DB, API, dan UI. |
| **Reservasi *Walk-in* (`BR-17`)** | Menentukan `reservations.user_id` (`NOT NULL` vs `NULLABLE`) serta kolom `created_by`, `guest_email`, dan `booking_source`. | Mengubah kolom `NOT NULL` ke `NULLABLE` belakangan berdampak ke seluruh query `JOIN users` dan anti-IDOR. |
| **Harga *Nett* vs Pajak/Biaya Tambahan (`BR-19`)** | Menentukan apakah tabel `reservations` hanya memakai `total_price`/`dp_amount`/`remaining_amount` atau butuh 4 kolom komponen pajak/diskon. | Perubahan rumus harga memengaruhi snapshot DP 30% dan laporan pendapatan. |
| **Kebutuhan Tabel Pendukung: `notifications` (`BR-20`), `property_settings` (`BR-14`), & Token Auth (`BR-18`)** | Menentukan apakah tabel `notifications`, `property_settings`, dan `password_reset_tokens` ikut dibuat pada migrasi awal Phase 2. | Menghindari migrasi terpecah-pecah dan menyelaraskan Data Dictionary §10.10–10.12 (`INC-02`). |
| **Penyelesaian Edge Case `INC-05` (Batal saat `awaiting_verification`)** | Menentukan apakah perlu flag/status rekonsiliasi pada `payments` atau `reservations`. | Mencegah hilangnya jejak transfer DP nyata saat Customer membatalkan sebelum verifikasi. |

### 3. `PRE-BACKEND` — Wajib Diselesaikan Sebelum Implementasi Backend & RBAC (Phase 3–7)
| Item | Alasan Klasifikasi | Dampak Jika Belum Diputuskan |
|---|---|---|
| **Matriks Hak Akses Terperinci (`BR-16`)** | Menutup 7 celah `Sesuai kebijakan` (backup operasional Admin, status kamar Receptionist, Data Tamu, profil staf, laporan harian). | Middleware otorisasi Phase 3 dan authorization tests Phase 9 tidak dapat ditulis secara tegas. |
| **Penetapan Awal Batas `no_show` (`23.00` `PROPOSED`) & Kebijakan *Late Arrival*** | Menentukan nilai default `property_settings` saat mengisi `arrival_deadline_at` di endpoint verifikasi DP. | Service `/verify` membutuhkan nilai default valid untuk menghitung `arrival_deadline_at`. |
| **Syarat Pelunasan 70% pada Endpoint `/check-in` (`BR-14`)** | Menentukan apakah `/check-in` menolak keras bila `FINAL_SETTLEMENT` belum dicatat bersamaan. | Memengaruhi validasi atomik pada endpoint check-in. |
| **Penyeragaman Nama Endpoint (`INC-04`) & 1 Properti/Ubah Harga Admin (`BR-08`)** | Mengunci kontrak REST API agar frontend & backend memakai path yang sama. | Mencegah ketidaksesuaian route handler di `app/api/*`. |

### 4. `PRE-RELEASE` — Boleh Diselesaikan Sebelum Deployment / Peluncuran Produksi (Phase 9)
| Item | Alasan Klasifikasi | Dampak |
|---|---|---|
| **Jam Check-in/Check-out Resmi (`BR-14`)** | Disimpan di `property_settings` (bukan hardcoded), sehingga dapat diisi/diubah tanpa ubah kode. | Pengembangan dapat memakai nilai konfigurasi contoh berlabel `TBD` hingga pemilik mengesahkan jam resmi. |
| **Harga Resmi Kamar & Data Properti Asli (`BR-08`)** | Menggunakan seeder `DUMMY` dan placeholder `[ISI ...]` selama pengembangan. | Wajib diganti sebelum go-live agar tamu melihat tarif, alamat, WhatsApp, dan rekening/QRIS asli. |
| **Hosting Bisnis Produksi, Domain, & Biaya Operasional (§11.1)** | Vercel Hobby & Prisma Postgres cukup untuk pengembangan/uji personal nonkomersial. | Evaluasi upgrade paket/hosting produksi dilakukan sebelum operasional komersial. |
| **Strategi Backup & Restore Database (§16.4)** | Tidak menghambat pengembangan lokal/staging. | Wajib diuji sebelum menampung data transaksi nyata. |
| **External Cron Scheduler untuk `/api/internal/jobs/sweep-reservations` (`INC-14`)** | *Lazy Sweep* sudah menjaga akurasi ketersediaan kamar real-time; cron berkala dibutuhkan agar notifikasi `expired`/`no_show` terkirim tepat waktu saat tanpa traffic. | Dapat dikonfigurasi pada Phase 9 saat deployment. |

### 5. `NON-BLOCKING` — Dapat Diputuskan Kemudian Tanpa Merusak Fondasi Sistem
| Item | Alasan Klasifikasi | Dampak |
|---|---|---|
| **Ekspor Laporan Lanjutan (PDF/XLSX di luar CSV, `BR-20`)** | CSV + cetak browser sudah mencukupi MVP tanpa dependency berat. | Dapat ditambah di iterasi pasca-MVP tanpa ubah DB. |
| **Kanal Notifikasi Lanjutan (Email/WhatsApp API, `BR-20`)** | Service notifikasi dapat dibangun dengan abstraksi agar kanal *in-app* berjalan dulu dan kanal eksternal ditambah kemudian. | Tidak memengaruhi skema inti reservasi/pembayaran. |
| **Penempatan Tautan Login/Daftar di Navbar Landing Page (`AGENTS.md` §3.4)** | Ditetapkan khusus saat perancangan autentikasi Phase 3/5 agar tidak mengganggu landing page yang sudah disetujui. | Halaman `/login` & `/register` tetap dapat diuji langsung lewat URL selama Phase 3. |
| **Usulan Desain Visual `D1`, `D4`, `D5`, `D6`, `D10`, `D11` & Catatan Historis `phase1_requirement_analysis.md`** | Tidak memengaruhi arsitektur database maupun transaksi backend. | Dapat disetujui sebelum memasuki Phase 5 (Dashboard). |

---

# 6. RISIKO JIKA IMPLEMENTASI DIMULAI TERLALU AWAL

1. **Perombakan Migrasi Database (Risiko Tinggi):** Memulai Phase 2 sebelum `BR-09` (*single-room*), `BR-06`/`BR-07`/`BR-15` (enum PostgreSQL), `BR-17` (*walk-in* `user_id nullable`), dan `BR-19` (harga *nett*) dikunci berisiko memicu *breaking migration* dan penulisan ulang query transaksi.
2. **Jalan Buntu di Modul Bukti DP (Risiko Tinggi):** Karena Customer wajib mengunggah bukti DP 30% non-tunai, menunda pilihan penyedia object storage (`TBD`) akan menghambat pengujian end-to-end alur reservasi pada Phase 6–7 dan gagal saat deploy ke Vercel Hobby.
3. **Bug Keuangan & Sengketa Tamu (Risiko Tinggi):** Tanpa kejelasan *grace window* saat bukti ditolak lewat jam ke-6 dan penanganan edge case `INC-05` (batal saat `awaiting_verification`), sistem berpotensi meng-`expire` tamu secara tidak adil atau menyembunyikan transfer uang yang sudah masuk rekening.
4. **Otorisasi RBAC Mengambang (Risiko Sedang):** Memulai Phase 3 sebelum `BR-16` dikunci memaksa developer menebak izin Admin pada aksi operasional & `REFUND`, yang melanggar aturan `AGENTS.md` §2.
5. **Regresi Dokumentasi (Risiko Rendah–Sedang):** 9 celah dokumentasi kecil (`INC-01`–`INC-09`) yang belum dirapikan dapat menimbulkan salah tafsir kontrak endpoint atau Data Dictionary di tengah jalan.

---

# 7. REKOMENDASI URUTAN PENYELESAIAN

1. **Langkah 1 — Persetujuan Paket Keputusan `PRE-MIGRATION` & `BLOCKER` oleh Pemilik Proyek (1 Sesi Singkat):**
   - Putuskan 6 item `PRE-MIGRATION`: `BR-09` (*single-room*), `BR-06` (`expired` 8 status), `BR-07` (model 2 lapis + penanganan `INC-05`), `BR-15` (5 status termasuk `cleaning`), `BR-17` (*walk-in* `user_id nullable`), `BR-19` (harga *nett*), plus tabel `notifications` (`BR-20`), `property_settings` (`BR-14`), & tunda verifikasi email (`BR-18`).
   - Putuskan 3 item `BLOCKER` (atau konfirmasi strategi sementara untuk dev lokal): penyedia object storage final (mis. Vercel Blob / Supabase Storage / Cloudinary / Cloudflare R2), *grace window* penolakan bukti DP, serta aktor & aturan umum pencatatan `REFUND`.
2. **Langkah 2 — Persetujuan Paket `PRE-BACKEND` (`BR-16` & `BR-08`):**
   - Kunci matriks izin `BR-16` (apakah Admin boleh backup operasional atau khusus monitoring + `REFUND`/`void`), batas awal `no_show` (`23.00`), serta syarat pelunasan 70% saat check-in.
3. **Langkah 3 — Patch Dokumentasi Ringkas (Menutup `INC-01` – `INC-09`):**
   - Lengkapi Data Dictionary §10.10–10.12, perbarui rujukan versi §13.2 & ringkasan §14 di `INAPKU_SYSTEM_SPECIFICATION.md`, perbaiki teks §10.3/§10.6/§11.1 di `DASHBOARD_DESIGN_SPECIFICATION.md`, dan beri catatan *snapshot historis* pada `phase1_requirement_analysis.md`.
4. **Langkah 4 — Masuk ke Phase 2 (Arsitektur & Database):**
   - Setelah Langkah 1–3 selesai, mulai Phase 2 dengan kepercayaan tinggi: pasang Prisma (dengan persetujuan dependency), pisahkan env Development & Production (Prisma Postgres), buat `prisma/schema.prisma`, migrasi, seeder `DUMMY`, dan uji constraint anti-*double booking* & idempotency.

---

# 8. KESIMPULAN KESIAPAN MENUJU PHASE 2

- **Status Kesiapan Saat Ini:** **`BELUM SIAP LANGSUNG MIGRASI (READY WITH CONDITIONS)`**.
- **Alasan:** Fondasi arsitektur, teknologi, alur reservasi DP 30% (6 jam), verifikasi manual, pelunasan 70%, `no_show` hangus, dan desain 3 dashboard sudah **sangat matang (≈ 85–90% siap)**. Namun memulai pembuatan schema Prisma dan migrasi database **sebelum mengunci 6 keputusan `PRE-MIGRATION`** (`BR-09`, `BR-06`, `BR-07`, `BR-15`, `BR-17`, `BR-19` + tabel pendukung `BR-14`/`BR-18`/`BR-20`) dan melengkapi Data Dictionary §10.10–10.12 akan berisiko tinggi menimbulkan perombakan schema di tengah jalan.
- **Syarat Minimal Masuk Phase 2:** Pemilik proyek menyetujui paket `PRE-MIGRATION` pada Bagian 7 Langkah 1 (sedangkan item `PRE-RELEASE` & `NON-BLOCKING` tidak perlu menghambat Phase 2).

---

# 9. DAFTAR FILE YANG BERUBAH

- **File baru yang dibuat pada task audit ini:** `docs/CROSS_DOCUMENT_AUDIT_REPORT.md`
- **File yang TIDAK diubah:** `docs/BUSINESS_RULES_DECISION_REGISTER.md`, `docs/INAPKU_SYSTEM_SPECIFICATION.md`, `docs/DASHBOARD_DESIGN_SPECIFICATION.md`, `docs/phase1_requirement_analysis.md`, `AGENTS.md`, `DESIGN.md`, serta seluruh file kode aplikasi, konfigurasi, dan dependency (`app/`, `components/`, `lib/`, `public/`, `package.json`).

---

# 10. DECISION RESOLUTION ADDENDUM

> Bagian ini mencatat resolusi keputusan setelah audit historis (§1–§9) selesai, **tanpa mengubah hasil audit historis di atas**.

## Addendum 1 — Resolusi `BR-09` & `M-12` (Single-Room Reservation: `CONFIRMED`)

- **Tanggal Resolusi:** 15 Desember 2026
- **Perubahan Status:** **`BR-09`** berubah dari `TBD` menjadi **`CONFIRMED`**; topik audit **`M-12`** (`Single-room vs multi-room`) dinyatakan **TERSELESAIKAN (`RESOLVED — CONSISTENT`)**.
- **Keputusan Final Single-Room (`CONFIRMED`):**
  1. Satu reservasi hanya berlaku untuk **satu unit kamar** (1 record `reservations` = 1 pemesanan 1 kamar).
  2. Customer hanya memilih **satu tipe kamar** (`room_type_id`) dan rentang tanggal menginap `[check_in_date, check_out_date)` dalam satu reservasi, tanpa input jumlah kamar dan tanpa pemilihan nomor kamar.
  3. Receptionist menetapkan **maksimal satu unit kamar** (`room_unit_id`, `NULL` selama belum ditetapkan) setelah DP 30% terverifikasi secara manual.
  4. Jika Customer membutuhkan beberapa kamar, Customer membuat **reservasi terpisah** untuk setiap kamar. Setiap reservasi berdiri independen (memiliki nomor reservasi, status, DP 30%, pelunasan 70%, pembatalan, refund, `no_show`, dan histori masing-masing).
  5. **Group booking atomik (*all-or-nothing*) tidak termasuk ruang lingkup MVP (`OUT OF SCOPE`)** — reservasi terpisah tidak dijamin berhasil secara atomik sebagai satu paket.
- **Konsekuensi Database & Transaksi:**
  - **Tidak membutuhkan tabel `reservation_items`** untuk MVP; tidak ada struktur multi-room pada ERD.
  - `reservations.room_type_id` (`NOT NULL`) menyimpan pilihan tipe kamar Customer, dan `reservations.room_unit_id` (`NULLABLE`, FK `rooms.id`) menyimpan maksimal 1 unit fisik yang ditetapkan Receptionist.
  - Pengecekan anti-*double booking* dan penetapan unit menggunakan interval *half-open* **`[check_in_date, check_out_date)`** (`existing.check_in_date < new.check_out_date AND existing.check_out_date > new.check_in_date`), sehingga check-out pada tanggal yang sama dengan check-in reservasi berikutnya **tidak dianggap overlap**, dijalankan *concurrency-safe* melalui transaksi & locking PostgreSQL.
  - Setiap reservasi menyimpan snapshot `price_per_night_snapshot`, `total_price`, `dp_amount_snapshot`, dan `remaining_amount_snapshot` sendiri; pembayaran, refund, pembatalan, `no_show`, dan histori status terikat langsung pada satu `reservation_id`.
- **Dokumen yang Disinkronkan:**
  1. `docs/BUSINESS_RULES_DECISION_REGISTER.md` (v1.3 → **v1.4**)
  2. `docs/INAPKU_SYSTEM_SPECIFICATION.md` (v1.2 → **v1.3**)
  3. `docs/DASHBOARD_DESIGN_SPECIFICATION.md` (v1.2 → **v1.3**)
  4. `docs/CROSS_DOCUMENT_AUDIT_REPORT.md` (penambahan Addendum 1 tanpa mengubah §1–§9)
- **Keputusan Lain yang Tidak Berubah:** Seluruh keputusan `TBD` / `PROPOSED` lainnya (termasuk penyedia object storage, kebijakan/syarat/persentase refund, SLA verifikasi & *grace window*, status `expired` & batas awal `23.00`, siklus `cleaning`, matriks izin `BR-16`, *walk-in* `BR-17`, reset password/verifikasi email `BR-18`, harga *nett* `BR-19`, kanal notifikasi/CSV `BR-20`, jam check-in/out resmi, harga resmi kamar, dan hosting produksi) **tetap pada status sebelumnya dan tidak ikut diubah**.

---

## Addendum 2 — Resolusi `BR-17` & `M-14` (Multi-Channel Reservation: `CONFIRMED`)

- **Tanggal Resolusi:** 15 Desember 2026
- **Perubahan Status:** **`BR-17`** berubah dari `TBD` menjadi **`CONFIRMED`**.
- **Tiga Sumber Reservasi Resmi (`booking_source`, permanen/immutable):**
  1. `ONLINE`: Customer melakukan reservasi sendiri melalui website (`user_id NOT NULL`, `created_by = customer.id`).
  2. `WALK_IN`: Tamu datang langsung dan Receptionist membuat reservasi melalui dashboard (`user_id` nullable, `created_by = receptionist.id`).
  3. `WHATSAPP`: Tamu menghubungi WhatsApp dan Receptionist membuat reservasi melalui dashboard (`user_id` nullable, `created_by = receptionist.id`).
- **Aturan `user_id` Nullable & Identitas Tamu:**
  - Ketiga sumber disimpan pada **satu tabel `reservations` tunggal** (tanpa tabel reservasi terpisah untuk `WALK_IN`/`WHATSAPP`).
  - `reservations.user_id` bersifat `NULLABLE` (`ONLINE`: wajib terhubung ke akun Customer; `WALK_IN`/`WHATSAPP`: boleh `NULL` atau opsional dikaitkan ke akun Customer terdaftar).
  - Identitas tamu (`guest_name NOT NULL`, `guest_phone NOT NULL`, `guest_email NULLABLE`) wajib tersimpan langsung pada setiap record `reservations` sehingga tidak bergantung sepenuhnya pada tabel `users`.
- **Atribusi `created_by`:**
  - Kolom `reservations.created_by` (`BIGINT NOT NULL`, FK → `users.id`, selaras dengan konvensi `*_by` ERD) mencatat akun nyata pembuat reservasi (Customer untuk `ONLINE`; Receptionist untuk `WALK_IN`/`WHATSAPP`). Dilarang membuat akun sistem palsu untuk mengisi kolom ini.
- **Keseragaman Aturan Single-Room & Pembayaran:**
  - Seluruh sumber (`ONLINE`, `WALK_IN`, `WHATSAPP`) mengikuti model **single-room `BR-09`** (`CONFIRMED`), validasi ketersediaan `[check_in_date, check_out_date)` & anti-*double booking* *concurrency-safe*, serta **aturan pembayaran MVP yang sama** (**DP 30%**, **tenggat 6 jam**, **pelunasan 70% saat check-in**, **verifikasi manual DP oleh Receptionist**, tanpa payment gateway otomatis).
  - **Edge Case Terbuka (`TBD`):** Hubungan antara tenggat DP 6 jam dan pencatatan pembayaran check-in pada **`WALK_IN` hari yang sama** dicatat sebagai edge case uji dan **Open Question (`TBD`)**; tidak ada pengecualian otomatis terhadap aturan DP 30%.
- **Status Temuan Audit Terkait:**
  - **`M-14`** (*Reservasi walk-in & WhatsApp oleh staf* — merujuk pada `BR-17`) dinyatakan **TERSELESAIKAN (`RESOLVED — CONSISTENT`)** untuk model data, `booking_source`, `user_id` nullable, `created_by`, dan kewenangan Receptionist *(dengan catatan edge case same-day `WALK_IN` tetap `TBD`)*.
  - **Klarifikasi `M-17`:** Pada tabel audit §2, `M-17` merujuk pada *Wireframe §14 & Referensi Versi di System Spec* (`INC-03`), **bukan** `BR-17`; oleh karena itu **`M-17` tetap berstatus `MISSING` dan tidak diklaim terselesaikan**.
- **Dokumen yang Disinkronkan:**
  1. `docs/BUSINESS_RULES_DECISION_REGISTER.md` (v1.4 → **v1.5**)
  2. `docs/INAPKU_SYSTEM_SPECIFICATION.md` (v1.3 → **v1.4**)
  3. `docs/DASHBOARD_DESIGN_SPECIFICATION.md` (v1.3 → **v1.4**)
  4. `docs/CROSS_DOCUMENT_AUDIT_REPORT.md` (penambahan Addendum 2 tanpa mengubah §1–§9 & Addendum 1)
- **Keputusan Lain yang Tidak Berubah:** Seluruh keputusan `TBD` / `PROPOSED` lainnya tetap pada status sebelumnya dan tidak ikut diubah menjadi `CONFIRMED`.

---

## Addendum 3 — Finalisasi Dokumentasi Pra-Phase 2 (`v1.6` / `v1.5` / `v1.5`)

- **Tanggal Finalisasi:** 15 Desember 2026
- **Keputusan Baru yang Ditetapkan `CONFIRMED`:**
  1. **Pembagian kewenangan refund (`C-NEW-9`):** **Receptionist mengajukan** permohonan `REFUND` (`pending_approval`, `requested_by`) dan **Admin menyetujui** (`verified`, `approved_by`, `approved_at`) atau menolak (`rejected`) pada reservasi `cancelled`; tetap ditolak pada `no_show`.
  2. **Aturan pembayaran per kanal (`C-NEW-10`):** Pada **`WALK_IN`**, pembayaran DP 30% dan pelunasan 70% dapat diselesaikan sekaligus saat kedatangan sebagai **dua transaksi terpisah** (`DP` + `FINAL_SETTLEMENT`); pada **`WHATSAPP`**, berlaku DP 30% dengan tenggat 6 jam sejak dibuat. *(Menyelesaikan edge case `WALK_IN` hari yang sama!)*
  3. **Formula & snapshot harga (`C-NEW-11`):** Total harga kamar = **harga per malam × jumlah malam**, disimpan sebagai **snapshot harga saat reservasi dibuat**, dan **harga reservasi lama tidak berubah** saat tarif diperbarui.
- **Rekomendasi Terukur yang Dicatat `PROPOSED` (BELUM `CONFIRMED`):**
  - Jam check-in **`14.00`**, check-out **`12.00`**, zona waktu **`Asia/Jakarta`** (disimpan di `property_settings`, bukan hardcoded).
  - *No-show cutoff* pukul **`23.00`** (`property_settings`).
  - **SLA verifikasi bukti maksimal 2 jam** & ***grace window* 2 jam setelah penolakan**.
- **Konflik Dokumentasi & Penamaan yang Berhasil Diselesaikan:**
  - **Konflik Penamaan Tabel & FK (`rooms` vs `room_units`, `room_id` vs `room_unit_id`):** Dikunci seragam — nama tabel resmi **`rooms`** (bukan `room_units`), kolom FK di `reservations` adalah **`room_unit_id`** (`NULLABLE`, FK → `rooms.id`), `user_id` nullable, `created_by` (`NOT NULL`, FK → `users.id`), `booking_source` (`ONLINE`/`WALK_IN`/`WHATSAPP`), serta `guest_name`/`guest_phone`/`guest_email`. Seluruh sisa `room_id` pada 3 dokumen utama telah dibersihkan.
  - **`INC-01` & `INC-08` (Dashboard Spec §10.3 & §11.1):** Diperbarui menjadi `Milik sendiri (lihat & unggah bukti DP 30%)` untuk Customer dan `Monitoring, setujui/tolak REFUND, & void` untuk Admin.
  - **`INC-02` (Data Dictionary §10.10–10.12):** Tabel `room_images`, `notifications`, dan `property_settings` kini lengkap pada Data Dictionary `INAPKU_SYSTEM_SPECIFICATION.md` v1.5.
  - **`INC-03` (`M-17`):** Rujukan versi pada Spec §13.2 diperbarui ke `DASHBOARD_DESIGN_SPECIFICATION.md (v1.5)` dan §14 diberi catatan rujukan resmi ke Dashboard Spec v1.5.
  - **`INC-04`:** Label modal pada diagram navigasi Dashboard Spec §10.6 diseragamkan (`Modal Verifikasi DP & Tetapkan Unit` / `Modal Tolak Bukti DP`).
  - **`INC-05`:** Ditambahkan flag `reservations.needs_payment_reconciliation` (`PROPOSED`) bila Customer membatalkan saat `awaiting_verification`.
  - **`INC-06` (`M-19` sebagian):** `docs/phase1_requirement_analysis.md` ditandai eksplisit sebagai **DOKUMEN HISTORIS (`SUPERSEDED`)** tanpa menghapus riwayat auditnya.
- **Dokumen yang Diperbarui pada Finalisasi Ini:**
  1. `docs/BUSINESS_RULES_DECISION_REGISTER.md` (`v1.5` → **`v1.6`**)
  2. `docs/INAPKU_SYSTEM_SPECIFICATION.md` (`v1.4` → **`v1.5`**)
  3. `docs/DASHBOARD_DESIGN_SPECIFICATION.md` (`v1.4` → **`v1.5`**)
  4. `docs/phase1_requirement_analysis.md` (penambahan banner `HISTORICAL / SUPERSEDED` tanpa menghapus isi)
  5. `docs/CROSS_DOCUMENT_AUDIT_REPORT.md` (penambahan Addendum 3 tanpa mengubah §1–§9, Addendum 1, & Addendum 2)
- **Masalah / Keputusan Terbuka yang Masih Menghalangi Sebelum Implementasi Database & Backend Final:**
  1. **`BLOCKER` Modul Upload Bukti DP:** Penyedia **object storage final** (`TBD` — `CF-13`) belum ditentukan.
  2. **`PRE-MIGRATION` Enum & Tabel Pendukung:** Persetujuan eksplisit atas enum final `expired` (`BR-06`), 5 status unit `cleaning` (`BR-15`), harga *nett* vs pajak (`BR-19`), tabel `notifications` (`BR-20`), `property_settings` (`BR-14`), & tunda verifikasi email (`BR-18`).
  3. **`PRE-BACKEND` RBAC & Kebijakan Refund:** Persetujuan eksplisit atas persentase/batas waktu/syarat refund (`BR-13` `TBD`), sisa sel `Sesuai kebijakan` di `BR-16` (izin backup operasional Admin, Data Tamu, profil staf, ubah status unit Receptionist), serta persetujuan final rekomendasi `PROPOSED` (jam `14.00`/`12.00`/`Asia/Jakarta`, cutoff `23.00`, SLA 2 jam, *grace window* 2 jam).

---

## Addendum 4 — Koreksi Final Pra-Phase 2 (`v1.7` / `v1.6` / `v1.6`)

- **Tanggal Finalisasi:** 15 Desember 2026
- **A. Koreksi Aturan Refund dari `TBD` Menjadi `CONFIRMED`:**
  1. Pembatalan oleh Customer **minimal 24 jam sebelum check-in**: **refund 100%** dari pembayaran yang telah diterima.
  2. Pembatalan oleh Customer **kurang dari 24 jam sebelum check-in**: **tidak ada refund (0%)**.
  3. Pembatalan oleh **properti** (administratif Receptionist): **refund 100%** dari pembayaran yang telah diterima.
  4. **`no_show` tetap berbeda dari `cancelled`**: **DP 30% hangus** dan tidak dikembalikan.
  5. Refund dicatat sebagai transaksi **`REFUND` tersendiri** pada tabel `payments`.
  6. **Receptionist mengajukan refund** (`pending_approval`, `requested_by`) dan **Admin menyetujui** (`verified`, `approved_by`, `approved_at`) atau **menolak** (`rejected`).
  7. **Seluruh proses dicatat dalam `audit_logs`** (ditambahkan sebagai entitas resmi #13 pada ERD §9.3 & Data Dictionary §10.13 `INAPKU_SYSTEM_SPECIFICATION.md` v1.6, berelasi FK ke `users`, `reservations`, `payments`, dan `rooms`).
  8. **SLA pemrosesan/transfer dana refund** tetap berstatus **`TBD`**.
- **B. Finalisasi Keputusan Implementasi Skema MVP (`CONFIRMED`):**
  1. Gunakan status reservasi **`expired`** (`BR-06`).
  2. Gunakan status fisik kamar **`cleaning`** (`BR-15`).
  3. Siapkan tabel **`notifications`** (`BR-20`).
  4. Gunakan tabel **`property_settings`** untuk konfigurasi properti dan jam operasional (`BR-14`).
  5. **Harga *nett*** tanpa pajak dan biaya tambahan untuk MVP (`BR-19`).
  6. **Verifikasi email ditunda** untuk MVP (`BR-18`).
  7. Gunakan **Cloudflare R2** sebagai pilihan object storage untuk implementasi upload bukti pembayaran berikutnya (`CF-13` / `BR-11`) — **konfigurasi kredensial dan integrasi upload belum dilakukan**.
- **C. Rekomendasi yang Tetap Dipertahankan Berstatus `PROPOSED` (Bukan Keputusan Operasional Final):**
  - Check-in **`14.00`**, check-out **`12.00`**, zona waktu **`Asia/Jakarta`**, *no-show cutoff* **`23.00`**, SLA pemeriksaan bukti **`2 jam`**, dan *grace window* **`2 jam`** setelah penolakan.
- **D. Hasil Audit Ulang Konsistensi:**
  - Seluruh keputusan refund lama yang sebelumnya berstatus `TBD` telah diperbarui menjadi `CONFIRMED` di ketiga dokumen utama (hanya SLA pemrosesan refund yang tetap `TBD`).
  - ERD §9.3, Data Dictionary §10.1–§10.13, API Contract §12, Role Permission Matrix §3.2, Reservation & Payment State Machine, Enum, dan relasi `payments` ↔ `reservations` ↔ `rooms` (`room_unit_id`) ↔ `users` ↔ `audit_logs` telah diverifikasi konsisten.
  - **Kesiapan Phase 2:** **SIAP (`READY`)** — seluruh `BLOCKER` & `PRE-MIGRATION` skema telah terselesaikan!
- **Dokumen yang Diperbarui pada Koreksi Final Ini:**
  1. `docs/BUSINESS_RULES_DECISION_REGISTER.md` (`v1.6` → **`v1.7`**)
  2. `docs/INAPKU_SYSTEM_SPECIFICATION.md` (`v1.5` → **`v1.6`**)
  3. `docs/DASHBOARD_DESIGN_SPECIFICATION.md` (`v1.5` → **`v1.6`**)
  4. `docs/CROSS_DOCUMENT_AUDIT_REPORT.md` (penambahan Addendum 4 tanpa mengubah §1–§9 & Addendum 1–3)
