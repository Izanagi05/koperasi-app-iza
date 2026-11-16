# SIMK Backend — Laravel 10 REST API

> **Basis audit:** `api/composer.*`, `api/config/*`, `api/database/migrations/**`, `api/routes/api.php`. Bagian bertanda 💡 adalah opsional/belum tercatat di snapshot. Aturan untuk agen AI: lihat `GEMINI.md`.

Backend API Sistem Informasi Manajemen Koperasi (simpan pinjam + unit usaha). Frontend terpisah (`appfiks/`, React TypeScript).

## 1. Prasyarat

| Kebutuhan | Versi / catatan |
|---|---|
| PHP | `^8.1` + ekstensi `pdo_pgsql`, `mbstring`, `openssl`, `gd` (kompresi gambar CMS; WebP butuh `imagewebp`) |
| Composer | 2.x |
| **PostgreSQL** | Wajib. Bukan MySQL (lihat §6) |
| Node | Tidak dibutuhkan backend |
| Redis | 💡 Opsional. **Tidak diwajibkan** snapshot ini |

## 2. Instalasi

```bash
cd api                      # = root-laravel
composer install
cp .env.example .env
php artisan key:generate
php artisan jwt:secret      # mengisi JWT_SECRET
# buat database PostgreSQL kosong, isi .env (§3)
php artisan migrate         # subfolder migrations dimuat otomatis (AppServiceProvider)
php artisan db:seed         # seeder peran/RBAC/jenis simpanan/akun kas (verifikasi nama seeder di database/seeders)
php artisan storage:link    # WAJIB: gambar CMS disimpan di disk public
php artisan serve           # http://127.0.0.1:8000  → API di /api
```

## 3. Environment (PostgreSQL)

```dotenv
APP_URL=http://127.0.0.1:8000

DB_CONNECTION=pgsql        # ⚠️ .env.example repo masih 'mysql' — ubah
DB_HOST=127.0.0.1
DB_PORT=5432               # ⚠️ .env.example repo masih 3306
DB_DATABASE=koperasi
DB_USERNAME=postgres
DB_PASSWORD=secret

JWT_SECRET=                # dari `php artisan jwt:secret`
```

| Variabel | Catatan |
|---|---|
| JWT | TTL default 60 menit, refresh TTL 20160 menit (`config/jwt.php`) |
| Filesystem | `local` → `storage/app/ktp/` (KTP, privat). `public` → `storage/app/public/{cms,branding,hero,about,gallery,officers}` |
| Frontend | Base URL frontend `VITE_API_BASE_URL` atau `/api` |

💡 Redis (opsional, hanya jika Anda memilihnya): `CACHE_DRIVER=redis`, `QUEUE_CONNECTION=redis`, `REDIS_HOST=127.0.0.1`, `REDIS_PORT=6379`. Snapshot tidak mengaudit penggunaan cache/queue.

## 4. Scheduler & queue

- Snapshot **tidak mencatat** command terjadwal maupun job. Fitur v1.0 "perpanjangan pinjaman otomatis" ❌ belum ada.
- Jika kelak ada command di `routes/console.php` / `app/Console/Kernel.php`, jalankan cron:
  ```cron
  * * * * * cd /path/ke/api && php artisan schedule:run >> /dev/null 2>&1
  ```
- Queue worker hanya perlu jika `QUEUE_CONNECTION` bukan `sync`: `php artisan queue:work`.

## 5. Struktur singkat

```
app/Http/Controllers/   per domain (Keanggotaan, Simpanan, Pinjaman, Keuangan, Akuntansi, Shu, UnitUsaha, Aset, Cms, Sistem) + AuthController
app/Models/             per domain; Keanggotaan/Anggota memuat accessor level
app/Services/           KeuanganService, ImageCompressionService
database/migrations/    root + subfolder aset|keanggotaan|keuangan|pinjaman|shu|simpanan|sistem|unitusaha
routes/api.php          266 deklarasi Route::; middleware 'api-auth'
```
Detail: `docs/arsitektur.md`. Skema: `docs/database.md`.

## 6. Catatan PostgreSQL (penting)

- Migration `2026_11_06_141859_sync_all_sequence` menyelaraskan sequence (`setval`) dan ber-guard `pgsql`.
- ⚠️ `2026_11_06_140153_sync_anggota_id_sequence` memakai `pg_get_serial_sequence()` **tanpa guard** → hanya aman di PostgreSQL. Perbaiki dengan guard `DB::getDriverName() === 'pgsql'`.
- Gejala sequence tidak sinkron: `SQLSTATE[23505] duplicate key value violates unique constraint "..._pkey"` setelah import/seed ber-ID eksplisit. Perbaikan satu tabel:
  ```sql
  SELECT setval(pg_get_serial_sequence('anggota','id_anggota'),
                COALESCE((SELECT MAX(id_anggota) FROM anggota),1));
  ```
- Kolom `enum` Laravel di PostgreSQL = varchar + CHECK constraint; menambah nilai enum butuh migration yang mengganti constraint.

## 7. Verifikasi cepat

```bash
php artisan route:list --path=api | head     # route terdaftar
curl -X POST http://127.0.0.1:8000/api/auth/login -H "Content-Type: application/json" \
     -d '{"email":"...","password":"..."}'  # nama field login: lihat docs/api/keanggotaan-simpanan.md
```
Gunakan token: `Authorization: Bearer <token>`.

## 8. Dokumen

| File | Isi |
|---|---|
| `GEMINI.md` | Guardrail agen AI |
| `docs/arsitektur.md` | Arsitektur & konvensi |
| `docs/database.md` | Skema, enum, relasi, accessor |
| `docs/alur-bisnis.md` | SOP estafet, leveling, pinjaman, SHU |
| `docs/api/*.md` | Kontrak endpoint |
