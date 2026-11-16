# docs/arsitektur.md — Arsitektur Backend

> **Basis audit:** `api/routes/api.php`, `api/app/Http/Controllers/Controller.php`, middleware `ApiAuthenticate`, `api/app/Services/**`, `api/app/Models/**`, `AppServiceProvider`. Kolom **Audit** pada tabel menandai apakah nama file/kelas muncul langsung di fakta audit (✅) atau hanya dari dokumen struktur lama (🔎 = verifikasi dengan `ls` sebelum dipakai).

## 1. Gambaran

```
React (appfiks) ──Bearer JWT──▶ /api/*  ──▶ middleware api-auth ──▶ Controller ──▶ (Service) ──▶ Eloquent ──▶ PostgreSQL
                                                                         └──▶ KeuanganService ──▶ transaksi_keuangan ──▶ akun_kas_bank
```

| Lapisan | Teknologi | Catatan |
|---|---|---|
| HTTP | Laravel 10, routes `routes/api.php` (prefix `/api`) | 266 deklarasi `Route::` |
| Auth | `tymon/jwt-auth ^2.3`, guard `api` driver `jwt` | Sanctum terpasang, tidak dipakai |
| Otorisasi | **Tidak ada role middleware** | Lihat §5 |
| Persistensi | Eloquent + PostgreSQL | PK non-standar (`id_*`) |
| Storage | `local` (KTP), `public` (CMS) | `storage:link` wajib |
| Integrasi keuangan | `App\Services\KeuanganService` | Pintu pencatatan kas |

## 2. Struktur direktori

```
app/
├── Http/
│   ├── Controllers/        Controller.php (helper response) + folder per domain
│   └── Middleware/         ApiAuthenticate (alias 'api-auth')
├── Models/                 folder per domain (+ User.php, CMSContent.php)
├── Providers/AppServiceProvider.php   loadMigrationsFrom(glob subfolder)
└── Services/               KeuanganService, ImageCompressionService
database/migrations/        root + aset|keanggotaan|keuangan|pinjaman|shu|simpanan|sistem|unitusaha
routes/api.php
```

### 2.1 Peta domain

| Domain | Controller (folder) | Prefix route | Audit |
|---|---|---|---|
| Auth | `AuthController` | `/api/auth/*` | ✅ |
| Keanggotaan | `Keanggotaan\AnggotaController` | `/api/anggota*` | ✅ (`AnggotaController`) 🔎 folder |
| Simpanan | `TransaksiSimpananController`, jenis & rekening | `/api/transaksi-simpanan`, `/api/simpanan`, `/api/jenis-simpanan` | ✅ (`TransaksiSimpananController`) |
| Pinjaman | `PinjamanController` + pencairan/periode/angsuran/pembayaran/detail | `/api/pinjaman*`, `/api/pencairan-pinjaman`, `/api/periode-pinjaman`, `/api/angsuran-pinjaman`, `/api/pembayaran-pinjaman`, `/api/detail-pembayaran-pinjaman`, `/api/jenis-pinjaman` | ✅ (`PinjamanController`) |
| Keuangan | akun kas-bank, kategori, transaksi | `/api/akun-kas-bank`, `/api/kategori-transaksi-keuangan`, `/api/transaksi-keuangan`, `/api/keuangan/overview` | 🔎 |
| Akuntansi (Accounting Core) | periode, akun, jurnal, laporan | `/api/accounting/*`, `/api/reports/*` | 🔎 (aksi: `storePeriod`, `closePeriod`, `postJournal`, `trialBalance`, dst.) |
| Unit Usaha | kategori/barang/pembelian/penjualan + detail | `/api/kategori-barang`, `/api/barang`, `/api/pembelian-barang`, `/api/detail-pembelian-barang`, `/api/penjualan-barang`, `/api/detail-penjualan-barang` | 🔎 |
| Aset | inventaris & penyusutan | `/api/inventaris-aset`, `/api/penyusutan-aset` | 🔎 |
| SHU | 7 resource | `/api/skema-shu`, `/api/komponen-skema-shu`, `/api/periode-shu`, `/api/hasil-alokasi-shu`, `/api/hasil-shu-penerima`, `/api/detail-hasil-shu`, `/api/pembayaran-shu` | 🔎 |
| CMS | `CmsAdminController` + publik | `/api/cms/*` | ✅ (`CmsAdminController`) |
| Sistem/RBAC | peran, hak akses, audit, pengaturan | `/api/peran`, `/api/hak-akses`, `/api/peran-hak-akses`, `/api/log-audit`, `/api/pengaturan-sistem` | 🔎 |

> ❌ **Tidak ada** domain/route Kasir, import CSV, laporan kas harian. Jangan diasumsikan.

## 3. Service layer

| Service | Fungsi | Audit |
|---|---|---|
| `KeuanganService::recordSimpanan()` | Pilih kode kategori (`SIMPANAN_POKOK`, `SIMPANAN_WAJIB`, `SIMPANAN_SUKARELA`, atau `PENARIKAN_SIMPANAN`), cari akun default dari metode pembayaran, buat `transaksi_keuangan` status `dibukukan`, set `transaksi_simpanan.id_transaksi_keuangan`. Idempoten: bila sudah tertaut → kembalikan record lama | ✅ |
| `KeuanganService` (lainnya) | Pencatatan kas dari pinjaman, toko, aset, SHU | 🔎 nama method belum diaudit |
| `ImageCompressionService::compressAndSave($file,$folder,$maxWidth,1080,$quality)` | Resize proporsional (lebar ≤ `max_width`, tinggi ≤ 1080), WebP bila `imagewebp` ada, fallback JPEG; bila GD gagal simpan biner asli; nama acak 24 karakter di `storage/app/public/{folder}` | ✅ |

**Pola integrasi keuangan (aktual ⚠️):** controller memanggil service di dalam `try/catch` kosong → transaksi operasional bisa tersimpan tanpa jejak kas. Kode baru **tidak boleh** meniru; pilih (a) satu `DB::transaction` mencakup keduanya, atau (b) catat kegagalan + status yang dapat direkonsiliasi.

## 4. Konvensi kode

### 4.1 Penamaan

| Objek | Aturan | Contoh |
|---|---|---|
| Tabel domain koperasi | Bahasa Indonesia, snake_case, tunggal | `anggota`, `transaksi_simpanan` |
| Tabel Accounting Core | **Bahasa Inggris** | `accounting_periods`, `general_journals`, `general_journal_lines` |
| PK | `id_<entitas>`; pengecualian: `users`, `c_m_s_contents`, `accounting_*`, `general_journal*` → `id` | `id_anggota`, `id_pencairan` |
| FK | nama kolom PK tujuan, atau `id_pengguna`/`dicatat_oleh`/`diverifikasi_oleh` → `users.id` | `id_jenis_simpanan` |
| Route param | sama dengan PK | `/api/anggota/{id_anggota}` |
| Route verb khusus | camelCase campur (`verifikasiAnggota`, `tambahAnggotaLama`, `storeDariAnggota`) atau kebab (`tambah-manual`, `terima-dan-aktifkan`) | ikuti route yang sudah ada; jangan menyeragamkan |
| Waktu audit | `dicatat_oleh`, `diverifikasi_oleh`, `diverifikasi_pada`, `disetujui_oleh/pada` | — |

### 4.2 Model Eloquent

```php
class Contoh extends Model {
    protected $table = 'nama_tabel';          // wajib: nama non-standar
    protected $primaryKey = 'id_contoh';      // wajib
    public $timestamps = false;               // untuk tabel tanpa timestamps (database.md §2)
    protected $casts = ['nominal' => 'decimal:2'];   // uang sebagai string desimal
}
```
- `decimal(18,2)` dikembalikan sebagai string; hitung dengan `bcadd/bcsub/bccomp`, bukan `float`.
- Accessor yang ada hanya dua, di `App\Models\Keanggotaan\Anggota`: `total_simpanan_pokok`, `level_akses` (`$appends`). Detail: `docs/database.md` §7.

### 4.3 Controller

- Turunan `App\Http\Controllers\Controller`; response lewat `success()` / `failure()` / `exceptionResponse()`.
- Validasi: `$request->validate([...])` atau `FormRequest` (kode baru). Kegagalan validasi → HTTP 422.
- Tulis multi-tabel → `DB::transaction`.
- Jangan menaruh perhitungan keuangan baru di controller; gunakan service.

### 4.4 Response (ringkas; lengkap di `GEMINI.md` §6)

```json
{ "message": "...", "status": true, "data": {}, "error": null }
```
Pengecualian: 401 middleware `{ "success": false, "message": "Unauthenticated..." }`; CMS memakai envelope sendiri; paginator berada di dalam `data`.

## 5. Autentikasi & otorisasi

| Fakta | Detail |
|---|---|
| Route publik | `POST /api/auth/login`, `POST /api/auth/register-anggota`, `POST /api/anggota/store` ⚠️, `GET /api/cms/content`, `GET /api/transaksi-simpanan` ⚠️ |
| Group `api-auth` | Seluruh route lain. Hanya autentikasi JWT |
| Role check di server | **Hanya** `PinjamanController::setujui()` (`admin/bendahara/ketua`, dua tahap) |
| RBAC tabel | `peran`, `hak_akses`, `peran_hak_akses` ada; **tidak dibaca** middleware |
| Token | Bearer; TTL 60 mnt, refresh TTL 20160 mnt; refresh `POST /api/auth/refresh` |

💡 **Arah perbaikan:** middleware/Policy berbasis `peran.nama` (atau `hak_akses.kode`) untuk verifikasi anggota, validasi SP, aktivasi, pengelolaan CMS & pengaturan.

## 6. Penyimpanan file

| Kasus | Disk / path | Validasi | Akses |
|---|---|---|---|
| Foto KTP (`register-anggota`) | `local` → `storage/app/ktp/` | required, image, `jpg,jpeg,png`, ≤ 5120 KB | Tidak ada endpoint ambil ⚠️ |
| Gambar CMS (`POST /api/cms/admin/upload-image`) | `public` → `storage/app/public/{folder}` | image, `jpeg,png,jpg,webp,gif`, ≤ 15360 KB; `folder` ∈ `cms\|branding\|hero\|about\|gallery\|officers` (default `cms`); `max_width` 100–3840 (1920); `quality` 30–100 (80) | URL via `absoluteImageUrl()` |
| Bukti pembayaran simpanan | `transaksi_simpanan.bukti_pembayaran` | ❌ controller tidak memvalidasi/menyimpan | Kontrak belum selesai |
| `POST /api/anggota/store` | `foto_ktp` = string nullable | berbeda dari register online | ⚠️ |

Rollback: jika DB transaction gagal setelah file tersimpan, hapus file (pola `registerAnggota`).

## 7. Integrasi lintas modul

```
transaksi_simpanan (diterima) ─┐
pencairan_pinjaman            ─┤
pembayaran_pinjaman           ─┼─▶ KeuanganService ─▶ transaksi_keuangan ─▶ (akun_kas_bank asal/tujuan)
pembelian/penjualan_barang    ─┤                              │
penyusutan/aset, pembayaran_shu ┘                              └─(finance_transaction_id, unique)─▶ general_journals ─▶ general_journal_lines
```
- Tautan: `transaksi_simpanan.id_transaksi_keuangan`, `pencairan_pinjaman.id_transaksi_keuangan` (unique), `pembayaran_pinjaman.id_transaksi_keuangan` (unique), `pembelian_barang`/`penjualan_barang.id_transaksi_keuangan`, `pembayaran_shu.id_transaksi_keuangan` (unique).
- `transaksi_keuangan.referensi_modul` + `referensi_id` = referensi longgar, **tanpa FK**.
- Auto-posting `transaksi_keuangan` → `general_journals` oleh `KeuanganService`: **tidak terverifikasi**; relasi baru tersedia melalui `finance_transaction_id`.

## 8. Migration

- `AppServiceProvider` memanggil `loadMigrationsFrom(glob(database_path('migrations/*'), GLOB_ONLYDIR))` → semua subfolder ikut `php artisan migrate`.
- Tabel `migrations` = internal Laravel.
- Sequence PG: `sync_all_sequence` (ber-guard ✅) vs `sync_anggota_id_sequence` (tanpa guard ⚠️).
- Tambah migration baru di subfolder domain yang sesuai; nama file berurutan tanggal.

## 9. Utang arsitektur (jangan diperparah)

| # | Temuan | Dampak |
|---|---|---|
| 1 | Auth tanpa role middleware | Bypass lewat request langsung |
| 2 | Logika bisnis di controller | Sulit diuji; duplikasi jalur (4 jalur registrasi/aktivasi) |
| 3 | `try/catch` kosong pada `KeuanganService` | Data tidak konsisten |
| 4 | Route → method tidak ada (`storeAnggotaPending`) | Endpoint FE gagal |
| 5 | Hard-coded `id_peran` 2 & 3 | Rapuh terhadap seed |
| 6 | Status `pending` di `tambahAnggotaManual` | Insert enum gagal |
| 7 | Dua jalur aktivasi (`TransaksiSimpananController::update` vs `terimaDanAktifkan`) | Tentukan satu jalur kanonik |
| 8 | Endpoint FE tanpa backend (documents, rules, approval, CMS pages) | Lihat `PRD_FINAL.md` §13.4 |
| 9 | Pohon duplikat `appfiks/srcgwe1` | Bukan root build; abaikan |

## 10. Checklist menambah fitur

1. Cek `docs/database.md` (nama persis) dan kamus `GEMINI.md` §3.
2. Route di `routes/api.php` dalam group `api-auth` (kecuali memang publik).
3. Controller tipis → service → transaksi DB.
4. Role dicek di server.
5. Response lewat helper; error 422/404/500 sesuai konvensi.
6. Uang lewat `KeuanganService`; tidak ada catch kosong.
7. Perbarui `docs/*` yang terdampak.
