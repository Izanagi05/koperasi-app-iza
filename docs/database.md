# docs/database.md — Skema PostgreSQL, Enum, Relasi, Accessor

> **Basis audit:** `api/database/migrations/**`, `api/app/Models/**` pada snapshot kode. Ini inventaris implementasi, bukan klaim sudah diuji berjalan. **DB = PostgreSQL.** Jangan menambah kolom/nama yang tidak ada di sini.

## 1. Konvensi pembacaan

- `id()` = BIGINT unsigned auto-increment; `foreignId()` = BIGINT unsigned; `timestamps()` = `created_at`, `updated_at` nullable.
- `PK` primary key · `FK → tabel.kolom` · `UQ` unique · `IDX` index.
- Kolom tanpa label nullable/default = NOT NULL tanpa default.
- Enum di Laravel+PostgreSQL = varchar + CHECK constraint. Mengubah nilai enum = migration baru.
- **43 tabel aplikasi** (+ tabel internal `migrations`).

## 2. Referensi cepat Model

| Tabel | PK | Timestamps | Catatan Model |
|---|---|:-:|---|
| `users` | `id` | ✅ | `App\Models\User` |
| `peran` | `id_peran` | ✅ | |
| `hak_akses` | `id_hak_akses` | ✅ | |
| `peran_hak_akses` | composite (`id_peran`,`id_hak_akses`) | ❌ `$timestamps=false` | pivot |
| `log_audit` | `id_log_audit` | ✅ | |
| `pengaturan_sistem` | `id_pengaturan` | ✅ | |
| `anggota` | `id_anggota` | ✅ | `App\Models\Keanggotaan\Anggota` (accessor) |
| `akun_kas_bank` | `id_akun_kas_bank` | ❌ | |
| `kategori_transaksi_keuangan` | `id_kategori_transaksi` | ❌ | |
| `transaksi_keuangan` | `id_transaksi_keuangan` | ✅ | |
| `jenis_simpanan` | `id_jenis_simpanan` | ✅ | |
| `simpanan` | `id_simpanan` | ✅ | |
| `transaksi_simpanan` | `id_transaksi_simpanan` | ✅ | |
| `jenis_pinjaman` | `id_jenis_pinjaman` | ❌ | |
| `pinjaman` | `id_pinjaman` | ✅ | |
| `pencairan_pinjaman` | `id_pencairan` | ✅ | |
| `periode_pinjaman` | `id_periode_pinjaman` | ✅ | |
| `angsuran_pinjaman` | `id_angsuran` | ✅ | |
| `pembayaran_pinjaman` | `id_pembayaran_pinjaman` | ✅ | |
| `detail_pembayaran_pinjaman` | `id_detail_pembayaran` | ❌ | |
| `kategori_barang` | `id_kategori_barang` | ❌ | |
| `barang` | `id_barang` | ✅ | |
| `pembelian_barang` | `id_pembelian_barang` | ✅ | |
| `detail_pembelian_barang` | `id_detail_pembelian` | ❌ | |
| `penjualan_barang` | `id_penjualan_barang` | ✅ | |
| `detail_penjualan_barang` | `id_detail_penjualan` | ❌ | |
| `inventaris_aset` | `id_aset` | ✅ | |
| `penyusutan_aset` | `id_penyusutan_aset` | ✅ | |
| `skema_shu` | `id_skema_shu` | ✅ | |
| `komponen_skema_shu` | `id_komponen` | ❌ | |
| `periode_shu` | `id_periode_shu` | ✅ | |
| `hasil_alokasi_shu` | `id_hasil_alokasi` | ❌ | |
| `hasil_shu_penerima` | `id_hasil_shu` | ✅ | |
| `detail_hasil_shu` | `id_detail_hasil` | ❌ | |
| `pembayaran_shu` | `id_pembayaran_shu` | ✅ | |
| `c_m_s_contents` | `id` | ✅ | 🔎 kelas `CMSContent` → set `$table='c_m_s_contents'` |
| `periode_akuntansi` | `id` | ✅ | (sebelumnya `accounting_periods`) |
| `akun_akuntansi` | `id` | ✅ | (sebelumnya `accounting_accounts`) |
| `jurnal_umum` | `id` | ✅ | (sebelumnya `general_journals`) |
| `detail_jurnal_umum` | `id` | ✅ | (sebelumnya `general_journal_lines`) |
| `password_reset_tokens` | `email` | hanya `created_at` | bawaan Laravel |
| `failed_jobs` | `id` | `failed_at` | bawaan Laravel |
| `personal_access_tokens` | `id` | ✅ | Sanctum, tidak dipakai guard utama |

## 3. Tabel dan kolom

### 3.1 Laravel/auth

| Tabel | Kolom dan constraint aktual |
|---|---|
| `password_reset_tokens` | `email` varchar PK; `token` varchar; `created_at` timestamp nullable. |
| `failed_jobs` | `id` BIGINT PK; `uuid` varchar UQ; `connection` text; `queue` text; `payload` longText; `exception` longText; `failed_at` timestamp default current. |
| `personal_access_tokens` | `id` BIGINT PK; `tokenable_type`+`tokenable_id` morphs/index; `name` varchar; `token` varchar(64) UQ; `abilities` text nullable; `last_used_at` timestamp nullable; `expires_at` timestamp nullable; timestamps. |
| `users` | `id` BIGINT PK; `id_peran` FK → `peran.id_peran` (cascade update/delete); `name` varchar; `email` varchar UQ; `status` enum `aktif\|non-aktif` default `aktif`; `email_verified_at` timestamp nullable; `password` varchar; `remember_token`; timestamps. **Tidak ada kolom `role`.** |

### 3.2 Sistem/RBAC

| Tabel | Kolom dan constraint aktual |
|---|---|
| `peran` | `id_peran` BIGINT PK; `nama` varchar UQ; `deskripsi` text nullable; timestamps. |
| `hak_akses` | `id_hak_akses` BIGINT PK; `kode` varchar UQ; `nama` varchar; `modul` varchar; `aksi` varchar; timestamps. |
| `peran_hak_akses` | `id_peran` FK → `peran.id_peran` (cascade); `id_hak_akses` FK → `hak_akses.id_hak_akses` (cascade); PK (`id_peran`,`id_hak_akses`); tanpa timestamps. |
| `log_audit` | `id_log_audit` BIGINT PK; `id_pengguna` FK → `users.id`; `id_peran` FK → `peran.id_peran`; `aksi`, `modul`, `nama_tabel` varchar; `id_data` varchar(100) nullable; `deskripsi` text nullable; `data_sebelumnya`, `data_sesudahnya` JSON nullable; `alamat_ip` varchar(45) nullable; `agen_pengguna` text nullable; timestamps. |
| `pengaturan_sistem` | `id_pengaturan` BIGINT PK; `kunci_pengaturan` varchar UQ; `nilai_pengaturan` text nullable; `tipe_nilai` varchar default `teks` (`teks`\|`angka`\|`boolean`\|`json`); `deskripsi` text nullable; `diperbarui_oleh` FK → `users.id` nullable, nullOnDelete; timestamps. Konfigurasi default mencakup: `aturan_level_simpanan` (JSON leveling simpanan pokok), `pinjaman.maksimal_aktif_per_anggota`, `pinjaman.minimal_bulan_keanggotaan`, `unit_usaha.metode_hpp` (`FIFO`\|`AVERAGE`), `aset.tanggal_cutoff_penyusutan`, dan `shu.persentase_pajak_anggota`. |

**Seed `peran`** (bukan constraint): `1=admin`, `2=calon_anggota`, `3=anggota`, `4=ketua`, `5=bendahara`, `6=sekretaris`, `7=pengawas`.

### 3.3 Keanggotaan

| Tabel | Kolom dan constraint aktual |
|---|---|
| `anggota` | `id_anggota` BIGINT PK; `id_pengguna` FK → `users.id` nullable + UQ, nullOnDelete; `nomor_anggota` varchar UQ; `nomor_register` varchar nullable + UQ; `nama_lengkap` varchar; `nik` varchar(32) UQ; `foto_ktp` varchar nullable; `tempat_lahir` varchar nullable; `tanggal_lahir` date nullable; `jenis_kelamin` varchar(30) nullable; `alamat` text nullable; `nomor_telepon` varchar(30) nullable; `email` varchar nullable; `pekerjaan`, `nama_perusahaan`, `jabatan` varchar nullable; `alamat_pekerjaan` text nullable; `status_keanggotaan` enum `menunggu_verifikasi\|menunggu_revisi\|menunggu_sp\|aktif\|keluar` default `menunggu_verifikasi`; `diaktifkan_pada`, `dinonaktifkan_pada` timestamp nullable; timestamps. **`pending`, `pending_data`, `menunggu_sp_awal` BUKAN nilai enum.** |

### 3.4 Keuangan operasional

| Tabel | Kolom dan constraint aktual |
|---|---|
| `akun_kas_bank` | `id_akun_kas_bank` BIGINT PK; `kode` varchar UQ; `nama`, `jenis` varchar; `nomor_rekening` varchar nullable; `saldo_awal` decimal(18,2) default 0; `tanggal_saldo_awal` date nullable; `aktif` boolean default true; tanpa timestamps. |
| `kategori_transaksi_keuangan` | `id_kategori_transaksi` BIGINT PK; `kode` varchar UQ; `nama`, `arah_transaksi`, `kelompok_laporan` varchar; `pos_laporan` varchar nullable; `perlu_verifikasi` boolean default false; `status_aktif` boolean default true; `deskripsi` text nullable; tanpa timestamps. |
| `transaksi_keuangan` | `id_transaksi_keuangan` BIGINT PK; `nomor_transaksi` varchar UQ; `id_kategori_transaksi` FK → `kategori_transaksi_keuangan.id_kategori_transaksi`; `nominal` decimal(18,2); `tanggal_transaksi` date; `metode_pembayaran` varchar nullable; `id_akun_kas_asal`, `id_akun_kas_tujuan` FK nullable → `akun_kas_bank.id_akun_kas_bank`; `referensi_modul` varchar nullable; `referensi_id` unsignedBigInteger nullable (**tanpa FK**); `deskripsi` text nullable; `status` varchar default `draft`; `dicatat_oleh` FK → `users.id`; `diverifikasi_oleh` FK nullable → `users.id`, nullOnDelete; `diverifikasi_pada` timestamp nullable; timestamps. |

### 3.5 Simpanan

| Tabel | Kolom dan constraint aktual |
|---|---|
| `jenis_simpanan` | `id_jenis_simpanan` BIGINT PK; `kode` varchar UQ (`POKOK`,`WAJIB`,`SUKARELA`); `nama` varchar; `deskripsi` text nullable; `nominal_standar` decimal(18,2) nullable; `minimal_setoran` decimal(18,2) default 1000.00; `bisa_ditarik` boolean default false; `wajib_dibayar` boolean default false; `status_aktif` boolean default true; timestamps. |
| `simpanan` | `id_simpanan` BIGINT PK; `id_anggota` FK → `anggota.id_anggota`; `id_jenis_simpanan` FK → `jenis_simpanan.id_jenis_simpanan`; `nomor_rekening_simpanan` varchar UQ; `target_simpanan` decimal(18,2) nullable; `tanggal_dibuka` date nullable; `status` varchar default `aktif`; timestamps. |
| `transaksi_simpanan` | `id_transaksi_simpanan` BIGINT PK; `id_simpanan` FK → `simpanan.id_simpanan`; `id_anggota` FK → `anggota.id_anggota`; `nominal` decimal(18,2); `tanggal_pembayaran` date; `metode_pembayaran` varchar; `bukti_pembayaran` varchar nullable; `periode` varchar(7) nullable; `jenis_transaksi` enum `setor\|tarik` default `setor`; `status` enum `menunggu\|diterima\|ditolak` default `menunggu`; `id_transaksi_keuangan` FK nullable → `transaksi_keuangan.id_transaksi_keuangan`, nullOnDelete; `dicatat_oleh` FK nullable → `users.id`; `catatan` text nullable; timestamps. |

### 3.6 Pinjaman

| Tabel | Kolom dan constraint aktual |
|---|---|
| `jenis_pinjaman` | `id_jenis_pinjaman` BIGINT PK; `nama` varchar; `minimal_pinjaman`, `maksimal_pinjaman`, `biaya_administrasi` decimal(18,2), biaya default 0; `minimal_tenor` unsignedSmallInteger default 1; `maksimal_tenor` unsignedSmallInteger default 12; `persentase_jasa` decimal(5,2) default 0.00; `denda_keterlambatan` decimal(18,2) default 0.00; `periode_biaya_bulan` unsignedSmallInteger default 1; `status` varchar default `aktif`; tanpa timestamps. |
| `pinjaman` | `id_pinjaman` BIGINT PK; `id_anggota` FK → `anggota.id_anggota`; `id_penyetuju_satu`, `id_penyetuju_dua` FK nullable → `users.id`, nullOnDelete; `id_jenis_pinjaman` FK → `jenis_pinjaman.id_jenis_pinjaman`; `nomor_pengajuan` varchar UQ; `jumlah_pokok_pengajuan` decimal(18,2); `jumlah_pokok_disetujui` decimal(18,2) nullable; `tenor_bulan_diajukan` unsignedSmallInteger; `tenor_bulan_disetujui` unsignedSmallInteger nullable; `tujuan` text nullable; `status` enum `diajukan\|disetujui\|ditolak\|dibatalkan\|aktif\|lunas\|macet` default `diajukan`; `skema_pembayaran` enum `tetap\|bebas` default `bebas`; `total_kewajiban`, `sisa_pinjaman` decimal(18,2) default 0; `diubah_oleh` FK nullable → `users.id`, nullOnDelete; `tanggal_pengajuan` date; `waktu_penyetujuan_satu`, `waktu_penyetujuan_dua`, `diajukan_pada`, `disetujui_pada`, `dicairkan_pada`, `dilunasi_pada` timestamp nullable; timestamps. |
| `pencairan_pinjaman` | `id_pencairan` BIGINT PK; `id_pinjaman` FK → `pinjaman.id_pinjaman`; `nominal` decimal(18,2); `tanggal_pencairan` date; `metode_pembayaran` enum `tunai\|transfer\|pemindahbukuan` default `tunai`; `nomor_referensi` varchar nullable; `status` varchar default `menunggu`; `id_transaksi_keuangan` FK nullable + UQ → `transaksi_keuangan.id_transaksi_keuangan`, nullOnDelete; `diproses_oleh` FK → `users.id`; `catatan` text nullable; timestamps. |
| `periode_pinjaman` | `id_periode_pinjaman` BIGINT PK; `id_pinjaman` FK → `pinjaman.id_pinjaman`; `nomor_periode` unsignedSmallInteger; `tanggal_mulai`, `tanggal_selesai` date; `saldo_awal` decimal(18,2); `biaya_administrasi` decimal(18,2) default 0; `status_biaya` varchar default `belum_ditagih`; `saldo_akhir` decimal(18,2) nullable; `status` varchar default `berjalan`; timestamps; UQ (`id_pinjaman`,`nomor_periode`). |
| `angsuran_pinjaman` | `id_angsuran` BIGINT PK; `id_periode_pinjaman` FK → `periode_pinjaman.id_periode_pinjaman`, cascadeOnDelete; `nomor_angsuran` unsignedSmallInteger; `tanggal_jatuh_tempo` date; `jumlah_pokok`, `jumlah_jasa`, `jumlah_biaya_administrasi`, `total_tagihan`, `jumlah_dibayar`, `sisa_tagihan` decimal(18,2) default 0; `status` enum `belum_bayar\|lunas\|terlambat` default `belum_bayar`; timestamps; UQ (`id_periode_pinjaman`,`nomor_angsuran`). |
| `pembayaran_pinjaman` | `id_pembayaran_pinjaman` BIGINT PK; `id_pinjaman` FK → `pinjaman.id_pinjaman`; `id_angsuran` FK nullable → `angsuran_pinjaman.id_angsuran`, nullOnDelete; `nominal` decimal(18,2); `tanggal_pembayaran` date; `metode_pembayaran` varchar; `nomor_kwitansi` varchar UQ; `status` varchar default `menunggu_verifikasi`; `id_transaksi_keuangan` FK nullable + UQ → `transaksi_keuangan.id_transaksi_keuangan`, nullOnDelete; `dicatat_oleh` FK → `users.id`; `diverifikasi_oleh` FK nullable → `users.id`, nullOnDelete; `diverifikasi_pada` timestamp nullable; `catatan` text nullable; timestamps. |
| `detail_pembayaran_pinjaman` | `id_detail_pembayaran` BIGINT PK; `id_pembayaran_pinjaman` FK → `pembayaran_pinjaman.id_pembayaran_pinjaman`, cascadeOnDelete; `jenis_komponen` varchar; `nominal` decimal(18,2); `catatan` text nullable; tanpa timestamps. |

### 3.7 Unit usaha/persediaan

| Tabel | Kolom dan constraint aktual |
|---|---|
| `kategori_barang` | `id_kategori_barang` BIGINT PK; `nama` varchar UQ; tanpa timestamps. |
| `barang` | `id_barang` BIGINT PK; `kode_barang` varchar UQ; `nama_barang` varchar; `id_kategori_barang` FK → `kategori_barang.id_kategori_barang`; `satuan` varchar; `harga_jual_standar` decimal(18,2) nullable; `stok_saat_ini` decimal(15,3) default 0; `aktif` boolean default true; timestamps. |
| `pembelian_barang` | `id_pembelian_barang` BIGINT PK; `nomor_pembelian` varchar UQ; `tanggal_pembelian` date; `nama_pemasok` varchar nullable; `total_pembelian` decimal(18,2) default 0; `status` varchar default `draft`; `id_transaksi_keuangan` FK nullable → `transaksi_keuangan.id_transaksi_keuangan`, nullOnDelete; `dicatat_oleh` FK → `users.id`; timestamps. |
| `detail_pembelian_barang` | `id_detail_pembelian` BIGINT PK; `id_pembelian_barang` FK → `pembelian_barang.id_pembelian_barang`, cascadeOnDelete; `id_barang` FK → `barang.id_barang`; `kuantitas` decimal(15,3); `harga_satuan`, `subtotal` decimal(18,2); tanpa timestamps. |
| `penjualan_barang` | `id_penjualan_barang` BIGINT PK; `nomor_penjualan` varchar UQ; `tanggal_penjualan` date; `id_anggota` FK nullable → `anggota.id_anggota`, nullOnDelete; `nama_pembeli` varchar nullable; `total_penjualan` decimal(18,2) default 0; `status` varchar default `selesai`; `id_transaksi_keuangan` FK nullable → `transaksi_keuangan.id_transaksi_keuangan`, nullOnDelete; `dicatat_oleh` FK → `users.id`; timestamps. |
| `detail_penjualan_barang` | `id_detail_penjualan` BIGINT PK; `id_penjualan_barang` FK → `penjualan_barang.id_penjualan_barang`, cascadeOnDelete; `id_barang` FK → `barang.id_barang`; `kuantitas` decimal(15,3); `harga_jual_satuan`, `biaya_perolehan_satuan`, `subtotal_penjualan`, `subtotal_hpp` decimal(18,2); tanpa timestamps. |

### 3.8 Aset

| Tabel | Kolom dan constraint aktual |
|---|---|
| `inventaris_aset` | `id_aset` BIGINT PK; `kode_aset` varchar UQ; `nama_aset` varchar; `tanggal_perolehan` date; `jumlah_unit` unsignedInteger default 1; `harga_satuan`, `nilai_perolehan` decimal(18,2); `umur_manfaat_tahun` unsignedSmallInteger; `akumulasi_penyusutan_awal` decimal(18,2) default 0; `status` varchar default `aktif`; timestamps. |
| `penyusutan_aset` | `id_penyusutan_aset` BIGINT PK; `id_aset` FK → `inventaris_aset.id_aset`; `tahun_buku` unsignedSmallInteger; `beban_penyusutan`, `akumulasi_akhir`, `nilai_buku_akhir` decimal(18,2); timestamps; UQ (`id_aset`,`tahun_buku`). |

### 3.9 SHU

| Tabel | Kolom dan constraint aktual |
|---|---|
| `skema_shu` | `id_skema_shu` BIGINT PK; `nama_skema` varchar; `tahun_buku` unsignedSmallInteger; `versi` unsignedSmallInteger default 1; `status` varchar default `draft`; `dibuat_oleh` FK → `users.id`; `disetujui_oleh` FK nullable → `users.id`, nullOnDelete; `disetujui_pada` timestamp nullable; timestamps. |
| `komponen_skema_shu` | `id_komponen` BIGINT PK; `id_skema_shu` FK → `skema_shu.id_skema_shu`, cascadeOnDelete; `id_komponen_induk` self-FK nullable → `komponen_skema_shu.id_komponen`, nullOnDelete; `kode_komponen`, `nama_komponen` varchar; `persentase` decimal(5,2); `dasar_perhitungan`, `jenis_penerima` varchar; `id_peran` FK nullable → `peran.id_peran`, nullOnDelete; `urutan` unsignedInteger default 0; UQ (`id_skema_shu`,`kode_komponen`); tanpa timestamps. |
| `periode_shu` | `id_periode_shu` BIGINT PK; `tahun_buku` unsignedSmallInteger UQ; `tanggal_mulai`, `tanggal_selesai` date; `id_skema_shu` FK → `skema_shu.id_skema_shu`; `total_pendapatan`, `total_beban`, `shu_sebelum_pajak`, `pajak_penghasilan`, `shu_setelah_pajak` decimal(18,2) default 0; `status` varchar default `persiapan`; `tanggal_rapat` date nullable; `nomor_keputusan` varchar nullable; `dihitung_oleh` FK → `users.id`; `disetujui_oleh` FK nullable → `users.id`, nullOnDelete; `disetujui_pada` timestamp nullable; timestamps. |
| `hasil_alokasi_shu` | `id_hasil_alokasi` BIGINT PK; `id_periode_shu` FK → `periode_shu.id_periode_shu`, cascadeOnDelete; `id_komponen` FK → `komponen_skema_shu.id_komponen`; `persentase_snapshot` decimal(5,2); `dasar_alokasi`, `nominal_alokasi` decimal(18,2); UQ (`id_periode_shu`,`id_komponen`); tanpa timestamps. |
| `hasil_shu_penerima` | `id_hasil_shu` BIGINT PK; `id_periode_shu` FK → `periode_shu.id_periode_shu`, cascadeOnDelete; `id_anggota` FK nullable → `anggota.id_anggota`, nullOnDelete; `id_pengguna` FK nullable → `users.id`, nullOnDelete; `jenis_penerima`, `nama_penerima_snapshot` varchar; `nominal_shu_bruto`, `potongan_pajak`, `potongan_lain`, `nominal_shu_bersih`, `total_dibayar` decimal(18,2) default 0; `status_pembayaran` varchar default `belum`; timestamps; UQ (`id_periode_shu`,`id_anggota`) dan UQ (`id_periode_shu`,`id_pengguna`). |
| `detail_hasil_shu` | `id_detail_hasil` BIGINT PK; `id_hasil_shu` FK → `hasil_shu_penerima.id_hasil_shu`, cascadeOnDelete; `id_komponen` FK → `komponen_skema_shu.id_komponen`; `nilai_basis_penerima`, `total_basis_komponen`, `nominal_shu` decimal(18,2); UQ (`id_hasil_shu`,`id_komponen`); tanpa timestamps. |
| `pembayaran_shu` | `id_pembayaran_shu` BIGINT PK; `id_hasil_shu` FK → `hasil_shu_penerima.id_hasil_shu`; `nominal_pembayaran` decimal(18,2); `tanggal_pembayaran` date; `metode_pembayaran` varchar; `nomor_referensi` varchar nullable; `status` varchar default `menunggu`; `id_transaksi_keuangan` FK nullable + UQ → `transaksi_keuangan.id_transaksi_keuangan`, nullOnDelete; `dicatat_oleh` FK → `users.id`; `diverifikasi_oleh` FK nullable → `users.id`, nullOnDelete; `catatan` text nullable; timestamps. |

### 3.10 CMS (JSON-store, bukan relasional)

| Tabel | Kolom dan constraint aktual |
|---|---|
| `c_m_s_contents` | `id` BIGINT PK; `section_key` varchar(50) UQ; `content_payload` JSON; timestamps. |

Tidak ada tabel `cms_pages`, `cms_media`, `cms_blocks`, FAQ, misi, layanan, galeri, atau pengurus; semuanya ada di dalam `content_payload` per `section_key`. Daftar `section_key` & skema payload: 🔎 ekstrak dari `CmsAdminController` (route section: branding, hero, about, contact, missions, services, gallery, faqs, officers).

### 3.11 Akuntansi (Bahasa Indonesia)

| Tabel | Kolom dan constraint aktual |
|---|---|
| `periode_akuntansi` | `id` BIGINT PK; `nama` varchar; `tanggal_mulai`, `tanggal_selesai` date; `status` varchar(20) default `OPEN`; `ditutup_oleh` FK nullable → `users.id`, restrictOnDelete; `ditutup_pada` timestamp nullable; timestamps; IDX (`tanggal_mulai`,`tanggal_selesai`), `status`. |
| `akun_akuntansi` | `id` BIGINT PK; `kode` varchar(40) UQ; `nama` varchar; `jenis` varchar(20); `kelompok_akun` varchar default `Umum`; `id_induk_akun` self-FK nullable → `akun_akuntansi.id`, restrictOnDelete; `posisi_laporan` varchar(30) default `RELATED`; `saldo_normal` varchar(10); `aktif` boolean default true; timestamps; IDX (`jenis`,`aktif`), `posisi_laporan`. |
| `jurnal_umum` | `id` BIGINT PK; `nomor` varchar(60) UQ; `id_periode_akuntansi` FK → `periode_akuntansi.id`, restrictOnDelete; `tanggal` date; `jenis` varchar(30) default `TRANSACTION`; `keterangan` text; `id_transaksi_keuangan` FK nullable + UQ → `transaksi_keuangan.id_transaksi_keuangan`, restrictOnDelete; `status` varchar(20) default `DRAFT`; `dibuat_oleh` FK → `users.id`, restrictOnDelete; `diposting_oleh`, `dibatalkan_oleh` FK nullable → `users.id`, restrictOnDelete; `diposting_pada`, `dibatalkan_pada` timestamp nullable; `alasan_pembatalan` text nullable; `id_pembalik_dari` self-FK nullable + UQ → `jurnal_umum.id`, restrictOnDelete; timestamps; IDX (`tanggal`,`status`), (`id_periode_akuntansi`,`status`). |
| `detail_jurnal_umum` | `id` BIGINT PK; `id_jurnal_umum` FK → `jurnal_umum.id`, restrictOnDelete; `id_akun_akuntansi` FK → `akun_akuntansi.id`, restrictOnDelete; `keterangan` text nullable; `debit`, `kredit` decimal(18,2) default 0; `id_anggota`, `id_pinjaman`, `id_barang`, `id_aset` unsignedBigInteger nullable + IDX (**tanpa FK**); timestamps; IDX (`id_akun_akuntansi`,`id_jurnal_umum`). |

## 4. Enum & nilai status

### 4.1 Enum di migration (CHECK constraint)

| Tabel.kolom | Nilai | Default |
|---|---|---|
| `users.status` | `aktif`, `non-aktif` | `aktif` |
| `anggota.status_keanggotaan` | `menunggu_verifikasi`, `menunggu_revisi`, `menunggu_sp`, `aktif`, `keluar` | `menunggu_verifikasi` |
| `transaksi_simpanan.jenis_transaksi` | `setor`, `tarik` | `setor` |
| `transaksi_simpanan.status` | `menunggu`, `diterima`, `ditolak` | `menunggu` |
| `pinjaman.status` | `diajukan`, `disetujui`, `ditolak`, `dibatalkan`, `aktif`, `lunas`, `macet` | `diajukan` |
| `pinjaman.skema_pembayaran` | `tetap`, `bebas` | `bebas` |
| `pencairan_pinjaman.metode_pembayaran` | `tunai`, `transfer`, `pemindahbukuan` | `tunai` |
| `angsuran_pinjaman.status` | `belum_bayar`, `lunas`, `terlambat` | `belum_bayar` |

### 4.2 Kolom varchar dengan default (bukan enum — nilai lain tidak dibatasi DB)

| Kolom | Default |
|---|---|
| `simpanan.status` | `aktif` |
| `transaksi_keuangan.status` | `draft` (`KeuanganService` memakai `dibukukan`) |
| `jenis_pinjaman.status` | `aktif` |
| `pencairan_pinjaman.status` | `menunggu` |
| `periode_pinjaman.status` / `.status_biaya` | `berjalan` / `belum_ditagih` |
| `pembayaran_pinjaman.status` | `menunggu_verifikasi` |
| `pembelian_barang.status` / `penjualan_barang.status` | `draft` / `selesai` |
| `inventaris_aset.status` | `aktif` |
| `skema_shu.status` / `periode_shu.status` | `draft` / `persiapan` |
| `hasil_shu_penerima.status_pembayaran` | `belum` |
| `pembayaran_shu.status` | `menunggu` |
| `periode_akuntansi.status` | `OPEN` |
| `jurnal_umum.status` / `.jenis` | `DRAFT` / `TRANSACTION` |
| `akun_akuntansi.posisi_laporan` / `.kelompok_akun` | `RELATED` / `Umum` |
| `pengaturan_sistem.tipe_nilai` | `teks` |

## 5. Relasi FK yang benar-benar ada

- `peran 1—N users`; `peran N—N hak_akses` via `peran_hak_akses`.
- `users 0/1—1 anggota` via `anggota.id_pengguna` (nullable, unique).
- `anggota 1—N` `simpanan`, `transaksi_simpanan`, `pinjaman`, `penjualan_barang`, `hasil_shu_penerima`.
- `jenis_simpanan 1—N simpanan`; `simpanan 1—N transaksi_simpanan`; `transaksi_simpanan 0/1—1 transaksi_keuangan`.
- `kategori_transaksi_keuangan 1—N transaksi_keuangan`; `akun_kas_bank 1—N transaksi_keuangan` via `id_akun_kas_asal` dan `id_akun_kas_tujuan`.
- `jenis_pinjaman 1—N pinjaman`; `pinjaman 1—N` `pencairan_pinjaman`, `periode_pinjaman`, `pembayaran_pinjaman`; `periode_pinjaman 1—N angsuran_pinjaman`; `angsuran_pinjaman 0/1—N pembayaran_pinjaman`; `pembayaran_pinjaman 1—N detail_pembayaran_pinjaman`.
- `kategori_barang 1—N barang`; `pembelian_barang 1—N detail_pembelian_barang`; `penjualan_barang 1—N detail_penjualan_barang`; `barang 1—N` kedua detail.
- `inventaris_aset 1—N penyusutan_aset`.
- `skema_shu 1—N komponen_skema_shu` dan `periode_shu`; `komponen_skema_shu` self-parent; `periode_shu 1—N hasil_alokasi_shu`, `hasil_shu_penerima`; `hasil_shu_penerima 1—N detail_hasil_shu`, `pembayaran_shu`.
- `periode_akuntansi 1—N jurnal_umum`; `akun_akuntansi` self-parent; `jurnal_umum 1—N detail_jurnal_umum`; `transaksi_keuangan 0/1—1 jurnal_umum` via `id_transaksi_keuangan` (unique); `jurnal_umum.id_pembalik_dari` self-FK.

**Bukan FK (jangan digambarkan sebagai relasi terjamin):** `transaksi_keuangan.referensi_id`; `detail_jurnal_umum.id_anggota/id_pinjaman/id_barang/id_aset`.

**Tidak ada tabel** untuk: dokumen anggota, riwayat/verifikasi status anggota, approval-step pinjaman (pakai `pinjaman.id_penyetuju_satu/dua`), aturan/rule dinamis.

## 6. Aturan data (ringkas)

| Aturan | Keterangan |
|---|---|
| Target SP | `simpanan.target_simpanan` = 1.000.000 (diisi saat registrasi/aktivasi tertentu); **bukan** constraint DB |
| Saldo simpanan | Tidak disimpan di kolom; dihitung dari `transaksi_simpanan` |
| Uang | `decimal(18,2)` → string di PHP; hitung dengan `bcmath` |
| Hapus data keuangan | Hindari; `TransaksiSimpananController::destroy` menolak (422) |
| Snapshot | `detail_penjualan_barang.biaya_perolehan_satuan`, `hasil_alokasi_shu.persentase_snapshot`, `hasil_shu_penerima.nama_penerima_snapshot` |
| PostgreSQL | `ILIKE` untuk pencarian case-insensitive; `lockForUpdate()` untuk baris saldo/target; sync sequence (README §6) |

## 7. Eloquent accessor & relasi (`App\Models\Keanggotaan\Anggota`)

Hanya **dua** accessor `get...Attribute` di seluruh `app/Models/**`; keduanya di `Anggota`, otomatis lewat `$appends`.

| Accessor | Rumus aktual |
|---|---|
| `total_simpanan_pokok` (`getTotalSimpananPokokAttribute`) | Σ `transaksiSimpanan.nominal` dengan `simpanan.jenisSimpanan.kode = 'POKOK'` dan `status IN ('diterima','confirmed','terverifikasi')`. **Tidak** memfilter `jenis_transaksi` |
| `level_akses` (`getLevelAksesAttribute`) | `<100.000`→`0`; `≥100.000 & <500.000`→`1`; `≥500.000 & <1.000.000`→`2`; `≥1.000.000`→`3` |

Relasi yang diketahui:

| Relasi | Definisi |
|---|---|
| `Anggota::transaksiSimpanan()` | hasMany `TransaksiSimpanan` (dipakai accessor) |
| `TransaksiSimpanan::simpanan()` → `Simpanan::jenisSimpanan()` | chain filter `kode='POKOK'` |
| `Anggota::setoranAwalSp()` | `hasOne` transaksi simpanan POKOK, `oldestOfMany('id_transaksi_simpanan')` |
| `Anggota::setoranSpSeluruh()` | ❌ **belum ada** 💡 (usulan di §8) |

`AnggotaController::index` menambah `withSum` → `total_setor − total_tarik` pada properti respons `grand_total_simpanan` (bukan accessor).

Level dihitung dari SP terverifikasi, **bukan** dari `status_keanggotaan`. Server belum menegakkan level untuk pinjaman.

## 8. Resep query SP anti-overpay (target requirement, PostgreSQL-safe)

```php
// Di dalam DB::transaction(), setelah mengunci rekening SP anggota:
$rek = Simpanan::where('id_anggota', $a->id_anggota)
    ->whereHas('jenisSimpanan', fn($q) => $q->where('kode', 'POKOK'))
    ->lockForUpdate()->firstOrFail();

$sp = fn(array $status) => TransaksiSimpanan::where('id_anggota', $a->id_anggota)
    ->whereHas('simpanan.jenisSimpanan', fn($q) => $q->where('kode', 'POKOK'))
    ->whereIn('status', $status)
    ->sum('nominal');            // mirror accessor; kebijakan 'tarik' = REQ-SIM-03 (belum diputuskan)

$terverifikasi = $sp(['diterima']);
$menunggu      = $sp(['menunggu']);
$target        = $rek->target_simpanan ?? '1000000.00';          // default 1.000.000
$batas = bcsub($target, bcadd((string)$terverifikasi, (string)$menunggu, 2), 2);

// valid ⇔ nominal > 0 && nominal ≤ batas  → selain itu failure(..., 422) menyebut sisa
```

```php
// 💡 usulan relasi bantu (belum ada); buat hanya jika diminta
public function setoranSpSeluruh(): HasMany {
    return $this->hasMany(TransaksiSimpanan::class, 'id_anggota', 'id_anggota')
        ->whereHas('simpanan.jenisSimpanan', fn($q) => $q->where('kode', 'POKOK'));
}
```

## 9. Ketidaksesuaian skema ↔ kode (jangan diwarisi)

| Temuan | Catatan |
|---|---|
| `tambahAnggotaManual` memakai status `pending` bila `setoran_awal_tunai=false` | Bukan enum → insert berpotensi gagal |
| `TransaksiSimpananController::store/update` tidak memvalidasi `bukti_pembayaran` dan `jenis_transaksi` | Field ada di tabel, tidak di `$validated` |
| Accessor menerima `confirmed`/`terverifikasi` | Bukan enum `transaksi_simpanan.status`; hanya baca |
| `sync_anggota_id_sequence` tanpa guard driver | Hanya aman di PostgreSQL |
| FE memakai tipe `AnggotaDocument`, `KeanggotaanVerificationRecord`, `AnggotaStatusHistory` | Tidak ada tabelnya |
| FE `GeneralJournal.totalDebit/totalCredit` | Tidak ada kolomnya; hitung dari `general_journal_lines` |
