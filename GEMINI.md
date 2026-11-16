# GEMINI.md — Guardrail Backend (Laravel 10 · PostgreSQL · JWT)

> **Basis:** snapshot kode `api/` (workspace ini = isi folder `api/`), `PRD_FINAL.md` v2.0, dan fakta `01/02/03`. Dokumen ini **instruksi wajib** untuk agen AI. Jika ragu → baca file `docs/` yang dirujuk, **jangan menebak nama**.
> Legenda: ✅ ada di kode · 🟡 sebagian · ❌ belum ada · ⚠️ konflik/butuh perbaikan · 💡 usulan (belum ada, buat hanya jika diminta).

## 0. Peta baca (hemat token)

| Tugas | Baca dulu |
|---|---|
| Menulis query/model/migration | `docs/database.md` |
| Menambah controller/service/route | `docs/arsitektur.md` |
| Alur anggota/SP/pinjaman/SHU | `docs/alur-bisnis.md` |
| Payload & response endpoint | `docs/api/keanggotaan-simpanan.md`, `docs/api/operasional-keuangan.md` |
| Setup lokal | `README.md` |

## 1. Fakta keras

| Item | Nilai |
|---|---|
| PHP / Laravel | `^8.1` / `^10.10` (lock `v10.50.3`) |
| Auth API | `tymon/jwt-auth ^2.3`, guard `api` driver `jwt`, Bearer. **Bukan Sanctum** (terpasang, tidak dipakai) |
| **Database** | **PostgreSQL. Bukan MySQL.** |
| Prefix API | `/api` (**tanpa** `/v1`) |
| Middleware auth | `api-auth` → hanya `Auth::guard('api')->check()` (autentikasi, **bukan** otorisasi role) |
| Mata uang | `decimal(18,2)`, Rupiah. Jangan `float` |

## 2. Aturan mutlak

1. **PostgreSQL only.** Dilarang: backtick, `IFNULL`, `FIELD()`, `ON DUPLICATE KEY`, `INSERT IGNORE`, `LIMIT x,y`, `DATE_FORMAT`, `GROUP_CONCAT`, `UNSIGNED`. Gunakan: `COALESCE`, `ON CONFLICT`, `to_char`, `string_agg`, query builder/Eloquent. Pencarian teks case-insensitive → `ILIKE`.
2. **Sequence PG.** Setiap migration/seeder yang insert **ID eksplisit** wajib menyelaraskan sequence, dengan guard driver:
   ```php
   if (DB::getDriverName() === 'pgsql') {
       DB::statement("SELECT setval(pg_get_serial_sequence('anggota','id_anggota'), COALESCE((SELECT MAX(id_anggota) FROM anggota),1))");
   }
   ```
   Acuan: `2026_11_06_141859_sync_all_sequence` (✅ ber-guard). `2026_11_06_140153_sync_anggota_id_sequence` ⚠️ **tidak ber-guard** — jangan ditiru.
3. **Nama persis dari `docs/database.md`.** PK semua tabel **non-standar** (`id_anggota`, `id_pinjaman`, …; hanya `users`, `c_m_s_contents`, `accounting_*`, `general_journal*` memakai `id`). Selalu set `$table`, `$primaryKey`, dan `$timestamps=false` untuk tabel tanpa timestamps (daftar di `database.md` §2).
4. **Server adalah sumber kebenaran.** Validasi/otorisasi yang hanya ada di React **tidak dihitung**. Setiap aturan bisnis baru wajib ditegakkan di backend.
5. **Jangan menelan exception.** `try/catch` kosong (pola lama di `TransaksiSimpananController` ⚠️) dilarang di kode baru. Gagal → rollback atau catat + kompensasi.
6. **Jangan hard-code ID role** (`2`, `3`). Lookup `peran.nama`. ⚠️ pola lama masih ada; jangan disalin.
7. **Data keuangan tidak dihapus.** Koreksi = status/pembatalan + alasan + `log_audit`; jurnal = reversal (`reversal_of_id`).
8. **Tidak membuat endpoint/tabel/kolom baru tanpa diminta.** Jika perlu, ajukan sebagai 💡 usulan lebih dulu.

## 3. Kamus anti-halusinasi

| ❌ Jangan pakai | Alasan | ✅ Pakai |
|---|---|---|
| `pending_data` | Tidak ada di enum | `menunggu_verifikasi` |
| `menunggu_sp_awal` | Tidak ada di enum | `menunggu_sp` |
| `pending` (status anggota) | Bukan nilai enum; insert gagal (bug `tambahAnggotaManual` bila `setoran_awal_tunai=false`) ⚠️ | salah satu dari 5 enum §4 |
| role `calon` | Tidak ada | `calon_anggota` (`id_peran=2`) |
| `users.role`, tabel `pengguna` | Tidak ada | `users.id_peran` → `peran.nama`; tabel `users` |
| `anggota.status` | Salah kolom | `anggota.status_keanggotaan` |
| `setoranSpSeluruh()` | Relasi **belum ada** 💡 | `transaksiSimpanan()` + filter POKOK (lihat `database.md` §7) |
| `/api/v1/...` | Tidak ada | `/api/...` |
| `/api/transaksi-simpanan-pending` | ⚠️ route → `storeAnggotaPending` (method **tidak ada**) | `POST /api/transaksi-simpanan` |
| Status pinjaman `pengajuan/dicairkan/ditunda/diproses` | Bukan enum | `diajukan/disetujui/ditolak/dibatalkan/aktif/lunas/macet` |
| Skema `angsuran/fleksibel` | Bukan enum | `tetap` / `bebas` |
| Tabel `persetujuan_pinjaman`, `verifikasi_keanggotaan`, `aturan_*`, `riwayat_perubahan_aturan` | Tidak ada | kolom `pinjaman.id_penyetuju_satu/dua`; `anggota.status_keanggotaan` |
| Modul/route **Kasir**, import CSV, scheduler perpanjangan | ❌ belum ada | jangan diasumsikan; bangun hanya bila diminta |
| Redis sebagai dependensi | Tidak tercatat di snapshot | opsional (`README.md`) |
| Status transaksi `confirmed`/`terverifikasi` saat **menulis** | Hanya sinonim yang dibaca accessor | tulis `diterima` |
| Dokumen `STRUKTUR_DAN_SKEMA_DATABASE.md` lama | Tidak akurat (mis. `users.role`, enum `pending`, React 18) | abaikan; ikuti `docs/database.md` |

Jika Anda diminta memakai istilah di kolom kiri → **berhenti dan tanyakan**: itu berarti perubahan skema (migration), bukan sekadar penamaan.

## 4. Enum & seed yang boleh dipakai

| Kolom | Nilai |
|---|---|
| `anggota.status_keanggotaan` (default `menunggu_verifikasi`) | `menunggu_verifikasi`, `menunggu_revisi`, `menunggu_sp`, `aktif`, `keluar` |
| `users.status` | `aktif`, `non-aktif` |
| `transaksi_simpanan.status` | `menunggu`, `diterima`, `ditolak` |
| `transaksi_simpanan.jenis_transaksi` | `setor`, `tarik` |
| `pinjaman.status` | `diajukan`, `disetujui`, `ditolak`, `dibatalkan`, `aktif`, `lunas`, `macet` |
| Seed `peran` | `1 admin · 2 calon_anggota · 3 anggota · 4 ketua · 5 bendahara · 6 sekretaris · 7 pengawas` |

Enum lain: `docs/database.md` §4.

## 5. Arsitektur kode (Controller → Service)

- **Target untuk kode baru:** Controller tipis (validasi + panggil service + format response). Aturan bisnis & `DB::transaction` di `app/Services/*`. Validasi besar → `FormRequest`.
- **Kondisi aktual:** banyak logika masih di controller; hanya `KeuanganService` dan `ImageCompressionService` yang ada. Jangan refactor massal; refactor hanya file yang sedang dikerjakan.
- Semua pencatatan kas **wajib** lewat `KeuanganService` (mis. `recordSimpanan()`), jangan insert `transaksi_keuangan` langsung dari controller baru.
- Controller domain diturunkan dari `App\Http\Controllers\Controller` (helper response §6).

## 6. Format response (WAJIB)

Gunakan helper `Controller`, jangan `response()->json()` mentah:

```php
return $this->success('Pesan', $data);              // 200; success(msg,data,201) untuk create
return $this->failure('Pesan', $error, 422);        // failure(msg, error=null, 400)
return $this->exceptionResponse($e);                // 500; pesan asli hanya jika app.debug
```
```json
{ "message": "...", "status": true,  "data": {}, "error": null }
{ "message": "...", "status": false, "data": null, "error": "..." }
```
Paginator Laravel berada **di dalam** `data`. Pengecualian yang **tidak diubah**: 401 middleware `{ "success": false, "message": "Unauthenticated..." }` dan envelope CMS `{success,message,url,data:{url}}` / `{success,message,saved_sections}`.

## 7. Transaksi DB & file

```php
DB::transaction(function () use (...) { /* semua tulis satu unit */ });
```
- Operasi multi-tabel (anggota+user+simpanan, simpanan+keuangan) → satu `DB::transaction`.
- Rule uang bersamaan (mis. SP) → `->lockForUpdate()` pada baris `simpanan` di dalam transaksi.
- Upload: simpan file → DB transaction → jika DB gagal, **hapus file** (pola `registerAnggota`).
- KTP: disk `local`, `ktp/` (privat). Gambar CMS: disk `public`, via `ImageCompressionService::compressAndSave`.

## 8. Estafet pendaftaran & SP (inti bisnis)

**Pemetaan istilah produk → enum aktual**

| Istilah produk | Nilai di DB |
|---|---|
| Calon daftar (pending data) | `menunggu_verifikasi`, role `calon_anggota` |
| Sekretaris / Ketua / Admin validasi KTP/data | → `menunggu_sp` (`PATCH /api/anggota/verifikasiAnggota`), **role tetap `calon_anggota`** + auto-buat rekening `Simpanan` (`POKOK`) |
| Menunggu setoran awal SP Rp100.000 | `menunggu_sp` (calon anggota upload bukti SP Rp100k `status='menunggu'` **atau** setor manual offline di kantor) |
| Bendahara / Ketua / Admin validasi pembayaran SP | `transaksi_simpanan.status='diterima'` → `anggota.status_keanggotaan='aktif'` + `diaktifkan_pada=now()`, **role berubah `calon_anggota` → `anggota`** (`peran.nama='anggota'`), `level_akses=1` |
| Input manual (offline) oleh pengurus vs ajuan anggota | Input dari sisi pengurus (`admin`/`bendahara`/`ketua`/`sekretaris`) otomatis `status='diterima'` (dan bila `POKOK` ≥ Rp100k pada anggota `menunggu_sp`, langsung mengaktifkan anggota & mengubah role jadi `anggota`). Input dari sisi `anggota`/`calon_anggota` selalu `status='menunggu'`. |

**Jenis Simpanan Dinamis & Arah Arus Kas Keuangan (`KeuanganService::recordSimpanan`):**
- Pilihan jenis simpanan di frontend & backend **tidak boleh di-hardcode** hanya `POKOK`/`WAJIB`/`SUKARELA`, melainkan wajib mengambil dinamis dari tabel `jenis_simpanan`.
- **Setoran (`jenis_transaksi='setor'`):** `arah_transaksi='masuk'`, masuk ke `id_akun_kas_tujuan` (menambah saldo kas/bank), kategori `SIMPANAN_POKOK` / `SIMPANAN_WAJIB` / `SIMPANAN_SUKARELA` / `SIMPANAN_{KODE}`.
- **Penarikan (`jenis_transaksi='tarik'`):** `arah_transaksi='keluar'`, keluar dari `id_akun_kas_asal` (mengurangi saldo kas/bank setelah validasi kecukupan saldo), kategori `PENARIKAN_SIMPANAN`.

**Leveling** (accessor `Anggota::level_akses`, bukan kolom): `<100k→0`, `100k–<500k→1`, `500k–<1jt→2`, `≥1jt→3`.

**Anti-overpay SP (wajib server-side, atomik):**

```
batas_maksimal_input = 1.000.000 − (Total SP Terverifikasi + Total SP Menunggu Verifikasi)
valid ⇔ 0 < nominal ≤ batas_maksimal_input
```
- Terverifikasi = Σ `transaksi_simpanan.nominal` jenis `POKOK`, `status='diterima'` (setor − tarik).
- Menunggu = Σ jenis `POKOK`, `status='menunggu'`.
- Berlaku untuk dua kanal: anggota (form dashboard) dan tunai/manual oleh pengurus dengan `lockForUpdate()`.

## 9. Otorisasi

- `api-auth` ≠ role check.
- Aksi sensitif wajib cek role di server berbasis `peran.nama`:
  - Verifikasi data/dokumen calon anggota (`verifikasiOlehSekretaris`): `sekretaris`, `ketua`, `admin`.
  - Validasi pembayaran SP & aktivasi anggota (`terimaDanAktifkan`, `TransaksiSimpananController::update`): `bendahara`, `ketua`, `admin`.
  - Persetujuan pinjaman (`PinjamanController::setujui`): `admin`, `bendahara`, `ketua` (2 tahap).
- Tabel `hak_akses`/`peran_hak_akses` ada tetapi belum dipakai enforcement 💡.
- Endpoint publik yang perlu diwaspadai: `POST /api/anggota/store`, `GET /api/transaksi-simpanan` ⚠️.

## 10. Gap yang boleh dikerjakan (P0) & Definisi Selesai

| P0 | Tugas |
|---|---|
| 1 | Otorisasi role server pada `verifikasiOlehSekretaris` & `TransaksiSimpananController::update` |
| 2 | Anti-overpay §8 + `lockForUpdate` |
| 3 | Perbaiki route `transaksi-simpanan-pending` (method tidak ada) |
| 4 | Guard `pgsql` pada `sync_anggota_id_sequence`; `.env.example` → `pgsql` |
| 5 | Tutup/amankan `POST /api/anggota/store` |

**Definisi selesai:** (a) nama kolom/enum cocok `docs/database.md`; (b) tidak ada SQL khusus MySQL; (c) response lewat helper §6; (d) tulis multi-tabel dalam `DB::transaction`; (e) tidak ada `catch` kosong; (f) role dicek di server; (g) uji paralel untuk aturan uang; (h) dokumen terkait di `docs/` diperbarui bila perilaku berubah.

## 11. Saran perbaikan (opsional, modular)

- Buat `FormRequest` per aksi sensitif; `Policy` per model (`Anggota`, `TransaksiSimpanan`, `Pinjaman`).
- Pindahkan sinkron sequence ke satu helper ber-guard yang dipakai semua migration.
- Tambah tabel riwayat status anggota (reviewer + waktu) bila audit diwajibkan (saat ini ❌).
- Ganti hard-coded role ID dengan konstanta/lookup `peran.nama`.

## 12. Wajib: perbarui pelacak setelah tugas selesai

Setiap kali agen **selesai mengerjakan tugas dan lolos verifikasi terminal** (mis. `php -l`, `php artisan route:list`, `npm run build`, migrasi berhasil — sesuai tugas; lihat §13 untuk kebijakan hold unit test):

1. **`PROGRESS.md`** (root proyek): ubah `- [ ]` → `- [x]` hanya untuk item yang benar-benar selesai dan terverifikasi; perbarui catatan item yang berubah status (🟡/⚠️/🔎); tambah item baru bila tugas menambah fitur; perbarui "Ringkasan" dan "Gap P0".
2. **`CHANGELOG.md`** (root proyek): tambahkan entri di bagian `[Unreleased]` dengan kategori yang sesuai (Ditambahkan/Diubah/Diperbaiki/Dihapus/Keamanan), sebutkan file/endpoint yang disentuh dan perintah verifikasi yang dijalankan. Pindahkan item dari "Diketahui (Known Issues)" bila sudah diperbaiki.

Aturan tambahan:
- Jika verifikasi terminal **gagal** atau tidak dijalankan → **jangan** menandai `- [x]` dan jangan menulis entri seolah selesai.
- Jangan menandai fitur selesai hanya berdasarkan perubahan frontend (§2 aturan 4).
- Sebutkan ID requirement `PRD.md` (REQ-*/AC-*) yang terdampak pada kedua file bila ada.
- Tugas dianggap belum selesai bila kedua file ini belum diperbarui.

## 13. Kebijakan Eksekusi Pengujian & Penghematan Token (WAJIB)

1. **HOLD Unit Test / Automated Test Suite (`php artisan test`):**
   - **Dilarang** menjalankan unit test suite / automated test Laravel secara langsung/serentak setiap kali ada perbaikan bug kecil atau permintaan fitur satuan, guna menghemat token dan waktu eksekusi.
   - Kumpulkan (batch) skenario test terlebih dahulu dan simpan dalam register pengujian.
2. **Kapan Test Suite Dijalankan:**
   - Test suite unit/feature baru dijalankan **HANYA KETIKA**:
     a) Progres implementasi sistem sudah dinyatakan hampir 100% selesai, **DAN**
     b) **User secara eksplisit meminta** pengujian dijalankan.
3. **Verifikasi Mandiri Bebas Regresi (Non-Token-Heavy):**
   - Selama fase pengembangan/perbaikan bug, tetap **wajib memastikan bug benar-benar teratasi** dan tidak memicu efek samping (regresi) pada modul lain dengan metode hemat token:
     - Linting sintaks cepat: `php -l <path-to-file>`
     - Verifikasi rute: `php artisan route:list` (jika route disentuh)
     - Pemeriksaan kompilasi frontend: `npm --prefix appfiks run build` (jika UI/tipe data disentuh)
     - Analisis logika kode mendalam, boundary checks, dan verifikasi relasi database.
