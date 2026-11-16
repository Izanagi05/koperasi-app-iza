# docs/api/operasional-keuangan.md — API Pinjaman, Kasir, Unit Usaha, Keuangan/Jurnal, SHU, Aset, CMS, Sistem

> **Basis audit:** `api/routes/api.php`, `PinjamanController`, `CmsAdminController`, `KeuanganService`, `ImageCompressionService`, migrations. Legenda: ✅ terverifikasi · 🔎 **tidak terverifikasi** (baca controller dulu) · ⚠️ bermasalah · ❌ tidak ada.
> Konvensi (envelope, kode error, paginator, auth) sama dengan `docs/api/keanggotaan-simpanan.md` §1. Semua route di bawah ada di group `api-auth` (kecuali disebut publik). **Role check server hanya pada `PATCH /api/pinjaman/{id}/setujui`.**

## 1. Pola resource CRUD generik

Hampir semua resource memakai pola:

| Method | Path | Fungsi |
|---|---|---|
| GET | `/api/{resource}` | Daftar (paginator di `data`) |
| POST | `/api/{resource}` | Buat |
| GET | `/api/{resource}/{pk}` | Detail |
| PUT, PATCH | `/api/{resource}/{pk}` | Ubah |
| DELETE | `/api/{resource}/{pk}` | Hapus |

Pengecualian: `jenis-pinjaman` item **tanpa PATCH**; resource Pinjaman memiliki aksi khusus (§2). Kolom "Kolom wajib DB" di bawah = constraint NOT NULL tanpa default di migration, **bukan** jaminan aturan validasi controller (🔎). Pencarian/filter query string: 🔎.

---

## 2. Pinjaman

### 2.1 Endpoint khusus (`PinjamanController`)

| Method | Path | Fungsi | Status |
|---|---|---|---|
| GET | `/api/pinjaman` | Daftar | ✅ |
| POST | `/api/pinjaman/storeDariAnggota` | Pengajuan oleh anggota | ✅; ❌ tidak cek `level_akses`/total SP |
| POST | `/api/pinjaman/storeDariPengurus` | Pengajuan oleh pengurus | ✅ |
| GET, PUT, DELETE | `/api/pinjaman/{id_pinjaman}` | Detail / ubah pengajuan / hapus | ✅ |
| PATCH | `/api/pinjaman/{id_pinjaman}/setujui` | Persetujuan 2 tahap | ✅ role check |
| PATCH | `/api/pinjaman/{id_pinjaman}/tolak` | Tolak | ✅ |
| PATCH | `/api/pinjaman/{id_pinjaman}/batal` | Batalkan | ✅ |
| POST | `/api/pinjaman/{id_pinjaman}` | Perpanjangan (disebut abstraksi FE) | ❌ **tidak ada** |

`/api/persetujuan-pinjaman` dan `/api/loan-rules` (dipanggil FE) ❌ tidak ada.

### 2.2 Bentuk data & aturan

- Kolom `pinjaman` ✅: `id_anggota`, `id_jenis_pinjaman`, `nomor_pengajuan` (UQ), `jumlah_pokok_pengajuan`, `tenor_bulan_diajukan`, `tanggal_pengajuan` (NOT NULL); `tujuan`, `skema_pembayaran` (`tetap|bebas`, default `bebas`); output: `status`, `total_kewajiban`, `sisa_pinjaman`, `id_penyetuju_satu/dua`, `waktu_penyetujuan_satu/dua`, `jumlah_pokok_disetujui`, `tenor_bulan_disetujui`, timestamp siklus.
- `setujui`: role `admin/bendahara/ketua`; dua approval berurut (Bendahara dahulu, lalu Ketua/admin). Body payload: 🔎 (kemungkinan nominal/tenor disetujui). Aturan "approver berbeda": 🔎.
- Status: `diajukan → disetujui → aktif → lunas/macet`; `ditolak`, `dibatalkan` ✅ enum. Pemicu `aktif`: 🔎.

```json
PATCH /api/pinjaman/9/setujui        // body 🔎
{ "message": "Persetujuan tahap 1 dicatat", "status": true, "data": { "id_pinjaman": 9, "status": "diajukan", "id_penyetuju_satu": 5 }, "error": null }
```
Role tidak berwenang → `failure(..., 403|422)` 🔎 kode persis.

---

## 3. Tabel resource (CRUD generik)

| Resource | Collection | Param item | Kolom wajib DB ✅ |
|---|---|---|---|
| **Pinjaman (anak)** | | | |
| `jenis-pinjaman` | `/api/jenis-pinjaman` | `{id_jenis_pinjaman}` | `nama`, `minimal_pinjaman`, `maksimal_pinjaman`; opsional `biaya_administrasi`(0), `periode_biaya_bulan`(1), `status`(`aktif`) |
| `pencairan-pinjaman` | `/api/pencairan-pinjaman` | `{id_pencairan}` | `id_pinjaman`, `nominal`, `tanggal_pencairan`, `diproses_oleh`; `metode_pembayaran` (`tunai|transfer|pemindahbukuan`, default `tunai`), `id_transaksi_keuangan` (UQ) |
| `periode-pinjaman` | `/api/periode-pinjaman` | `{id_periode_pinjaman}` | `id_pinjaman`, `nomor_periode`, `tanggal_mulai`, `tanggal_selesai`, `saldo_awal` |
| `angsuran-pinjaman` | `/api/angsuran-pinjaman` | `{id_angsuran}` | `id_periode_pinjaman`, `nomor_angsuran`, `tanggal_jatuh_tempo`; jumlah default 0; `status` (`belum_bayar|lunas|terlambat`) |
| `pembayaran-pinjaman` | `/api/pembayaran-pinjaman` | `{id_pembayaran_pinjaman}` | `id_pinjaman`, `nominal`, `tanggal_pembayaran`, `metode_pembayaran`, `nomor_kwitansi` (UQ), `dicatat_oleh`; `status` default `menunggu_verifikasi` |
| `detail-pembayaran-pinjaman` | `/api/detail-pembayaran-pinjaman` | `{id_detail_pembayaran}` | `id_pembayaran_pinjaman`, `jenis_komponen`, `nominal` |
| **Keuangan** | | | |
| `akun-kas-bank` | `/api/akun-kas-bank` | `{id_akun_kas_bank}` | `kode` (UQ), `nama`, `jenis`; `saldo_awal`(0), `aktif`(true) |
| `kategori-transaksi-keuangan` | `/api/kategori-transaksi-keuangan` | `{id_kategori_transaksi}` | `kode` (UQ), `nama`, `arah_transaksi`, `kelompok_laporan` |
| `transaksi-keuangan` | `/api/transaksi-keuangan` | `{id_transaksi_keuangan}` | `nomor_transaksi` (UQ), `id_kategori_transaksi`, `nominal`, `tanggal_transaksi`, `dicatat_oleh`; `status` default `draft` |
| **Unit usaha** | | | |
| `kategori-barang` | `/api/kategori-barang` | `{id_kategori_barang}` | `nama` (UQ) |
| `barang` | `/api/barang` | `{id_barang}` | `kode_barang` (UQ), `nama_barang`, `id_kategori_barang`, `satuan`; `stok_saat_ini`(0), `aktif`(true) |
| `pembelian-barang` | `/api/pembelian-barang` | `{id_pembelian_barang}` | `nomor_pembelian` (UQ), `tanggal_pembelian`, `dicatat_oleh`; `status` default `draft` |
| `detail-pembelian-barang` | `/api/detail-pembelian-barang` | `{id_detail_pembelian}` | `id_pembelian_barang`, `id_barang`, `kuantitas`, `harga_satuan`, `subtotal` |
| `penjualan-barang` | `/api/penjualan-barang` | `{id_penjualan_barang}` | `nomor_penjualan` (UQ), `tanggal_penjualan`, `dicatat_oleh`; `id_anggota` nullable; `status` default `selesai` |
| `detail-penjualan-barang` | `/api/detail-penjualan-barang` | `{id_detail_penjualan}` | `id_penjualan_barang`, `id_barang`, `kuantitas`, `harga_jual_satuan`, `biaya_perolehan_satuan`, `subtotal_penjualan`, `subtotal_hpp` |
| **Aset** | | | |
| `inventaris-aset` | `/api/inventaris-aset` | `{id_aset}` | `kode_aset` (UQ), `nama_aset`, `tanggal_perolehan`, `harga_satuan`, `nilai_perolehan`, `umur_manfaat_tahun` |
| `penyusutan-aset` | `/api/penyusutan-aset` | `{id_penyusutan_aset}` | `id_aset`, `tahun_buku`, `beban_penyusutan`, `akumulasi_akhir`, `nilai_buku_akhir` (UQ `id_aset`+`tahun_buku`) |
| **SHU** | | | |
| `skema-shu` | `/api/skema-shu` | `{id_skema_shu}` | `nama_skema`, `tahun_buku`, `dibuat_oleh`; `status` default `draft` |
| `komponen-skema-shu` | `/api/komponen-skema-shu` | `{id_komponen}` | `id_skema_shu`, `kode_komponen`, `nama_komponen`, `persentase`, `dasar_perhitungan`, `jenis_penerima` |
| `periode-shu` | `/api/periode-shu` | `{id_periode_shu}` | `tahun_buku` (UQ), `tanggal_mulai`, `tanggal_selesai`, `id_skema_shu`, `dihitung_oleh`; `status` default `persiapan` |
| `hasil-alokasi-shu` | `/api/hasil-alokasi-shu` | `{id_hasil_alokasi}` | `id_periode_shu`, `id_komponen`, `persentase_snapshot`, `dasar_alokasi`, `nominal_alokasi` |
| `hasil-shu-penerima` | `/api/hasil-shu-penerima` | `{id_hasil_shu}` | `id_periode_shu`, `jenis_penerima`, `nama_penerima_snapshot`; `status_pembayaran` default `belum` |
| `detail-hasil-shu` | `/api/detail-hasil-shu` | `{id_detail_hasil}` | `id_hasil_shu`, `id_komponen`, `nilai_basis_penerima`, `total_basis_komponen`, `nominal_shu` |
| `pembayaran-shu` | `/api/pembayaran-shu` | `{id_pembayaran_shu}` | `id_hasil_shu`, `nominal_pembayaran`, `tanggal_pembayaran`, `metode_pembayaran`, `dicatat_oleh`; `status` default `menunggu` |
| **Sistem** | | | |
| `peran` | `/api/peran` | `{id_peran}` | `nama` (UQ) |
| `hak-akses` | `/api/hak-akses` | `{id_hak_akses}` | `kode` (UQ), `nama`, `modul`, `aksi` |
| `peran-hak-akses` | `/api/peran-hak-akses` | `{id_peran}/{id_hak_akses}` (composite) | `id_peran`, `id_hak_akses` |
| `log-audit` | `/api/log-audit` | `{id_log_audit}` | `id_pengguna`, `id_peran`, `aksi`, `modul`, `nama_tabel` |
| `pengaturan-sistem` | `/api/pengaturan-sistem` | `{id_pengaturan}` | `kunci_pengaturan` (UQ); `tipe_nilai` default `teks` |

> Kolom `dicatat_oleh`, `diproses_oleh`, `dibuat_oleh`, `dihitung_oleh` (NOT NULL → `users.id`) kemungkinan diisi server dari user login: 🔎. Resource `log-audit` menerima POST/PUT/DELETE di route; praktik yang aman: append-only 💡.

---

## 4. Keuangan (endpoint tambahan)

| Method | Path | Fungsi | Status |
|---|---|---|---|
| GET | `/api/transaksi-keuangan/overview` | Ringkasan KPI | 🔎 bentuk data |
| GET | `/api/transaksi-keuangan/ringkasan` | Ringkasan | 🔎 |
| GET | `/api/keuangan/overview` | Overview keuangan | 🔎 |

**`KeuanganService` (pintu pencatatan kas):** `recordSimpanan()` ✅ (kategori `SIMPANAN_POKOK|SIMPANAN_WAJIB|SIMPANAN_SUKARELA|PENARIKAN_SIMPANAN`; akun default dari metode pembayaran; `transaksi_keuangan.status='dibukukan'`; idempoten via `id_transaksi_keuangan`). Method untuk pinjaman/toko/aset/SHU: 🔎 nama method.

Aturan isi `transaksi_keuangan`: masuk → `id_akun_kas_tujuan`; keluar → `id_akun_kas_asal`; mutasi → keduanya; `referensi_modul` + `referensi_id` tanpa FK.

---

## 5. Accounting Core & laporan

| Method | Path | Aksi | Status |
|---|---|---|---|
| GET, POST | `/api/accounting/periods` | list / `storePeriod` | ✅ |
| PATCH | `/api/accounting/periods/{id}` | `updatePeriod` | ✅ |
| POST | `/api/accounting/periods/{id}/close` | `closePeriod` | ✅ |
| POST | `/api/accounting/periods/{id}/reopen` | `reopenPeriod` | ✅ |
| PUT | `/api/accounting/periods/{id}/opening-balances` | `saveOpeningBalances` | ✅ body 🔎 |
| GET, POST | `/api/accounting/accounts` | list / `storeAccount` | ✅ |
| PUT | `/api/accounting/accounts/{id}` | `updateAccount` | ✅ |
| GET | `/api/accounting/accounts/{accountId}/ledger` | `accountLedger` | ✅ |
| GET, POST | `/api/accounting/journals` | list / `storeJournal` | ✅ |
| GET, PATCH | `/api/accounting/journals/{id}` | `showJournal`, `updateJournal` | ✅ |
| POST | `/api/accounting/journals/{id}/post` | `postJournal` | ✅ |
| POST | `/api/accounting/journals/{id}/cancel` | `cancelJournal` (alasan di `cancellation_reason`; reversal via `reversal_of_id`) | ✅ |
| GET | `/api/reports/trial-balance` | `trialBalance` | ✅ query 🔎 |
| GET | `/api/reports/phu` | `profitAndLoss` | ✅ query 🔎 |
| GET | `/api/reports/neraca` | `balanceSheet` | ✅ query 🔎 |

- Tabel: `accounting_periods`, `accounting_accounts`, `general_journals`, `general_journal_lines` (kolom di `docs/database.md` §3.11). Nama kolom **Bahasa Inggris** (`debit`, `credit`, `accounting_account_id`, …).
- Status jurnal default `DRAFT`; `post`/`cancel` mengubah status. Kolom wajib jurnal: `number` (UQ), `accounting_period_id`, `date`, `description`, `created_by`; baris: `general_journal_id`, `accounting_account_id`, `debit`, `credit`.
- Validasi debit = kredit, periode `OPEN`, dan auto-posting dari `KeuanganService`: 🔎 (acceptance AC-08).
- `totalDebit/totalCredit` pada FE dihitung, bukan kolom DB.
- ❌ Tidak ada: `GET /api/reports/kas-harian`, laporan simpanan/pinjaman/SHU/persediaan, ekspor PDF/Excel.

---

## 6. Kasir ❌

Tidak ada route/controller Kasir. **Jangan** memanggil/membuat `/api/kasir/*` tanpa permintaan eksplisit. Padanan interim:

| Kebutuhan kasir | Gunakan |
|---|---|
| Setor simpanan | `POST /api/transaksi-simpanan` |
| Bayar angsuran | `POST /api/pembayaran-pinjaman` + `POST /api/detail-pembayaran-pinjaman` |
| Penjualan | `POST /api/penjualan-barang` + `POST /api/detail-penjualan-barang` |
| Kas umum | `POST /api/transaksi-keuangan` |

Spesifikasi target kasir terpadu: `docs/alur-bisnis.md` §4.2.

---

## 7. Unit usaha & Aset (aksi khusus)

| Method | Path | Fungsi | Status |
|---|---|---|---|
| POST | `/api/penyusutan-aset/hitung-tahunan` | Hitung penyusutan tahunan (garis lurus) | ✅ body 🔎 (kemungkinan `tahun_buku`) |
| GET | `/api/penjualan-barang/rekap-bulanan` | Rekap | ❌ tidak ada |

Aturan data: HPP disimpan sebagai snapshot `biaya_perolehan_satuan` & `subtotal_hpp`; penjualan ke anggota mengisi `id_anggota`; `penyusutan_aset` unik per `id_aset`+`tahun_buku`. Pembaruan `barang.stok_saat_ini` saat pembelian/penjualan: 🔎 (server atau FE).

## 8. SHU (catatan)

Hanya CRUD resource (§3). ❌ Tidak ada endpoint `hitung`, `setujui`, `bayar`. Kalkulasi di FE `services/ops/shuOps.ts` (belum diaudit). Alur dan rumus: `docs/alur-bisnis.md` §5. Pembayaran → `pembayaran_shu.id_transaksi_keuangan` (UQ).

---

## 9. CMS

### 9.1 Endpoint

| Method | Path | Auth | Fungsi |
|---|---|:-:|---|
| GET | `/api/cms/content` | **publik** | Konten halaman publik |
| GET | `/api/cms/admin/content` | ✅ | Konten untuk admin |
| POST | `/api/cms/admin/bulk-update` | ✅ | Simpan banyak section → `{ success, message, saved_sections }` |
| POST | `/api/cms/admin/upload-image` | ✅ | Upload gambar |
| PUT | `/api/cms/admin/branding`, `/hero`, `/about`, `/contact` | ✅ | Update per section |
| POST; PUT, DELETE | `/api/cms/admin/missions`; `/{id}` | ✅ | Elemen dalam section |
| POST; PUT, DELETE | `/api/cms/admin/services`; `/{id}` | ✅ | |
| POST; PUT, DELETE | `/api/cms/admin/gallery`; `/{id}` | ✅ | |
| POST; PUT, DELETE | `/api/cms/admin/faqs`; `/{id}` | ✅ | |
| PUT | `/api/cms/admin/faqs/sync` | ✅ | Sinkron seluruh FAQ |
| POST; PUT, DELETE | `/api/cms/admin/officers`; `/{id}` | ✅ | |

Penyimpanan: satu baris per `section_key` di `c_m_s_contents.content_payload` (JSON). Envelope CMS **khusus** (bukan envelope `Controller`). Struktur payload per section & daftar `section_key`: 🔎 baca `CmsAdminController`. Endpoint `/cms/pages`, `/cms/media`, `/cms/settings` ❌ tidak ada.

### 9.2 `POST /api/cms/admin/upload-image` ✅ (multipart)

| Field | Validasi/default |
|---|---|
| `image` | required, file image, mimes `jpeg,png,jpg,webp,gif`, max 15360 KB (SVG ditolak) |
| `folder` | nullable, enum `cms|branding|hero|about|gallery|officers`, default `cms` |
| `max_width` | nullable, integer 100–3840, default 1920 |
| `quality` | nullable, integer 30–100, default 80 |

Proses: `ImageCompressionService::compressAndSave($file,$folder,$maxWidth,1080,$quality)`; resize proporsional (lebar ≤ `max_width`, tinggi ≤ 1080); WebP bila `imagewebp` ada, fallback JPEG; bila GD gagal → simpan biner asli; nama acak 24 karakter di `storage/app/public/{folder}`. URL dinormalisasi `absoluteImageUrl()`.

```json
{ "success": true, "message": "Gambar diunggah", "url": "https://host/storage/hero/xxxxxxxxxxxxxxxxxxxxxxxx.webp",
  "data": { "url": "https://host/storage/hero/xxxxxxxxxxxxxxxxxxxxxxxx.webp" } }
```
`php artisan storage:link` wajib. Error validasi 422 (bentuk 🔎).

---

## 10. Checklist sebelum menulis endpoint baru

1. Cek `docs/database.md` untuk nama tabel/kolom/enum; cek tabel §3 di sini untuk kolom wajib.
2. Route di group `api-auth`; tambahkan role check server untuk aksi sensitif.
3. Response lewat helper `Controller` (kecuali CMS/401).
4. Operasi uang → `DB::transaction` + `KeuanganService`; tanpa `catch` kosong.
5. Perbarui dokumen ini bila route/payload berubah, dan ubah tanda 🔎 menjadi ✅ setelah diverifikasi.
