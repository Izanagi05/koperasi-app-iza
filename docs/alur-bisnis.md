# docs/alur-bisnis.md — SOP & Alur Status

> **Basis audit:** `02_BUSINESS_FLOW_&_RULES`, `01_SYSTEM_&_DB_FACT`, `03_API_&_FRONTEND_CONTRACT`, `PRD_FINAL.md` v2.0. Setiap langkah diberi status terhadap kode: ✅ ada · 🟡 sebagian · ❌ belum ada · ⚠️ konflik · 🔎 tidak terverifikasi (cek controller dulu). **Target** = requirement produk; **Aktual** = perilaku kode saat ini. Jangan menulis Aktual seolah Target.
> Nama enum persis dari `docs/database.md`. Istilah produk dipetakan di §1.1.

---

## 1. Pendaftaran Estafet (Dua Pintu)

### 1.1 Pemetaan istilah produk → nilai DB

| Istilah produk | `anggota.status_keanggotaan` | `users.id_peran` |
|---|---|---|
| Pending data (baru daftar) | `menunggu_verifikasi` | 2 `calon_anggota` |
| Menunggu SP awal (data lolos Sekretaris/Ketua/Admin) | `menunggu_sp` | **Tetap 2 `calon_anggota`** ✅ |
| Aktif (SP awal ≥ Rp100k divalidasi Bendahara/Ketua/Admin) | `aktif` + `diaktifkan_pada` | **Berubah ke 3 `anggota`** ✅ |
| Perlu revisi data | `menunggu_revisi` | 2 `calon_anggota` ✅ |
| Keluar | `keluar` + `dinonaktifkan_pada` | `users.status = 'non-aktif'` ✅ |

> `pending_data`, `menunggu_sp_awal`, `pending`, `calon` **tidak ada** di skema. Jangan dipakai di kode.

### 1.2 Diagram status

```
[daftar]                [Sekretaris / Ketua]       [Calon bayar SP 100.000]        [Bendahara / Ketua]
menunggu_verifikasi ──▶ menunggu_sp ──────────────▶ transaksi_simpanan POKOK ──────▶ aktif
 (calon_anggota)         verifikasiAnggota           status: menunggu                 transaksi: diterima
                         (role tetap calon_anggota)                                    role → anggota, Level 1
        └──(tolak/perbaiki: menunggu_revisi ──▶ upload ulang ──▶ menunggu_verifikasi)
```

### 1.3 Pintu 1 — Online mandiri (estafet)

| # | Pelaku | Aksi / endpoint | Efek DB | Status |
|---|---|---|---|---|
| 1 | Calon | `POST /api/auth/register-anggota` (multipart) | Simpan KTP (`local`, `ktp/`). Dalam `DB::transaction`: `users` (`calon_anggota`), `anggota` (`menunggu_verifikasi`), `nomor_register`=`nomor_anggota` awal=`REG-YYYYMM-000001`; pastikan `jenis_simpanan.kode='POKOK'` ada; `simpanan` (`nomor_rekening_simpanan`=`SP-`+nomor registrasi, `target_simpanan=1000000`). **Tidak ada transaksi SP.** KTP dihapus jika transaksi DB gagal | ✅ |
| 2 | Sekretaris / Ketua / Admin | `PATCH /api/anggota/verifikasiAnggota` `{ "id_anggota": int }` | Otorisasi server (`sekretaris`, `ketua`, `admin`). Dalam `DB::transaction`: `anggota.status_keanggotaan='menunggu_sp'`, **role pengguna tetap `calon_anggota`**, dan memastikan rekening `Simpanan` (`POKOK`) terbuat | ✅ |
| 3 | Calon | Setor SP awal Rp100.000 → `POST /api/transaksi-simpanan` (atau `/api/transaksi-simpanan-pending`) | `transaksi_simpanan` jenis `POKOK`, `status='menunggu'` (karena pengajuan dari sisi `calon_anggota`/`anggota`), simpan bukti bayar | ✅ |
| 4 | Bendahara / Ketua / Admin | `PUT/PATCH /api/transaksi-simpanan/{id_transaksi_simpanan}` (`status='diterima'`) **atau** `POST /api/anggota/{id_anggota}/activation` | Otorisasi server (`bendahara`, `ketua`, `admin`). Transaksi SP menjadi `diterima`, dibukukan ke `KeuanganService::recordSimpanan()` (kas masuk ke akun kas/bank tujuan). Bila total SP terverifikasi ≥ 100.000: `anggota.status_keanggotaan='aktif'`, `diaktifkan_pada=now()`, nomor anggota digenerate bila masih `REG-`, dan **`users.id_peran` diubah dari `calon_anggota` menjadi `anggota`** | ✅ |

**Aturan estafet:**

- Urutan wajib: 1 → 2 → 3 → 4.
- Role per langkah ditegakkan di server: Langkah 2 (`sekretaris`/`ketua`/`admin`); Langkah 4 (`bendahara`/`ketua`/`admin`).
- Level 1 dihitung otomatis lewat accessor `level_akses` dari SP terverifikasi (`setor` − `tarik`).

### 1.4 Wiring UI verifikasi (halaman admin keanggotaan & simpanan) ✅

| Komponen | Perilaku Aktual |
|---|---|
| `MemberVerificationModal` & `pages/admin/keanggotaan/index.tsx` | Sekretaris/Ketua/Admin memverifikasi berkas (`menunggu_verifikasi` → `menunggu_sp`, role tetap `calon_anggota`). Setelah calon anggota mengunggah SP Rp100k, Bendahara/Ketua/Admin menekan **Terima & Aktifkan Anggota** (`activateAnggotaAfterBasicSimpanan` / `verifySavingsDeposit`) → status `aktif` & role `anggota` |
| Tabel Transaksi Simpanan (`SavingsTransactionsView` & `SimpananMutationTable`) | Menampilkan antrean transaksi `menunggu` dengan tombol **Terima** & **Tolak** bagi Bendahara/Ketua/Admin. Saat SP awal Rp100k diterima dari tabel simpanan, otomatis mengaktifkan anggota (`menunggu_sp` → `aktif`) dan mengubah role user menjadi `anggota` |
| Input Manual (Offline) oleh Pengurus | Bila pembayaran dilakukan offline di kantor, pengurus menginput lewat **Catat Transaksi Simpanan Manual** (atau panel SP di modal anggota). Karena diinput oleh pengurus (`admin`/`bendahara`/`ketua`/`sekretaris`), status transaksi **otomatis `diterima`**, langsung membukukan kas/bank, dan langsung mengaktifkan anggota bila SP ≥ Rp100.000 |

### 1.5 Pintu 2 — Admin / walk-in / offline

| Jalur | Endpoint | Perilaku aktual | Status |
|---|---|---|---|
| Tambah manual | `POST /api/anggota/tambah-manual` | `setoran_awal_tunai=true` → SP awal ≥ 100.000 (`diterima`) + `aktif` + role `anggota`; `false` → `menunggu_sp` + role `calon_anggota` | ✅ |
| Terima & aktifkan (offline/online) | `POST /api/anggota/{id_anggota}/activation` (alias `/terima-dan-aktifkan`) | Jika sudah ada transaksi SP `menunggu`, menyetujui transaksi tersebut menjadi `diterima`; jika belum ada (walk-in offline), membuat transaksi SP `diterima` baru, membukukan ke `KeuanganService::recordSimpanan()`, mengubah `status_keanggotaan='aktif'` dan role ke `anggota` | ✅ |
| Input Transaksi Simpanan Manual | `POST /api/transaksi-simpanan` | Mendukung seluruh `jenis_simpanan` secara dinamis dari DB (tidak hardcode). Jika diinput pengurus → otomatis `diterima`; jika diinput anggota/calon → `menunggu` | ✅ |

---

## 2. Leveling & Simpanan Pokok (SP)

### 2.1 Konstanta

| Nama | Nilai | Sumber |
|---|---:|---|
| SP awal (ambang aktivasi, Level 1) | Rp100.000 | FE `INITIAL_SAVINGS_AMOUNT`; `min:100000` di `terimaDanAktifkan`; cek total ≥100.000 di `update` |
| Ambang Level 2 | Rp500.000 | accessor `level_akses` |
| Target SP penuh / Level 3 | Rp1.000.000 | `simpanan.target_simpanan`; FE `BASIC_SAVINGS_AMOUNT` |
| Sisa setelah SP awal | Rp900.000 | 1.000.000 − 100.000 |

### 2.2 Leveling (accessor `Anggota::level_akses`)

| Total SP terverifikasi | Level | Makna (komentar model / UI) | Ditegakkan server? |
|---:|---:|---|---|
| < 100.000 | 0 | Terkunci; tampil tiket registrasi | ❌ |
| 100.000 – < 500.000 | 1 | Aktif dasar: simpanan wajib terbuka; pinjaman terkunci | ❌ |
| 500.000 – < 1.000.000 | 2 | Pengajuan pinjaman terbuka | ❌ (`PinjamanController::storeDariAnggota` tidak cek level) |
| ≥ 1.000.000 | 3 | Akses penuh / hak SHU | ❌ |

"Terverifikasi" = transaksi jenis `POKOK`, `status IN ('diterima','confirmed','terverifikasi')` (tulis hanya `diterima`).

### 2.3 SOP cicilan SP (Rp900.000 menuju Rp1.000.000)

**Kanal A — Anggota / Calon Anggota (dashboard):**

1. Calon anggota (`menunggu_sp`) mengunggah setoran awal SP Rp100.000 (`CalonAnggotaSimpananPokok` / `DashboardTiket`), atau anggota `aktif` membuka form setor simpanan (`MemberDepositModal`).
2. UI menampilkan `batas_maksimal_input`; nominal bebas dengan `0 < nominal ≤ batas`.
3. `POST /api/transaksi-simpanan` (atau `/api/transaksi-simpanan-pending`) → `transaksi_simpanan` (`POKOK`, `status='menunggu'`, `jenis_transaksi='setor'`).
4. Bendahara/Ketua/Admin memvalidasi (`PUT/PATCH /api/transaksi-simpanan/{id}` atau tombol **Terima** di tabel simpanan / modal anggota) → `diterima` (atau `ditolak`). Bila calon anggota `menunggu_sp` mencapai SP terverifikasi ≥ Rp100.000, otomatis berubah menjadi `aktif` dan role pengguna berubah ke `anggota`.

**Kanal B — Manual / Offline oleh Pengurus (Otomatis Diterima):**

1. Pengurus (`bendahara`/`ketua`/`admin`/`sekretaris`) membuka modal **Catat Transaksi Simpanan Manual** di halaman Simpanan atau panel SP di modal Keanggotaan, memilih akun kas/bank, jenis simpanan (diambil dinamis dari `jenis_simpanan`), dan anggota (`menunggu_sp` atau `aktif`).
2. `POST /api/transaksi-simpanan` oleh pengurus otomatis berstatus `status='diterima'`, langsung memanggil `KeuanganService::recordSimpanan()`, dan bila `POKOK` ≥ Rp100.000 pada anggota `menunggu_sp`, langsung mengaktifkan anggota (`status_keanggotaan='aktif'`) serta mengubah `users.id_peran` ke `anggota`.

**Rumus validasi (WAJIB server-side, kedua kanal, atomik dengan `lockForUpdate()`):**

```
batas_maksimal_input = 1.000.000 − (Total SP Terverifikasi + Total SP Menunggu Verifikasi)
valid ⇔ 0 < nominal ≤ batas_maksimal_input
mode pelunasan: nominal = batas_maksimal_input
```

| Total terverifikasi | Total menunggu | `batas_maksimal_input` | Input 600.000 |
|---:|---:|---:|---|
| 100.000 | 0 | 900.000 | ✅ valid |
| 100.000 | 300.000 | 600.000 | ✅ valid (tepat batas) |
| 100.000 | 500.000 | 400.000 | ❌ 422 |
| 1.000.000 | 0 | 0 | ❌ 422 (SP lunas) |

### 2.4 Jenis Simpanan Dinamis (`jenis_simpanan`)

Seluruh form pencatatan simpanan (baik input manual pengurus di `/admin/simpanan` & `/admin/simpanan/transaksi` maupun pengajuan anggota di `/anggota/simpanan`) mengambil daftar jenis simpanan secara dinamis dari tabel `jenis_simpanan` (`GET /api/jenis-simpanan`), sehingga penambahan jenis simpanan baru di master data langsung dapat digunakan tanpa mengubah kode.

### 2.5 Integrasi keuangan & arah arus kas simpanan (`KeuanganService::recordSimpanan`)

Saat `transaksi_simpanan.status = 'diterima'`, sistem memanggil `KeuanganService::recordSimpanan($trx, $userId, $idAkunKasBank)` di dalam `DB::transaction` (tanpa menelan exception):
- **Setoran (`jenis_transaksi = 'setor'`):**
  - `arah_transaksi = 'masuk'`
  - Akun Kas/Bank masuk ke `id_akun_kas_tujuan` (menambah saldo `akun_kas_bank`).
  - Kategori: `SIMPANAN_POKOK`, `SIMPANAN_WAJIB`, `SIMPANAN_SUKARELA`, atau otomatis dibuat `SIMPANAN_{KODE}` (`arah_transaksi='masuk'`, `kelompok_laporan='NERACA'`) untuk jenis simpanan lainnya.
- **Penarikan (`jenis_transaksi = 'tarik'`):**
  - `arah_transaksi = 'keluar'`
  - Akun Kas/Bank keluar dari `id_akun_kas_asal` (mengurangi saldo `akun_kas_bank` setelah melewati validasi kecukupan saldo simpanan anggota & saldo kas/bank).
  - Kategori: `PENARIKAN_SIMPANAN` (`arah_transaksi='keluar'`, `kelompok_laporan='NERACA'`).
- Menyimpan `id_transaksi_keuangan` pada baris `transaksi_simpanan` (idempoten).

---

## 3. Pinjaman

### 3.1 Status (`pinjaman.status`)

```
diajukan ──setujui(2 tahap)──▶ disetujui ──pencairan──▶ aktif ──▶ lunas
   │                                                        └──▶ macet
   ├──tolak──▶ ditolak
   └──batal──▶ dibatalkan
```
Transisi `disetujui → aktif` dan `aktif → macet`: 🔎 tidak terverifikasi (kolom `dicairkan_pada`, `dilunasi_pada` ada). Perpanjangan ❌ (tidak ada `POST` item; scheduler tidak tercatat).

### 3.2 SOP

| # | Pelaku | Aksi / endpoint | Efek | Status |
|---|---|---|---|---|
| 1 | Anggota / Pengurus | `POST /api/pinjaman/storeDariAnggota` · `POST /api/pinjaman/storeDariPengurus` | `pinjaman` `diajukan`; `nomor_pengajuan` UQ; `skema_pembayaran` `tetap\|bebas` (default `bebas`) | ✅; ❌ tidak cek `level_akses` ≥ 2; 🔎 cek "1 anggota 1 pinjaman aktif" |
| 2 | Ubah pengajuan | `PUT /api/pinjaman/{id_pinjaman}` | Hanya untuk pengajuan | ✅ |
| 3 | Persetujuan | `PATCH /api/pinjaman/{id_pinjaman}/setujui` | Cek role `admin/bendahara/ketua`; dua persetujuan (Bendahara & Ketua, atau Admin + salah satu, fleksibel bebas urutan asalkan kedua pihak menyetujui dan merupakan dua pengguna berbeda). Kolom: `id_penyetuju_satu/dua`, `waktu_penyetujuan_satu/dua`, `jumlah_pokok_disetujui`, `tenor_bulan_disetujui`, `disetujui_pada` | ✅ |
| 4 | Penolakan / pembatalan | `PATCH .../tolak` · `PATCH .../batal` | `ditolak` / `dibatalkan` | ✅ |
| 5 | Pencairan | `POST /api/pencairan-pinjaman` | `pencairan_pinjaman` (`metode_pembayaran` `tunai\|transfer\|pemindahbukuan`; `id_transaksi_keuangan` unique); `pinjaman.dicairkan_pada` | 🔎 detail alur dan pemicu `aktif` |
| 6 | Periode & angsuran | `/api/periode-pinjaman`, `/api/angsuran-pinjaman` | `periode_pinjaman` (UQ `id_pinjaman`+`nomor_periode`); `angsuran_pinjaman` (UQ `id_periode_pinjaman`+`nomor_angsuran`), status `belum_bayar\|lunas\|terlambat` | 🔎 generator jadwal tidak terdokumentasi |
| 7 | Pembayaran | `POST /api/pembayaran-pinjaman` + `detail-pembayaran-pinjaman` | `pembayaran_pinjaman` (`nomor_kwitansi` UQ, `status` default `menunggu_verifikasi`); komponen di `detail_pembayaran_pinjaman.jenis_komponen` | 🟡 |
| 8 | Verifikasi pembayaran | update `pembayaran_pinjaman` | `diverifikasi_oleh/pada`; `id_transaksi_keuangan` | 🔎 |

**Biaya administrasi:** `jenis_pinjaman.biaya_administrasi`, `periode_biaya_bulan` (default 1); `periode_pinjaman.biaya_administrasi`, `status_biaya` (default `belum_ditagih`); `angsuran_pinjaman.jumlah_biaya_administrasi`. Niat bisnis (periode 1 gratis, Rp30.000 per perpanjangan 3 bulan, urutan alokasi) masih [KONSUL].

**Invariant Target:** Σ `detail_pembayaran_pinjaman.nominal` = `pembayaran_pinjaman.nominal`; pembayaran menurunkan `pinjaman.sisa_pinjaman`; angsuran `lunas` bila `sisa_tagihan = 0`.

---

## 4. Kasir

> ❌ **Modul Kasir belum ada** (tidak ada route/controller). Bagian ini = **SOP interim** memakai endpoint yang ada, dan **Target** kasir terpadu. Jangan membuat asumsi endpoint `/kasir/*`.

### 4.1 SOP interim (endpoint yang ada)

| Kebutuhan | Endpoint | Catatan |
|---|---|---|
| Setoran simpanan (SP/SW/SS) | `POST /api/transaksi-simpanan` | Rumus §2.3 untuk SP; validasi Bendahara |
| Bayar angsuran | `POST /api/pembayaran-pinjaman` (+ detail) | Rincian komponen wajib; kwitansi `nomor_kwitansi` |
| Penjualan unit usaha | `POST /api/penjualan-barang` (+ detail) | `id_anggota` terisi untuk dasar SHU atas pembelian |
| Kas masuk/keluar umum | `POST /api/transaksi-keuangan` | Pilih akun kas/bank, kategori |

### 4.2 Target kasir terpadu (roadmap)

1. Keranjang multi-item (simpanan wajib + angsuran + belanja) dalam satu kunjungan.
2. Alokasi otomatis ke angsuran jatuh tempo terdekat; urutan biaya administrasi vs pokok = [KONSUL].
3. Kwitansi gabungan; Σ detail = nominal kwitansi.
4. Verifikasi Bendahara; pembatalan dengan alasan wajib; tutup kas harian.
Semua tulis atomik dalam satu `DB::transaction` dan tercatat via `KeuanganService`.

---

## 5. SHU

### 5.1 Entitas & status

`skema_shu` (status default `draft`) → `komponen_skema_shu` (hierarki `id_komponen_induk`, `persentase`, `dasar_perhitungan`, `jenis_penerima`) · `periode_shu` (`tahun_buku` UQ; status default `persiapan`) → `hasil_alokasi_shu` → `hasil_shu_penerima` (`status_pembayaran` default `belum`) → `detail_hasil_shu` + `pembayaran_shu` (status default `menunggu`).
Status lanjutan periode (`dihitung → diperiksa → disetujui → selesai`) berasal dari PRD v1.0: 🔎 tidak terverifikasi di kode.

### 5.2 SOP

| # | Langkah | Endpoint | Status |
|---|---|---|---|
| 1 | Susun skema & komponen (persentase per tingkat, tiap kelompok saudara = 100%) | `/api/skema-shu`, `/api/komponen-skema-shu` | 🟡 CRUD ada; validasi total 100% 🔎 |
| 2 | Buat periode tahun buku | `POST /api/periode-shu` | ✅ CRUD |
| 3 | Hitung pendapatan − beban → `shu_sebelum_pajak`, `pajak_penghasilan`, `shu_setelah_pajak` | Sumber: Accounting Core (`GET /api/reports/phu`) | 🔎 tidak ada endpoint `hitung`; FE punya `services/ops/shuOps.ts` (belum diaudit) |
| 4 | Alokasi komponen → `hasil_alokasi_shu` (`persentase_snapshot`, `nominal_alokasi`) | `/api/hasil-alokasi-shu` | 🔎 |
| 5 | Hitung per anggota: `SHU = (basis / total basis) × alokasi komponen` → `detail_hasil_shu`; ringkas ke `hasil_shu_penerima` (`nominal_shu_bruto`, `potongan_pajak`, `potongan_lain`, `nominal_shu_bersih`) | `/api/hasil-shu-penerima`, `/api/detail-hasil-shu` | 🔎 |
| 6 | Persetujuan (kunci angka) | update `periode_shu.disetujui_oleh/pada`, `nomor_keputusan`, `tanggal_rapat` | 🔎 |
| 7 | Pembayaran | `POST /api/pembayaran-shu` → `KeuanganService` → `transaksi_keuangan`; update `total_dibayar`, `status_pembayaran` | 🔎 |

**Aturan:** persentase tidak di-hardcode; snapshot disimpan saat hitung; pengurus yang juga anggota hanya satu baris penerima (UQ `id_periode_shu`+`id_anggota`, dan `id_periode_shu`+`id_pengguna`).
**[KONSUL]:** pajak SHU (10%?), dasar SHU simpanan (saldo akhir vs rata-rata), SHU boleh potong utang. Hak SHU hanya Level 3: ❌ belum ditegakkan.

---

## 6. Matriks kewenangan per aksi (Target vs Aktual)

> **Prinsip Kesetaraan Admin & Ketua:** Peran `admin` dan `ketua` berkedudukan setara (*peer executive administrator*) di sistem, memiliki hak akses yang identik dalam administrasi, operasional, persetujuan, manajemen master data, pengaturan sistem, dan pembukuan.

| Aksi | Target role | Enforcement server |
|---|---|---|
| Verifikasi KTP/data | `admin`, `ketua`, `sekretaris` | ✅ (`role:admin,ketua,sekretaris`) |
| Validasi SP / transaksi simpanan | `admin`, `ketua`, `bendahara` | ✅ (`role:admin,bendahara,ketua`) |
| Aktivasi langsung | `admin`, `ketua`, `bendahara` | ✅ (`role:admin,bendahara,ketua`) |
| Ajukan pinjaman | `anggota` (Level ≥ 2), pengurus (`admin`, `ketua`) | ✅ (Server & UI) |
| Setujui pinjaman | `bendahara` & `ketua` (bebas urutan) / `admin` | ✅ (2 pihak independen) |
| Pencairan, pembayaran, verifikasi bayar | `admin`, `ketua`, `bendahara` | ✅ (`role:admin,ketua,bendahara`) |
| Jurnal & periode akuntansi | `admin`, `ketua`, `bendahara` | ✅ (`role:admin,ketua,bendahara`) |
| Pengaturan, RBAC, CMS | `admin`, `ketua` (CMS: + `sekretaris`) | ✅ (`role:admin,ketua`) |

## 7. Ringkasan celah (rujukan P0/P1)

| P | Celah | Bagian |
|---|---|---|
| P0 | Role check server (verifikasi, validasi SP, aktivasi) | §1.3, §6 |
| P0 | Anti-overpay server + lock + hitung SP `menunggu` | §2.3 |
| P0 | Wiring approve/tolak/cicilan di modal admin | §1.4 |
| P0 | Route `transaksi-simpanan-pending` | §1.3 langkah 3 |
| P0 | Tutup/amankan `POST /api/anggota/store` | §1.5 |
| P1 | Status `pending` di `tambah-manual`; bukti bayar; riwayat status; pembatalan transaksi | §1.5, §2.3 |
| P1 | Kelayakan pinjaman Level ≥ 2 di server | §2.2, §3.2 |
| P2 | Kasir terpadu, SHU hitung/approve endpoint | §4.2, §5.2 |
