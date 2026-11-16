# docs/api/keanggotaan-simpanan.md — API Auth, Anggota, Simpanan

> **Basis audit:** `api/routes/api.php` (266 `Route::`), `AuthController`, `AnggotaController`, `TransaksiSimpananController`, `Controller` (helper response), migrations. Legenda: ✅ terverifikasi di audit · 🔎 **tidak terverifikasi** (bentuk request/response tidak ada di fakta; baca controller sebelum menulis kode) · ⚠️ bermasalah · ❌ tidak ada.
> Nilai pada contoh JSON bersifat **ilustratif**; yang mengikat hanya nama field/kolom yang berlabel ✅.

## 1. Konvensi

| Item | Nilai |
|---|---|
| Base URL | `/api` (**tanpa** `/v1`). FE: `VITE_API_BASE_URL` atau `/api` |
| Auth | `Authorization: Bearer <JWT>` (guard `api`, `tymon/jwt-auth`). TTL 60 mnt; refresh TTL 20160 mnt |
| Route publik | `POST /api/auth/login`, `POST /api/auth/register-anggota`, `POST /api/anggota/store` ⚠️, `GET /api/transaksi-simpanan` ⚠️ (+ `GET /api/cms/content`) |
| Role check | Tidak ada di `api-auth` (hanya autentikasi); lihat `GEMINI.md` §9 |
| Content-Type | JSON; **multipart** untuk upload (`register-anggota`) |
| Primary key di URL | `{id_anggota}`, `{id_simpanan}`, `{id_jenis_simpanan}`, `{id_transaksi_simpanan}` |

### 1.1 Envelope

```json
{ "message": "string", "status": true,  "data": {}, "error": null }
{ "message": "string", "status": false, "data": null, "error": "detail" }
```

| Kode | Pemakaian |
|---|---|
| 200 / 201 | sukses / create tertentu |
| 400 | `failure()` default |
| 401 | middleware: `{ "success": false, "message": "Unauthenticated..." }` (**envelope berbeda**) |
| 404 | tidak ditemukan |
| 422 | validasi / aturan bisnis (mis. hapus transaksi simpanan ditolak) |
| 500 | `exceptionResponse()`; pesan asli hanya bila `app.debug` |

Paginator Laravel berada **di dalam** `data`: `data.current_page`, `data.data[]`, `data.last_page`, `data.total`, dst. Bentuk `error` pada 422 (string vs objek errors): 🔎.

---

## 2. Auth (`AuthController`)

| Method | Path | Auth | Fungsi |
|---|---|:-:|---|
| POST | `/api/auth/login` | publik | Login → token |
| POST | `/api/auth/register-anggota` | publik | Daftar calon anggota online |
| GET | `/api/auth/me` | ✅ | Profil sendiri |
| POST | `/api/auth/logout` | ✅ | Logout |
| PUT | `/api/auth/change-password` | ✅ | Ganti sandi |
| PUT | `/api/auth/profile` | ✅ | Ubah profil |
| POST | `/api/auth/refresh` | ✅ | Refresh token |

### 2.1 `POST /api/auth/login`

| Field | Status |
|---|---|
| `email`, `password` | 🔎 nama field diasumsikan dari `users.email` UQ; verifikasi di `AuthController::login` |

Response sukses mencakup `token`, `token_type: "Bearer"`, `expires_in`, dan info user di dalam `data` ✅ (nama key info user 🔎):

```json
{ "message": "Login berhasil", "status": true,
  "data": { "token": "<jwt>", "token_type": "Bearer", "expires_in": 3600, "user": { "id": 1, "name": "…", "email": "…", "id_peran": 3 } },
  "error": null }
```
Nama key token persis (`token` vs `access_token`) 🔎. FE menyimpan token di `localStorage` key `koperasi_access_token`.

### 2.2 `POST /api/auth/register-anggota` ✅ (multipart/form-data)

| Field | Validasi backend ✅ |
|---|---|
| `nama_lengkap` | required, string, max 255 |
| `email` | required, email, max 255, unique `users.email` |
| `password` | required, string, min 8, confirmed (+ `password_confirmation`) |
| `nik` | required, string, max 16, unique `anggota.nik` |
| `nomor_telepon` | required, string, max 30 |
| `alamat` | required, string, max 1000 |
| `foto_ktp` | required, image, mimes `jpg,jpeg,png`, max 5120 KB |

Efek (satu `DB::transaction`): `users` (`id_peran=2`), `anggota` (`status_keanggotaan='menunggu_verifikasi'`, `nomor_register`=`nomor_anggota`=`REG-YYYYMM-000001`), `simpanan` POKOK (`nomor_rekening_simpanan='SP-'+nomor registrasi`, `target_simpanan=1000000`). KTP → disk `local`, `ktp/` (dihapus bila transaksi gagal). **Tidak ada transaksi SP.** Response mengembalikan token + info user (sama seperti login) ✅; key persis 🔎.

```bash
curl -X POST /api/auth/register-anggota \
  -F nama_lengkap="Budi" -F email="budi@mail.com" -F password="rahasia123" -F password_confirmation="rahasia123" \
  -F nik="3209000000000001" -F nomor_telepon="0812…" -F alamat="Cirebon" -F foto_ktp=@ktp.jpg
```

Error umum: 422 (validasi/duplikat `email`, `nik`), 500.

### 2.3 Lainnya

| Endpoint | Payload / response |
|---|---|
| `GET /api/auth/me` | 🔎 data user + peran; FE `fetchMe` |
| `PUT /api/auth/change-password` | 🔎 field (umumnya sandi lama/baru/konfirmasi) |
| `PUT /api/auth/profile` | 🔎 |
| `POST /api/auth/refresh` | Token baru (`token_type`, `expires_in`) 🔎 |
| `POST /api/auth/logout` | Invalidasi token |

---

## 3. Anggota (`AnggotaController`)

| Method | Path | Auth | Fungsi | Status |
|---|---|:-:|---|---|
| GET | `/api/anggota` | ✅ | Daftar (paginator; `grand_total_simpanan`) | ✅ |
| POST | `/api/anggota` | ✅ | Tambah (authenticated) | 🔎 |
| POST | `/api/anggota/store` | **publik** | Buat user+anggota; `foto_ktp` = string nullable | ⚠️ |
| POST | `/api/anggota/tambah-manual` | ✅ | Walk-in | ⚠️ |
| POST | `/api/anggota/tambahAnggotaLama` | ✅ | Anggota historis | 🔎 |
| GET | `/api/anggota/{id_anggota}` | ✅ | Detail | ✅ |
| PUT, PATCH | `/api/anggota/update` | ✅ | Ubah (id di body 🔎) | 🔎 |
| PATCH | `/api/anggota/verifikasiAnggota` | ✅ | Verifikasi Sekretaris | 🟡 |
| POST | `/api/anggota/{id_anggota}/activation` | ✅ | Terima & aktifkan | ⚠️ |
| POST | `/api/anggota/{id_anggota}/terima-dan-aktifkan` | ✅ | Alias `activation` | ⚠️ |
| DELETE | `/api/anggota/{id_anggota}` | ✅ | Hapus | 🔎 |

### 3.1 Bentuk objek anggota

Kolom DB ✅ (`docs/database.md` §3.3) + accessor otomatis (`$appends`):

```json
{ "id_anggota": 12, "id_pengguna": 34, "nomor_anggota": "REG-202611-000001", "nomor_register": "REG-202611-000001",
  "nama_lengkap": "Budi", "nik": "3209…", "foto_ktp": "ktp/abc.jpg", "status_keanggotaan": "menunggu_sp",
  "diaktifkan_pada": null, "dinonaktifkan_pada": null,
  "total_simpanan_pokok": 0, "level_akses": 0,
  "grand_total_simpanan": 0 }
```
`grand_total_simpanan` hanya pada respons `index` (= `total_setor − total_tarik` dari `withSum`). Format angka (string desimal vs number) 🔎.

### 3.2 `PATCH /api/anggota/verifikasiAnggota` ✅

```json
{ "id_anggota": 12 }
```
| Validasi | `id_anggota` required, integer, exists `anggota` |
|---|---|
| Efek | `anggota.status_keanggotaan='menunggu_sp'`; ⚠️ aktual juga `users.id_peran=3` (target: ditunda ke aktivasi) |
| Tidak dilakukan | cek role, validasi isi KTP, simpan reviewer/tanggal, riwayat status |
| Error | 422 (id tidak valid), 404 🔎 |

### 3.3 `POST /api/anggota/{id_anggota}/activation` ✅

| Field | Aturan |
|---|---|
| `nominal` | default `100000`; validasi `min:100000`; **tanpa max** ⚠️ |
| Field lain (metode, tanggal, akun kas) | 🔎 |

Efek: buat/temukan akun POKOK; buat transaksi `diterima`; `target_simpanan=1000000`; anggota langsung `aktif` + `diaktifkan_pada`. Tidak mensyaratkan `menunggu_sp`. Exception pencatatan keuangan ditelan.

### 3.4 `POST /api/anggota/tambah-manual` ✅/⚠️

`setoran_awal_tunai` (boolean, default `true`) → `true`: SP awal 100.000 (bila jenis `POKOK` ada) + status `aktif`. `false`: controller memakai `pending` ⚠️ (bukan enum → gagal insert). Field lainnya 🔎.

---

## 4. Simpanan

### 4.1 Master & rekening (resource CRUD)

| Resource | Collection | Item (`GET, PUT, PATCH, DELETE`) | Kolom wajib DB ✅ |
|---|---|---|---|
| `jenis-simpanan` | `GET, POST /api/jenis-simpanan` | `/api/jenis-simpanan/{id_jenis_simpanan}` | `kode` (UQ), `nama`; opsional `deskripsi`, `nominal_standar`, `wajib_dibayar` (false), `status_aktif` (true) |
| `simpanan` | `GET, POST /api/simpanan` | `/api/simpanan/{id_simpanan}` | `id_anggota`, `id_jenis_simpanan`, `nomor_rekening_simpanan` (UQ); opsional `target_simpanan`, `tanggal_dibuka`, `status` (`aktif`) |

Aturan validasi controller untuk dua resource ini: 🔎.

### 4.2 `transaksi-simpanan` (`TransaksiSimpananController`)

| Method | Path | Auth | Fungsi |
|---|---|:-:|---|
| GET | `/api/transaksi-simpanan` | **publik** ⚠️ | Daftar |
| POST | `/api/transaksi-simpanan` | ✅ | Buat transaksi |
| POST | `/api/transaksi-simpanan-pending` | ✅ | ⚠️ route → `storeAnggotaPending` (**method tidak ada**); FE memanggil bila `isPending=true` |
| GET, PUT, PATCH | `/api/transaksi-simpanan/{id_transaksi_simpanan}` | ✅ | Detail / ubah (validasi) |
| DELETE | `/api/transaksi-simpanan/{id_transaksi_simpanan}` | ✅ | **Selalu 422** (hard-delete ditolak; endpoint cancel ❌) |

#### `POST /api/transaksi-simpanan`

| Field | Validasi aktual ✅ | Catatan |
|---|---|---|
| `nominal` | `required\|numeric` | ⚠️ tanpa positif/minimum/ceiling |
| `id_simpanan`, `id_anggota`, `tanggal_pembayaran`, `metode_pembayaran`, `periode`, `status`, `catatan` | 🔎 aturan di controller | kolom DB: `id_simpanan`, `id_anggota`, `tanggal_pembayaran`, `metode_pembayaran` NOT NULL |
| `bukti_pembayaran` | ❌ tidak divalidasi/disimpan | FE mengirim `File`; diabaikan |
| `jenis_transaksi` | ❌ tidak masuk `$validated` | DB default `setor` |

Efek: `transaksi_simpanan` (`status` default `menunggu`). Bila dibuat/diubah ke `diterima` → `KeuanganService::recordSimpanan()` (dalam `try/catch` kosong ⚠️).

#### `PUT/PATCH /api/transaksi-simpanan/{id}`

`nominal` = `sometimes|numeric` ✅. Jika jenis POKOK menjadi `diterima` dan total SP ≥ 100.000 → anggota `aktif` + `diaktifkan_pada`. Role check ❌.

#### Target (belum ada) — validasi anti-overpay SP

```
batas_maksimal_input = 1.000.000 − (SP terverifikasi + SP menunggu)
```
Gagal → HTTP 422 `failure("Nominal melebihi sisa target SP", "sisa: <batas>", 422)` (💡 usulan pesan). Detail: `docs/alur-bisnis.md` §2.3.

Contoh request & response sukses (bentuk data 🔎):

```json
POST /api/transaksi-simpanan
{ "id_simpanan": 5, "id_anggota": 12, "nominal": 300000, "tanggal_pembayaran": "2026-11-14", "metode_pembayaran": "TRANSFER" }
```
```json
{ "message": "Transaksi simpanan dicatat", "status": true,
  "data": { "id_transaksi_simpanan": 77, "nominal": "300000.00", "jenis_transaksi": "setor", "status": "menunggu", "id_transaksi_keuangan": null },
  "error": null }
```

---

## 5. Endpoint yang dipanggil FE tetapi **tidak ada** di backend ❌

| FE memanggil | Kondisi |
|---|---|
| `GET/POST /api/anggota/{id}/documents` | tidak ada route |
| `POST /api/anggota/{id}/documents/{documentId}/verification` | tidak ada |
| `GET /api/anggota/{id}/verifications` | tidak ada |
| `GET /api/anggota/{id}/status-history` | tidak ada |
| `/api/savings/rules` (+ item) | tidak ada; gunakan `jenis-simpanan` |
| `POST /api/transaksi-simpanan-pending` | route ada, method tidak ada ⚠️ |

Jangan membuat panggilan baru ke endpoint ini; jika fiturnya diminta, ajukan sebagai pengembangan backend (migration + controller + route).

## 6. Cek cepat sebelum menulis kode di modul ini

1. Status anggota hanya `menunggu_verifikasi|menunggu_revisi|menunggu_sp|aktif|keluar`.
2. Transaksi: tulis `diterima`, bukan `confirmed`/`terverifikasi`.
3. Nominal uang: string desimal, hitung dengan `bcmath`.
4. Aksi sensitif → role check server (belum ada; tambahkan).
5. Response lewat `success()/failure()/exceptionResponse()`.
