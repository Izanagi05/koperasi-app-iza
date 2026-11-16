# PRD — Sistem Informasi Manajemen Koperasi (SIMK)

*Product Requirements Document · **Versi 2.0** · November 2026*
*Menggantikan PRD v1.0. Disinkronkan dengan snapshot kode (Laravel 10 + React TypeScript).*

---

## 0. Cara Membaca Dokumen Ini

### 0.1 Legenda status

Setiap requirement diberi status terhadap **snapshot kode**, bukan terhadap harapan:

| Ikon | Arti |
|---|---|
| ✅ | **Terimplementasi** — ada di kode dan sesuai requirement |
| 🟡 | **Sebagian** — ada, tetapi tidak lengkap, atau hanya ada di UI (tidak ditegakkan server) |
| ❌ | **Belum ada** — requirement sah, belum ada kodenya |
| ⚠️ | **Konflik** — kode dan requirement bertentangan; butuh perbaikan atau keputusan |

### 0.2 Hierarki sumber kebenaran

1. Fakta kode: `01_SYSTEM_&_DB_FACT`, `03_API_&_FRONTEND_CONTRACT` (skema, route, state, tipe).
2. Pemisahan aturan backend / UI / bypass: `02_BUSINESS_FLOW_&_RULES`.
3. Daftar gap: `04_GAP_ANALYSIS_PRD`.
4. Keputusan produk pemilik (5 koreksi wajib v2.0) — ditulis sebagai **requirement target**, dan jika berbeda dari kode ditandai ⚠️.
5. PRD v1.0 — hanya untuk niat produk. Fitur v1.0 yang tidak ada di kode dipindahkan ke **Bab 12 (Roadmap)**, bukan dipertahankan sebagai fitur aktif.

> Nama tabel, kolom, enum, dan endpoint di dokumen ini disalin dari fakta kode. Jika ada nilai yang tidak ada di fakta, dokumen menulis "tidak terverifikasi" dan tidak mengarangnya.

---

## 1. Ringkasan Eksekutif

SIMK adalah aplikasi web fullstack untuk koperasi simpan pinjam dan unit usaha. Sistem ini menggantikan pencatatan Excel dengan siklus: pendaftaran anggota, simpanan, pinjaman, unit usaha (persediaan), pembukuan kas, Accounting Core (jurnal umum), inventaris aset, SHU, serta CMS untuk halaman publik koperasi.

**Stack aktual:**

| Lapisan | Teknologi |
|---|---|
| Backend | PHP `^8.1`, Laravel `^10.10` (terkunci `v10.50.3`) |
| Auth API | `tymon/jwt-auth ^2.3`, guard `api` driver `jwt`, Bearer token |
| Database | **PostgreSQL** (keputusan v2.0, lihat §3.2) |
| Frontend | React `^19.2.8`, TypeScript `~6.0.2`, Vite `^8.3.0` |
| State & routing | Redux Toolkit `^2.13.0`, React Redux `^9.3.0`, React Router DOM `^7.18.4` |
| UI | Tailwind CSS `^4.3.3`, `lucide-react`, `lenis` |

**Pengguna:** `admin`, `ketua`, `bendahara`, `sekretaris`, `pengawas`, `anggota`, `calon_anggota`.

---

## 2. Latar Belakang, Masalah, dan Tujuan

### 2.1 Kondisi sebelum sistem

- Pencatatan manual di banyak sheet Excel yang saling bergantung; saldo bisa diedit langsung.
- SHU dihitung manual tiap akhir tahun dan rawan salah.
- Tidak ada jejak audit; format laporan tidak konsisten; data tersebar di banyak file.

### 2.2 Tujuan produk

1. Memusatkan seluruh data koperasi dalam satu sistem.
2. Setiap pergerakan uang memiliki jejak (`transaksi_keuangan`, dan jurnal di Accounting Core).
3. PHU, Neraca, dan SHU dihitung dari data transaksi.
4. Visibilitas sesuai peran bagi pengurus dan anggota.
5. Pendaftaran anggota berjenjang (estafet) dengan pembagian tugas Sekretaris dan Bendahara.

---

## 3. Lingkup, Asumsi, dan Keputusan Teknis

### 3.1 Dalam lingkup (v2.0)

Autentikasi JWT · Keanggotaan (dua pintu pendaftaran) · Simpanan & leveling SP · Pinjaman · Keuangan & arus kas · **Accounting Core** · Unit usaha/persediaan · Inventaris aset & penyusutan · SHU · **CMS halaman publik** · RBAC & log audit · Pengaturan sistem.

### 3.2 Keputusan database: PostgreSQL ⚠️

Seluruh referensi MySQL pada v1.0 diganti **PostgreSQL**. Dasarnya: migration `2026_11_06_141859_sync_all_sequence` memakai guard `DB::getDriverName() === 'pgsql'` untuk sinkronisasi sequence.

Tindakan wajib agar keputusan ini konsisten dengan repo (konfigurasi saat ini masih mengarah ke MySQL):

| # | Temuan di kode | Tindakan |
|---|---|---|
| 1 | `.env.example`: `DB_CONNECTION=mysql`, port `3306`; fallback `config/database.php` juga `mysql` | Ubah ke `pgsql` (port `5432`) |
| 2 | `2026_11_06_140153_sync_anggota_id_sequence` memanggil `pg_get_serial_sequence()` dan `setval()` **tanpa guard driver** | Tambahkan guard `pgsql` seperti pada `sync_all_sequence`, atau gabungkan ke migration tersebut |
| 3 | `.env` runtime tidak ada di snapshot | Pastikan `.env` production memakai `pgsql` |

### 3.3 Di luar lingkup (v2.0)

Integrasi payment gateway · aplikasi mobile native · multi-koperasi · pelaporan pajak otomatis ke DJP.

### 3.4 Asumsi

- Satu koperasi per instalasi; akses via browser (desktop dan mobile web).
- Frontend yang dibangun berasal dari `appfiks/src`. Folder `appfiks/srcgwe1` adalah pohon duplikat dan **bukan** root build (`index.html` memuat `/src/main.tsx`).

---

## 4. Pengguna, Peran, dan Otorisasi

### 4.1 Peran (seed mapping, bukan constraint DB)

| `id_peran` | `nama` | Keterangan |
|---:|---|---|
| 1 | `admin` | Administrator sistem |
| 2 | `calon_anggota` | Hasil registrasi online, belum penuh |
| 3 | `anggota` | Anggota |
| 4 | `ketua` | Pengurus (Eksekutif Tertinggi / Setara Admin dalam Operasional & Sistem) |
| 5 | `bendahara` | Pengurus (Operasional Keuangan & Kas) |
| 6 | `sekretaris` | Pengurus (Administrasi Keanggotaan & CMS) |
| 7 | `pengawas` | Pengawas (Monitoring & Audit) |

> **Prinsip Kesetaraan Admin & Ketua:** Peran `admin` dan `ketua` berstatus setara (*peer executive administrator*) dalam sistem. Seluruh wewenang fungsionalitas, pengelolaan data master, konfigurasi sistem, audit, persetujuan pinjaman, aktivasi keanggotaan, hingga pembukuan/keuangan yang dapat diakses oleh `admin` juga dapat diakses oleh `ketua` (`role:admin,ketua`).

Beberapa flow memakai ID `2` dan `3` secara *hardcoded*. ⚠️ Disarankan lookup berdasarkan `peran.nama`.

### 4.2 Kondisi otorisasi yang sebenarnya

| Fakta | Dampak |
|---|---|
| Middleware `api-auth` hanya mengecek `Auth::guard('api')->check()` (401 jika gagal) | **Tidak ada otorisasi role global** |
| `ApiAuthenticate` tidak membaca `hak_akses` / `peran_hak_akses` | Tabel RBAC ada, tetapi belum dipakai sebagai enforcement |
| `PinjamanController::setujui()` memeriksa role `admin/bendahara/ketua` (dua persetujuan fleksibel tanpa urutan kaku) | **Satu-satunya** enforcement role yang terdokumentasi |
| `verifikasiOlehSekretaris()` dan `TransaksiSimpananController::update()` tidak memeriksa role | Pembatasan hanya di UI React → dapat dilewati via request langsung |

**Requirement REQ-AUTH-01 (P0) ⚠️:** Verifikasi anggota, validasi transaksi simpanan, aktivasi, dan aksi sensitif lain wajib dicek role di server (policy/middleware berbasis `peran`/`hak_akses`).

### 4.3 Matriks kewenangan target

Kewenangan di bawah adalah **target produk**. Kolom *Enforcement* menunjukkan kondisi kode.

| Aksi | admin | ketua | bendahara | sekretaris | pengawas | anggota | Enforcement saat ini |
|---|:-:|:-:|:-:|:-:|:-:|:-:|---|
| Verifikasi administratif calon (KTP & data diri) | ✅ | ✅ | ❌ | ✅ | ❌ | ❌ | Server (`role:admin,ketua,sekretaris`) |
| Validasi setoran SP awal / SP | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ | Server (`role:admin,ketua,bendahara`) |
| Catat/setor simpanan manual & operasional | ✅ | ✅ | ✅ | ✅ | ❌ | ✅ (milik sendiri) | Server & UI |
| Ajukan pinjaman | ✅ | ✅ | ❌ | ❌ | ❌ | ✅ | Server & UI |
| Setujui pinjaman (2 tahap fleksibel) | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ | **Server** (`setujui`, bebas urutan) |
| Kelola master jenis simpanan & jenis pinjaman | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | Server (`role:admin,ketua`) |
| Kelola pengaturan sistem koperasi | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | Server (`role:admin,ketua`) |
| Kelola akun kas/bank & kategori transaksi | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ | Server (`role:admin,ketua,bendahara`) |
| Kelola master skema & periode SHU | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | Server (`role:admin,ketua`) |
| Kelola akuntansi/periode/jurnal | ✅ | ✅ | ✅ | ❌ | baca | ❌ | Server (`role:admin,ketua,bendahara`) |
| Kelola CMS (konten, pengurus, galeri) | ✅ | ✅ | ❌ | ✅ | ❌ | ❌ | Server (`role:admin,ketua,sekretaris`) |
| Manajemen Pengguna & Status Akun | ✅ | ✅ | ❌ | ✅ (baca) | ❌ | ❌ | Server (`role:admin,ketua`) |
| Pengaturan sistem, RBAC & Hak Akses | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | Server (`role:admin,ketua`) |

*Matriks lengkap per endpoint dibuat setelah REQ-AUTH-01 diputuskan.*

---

## 5. Autentikasi (Modul 1)

| Fitur | Endpoint | Status |
|---|---|---|
| Login | `POST /api/auth/login` (public) | ✅ |
| Registrasi calon anggota | `POST /api/auth/register-anggota` (public) | ✅ |
| Profil sendiri | `GET /api/auth/me` | ✅ |
| Logout | `POST /api/auth/logout` | ✅ |
| Ganti sandi | `PUT /api/auth/change-password` | ✅ |
| Ubah profil | `PUT /api/auth/profile` | ✅ |
| Refresh token | `POST /api/auth/refresh` | ✅ |

**Aturan aktual:**

- Token JWT Bearer. TTL default **60 menit**, refresh TTL **20160 menit** (konfigurasi jwt). *Koreksi v1.0: bukan Sanctum dan bukan 8 jam.* Sanctum terpasang tetapi bukan guard API utama.
- Frontend menyimpan token di `localStorage` key `koperasi_access_token`.
- `users.status` enum: `aktif | non-aktif`.
- Pembatasan percobaan login (kunci 5× gagal/15 menit) pada v1.0: ❌ **tidak ditemukan** di kode → Roadmap.

---

## 6. Modul Keanggotaan (Modul 2)

### 6.1 Status keanggotaan (enum `anggota.status_keanggotaan`)

Nilai sah per migration, default `menunggu_verifikasi`:

| Nilai enum | Arti dalam alur |
|---|---|
| `menunggu_verifikasi` | Calon sudah mendaftar; data & KTP belum diperiksa Sekretaris |
| `menunggu_revisi` | Ada di enum; **tidak ditemukan transisi/route** yang mengisinya |
| `menunggu_sp` | Data lolos verifikasi Sekretaris; menunggu setoran awal SP Rp100.000 |
| `aktif` | Anggota aktif (`diaktifkan_pada` terisi) |
| `keluar` | Anggota keluar (`dinonaktifkan_pada`) |

> ⚠️ **Perbedaan dengan instruksi pemilik.** Instruksi menyebut status `pending_data` dan `menunggu_sp_awal`. Kedua nama itu **tidak ada** di enum migration. Dokumen ini memakai nama enum aktual: `pending_data` ≙ `menunggu_verifikasi`, `menunggu_sp_awal` ≙ `menunggu_sp`. Jika nama baru memang diinginkan, itu perubahan migration + kode, bukan sekadar dokumentasi. Status `pending` (dipakai `tambahAnggotaManual` bila `setoran_awal_tunai=false`) juga **bukan** nilai enum sah dan berpotensi gagal saat insert.

### 6.2 Alur Pendaftaran Estafet — Dua Pintu

Terdapat dua pintu masuk: **Pintu 1 (online mandiri)** dan **Pintu 2 (admin/walk-in)**.

#### 6.2.1 Pintu 1 — Pendaftaran online (estafet)

```
Calon daftar mandiri                       status: menunggu_verifikasi   role: calon_anggota
   │  POST /api/auth/register-anggota
   ▼
Sekretaris validasi KTP & data diri        status: menunggu_sp
   │  PATCH /api/anggota/verifikasiAnggota
   ▼
Calon transfer setoran awal SP Rp100.000   transaksi_simpanan POKOK, status: menunggu
   ▼
Bendahara validasi pembayaran              transaksi_simpanan.status: diterima
   ▼                                       status: aktif, role: anggota, Level akses 1
```

| Tahap | Pelaku | Rincian | Status kode |
|---|---|---|---|
| 1. Daftar | Calon | Field: `nama_lengkap`, `email`, `password` (+confirmed, min 8), `nik` (max 16, unique `anggota.nik`), `nomor_telepon`, `alamat`, `foto_ktp`. Sistem membuat `users` (`id_peran=2`), `anggota` (`menunggu_verifikasi`), nomor `REG-YYYYMM-000001` (dipakai untuk `nomor_register` dan `nomor_anggota` awal), dan rekening `simpanan` `SP-`+nomor registrasi dengan `target_simpanan=1.000.000`. **Belum ada transaksi SP.** | ✅ |
| 2. Verifikasi Sekretaris | Sekretaris | `PATCH /api/anggota/verifikasiAnggota` `{id_anggota}` → `anggota.status_keanggotaan='menunggu_sp'`. Backend **hanya** memvalidasi `id_anggota` ada; tidak memeriksa isi/keaslian KTP, tidak mencatat reviewer/tanggal, tidak ada riwayat status, **tidak cek role**. | 🟡 |
| 3. Setoran awal | Calon | Setor SP Rp100.000 ke koperasi; dicatat sebagai `transaksi_simpanan` POKOK berstatus `menunggu`. Route pending FE `POST /api/transaksi-simpanan-pending` menunjuk `storeAnggotaPending` yang **tidak ada** (method terdekat: `storeAnggotaMenungguSp`). Bukti transfer belum disimpan backend (§7.5). | ⚠️ |
| 4. Validasi Bendahara | Bendahara | Mengubah transaksi POKOK → `diterima` (`TransaksiSimpananController::update`). Bila total SP ≥ Rp100.000, backend mengaktifkan anggota (`aktif`, `diaktifkan_pada`). Level akses 1 terhitung otomatis dari accessor. | 🟡 |

**Perubahan role (`calon_anggota` → `anggota`):**

- Target pemilik: terjadi **saat aktivasi** (langkah 4).
- Kode aktual ⚠️: `verifikasiOlehSekretaris` sudah mengubah `users.id_peran=3` pada **langkah 2**, sebelum SP dibayar. Akibatnya calon yang belum bayar SP sudah berperan `anggota`. Keputusan diperlukan: pindahkan perubahan role ke aktivasi, atau terima perilaku saat ini.

#### 6.2.2 Pintu 2 — Input langsung oleh admin/pengurus

| Jalur | Endpoint | Efek aktual | Catatan |
|---|---|---|---|
| Walk-in / tambah manual | `POST /api/anggota/tambah-manual` | Membuat anggota; `setoran_awal_tunai` default `true` → SP awal 100.000 (bila jenis `POKOK` ada) dan status `aktif` | ⚠️ Bila `false`, memakai string `pending` yang tidak ada di enum |
| Anggota lama/historis | `POST /api/anggota/tambahAnggotaLama` | Input data historis | Detail tidak diaudit |
| Terima & aktifkan langsung | `POST /api/anggota/{id_anggota}/activation` (alias `/terima-dan-aktifkan`) | Membuat/menemukan akun POKOK, membuat transaksi `diterima` (default 100.000, `min:100000`, **tanpa max**), target 1.000.000, langsung `aktif` + `diaktifkan_pada` | ⚠️ Tidak mensyaratkan status `menunggu_sp`; melewati estafet |
| Store anggota | `POST /api/anggota/store` | Membuat user/anggota; `foto_ktp` berupa **string nullable** | ⚠️ **Public** (di luar `api-auth`); validasi berbeda dari register online |

**REQ-KEA-05 (P0) ⚠️:** `POST /api/anggota/store` publik dan tanpa validasi file KTP wajib dikaji ulang (tutup, atau samakan dengan `register-anggota`).

#### 6.2.3 Leveling otomatis dari SP

`level_akses` dihitung dinamis (Eloquent accessor `Anggota::level_akses`), **bukan kolom DB**:

| Total SP terverifikasi | Level | Arti (komentar model) |
|---:|---:|---|
| < Rp100.000 | 0 | Terkunci / hanya tiket registrasi |
| ≥ Rp100.000 s.d. < Rp500.000 | 1 | Aktif dasar: simpanan wajib terbuka, pinjaman terkunci |
| ≥ Rp500.000 s.d. < Rp1.000.000 | 2 | Pinjaman terbuka |
| ≥ Rp1.000.000 | 3 | Akses penuh / hak SHU |

`total_simpanan_pokok` = jumlah `transaksi_simpanan.nominal` untuk jenis `POKOK` berstatus `diterima`, `confirmed`, atau `terverifikasi`. Kedua nilai (`total_simpanan_pokok`, `level_akses`) otomatis disertakan via `$appends`.

**Status penegakan:** 🟡 Level dipakai untuk tampilan UI. **Server tidak menegakkan level**; `PinjamanController::storeDariAnggota` tidak memeriksa `level_akses`/total SP.
**REQ-KEA-06 (P2):** Putuskan apakah level 2 = syarat wajib pinjaman dan level 3 = syarat SHU, lalu tegakkan di server.

#### 6.2.4 Upload KTP

| Properti | Aturan |
|---|---|
| Field | `foto_ktp` (required) |
| Validasi | image; mimes `jpg,jpeg,png`; max `5120` KB |
| Penyimpanan | disk `local`, direktori `ktp/` (`storage/app`, **bukan** public) |
| Rollback | file dihapus bila DB transaction gagal |
| Akses file | tidak ada endpoint pengambilan KTP |

Dokumen lain (`/anggota/{id}/documents`, `/verifications`, `/status-history`) hanya ada di FE; **tidak ada route maupun tabel** → ❌ (lihat §13).

#### 6.2.5 Konflik wiring UI verifikasi (halaman `pages/admin/keanggotaan/index.tsx`) ⚠️

| Temuan | Dampak |
|---|---|
| Panel `InitialDepositVerificationPanel` menampilkan approve untuk `bendahara` & `ketua`; parent hanya mengizinkan `sekretaris`/`ketua` | Bendahara melihat tombol tapi ditolak; Sekretaris tidak melihat tombol |
| Callback approve memanggil `verifyAnggota` → `PATCH /api/anggota/verifikasiAnggota` (hanya `menunggu_sp`), lalu state lokal di-override menjadi `aktif` | UI tampil `aktif` padahal DB tetap `menunggu_sp` |
| Thunk `activateAnggotaAfterBasicSimpanan` → `POST /api/anggota/{id}/activation` tersedia tetapi tidak dipakai | Jalur aktivasi kanonik belum dipilih |
| `handleTolakSetoranAwal` masih TODO | Penolakan setoran awal tidak bisa dilakukan |
| `onSubmitSpPayment` tidak diteruskan ke modal | Form cicilan SP di modal admin dinonaktifkan |

**REQ-KEA-07 (P0):** Bendahara (bukan Sekretaris/Ketua saja) memvalidasi setoran SP awal; tombol, handler, dan endpoint backend harus memakai matriks peran yang sama; status UI berasal dari respons server, bukan override lokal.

### 6.3 Ringkasan requirement Keanggotaan

| ID | Requirement | Status |
|---|---|---|
| REQ-KEA-01 | Registrasi online + upload KTP (jpg/jpeg/png ≤5 MB) | ✅ |
| REQ-KEA-02 | Sekretaris memvalidasi KTP & data diri → `menunggu_sp` | 🟡 (tanpa cek role/reviewer) |
| REQ-KEA-03 | Bendahara memvalidasi SP awal Rp100.000 → `aktif`, role `anggota`, Level 1 | ⚠️ |
| REQ-KEA-04 | Riwayat status & reviewer tercatat | ❌ (tidak ada tabel) |
| REQ-KEA-05 | Satu alur registrasi yang konsisten | ⚠️ |
| REQ-KEA-06 | Level akses ditegakkan server | ❌ |
| REQ-KEA-07 | Wiring verifikasi UI konsisten dengan backend | ⚠️ |
| REQ-KEA-08 | Aksi tolak/perbaikan (`menunggu_revisi`) | ❌ |

---

## 7. Modul Simpanan (Modul 3)

### 7.1 Master & rekening

- `jenis_simpanan`: `kode` (`POKOK`, `WAJIB`, `SUKARELA`), `nominal_standar`, `wajib_dibayar`, `status_aktif`.
- `simpanan` (rekening): `nomor_rekening_simpanan` UQ, `target_simpanan`, `status` default `aktif`. Target SP Rp1.000.000 disimpan di `simpanan.target_simpanan` — **bukan** constraint DB.
- `transaksi_simpanan`: `jenis_transaksi` enum `setor|tarik` (default `setor`); `status` enum `menunggu|diterima|ditolak` (default `menunggu`).

### 7.2 Aturan Simpanan Pokok (SP)

| Parameter | Nilai | Sumber |
|---|---:|---|
| Setoran awal untuk aktivasi | Rp100.000 | `INITIAL_SAVINGS_AMOUNT` (FE), `min:100000` (`terimaDanAktifkan`), cek total ≥100.000 (`update`) |
| Target SP penuh | Rp1.000.000 | `simpanan.target_simpanan`, `BASIC_SAVINGS_AMOUNT` (FE) |
| Sisa setelah setoran awal | Rp900.000 | 1.000.000 − 100.000 |

### 7.3 Cicilan SP dinamis

Sisa SP Rp900.000 dapat **dicicil dalam nominal bebas** hingga total mencapai Rp1.000.000, melalui dua kanal:

| Kanal | Pelaku | Mekanisme | Status |
|---|---|---|---|
| A. Dashboard anggota | Anggota (Level ≥ 1) | Form input nominal pada halaman simpanan anggota (`pages/anggota/simpanan`, `SavingsDepositModal`) → `simpananApi.submitDeposit` → `POST /api/transaksi-simpanan` (status `menunggu`, menunggu validasi Bendahara) | 🟡 Komponen & service ada; alur end-to-end dan bukti transfer belum terverifikasi/terealisasi |
| B. Input tunai admin/kasir | Bendahara/Ketua/admin | `SpProgressPanel` di modal verifikasi (mode `angsuran` dan `langsung`/pelunasan; wajib pilih akun kas/bank) | ⚠️ UI mensyaratkan role `bendahara`/`ketua` dan anggota `aktif`; **callback `onSubmitSpPayment` tidak terhubung** di halaman admin |

### 7.4 Validasi anti-overpay (requirement)

Batas maksimal nominal yang boleh diinput pada satu setoran SP:

```
batas_maksimal_input = 1.000.000 − (Total SP Terverifikasi + Total SP Menunggu Verifikasi)
```

- **Total SP Terverifikasi** = Σ `transaksi_simpanan.nominal` jenis `POKOK`, status `diterima` (accessor `total_simpanan_pokok` juga menerima sinonim `confirmed`/`terverifikasi`).
- **Total SP Menunggu Verifikasi** = Σ `transaksi_simpanan.nominal` jenis `POKOK`, status `menunggu`.
- Nominal valid bila: `nominal > 0` **dan** `nominal ≤ batas_maksimal_input`.
- Mode pelunasan mengirim `batas_maksimal_input` (sisa penuh).
- Setoran pada kanal A **maupun** B harus memakai rumus yang sama.

**Status implementasi ⚠️ (kritis, P0):**

| Lapisan | Kondisi aktual |
|---|---|
| Frontend (`SpProgressPanel`) | `remaining = max(0, 1_000_000 − totalPaid)`; `0 < amount ≤ remaining`; `totalPaid` = `getVerifiedSpTotal` (**hanya terverifikasi**, belum menyertakan yang `menunggu`) |
| Backend `store()` | `nominal` hanya `required\|numeric` (tanpa positif/minimum/ceiling) |
| Backend `update()` | `nominal` hanya `sometimes\|numeric` |
| `terimaDanAktifkan` | hanya `min:100000`, tanpa batas atas |
| DB | Tidak ada constraint |

Dampak: rumus yang diminta (menghitung SP `menunggu`) **belum berlaku di mana pun**, dan UI dapat dilewati via request langsung. Dua pengajuan cicilan paralel dapat melampaui Rp1.000.000.

**REQ-SIM-01 (P0):** Validasi server-side atomik (positif, ≤ `batas_maksimal_input`), memakai *row lock* pada rekening `simpanan` agar request paralel aman, dengan respons 422 yang menyebut sisa.
**REQ-SIM-02 (P0):** Samakan kalkulasi FE dengan rumus di atas (tambahkan SP `menunggu`).
**REQ-SIM-03 (P1):** Perlakuan transaksi `tarik` terhadap `total_simpanan_pokok` didefinisikan eksplisit (accessor saat ini menjumlahkan nominal tanpa membedakan `jenis_transaksi`).

### 7.5 Bukti pembayaran ❌

`transaksi_simpanan.bukti_pembayaran` (varchar nullable) ada; FE mengirim `File` via FormData; tetapi `store()`/`update()` **tidak** memvalidasi atau menyimpan file. **Tidak ada aturan upload backend yang terealisasi.** REQ-SIM-04 (P1) menetapkan mime, ukuran, disk/path, autentikasi akses, retensi — atau sembunyikan UI upload sampai siap.

### 7.6 Pencatatan & integrasi keuangan

- Transaksi berstatus diterima → `KeuanganService::recordSimpanan()` membuat `transaksi_keuangan` berstatus `dibukukan` (kategori `SIMPANAN_POKOK`, `SIMPANAN_WAJIB`, `SIMPANAN_SUKARELA`, atau `PENARIKAN_SIMPANAN`) dan menautkan `id_transaksi_keuangan`. Bila sudah tertaut, tidak dibuat duplikat.
- ⚠️ Panggilan dibungkus `try/catch` kosong: transaksi simpanan dapat tersimpan walau pencatatan keuangan gagal. **REQ-SIM-05 (P1):** definisikan atomisitas atau kompensasi.
- `DELETE /api/transaksi-simpanan/{id}` selalu menolak (HTTP 422). Endpoint pembatalan khusus **tidak ada** → REQ-SIM-06 (P1).
- Prinsip v1.0 "saldo tidak disimpan, selalu dihitung dari transaksi" tetap berlaku untuk simpanan.

### 7.7 Simpanan wajib & sukarela

`jenis_simpanan.wajib_dibayar` dan kolom `periode` (`varchar(7)`) tersedia. Tagihan matriks anggota × bulan dan cek anti-ganda per periode (v1.0) **tidak ditemukan** di route/fakta → Roadmap §12. Nominal simpanan wajib: [KONSUL] §11.

---

## 8. Modul Pinjaman (Modul 4)

### 8.1 Entitas

`jenis_pinjaman` → `pinjaman` → `pencairan_pinjaman` · `periode_pinjaman` → `angsuran_pinjaman` · `pembayaran_pinjaman` → `detail_pembayaran_pinjaman`.

### 8.2 Status & skema (enum aktual)

| Kolom | Nilai |
|---|---|
| `pinjaman.status` | `diajukan`, `disetujui`, `ditolak`, `dibatalkan`, `aktif`, `lunas`, `macet` (default `diajukan`) |
| `pinjaman.skema_pembayaran` | `tetap`, `bebas` (default `bebas`) |
| `angsuran_pinjaman.status` | `belum_bayar`, `lunas`, `terlambat` |
| `pencairan_pinjaman.metode_pembayaran` | `tunai`, `transfer`, `pemindahbukuan` |

> Koreksi v1.0: status `pengajuan/diproses/dicairkan/ditunda` dan skema `angsuran/fleksibel` **tidak** ada di enum.

### 8.3 Alur & endpoint

```
POST /api/pinjaman/storeDariAnggota  atau  /storeDariPengurus   → diajukan
PATCH /api/pinjaman/{id_pinjaman}/setujui  (2 tahap persetujuan)  → disetujui
PATCH .../tolak → ditolak          PATCH .../batal → dibatalkan
POST /api/pencairan-pinjaman → pencairan → aktif
POST /api/pembayaran-pinjaman (+ detail) → angsuran lunas ... → lunas
```

- Persetujuan dua tahap disimpan di kolom `pinjaman.id_penyetuju_satu`, `id_penyetuju_dua`, `waktu_penyetujuan_satu`, `waktu_penyetujuan_dua`. **Tidak ada tabel approval-step**; endpoint FE `/api/persetujuan-pinjaman` tidak ada di backend.
- `setujui()` memeriksa role `admin/bendahara/ketua` dan urutan dua approval (urutan: Bendahara lebih dulu, lalu Ketua/admin, sesuai controller). Ini satu-satunya enforcement role yang terdokumentasi (§4.2).
- `PUT /api/pinjaman/{id_pinjaman}` tersedia untuk ubah pengajuan.
- `jenis_pinjaman`: item hanya GET/PUT/DELETE (**tanpa PATCH**).

### 8.4 Biaya administrasi & periode

`jenis_pinjaman.biaya_administrasi` dan `periode_biaya_bulan` (default `1`); `periode_pinjaman.biaya_administrasi`, `status_biaya` (default `belum_ditagih`); `angsuran_pinjaman.jumlah_biaya_administrasi`. Aturan v1.0 (3 bulan pertama gratis; Rp30.000 per perpanjangan) adalah niat bisnis yang masih [KONSUL]; default `periode_biaya_bulan=1` **tidak sama** dengan siklus 3 bulan.

### 8.5 Status requirement Pinjaman

| ID | Requirement | Status |
|---|---|---|
| REQ-PIN-01 | Pengajuan dari anggota & pengurus | ✅ |
| REQ-PIN-02 | Persetujuan dua tahap (dua pihak berwenang berbeda, urutan fleksibel) dengan cek role | ✅ |
| REQ-PIN-03 | Syarat kelayakan: anggota Level ≥ 2 | ❌ (tidak dicek server) |
| REQ-PIN-04 | Satu anggota satu pinjaman aktif | Tidak terverifikasi |
| REQ-PIN-05 | Perpanjangan siklus & scheduler otomatis | ❌ (tidak ada route POST perpanjangan; scheduler tidak tercatat) |
| REQ-PIN-06 | Alokasi pembayaran per komponen (`detail_pembayaran_pinjaman.jenis_komponen`) | 🟡 (tabel ada; aturan urutan alokasi [KONSUL]) |

---

## 9. Keuangan, Arus Kas, dan Accounting Core (Modul 5)

### 9.1 Lapisan keuangan operasional

| Tabel | Fungsi |
|---|---|
| `akun_kas_bank` | Master kas/bank (`kode` UQ, `jenis`, `saldo_awal`, `aktif`) |
| `kategori_transaksi_keuangan` | Kategori (`arah_transaksi`, `kelompok_laporan`, `pos_laporan`, `perlu_verifikasi`) |
| `transaksi_keuangan` | Buku kas pusat: `id_akun_kas_asal`, `id_akun_kas_tujuan`, `referensi_modul`, `referensi_id` (**tanpa FK**), `status` default `draft` |

Aturan isi (dipertahankan dari v1.0, sesuai kolom aktual): uang masuk → isi `id_akun_kas_tujuan`; uang keluar → isi `id_akun_kas_asal`; mutasi antar-akun → keduanya.
Endpoint: `/api/akun-kas-bank`, `/api/kategori-transaksi-keuangan`, `/api/transaksi-keuangan` (+ `/overview`, `/ringkasan`), `/api/keuangan/overview`.
`KeuanganService` menjadi pintu pencatatan kas dari simpanan, pinjaman, toko, aset, dan SHU.

### 9.2 Accounting Core (tabel inti akuntansi)

Accounting Core memakai tabel sendiri, **terpisah** dari `transaksi_keuangan`. Relasi integrasi: `general_journals.finance_transaction_id` (nullable, **unique**, FK → `transaksi_keuangan.id_transaksi_keuangan`).

| Tabel | Kolom/constraint kunci |
|---|---|
| `accounting_periods` | `name`, `start_date`, `end_date`, `status` default `OPEN`, `closed_by`, `closed_at` |
| `accounting_accounts` | `code` UQ, `name`, `type`, `account_group` (default `Umum`), `parent_account_id` (self-FK), `report_position` (default `RELATED`), `normal_balance`, `is_active` |
| `general_journals` | `number` UQ, `accounting_period_id`, `date`, `type` (default `TRANSACTION`), `description`, `finance_transaction_id`, `status` default `DRAFT`, `created_by`, `posted_by`, `cancelled_by`, `posted_at`, `cancelled_at`, `cancellation_reason`, `reversal_of_id` (self-FK, unique) |
| `general_journal_lines` | `general_journal_id`, `accounting_account_id`, `debit`, `credit`, serta `member_id`, `loan_id`, `item_id`, `asset_id` (**tanpa FK**, hanya indeks) |

**Endpoint:**

| Method | Path | Aksi |
|---|---|---|
| GET, POST | `/api/accounting/periods` | list / `storePeriod` |
| PATCH | `/api/accounting/periods/{id}` | `updatePeriod` |
| POST | `/api/accounting/periods/{id}/close` | `closePeriod` |
| POST | `/api/accounting/periods/{id}/reopen` | `reopenPeriod` |
| PUT | `/api/accounting/periods/{id}/opening-balances` | `saveOpeningBalances` |
| GET, POST | `/api/accounting/accounts` | list / `storeAccount` |
| PUT | `/api/accounting/accounts/{id}` | `updateAccount` |
| GET, POST | `/api/accounting/journals` | list / `storeJournal` |
| GET, PATCH | `/api/accounting/journals/{id}` | `showJournal`, `updateJournal` |
| POST | `/api/accounting/journals/{id}/post` | `postJournal` |
| POST | `/api/accounting/journals/{id}/cancel` | `cancelJournal` |
| GET | `/api/accounting/accounts/{accountId}/ledger` | `accountLedger` |
| GET | `/api/reports/trial-balance` | `trialBalance` |
| GET | `/api/reports/phu` | `profitAndLoss` |
| GET | `/api/reports/neraca` | `balanceSheet` |

**Aturan yang tercermin dari skema:** jurnal berstatus `DRAFT` → `post`/`cancel`; pembatalan memakai `cancellation_reason` dan jurnal pembalik (`reversal_of_id`), bukan penghapusan; periode `OPEN`/ditutup. FK memakai `restrictOnDelete`.
`GeneralJournal.totalDebit/totalCredit` di FE **tidak disimpan** di DB (dihitung dari `general_journal_lines`).

**Open question (P1):** apakah `KeuanganService` otomatis memposting jurnal Accounting Core saat `transaksi_keuangan` dibuat — tidak terdokumentasi di fakta; relasinya baru tersedia melalui `finance_transaction_id`.

### 9.3 Lima pilar akuntansi & rumus PHU

| Pilar | Contoh | Posisi normal |
|---|---|---|
| Aset | Kas, Bank, Piutang, Stok, Inventaris | Debet |
| Kewajiban | Simpanan Wajib/Sukarela, Dana SHU belum dibayar | Kredit |
| Ekuitas | Simpanan Pokok, Cadangan Umum | Kredit |
| Pendapatan | Jasa pinjaman, bunga bank, penjualan bruto | Kredit |
| Beban | Gaji, ATK, listrik, penyusutan, HPP | Debet |

```
SHU sebelum pajak = Total Pendapatan − Total Beban
Total Pendapatan  = Jasa Pinjaman + Laba Kotor Unit Usaha + Bunga Bank + Lain-lain
Total Beban       = Beban Tunai + Beban Penyusutan
Laba Kotor        = Σ subtotal_penjualan − Σ subtotal_hpp
```

Kolom `akun_kas_bank.jenis`, `accounting_accounts.normal_balance`, `report_position`, serta `kategori_transaksi_keuangan.kelompok_laporan` menjadi dasar pelaporan. Validasi debit = kredit pada posting jurnal: tidak diaudit → acceptance criteria §14.

---

## 10. Modul Lain

### 10.1 Unit Usaha / Persediaan

Tabel: `kategori_barang`, `barang` (`kode_barang`, `harga_jual_standar`, `stok_saat_ini`, `aktif`), `pembelian_barang` + `detail_pembelian_barang`, `penjualan_barang` + `detail_penjualan_barang`.
Aturan: HPP disimpan sebagai snapshot `detail_penjualan_barang.biaya_perolehan_satuan` dan `subtotal_hpp`; `penjualan_barang.id_anggota` nullable (penjualan ke non-anggota memakai `nama_pembeli`), dan menjadi dasar SHU atas pembelian; pembelian/penjualan tertaut ke `transaksi_keuangan` via `id_transaksi_keuangan`.
Endpoint: `/api/kategori-barang`, `/api/barang`, `/api/pembelian-barang`, `/api/detail-pembelian-barang`, `/api/penjualan-barang`, `/api/detail-penjualan-barang` (GET/POST; item GET/PUT/PATCH/DELETE).
Rekap bulanan, metode penilaian persediaan: ❌/[KONSUL].

### 10.2 Inventaris Aset

Tabel `inventaris_aset` (`kode_aset`, `nilai_perolehan`, `umur_manfaat_tahun`, `akumulasi_penyusutan_awal`) dan `penyusutan_aset` (UQ `id_aset`+`tahun_buku`; `beban_penyusutan`, `akumulasi_akhir`, `nilai_buku_akhir`).
Endpoint: `/api/inventaris-aset`, `POST /api/penyusutan-aset/hitung-tahunan`, `/api/penyusutan-aset`. Penyusutan garis lurus; kombinasi `id_aset`+`tahun_buku` unik mencegah penyusutan ganda. ✅

### 10.3 SHU

Tabel: `skema_shu` → `komponen_skema_shu` (hierarki lewat `id_komponen_induk`; `persentase`, `dasar_perhitungan`, `jenis_penerima`, `id_peran`) · `periode_shu` (`tahun_buku` UQ; `total_pendapatan`, `total_beban`, `shu_sebelum_pajak`, `pajak_penghasilan`, `shu_setelah_pajak`; status default `persiapan`) · `hasil_alokasi_shu` (`persentase_snapshot`) · `hasil_shu_penerima` · `detail_hasil_shu` · `pembayaran_shu`.

- Persentase tidak di-*hardcode*; disimpan di `komponen_skema_shu` dan di-*snapshot* ke `hasil_alokasi_shu.persentase_snapshot`.
- Rumus per anggota per komponen: `SHU = (basis anggota / total basis) × alokasi komponen`, tersimpan di `detail_hasil_shu` (`nilai_basis_penerima`, `total_basis_komponen`, `nominal_shu`).
- Contoh skema 2026 pada v1.0 (40/20/5/3/2/30 dan turunannya) hanyalah **contoh data skema**, bukan aturan kode.
- Endpoint: resource CRUD untuk tujuh tabel di atas (`/api/skema-shu`, `/api/komponen-skema-shu`, `/api/periode-shu`, `/api/hasil-alokasi-shu`, `/api/hasil-shu-penerima`, `/api/detail-hasil-shu`, `/api/pembayaran-shu`).
- ❌ Endpoint aksi `hitung`/`setujui` periode (v1.0) **tidak ada** di route; kalkulasi tidak terdokumentasi di backend (FE memiliki `services/ops/shuOps.ts`, belum diaudit). Pembayaran SHU tercatat via `pembayaran_shu.id_transaksi_keuangan` (unique).
- Hak SHU per level (Level 3) belum ditegakkan server (REQ-KEA-06).

### 10.4 CMS — Pengelolaan Konten Halaman Publik

**Penyimpanan:** satu tabel JSON-store.

| Tabel | Kolom |
|---|---|
| `c_m_s_contents` | `id` PK; `section_key` varchar(50) **UQ**; `content_payload` JSON; `created_at`, `updated_at` |

Konten per *section* disimpan sebagai JSON di `content_payload`. **Tidak ada** tabel `cms_pages`, `cms_media`, `cms_blocks`, FAQ, misi, layanan, galeri, atau pengurus; elemen-elemen itu hidup di dalam payload dan diolah `CmsAdminController`. Jangan memodelkan CMS sebagai relasional.

**Endpoint:**

| Method | Path | Catatan |
|---|---|---|
| GET | `/api/cms/content` | **Public** — konten halaman publik |
| GET | `/api/cms/admin/content` | Admin, `api-auth` |
| POST | `/api/cms/admin/bulk-update` | Respons `{success,message,saved_sections}` |
| POST | `/api/cms/admin/upload-image` | Lihat tabel upload di bawah |
| PUT | `/api/cms/admin/branding`, `/hero`, `/about`, `/contact` | Update per section |
| POST; PUT, DELETE | `/api/cms/admin/missions`, `/services`, `/gallery`, `/faqs`, `/officers` (+`/{id}`) | CRUD elemen dalam section |
| PUT | `/api/cms/admin/faqs/sync` | Sinkron FAQ |

**Upload gambar CMS:**

| Field | Validasi/default |
|---|---|
| `image` | required, image; mimes `jpeg,png,jpg,webp,gif`; max `15360` KB |
| `folder` | nullable; salah satu `cms\|branding\|hero\|about\|gallery\|officers`; default `cms` |
| `max_width` | integer 100–3840; default 1920 |
| `quality` | integer 30–100; default 80 |

Diproses `ImageCompressionService::compressAndSave` (tinggi maks 1080; WebP bila `imagewebp` tersedia, fallback JPEG; bila GD gagal, biner asli disimpan). Hasil di `storage/app/public/{folder}` dengan nama acak 24 karakter; respons `{ success, message, url, data: { url } }`. **Catatan:** karena disimpan di disk `public`, `php artisan storage:link` wajib dijalankan saat deployment.

**Ketidaksinkronan FE ⚠️:** FE memiliki dua slice CMS (`konten` dan `cms`) dan abstraksi `CmsPage/CmsContentBlock/CmsMedia` yang menuntut endpoint `/cms/pages`, `/cms/media`, `/cms/settings` (tidak ada). Kontrak kanonik adalah **`section_key` + `content_payload`**.
Nilai `section_key` yang valid tidak terdaftar eksplisit di fakta (route section: branding, hero, about, contact, missions, services, gallery, faqs, officers) — daftar final dan skema payload per section: **tidak terverifikasi**, harus diekstrak dari `CmsAdminController`.

### 10.5 Sistem: RBAC, Audit, Pengaturan

- Tabel `peran`, `hak_akses` (`kode`, `modul`, `aksi`), `peran_hak_akses`, `log_audit` (`id_pengguna`, `id_peran`, `aksi`, `modul`, `nama_tabel`, `id_data`, `data_sebelumnya`, `data_sesudahnya` JSON, `alamat_ip`, `agen_pengguna`), `pengaturan_sistem` (`kunci_pengaturan` UQ, `nilai_pengaturan`, `tipe_nilai`).
- Endpoint CRUD: `/api/peran`, `/api/hak-akses`, `/api/peran-hak-akses`, `/api/log-audit`, `/api/pengaturan-sistem`. Seluruh data master dan pengaturan sistem koperasi kini berwenang dikelola oleh **Ketua** bersama **Admin** (`role:admin,ketua`).
- Tabel `aturan_level_akses`, `aturan_fitur`, `aturan_alur`, `aturan_notifikasi`, `riwayat_perubahan_aturan` (v1.0) ❌ **tidak ada**. Aturan seperti ambang level SP saat ini *hardcoded* di accessor model dan `rules.ts`.

---

## 11. Keputusan Terbuka [KONSUL]

| Poin | Posisi v1.0 / catatan |
|---|---|
| Nominal & jadwal simpanan wajib | Rp5.000/bulan, dapat diubah via pengaturan; tagihan awal bulan |
| Biaya administrasi pinjaman | Rp30.000 per pinjaman dan per perpanjangan 3 bulan; denda keterlambatan: tidak ada |
| Urutan alokasi pembayaran | Biaya administrasi dulu atau pokok dulu |
| Pajak SHU | 10%? bagian pengurus kena pajak? |
| Dasar SHU simpanan | Saldo akhir tahun atau rata-rata bulanan |
| SHU boleh potong utang | Ya/tidak (`hasil_shu_penerima.potongan_lain` tersedia) |
| Pencairan setelah 2 persetujuan | Otomatis atau manual |
| Metode persediaan | Rata-rata atau FIFO |
| Penyusutan aset tengah tahun | Per bulan atau tahun penuh |
| Provider notifikasi | Mailgun, Brevo, Fonnte, dsb. |
| Perubahan role `calon_anggota`→`anggota` | Saat verifikasi Sekretaris (kode saat ini) atau saat aktivasi (target) |
| Nama status | Tetap enum aktual atau migrasi ke `pending_data` / `menunggu_sp_awal` |
| Level 2/3 sebagai syarat server | Pinjaman (Level 2), SHU (Level 3) |

---

## 12. Roadmap — Ada di PRD v1.0, Belum Ada di Kode

Dipindahkan dari fitur aktif agar PRD tidak mengklaim hal yang belum dibangun:

| Fitur v1.0 | Kondisi kode |
|---|---|
| Modul **Kasir** terpadu (keranjang, kwitansi gabungan, tutup kas) | Tidak ada route/controller kasir |
| **Import CSV** anggota historis | Tidak ada route |
| **Scheduler** perpanjangan pinjaman 00:05 (`TutupPeriodePinjaman`) | Tidak tercatat di fakta |
| Pengaturan dinamis (`aturan_*`) & riwayat perubahan | Tabel tidak ada |
| Tabel `verifikasi_keanggotaan`, `persetujuan_pinjaman` | Tidak ada (verifikasi → kolom status; approval → kolom `pinjaman`) |
| Tagihan simpanan wajib (matriks anggota × bulan) | Tidak ditemukan |
| Laporan: kas harian, simpanan, pinjaman, SHU, persediaan; ekspor PDF/Excel | Hanya trial-balance, PHU, neraca, ledger akun |
| Notifikasi email/WA | Tidak ada |
| Kunci akun setelah 5× gagal login | Tidak ada |
| Redis (cache & queue), Horizon | Tidak ada di fakta stack |
| Prefix API `/api/v1` | API aktual berprefix `/api` (tanpa `v1`) |
| Envelope `{ success, message, data, errors }` | Envelope aktual lihat §13.2 |

Urutan prioritas yang disarankan: (1) hardening P0 di §15, (2) ketersambungan alur estafet, (3) Kasir & tagihan SW, (4) laporan lanjutan, (5) import CSV & scheduler, (6) pengaturan dinamis & notifikasi.

---

## 13. Skema Data & Kontrak API (Ringkasan)

> Rincian lengkap kolom, enum, dan relasi: **`docs/database.md`**. Rincian SOP: **`docs/alur-bisnis.md`**. Arsitektur: **`docs/arsitektur.md`**.

### 13.1 Inventaris tabel — 43 tabel aplikasi (+ `migrations` internal Laravel)

| Grup | Tabel |
|---|---|
| Laravel/Auth (4) | `password_reset_tokens`, `failed_jobs`, `personal_access_tokens`, `users` |
| Sistem & RBAC (5) | `peran`, `hak_akses`, `peran_hak_akses`, `log_audit`, `pengaturan_sistem` |
| Keanggotaan (1) | `anggota` |
| Keuangan (3) | `akun_kas_bank`, `kategori_transaksi_keuangan`, `transaksi_keuangan` |
| Simpanan (3) | `jenis_simpanan`, `simpanan`, `transaksi_simpanan` |
| Pinjaman (7) | `jenis_pinjaman`, `pinjaman`, `pencairan_pinjaman`, `periode_pinjaman`, `angsuran_pinjaman`, `pembayaran_pinjaman`, `detail_pembayaran_pinjaman` |
| Unit Usaha (6) | `kategori_barang`, `barang`, `pembelian_barang`, `detail_pembelian_barang`, `penjualan_barang`, `detail_penjualan_barang` |
| Aset (2) | `inventaris_aset`, `penyusutan_aset` |
| SHU (7) | `skema_shu`, `komponen_skema_shu`, `periode_shu`, `hasil_alokasi_shu`, `hasil_shu_penerima`, `detail_hasil_shu`, `pembayaran_shu` |
| CMS (1) | `c_m_s_contents` |
| Accounting Core (4) | `accounting_periods`, `accounting_accounts`, `general_journals`, `general_journal_lines` |

Catatan: `users` tidak punya kolom `role`; peran lewat `users.id_peran` → `peran`. Hubungan tanpa FK: `transaksi_keuangan.referensi_id` dan `general_journal_lines.member_id/loan_id/item_id/asset_id`.

### 13.2 Konvensi API

- Base URL: `/api` (frontend: `VITE_API_BASE_URL` atau `/api`). Auth: `Authorization: Bearer <JWT>`.
- Total 266 deklarasi `Route::...`. Route publik: `POST /api/auth/login`, `POST /api/auth/register-anggota`, `POST /api/anggota/store`, `GET /api/cms/content`, `GET /api/transaksi-simpanan`. ⚠️ Dua terakhir yang menyangkut data anggota/transaksi perlu dikaji keamanannya (`GET /api/transaksi-simpanan` publik).
- Envelope umum: `{ "message", "status", "data", "error" }`; gagal HTTP 400/422/404; exception 500 (pesan asli hanya jika `app.debug`). Paginator Laravel berada di dalam `data`. 401 middleware berbeda: `{ "success": false, "message": "Unauthenticated..." }`. CMS memakai envelope khusus (§10.4).

### 13.3 Endpoint inti keanggotaan & simpanan

| Method | Path | Fungsi |
|---|---|---|
| POST | `/api/auth/register-anggota` | Daftar calon (multipart + `foto_ktp`) |
| GET, POST | `/api/anggota` | Daftar / tambah (authenticated) |
| GET | `/api/anggota/{id_anggota}` | Detail |
| PATCH | `/api/anggota/verifikasiAnggota` | Verifikasi Sekretaris |
| POST | `/api/anggota/{id_anggota}/activation` | Aktivasi (alias `/terima-dan-aktifkan`) |
| POST | `/api/anggota/tambah-manual`, `/tambahAnggotaLama` | Pintu 2 |
| PUT, PATCH | `/api/anggota/update` | Ubah |
| DELETE | `/api/anggota/{id_anggota}` | Hapus |
| GET, POST | `/api/jenis-simpanan`, `/api/simpanan`, `/api/transaksi-simpanan` | Master, rekening, mutasi |
| POST | `/api/transaksi-simpanan-pending` | ⚠️ route → method tidak ada |
| PUT, PATCH | `/api/transaksi-simpanan/{id_transaksi_simpanan}` | Validasi/ubah (mengaktifkan anggota) |

### 13.4 Ketidaksinkronan FE ↔ backend (jangan dianggap endpoint aktif)

`GET/POST /anggota/{id}/documents`, `POST .../documents/{documentId}/verification`, `GET /anggota/{id}/verifications`, `GET /anggota/{id}/status-history`, `/savings/rules`, `/loan-rules`, `/persetujuan-pinjaman`, operasi CMS `pages/media/settings`, `POST /pinjaman/{id}` (perpanjangan). Keputusan per item: bangun backend, atau hapus abstraksi FE.

---

## 14. Non-Functional Requirements

| Aspek | Target | Kondisi aktual |
|---|---|---|
| Response API normal / laporan | < 300 ms / < 3 dtk | Belum diukur |
| Audit trail | Semua perubahan data keuangan tercatat | Tabel `log_audit` ada; cakupan pencatatan tidak diaudit |
| Keamanan sandi | Hash, tidak pernah plain text | ✅ (kolom `users.password`, hash) |
| Otorisasi | Server-side per aksi | ❌ (§4.2) |
| Validasi input | Server **dan** UI; server adalah sumber kebenaran | 🟡 (banyak aturan hanya di UI) |
| File privat (KTP) | Tidak publik, akses terotorisasi | 🟡 tersimpan privat; belum ada endpoint akses |
| Backup | Harian, retensi 30 hari | Tidak ada di repo (konfigurasi infrastruktur) |
| Uptime | 99% | Target infrastruktur |
| Data keuangan | Tidak dihapus, hanya dibatalkan dengan alasan | 🟡 (simpanan: ditolak 422; jurnal: reversal) |

---

## 15. Acceptance Criteria Kritis & Register Gap

### 15.1 Acceptance criteria

| ID | Kriteria uji |
|---|---|
| AC-01 | Request `PATCH /anggota/verifikasiAnggota` oleh role selain `sekretaris`/`admin`/`ketua` → 403 |
| AC-02 | Validasi `transaksi_simpanan` POKOK oleh role selain `bendahara`/`admin`/`ketua` → 403 |
| AC-03 | Setoran SP dengan `nominal > 1.000.000 − (terverifikasi + menunggu)` → 422 walau lewat request langsung |
| AC-04 | Dua setoran SP paralel yang jumlahnya melewati target → salah satu ditolak (tanpa overpay) |
| AC-05 | Setelah Bendahara menerima SP awal Rp100.000: `status_keanggotaan='aktif'`, `diaktifkan_pada` terisi, `users.id_peran` = role `anggota`, `level_akses=1`, dan UI menampilkan nilai dari respons server |
| AC-06 | Anggota dengan `menunggu_sp` tidak dapat mengajukan simpanan wajib/pinjaman |
| AC-07 | Pembatalan transaksi simpanan menyimpan alasan, status final, dan jejak di `log_audit` |
| AC-08 | Jurnal diposting hanya bila Σ debit = Σ kredit dan periode `OPEN` |
| AC-09 | Upload KTP selain jpg/jpeg/png atau >5 MB → 422; file terhapus bila DB rollback |
| AC-10 | Kegagalan `KeuanganService` tidak meninggalkan transaksi simpanan `diterima` tanpa jejak kas (atomik atau terkompensasi) |
| AC-11 | Test integrasi memastikan setiap route menunjuk method controller yang ada |

### 15.2 Register gap berprioritas

| P | Gap | Referensi |
|---|---|---|
| P0 | Otorisasi role di server (verifikasi, validasi SP, aktivasi) | REQ-AUTH-01 |
| P0 | Anti-overpay server-side + locking + rumus dengan SP `menunggu` | REQ-SIM-01/02 |
| P0 | Wiring approve SP awal; aksi tolak; callback cicilan | REQ-KEA-07 |
| P0 | Route `transaksi-simpanan-pending` → method hilang | §6.2.1 |
| P0 | Keputusan & migrasi PostgreSQL (`.env.example`, guard migration) | §3.2 |
| P0 | Endpoint publik `anggota/store` & `GET transaksi-simpanan` | REQ-KEA-05 |
| P1 | Upload `bukti_pembayaran` end-to-end | REQ-SIM-04 |
| P1 | Status `pending` ≠ enum (`tambah-manual`) | §6.1 |
| P1 | Atomisitas integrasi keuangan | REQ-SIM-05 |
| P1 | Pembatalan transaksi simpanan tanpa hard-delete | REQ-SIM-06 |
| P1 | Selaraskan endpoint FE (documents, rules, approval, CMS) | §13.4 |
| P2 | Sumber FE kanonik (`src` vs `srcgwe1`; slice `konten` vs `cms`) | §3.4, §10.4 |
| P2 | Level akses sebagai syarat server | REQ-KEA-06 |

---

## 16. Riwayat Perubahan v1.0 → v2.0 dan Pemetaan 5 Koreksi

| # | Koreksi pemilik | Penerapan | Catatan penyimpangan |
|---|---|---|---|
| 1 | MySQL → PostgreSQL | §1, §3.2; seluruh infrastruktur v1.0 (MySQL 8.0) dihapus | Konfigurasi repo masih MySQL; tindakan di §3.2 |
| 2 | Alur estafet dua pintu | §6.1–6.2 | Nama status memakai enum aktual (`menunggu_verifikasi`, `menunggu_sp`, `aktif`); `pending_data`/`menunggu_sp_awal` tidak ada. Role `calon_anggota` (bukan `calon`). Waktu perubahan role berbeda dengan kode ⚠️ |
| 3 | Cicilan SP & anti-overpay | §7.3–7.4 | Rumus pemilik ditulis sebagai requirement; kode saat ini hanya FE dan hanya menghitung SP terverifikasi |
| 4 | Modul CMS | §10.4 | Berdasarkan `c_m_s_contents`; daftar `section_key` dan skema payload belum terverifikasi |
| 5 | Accounting Core | §9.2 | Empat tabel `accounting_*`/`general_journal*`; auto-posting dari `KeuanganService` belum terverifikasi |

**Koreksi tambahan atas v1.0** (ditemukan saat sinkronisasi): JWT (bukan Sanctum), TTL 60 menit; React 19/Router 7 (bukan 18/6); tabel `users` (bukan `pengguna`); 43 tabel (bukan 37); enum status pinjaman dan skema berbeda; prefix `/api` tanpa `v1`; tabel dan modul pada §12 dipindahkan ke Roadmap.

---

*Akhir dokumen PRD_FINAL.md v2.0*
