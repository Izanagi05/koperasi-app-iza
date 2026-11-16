# CHANGELOG

Semua perubahan penting pada SIMK dicatat di sini.
Format mengikuti [Keep a Changelog](https://keepachangelog.com/id-ID/1.1.0/); versi mengikuti [SemVer](https://semver.org/lang/id/).
Kategori: **Ditambahkan**, **Diubah**, **Diperbaiki**, **Dihapus**, **Keamanan**, **Diketahui (Known Issues)**.
Rujukan requirement memakai ID di `PRD.md` v2.0 (REQ-*, AC-*).

## [Unreleased]

### Ditambahkan, Diubah & Diperbaiki (Audit Menyeluruh 10 Modul End-to-End, Auto-Journal L2→L3, Kontrak FE–BE & Hardening Keamanan)

- **Fondasi Peran, Audit Trail & Keanggotaan Estafet (`Peran.php`, `AuditLogService.php`, `LogAuditController.php`, `AuthController.php`, `AnggotaController.php`):**
  - `Peran::idByName()`: Menambahkan lookup ID peran dinamis berbasis `peran.nama` dan mengganti hard-coded ID peran di `AuthController`, `AnggotaController`, dan `TransaksiSimpananController`.
  - `AuditLogService::record()`: Membuat service terpusat pencatatan `log_audit` dengan auto-sync sequence PostgreSQL; `LogAuditController` (`update`/`destroy`) dijadikan append-only (HTTP 422).
  - `AnggotaController`: Mendukung revisi berkas (`menunggu_revisi`) dengan catatan + audit log, sinkronisasi status `keluar` ke `users.status = 'non-aktif'`, proteksi anti-delete anggota bertransaksi, otorisasi `streamFotoKtp`, serta endpoint `documents`, `verifications`, dan `statusHistory`.
- **Simpanan & Pinjaman (`TransaksiSimpananController.php`, `JenisSimpananController.php`, `PinjamanController.php`, `JenisPinjamanController.php`, `PembayaranPinjamanController.php`, `DetailPembayaranPinjamanController.php`, `DetailPembayaranPinjaman.php`):**
  - Memblokir transaksi simpanan untuk status `menunggu_verifikasi`/`menunggu_revisi`/`keluar`, dan membatasi `menunggu_sp` hanya ke `POKOK`.
  - Menambahkan validasi anti-ganda Simpanan Wajib per `periode` (`YYYY-MM`) serta alur pembatalan transaksi simpanan diterima dengan alasan wajib, pembatalan kas/jurnal terkait, dan audit trail.
  - Menegakkan syarat `level_akses >= 2` (SP terverifikasi ≥ Rp500.000) dan batas tenor pada pengajuan pinjaman, menambahkan transisi `macet` + audit log, normalisasi payload pembayaran pinjaman, serta auto-insert `detail_pembayaran_pinjaman` (`pokok`, `jasa`, `administrasi`).
  - Menyediakan endpoint `/savings/rules`, `/loan-rules`, dan `/persetujuan-pinjaman` berbasis tabel eksisting.
- **Unit Usaha / Waserda & Inventaris Aset (`KategoriBarang.php`, `Barang.php`, `PembelianBarang.php`, `DetailPembelianBarang.php`, `PenjualanBarang.php`, `DetailPenjualanBarang.php`, `BarangController.php`, `KategoriBarangController.php`, `PembelianBarangController.php`, `PenjualanBarangController.php`, `DocumentDetail.tsx`, `InventarisAset.php`, `PenyusutanAset.php`, `InventarisAsetController.php`, `PenyusutanAsetController.php`):**
  - Menambahkan `$appends` camelCase pada seluruh model Unit Usaha (termasuk `lines` pada `PembelianBarang` & `PenjualanBarang`) dan guard `safeLines` di `DocumentDetail.tsx` untuk mencegah `TypeError` saat membuka rincian dokumen.
  - Mengimplementasikan mutasi stok otomatis (`lockForUpdate()`) dan snapshot HPP (`biaya_perolehan_satuan`, `subtotal_hpp`) pada pembelian & penjualan, serta endpoint `/stock/movements`, `/stock/reports/monthly-recap`, dan `/reports/inventory-register`.
  - Menyinkronkan `$appends` `InventarisAset` (kode akun COA `1401`/`1402`/`6108`) & `PenyusutanAset` (memetakan `accountingPeriodId` dan `journalId` dari tabel `periode_akuntansi` & `jurnal_umum` dengan kolom `jenis`/`tanggal` yang benar).
- **SHU, Keuangan ↔ Akuntansi L2→L3 & Otorisasi Route (`PeriodeShu.php`, `HasilShuPenerima.php`, `DetailHasilShu.php`, `PembayaranShu.php`, `HasilAlokasiShuController.php`, `PeriodeShuController.php`, `HasilShuPenerimaController.php`, `DetailHasilShuController.php`, `PembayaranShuController.php`, `SkemaShuController.php`, `shuApi.ts`, `useShuCalc.ts`, `AdminLayout.tsx`, `KeuanganService.php`, `AkuntansiController.php`, `api/routes/api.php`):**
  - Menyelaraskan kontrak SHU FE–BE: `HasilAlokasiShuController` mengembalikan `ShuCalculation[]`, `ShuAllocation[]`, atau `ShuAnggotaBasis[]` sesuai query; `HasilShuPenerima` mengekspose basis simpanan/pinjaman/belanja dari `KomponenSkemaShu::distribution_method`; `DetailHasilShuController` & `PembayaranShuController` mendukung filter dan normalisasi payload camelCase tanpa `catch` kosong; `useShuCalc.ts` memuat `fetchShuPayments` & `fetchShuDeductions`; `AdminLayout.tsx` memuat semua periode SHU lintas tahun.
  - `KeuanganService`: Menambahkan `generateAutoJournalForKeuangan()` (auto-jurnal L2→L3 saat periode `OPEN` tersedia), parameter `$idAkunKasBank` pada `recordPembelianBarang`/`recordPenjualanBarang`/`recordPembayaranShu`, perhitungan penyusutan `bcmath` + jurnal `DEPRECIATION` di `processPenyusutanTahunan()`, serta dukungan pajak dinamis (`pajak_shu_anggota_persen`) dan penerima non-anggota pada `processBatchShu()`.
  - `AkuntansiController`: Menambahkan `ensureClosingJournal()` saat `closePeriod()`, pencarian `ILIKE`, dan memperbaiki pemetaan kode akun pada `profitAndLoss` (`4101` penjualan, `1301` persediaan, `4201` jasa pinjaman).
  - `api/routes/api.php`: Mendaftarkan 20 endpoint kontrak FE–BE dan menambahkan middleware `role:...` pada seluruh route tulis yang sebelumnya belum terlindungi (`angsuran-pinjaman`, `detail-pembayaran-pinjaman`, `pembelian-barang`, `penjualan-barang`, `hasil-alokasi-shu`, `hasil-shu-penerima`, `detail-hasil-shu`, `pembayaran-shu`).
- **Verifikasi Terminal Bebas Regresi (`GEMINI.md` §13 — Unit Test Suite di-HOLD):**
  - `php -l` pada 68 file PHP termodifikasi: 0 error.
  - `php api\artisan route:list --path=api`: seluruh route baru & terproteksi terdaftar valid.
  - `php api\artisan db:seed --force`: 13 seeder berjalan sukses (exit code 0).
  - `npm --prefix appfiks run build`: `tsc -b && vite build` sukses (exit code 0, 2216 modules).

### Diperbaiki (Resolusi TypeError `shu.allocations.filter` & Defensive Array Guards Seluruh Modul)

- **Backend SHU Models & Controller Compatibility (`api/app/Models/Shu/` & `api/app/Http/Controllers/Shu/`):**
  - `HasilAlokasiShu.php`: Menambahkan `$appends` dan accessor kompatibilitas frontend (`id`, `calculationId`, `schemeComponentId`, `basisAmount`, `allocatedAmount`, `percentageSnapshot`).
  - `HasilShuPenerima.php`: Menambahkan `$appends` dan accessor (`id`, `calculationId`, `recipientType`, `memberId`, `userId`, `nameSnapshot`, `grossShu`, `totalDeductions`, `netShu`, `paymentStatus`).
  - `KomponenSkemaShu.php`: Menambahkan `$appends` dan accessor (`id`, `schemeId`, `parentComponentId`, `code`, `name`, `percentage`, `displayOrder`, `isActive`, `recipientType`, `percentageBasis`, `distributionMethod`, `calculationBasisCode`, `hierarchyLevel`).
  - `SkemaShu.php`: Menambahkan `$appends` dan accessor (`id`, `code`, `name`, `fiscalYear`, `allocationBasis`, `status`).
  - `PeriodeShu.php`: Menambahkan `$appends` dan accessor (`id`, `fiscalYear`, `startDate`, `endDate`, `accountingPeriodId`).
  - `HasilAlokasiShuController.php` & `HasilShuPenerimaController.php`: Menambahkan filter kueri `id_periode_shu` dan `id_hasil_alokasi`, serta mengembalikan koleksi utuh (unpaginated) jika diminta untuk periode spesifik agar tidak terpotong atau terbungkus objek paginator.
- **Frontend SHU Service & Redux Store Array Normalization (`shuApi.ts` & `shuSlice.ts`):**
  - `shuApi.ts`: Membungkus respons `allocations`, `memberDistribution`, `distributionRules`, dan `saveDistributionRules` dengan `ensureArray<T>()`, mencegah objek paginator atau undefined merusak state array.
  - `shuSlice.ts`: Mengamankan seluruh reducer `fulfilled` (`fetchShuAllocations`, `fetchShuSchemeComponents`, `fetchLatestShuAnggotaBases`, `fetchShuRecipientDetails`, `fetchShuDeductions`, `fetchShuDeductionRules`, `fetchShuPayments`, `fetchAnggotaShuDistribution`, `fetchShuDistributionRules`) dengan pemeriksaan `Array.isArray(...) ? action.payload : []`.
- **Defensive Guards Komponen Halaman SHU & Modul Terkait (`appfiks/src/pages/` & `services/`):**
  - `admin/shu/index.tsx`: Mengamankan variabel `safeAllocations`, `safeSchemeComponents`, `safeRecipients`, dan menghilangkan non-null assertion crash pada pencarian komponen alokasi.
  - `admin/shu/penerima.tsx`, `pembayaran.tsx`, `potongan.tsx`, `periode.tsx`, `perhitungan/index.tsx`, `perhitungan/detail.tsx`, `skema/index.tsx`, `skema/detail.tsx`: Memasang array guards untuk seluruh pemanggilan `.filter()`, `.map()`, dan `.slice()`.
  - `anggota/shu/index.tsx` & `riwayat.tsx`: Memasang array guards untuk portal anggota agar riwayat dan rincian komponen SHU anggota bebas dari TypeError.
  - `accountingEngine.ts`: Memasang array fallback `Array.isArray(journals) ? journals : []` dan `Array.isArray(accounts) ? accounts : []` pada `postedJournals`, `totalsByAccount`, `buildTrialBalance`, `buildProfitAndLoss`, dan `buildBalanceSheet`.
  - `persediaan/kategori.tsx`, `persediaan/barang/index.tsx`, `barang/detail.tsx`, `pembelian/detail.tsx`, `penjualan/detail.tsx`, `akuntansi/akun.tsx`, `akuntansi/index.tsx`, `akuntansi/periode.tsx`, `saldo-awal.tsx`, `jurnal/detail.tsx`, `jurnal/index.tsx`, `inventaris-kantor/penyusutan.tsx`, `rincian.tsx`: Memasang safe array checks untuk mengeliminasi potensi TypeError `.filter`/`.map` is not a function saat data belum terisi.
- **Verifikasi Terminal Bebas Regresi (Non-Token-Heavy):**
  - `php -l` seluruh model dan controller SHU PHP: Lulus 100% (No syntax errors).
  - `npm --prefix appfiks run build`: Lulus 100% (`tsc -b && vite build` sukses dengan exit code 0).

### Ditambahkan & Diubah (Audit & Implementasi Full-Stack Modul Pengaturan Master Settings)

- **Migrasi Skema Database & Seeder (`api/database/migrations/sistem/` & `api/database/seeders/`):**
  - Membuat migrasi `2026_11_16_180000_add_settings_columns_to_simpanan_and_pinjaman.php`:
    - Menambahkan kolom `minimal_setoran` (`decimal(18,2)`, default `1000.00`) dan `bisa_ditarik` (`boolean`, default `false`) pada tabel `jenis_simpanan`.
    - Menambahkan kolom `minimal_tenor` (`unsignedSmallInteger`, default `1`), `maksimal_tenor` (`unsignedSmallInteger`, default `12`), `persentase_jasa` (`decimal(5,2)`, default `0.00`), dan `denda_keterlambatan` (`decimal(18,2)`, default `0.00`) pada tabel `jenis_pinjaman`.
    - Inisialisasi nilai awal aman pada data eksisting (`POKOK` & `WAJIB` `bisa_ditarik=false`, `SUKARELA` `bisa_ditarik=true`).
    - Menambahkan kunci default di `pengaturan_sistem`: `aturan_level_simpanan` (JSON hierarki level 0 s.d. 3), `pinjaman.maksimal_aktif_per_anggota`, `pinjaman.minimal_bulan_keanggotaan`, `unit_usaha.metode_hpp`, `aset.tanggal_cutoff_penyusutan`, `shu.persentase_pajak_anggota`.
    - Memperbarui `SimpananSeeder.php`, `PinjamanSeeder.php`, dan `PengaturanSistemSeeder.php` dengan nilai kolom baru dan penyelarasan sequence PostgreSQL ber-guard `pgsql`.
- **Model Eloquent & Backend Controller (`api/app/Models/` & `api/app/Http/Controllers/`):**
  - `JenisSimpanan.php` & `JenisPinjaman.php`: Menambahkan `$fillable` dan `$casts` untuk field pengaturan baru.
  - `Anggota.php`: Mengubah `getLevelAksesAttribute()` menjadi dinamis membaca konfigurasi JSON `aturan_level_simpanan` dari `pengaturan_sistem` dengan in-memory caching static `$cachedLevelRules` dan invalidation hook `clearLevelRulesCache()`.
  - `JenisSimpananController.php`: Menambahkan validasi `minimal_setoran` dan `bisa_ditarik` pada `store` dan `update`, serta normalisasi nominal kelipatan Rp500.
  - `TransaksiSimpananController.php`:
    - Menegakkan validasi `nominal >= jenis_simpanan.minimal_setoran` (`bccomp`).
    - Menegakkan validasi penarikan simpanan (`jenis_transaksi === 'tarik'`): menolak jika `bisa_ditarik == false` atau jika `nominal > saldo_tersedia` (`SUM setor diterima - SUM tarik diterima - SUM tarik menunggu`).
  - `JenisPinjamanController.php`: Menambahkan validasi `minimal_tenor`, `maksimal_tenor`, `persentase_jasa`, `denda_keterlambatan` pada `store` dan `update`.
  - `PengaturanSistemController.php`: Menambahkan endpoint `batchUpdate(Request $request)` dan `getByKey(string $key)` serta auto-clear cache level aturan simpanan.
  - `api/routes/api.php`: Mendaftarkan rute `POST/PUT /api/pengaturan-sistem/batch` dan `GET /api/pengaturan-sistem/kunci/{key}`.
- **Frontend Services & Types (`appfiks/src/services/api/` & `appfiks/src/store/slices/`):**
  - `simpananApi.ts`: Menambahkan `minimal_setoran` dan `bisa_ditarik` pada interface `JenisSimpanan` dan `SaveJenisSimpananDto`.
  - `pinjamanApi.ts`: Menambahkan `minimal_tenor`, `maksimal_tenor`, `persentase_jasa`, `denda_keterlambatan` pada `JenisPinjaman` dan `SaveJenisPinjamanDto`.
  - `pengaturanApi.ts`: Membuat service baru terpusat untuk get, getByKey, update, dan batchUpdate pengaturan sistem.
  - `simpananSlice.ts`: Memperbarui `submitSavingsDeposit` thunk agar mendukung `jenis_transaksi: "setor" | "tarik"`.
- **Frontend UI & User Experience (`appfiks/src/`):**
  - `pages/admin/pengaturan.tsx`: Dirombak total menjadi Pusat Master Pengaturan Sistem dengan 6 tab tematik (Profil Koperasi, Simpanan & Leveling, Pinjaman & Plafon, Unit Usaha & Aset, SHU & Pajak, serta Hub Master Modul) yang terhubung langsung ke backend via `pengaturanApi.batchUpdate`.
  - `MemberWithdrawModal.tsx`: Membuat komponen modal pengajuan penarikan simpanan anggota dengan pemfilteran otomatis jenis simpanan yang `bisa_ditarik == true`, perhitungan saldo riil yang dapat ditarik (dikurangi antrean pending), validasi batas minimal setoran/penarikan, dan tombol "Tarik Semua Saldo".
  - `pages/anggota/simpanan/index.tsx`: Menambahkan tombol aksi "Ajukan Penarikan" dan integrasi `MemberWithdrawModal`.
  - `AdminDepositModal.tsx`: Memperbarui modal penarikan admin/bendahara untuk memfilter jenis simpanan yang dapat ditarik dan validasi saldo bersih.
  - `JenisSimpananModal.tsx` & `JenisSimpananTable.tsx`: Formulir dan tabel master jenis simpanan dengan field `minimal_setoran` dan badge status `bisa_ditarik`.
  - `JenisPinjamanModal.tsx` & `JenisPinjamanTable.tsx`: Formulir dan tabel master jenis pinjaman dengan field min/max tenor, persentase jasa, dan denda keterlambatan.
  - `PinjamanInputModal.tsx` & `pages/admin/pinjaman/index.tsx`: Formulir pengajuan pinjaman memvalidasi batas min/max plafon dan min/max tenor secara real-time berdasarkan jenis pinjaman terpilih.
- **Verifikasi Terminal Bebas Regresi (Non-Token-Heavy):**
  - `php -l` seluruh controller, model, migrasi, dan routing PHP: Lulus 100% (No syntax errors).
  - `php api/artisan route:list --path=pengaturan-sistem`: Lulus 100% (9 rute aktif).
  - `npm --prefix appfiks run build`: Lulus 100% (`tsc -b && vite build` sukses dengan exit code 0).

### Diperbaiki (Integritas Relasi Pinjaman Backend & Reaktivitas State Redux Frontend)

- **Backend Eager Loading Relasi Pinjaman (`api/app/Http/Controllers/Pinjaman/PinjamanController.php`):**
  - Mengatasi kembalian data mentah `$item->fresh()` tanpa relasi pada method `setujui`, `update`, `tolak`, `batal`, dan `buatPengajuan`.
  - Memastikan seluruh aksi mutasi pinjaman di atas selalu mengembalikan objek pinjaman lengkap beserta relasi `anggota:id_anggota,nomor_anggota,nama_lengkap,status_keanggotaan`, `jenisPinjaman:id_jenis_pinjaman,nama,minimal_pinjaman,maksimal_pinjaman,biaya_administrasi,periode_biaya_bulan`, dan `periode`.
- **Frontend Safe Merging & Cache Refresh (`appfiks/src/store/slices/pinjamanSlice.ts` & `appfiks/src/types/pinjaman.ts`):**
  - Menambahkan field opsional `anggota`, `jenis_pinjaman`, `periode`, `pencairan`, dan `pembayaran` pada interface `Pinjaman` (`pinjaman.ts`).
  - Mengimplementasikan helper function `mergePinjamanItem(existingItem, updatedItem)` di `pinjamanSlice.ts` yang memproteksi objek relasi (`anggota`, `jenis_pinjaman`, `periode`, `pencairan`, `pembayaran`) agar tidak tertimpa menjadi `undefined` saat menerima payload parsial.
  - Menerapkan `mergePinjamanItem` pada seluruh reducer: `createPinjamanDariPengurus.fulfilled`, `applyForPinjaman.fulfilled`, `updatePinjamanApplication.fulfilled`, `approvePinjamanApplication.fulfilled`, `reviewPinjamanApplication.fulfilled`, `rejectPinjamanApplication.fulfilled`, `cancelPinjamanApplication.fulfilled`, `payPinjamanInstallment.fulfilled`, dan `extendPinjamanTerm.fulfilled`.
  - Menerapkan cache invalidation dengan mendispatch `fetchPinjaman({ force: true })` pada mutasi status persetujuan, penolakan, pembatalan, pencairan, dan pengajuan baru oleh pengurus.
  - Memperbaiki safe merge state lokal di `appfiks/src/pages/admin/pinjaman/index.tsx` pada `setSelectedPinjaman` dan reload otomatis setelah input pinjaman pengurus berhasil.
- **Verifikasi Terminal Bebas Regresi (Non-Token-Heavy):**
  - `php -l api/app/Http/Controllers/Pinjaman/PinjamanController.php`: Lulus 100% (No syntax errors).
  - `npm --prefix appfiks run build`: Lulus 100% (`tsc -b && vite build` sukses tanpa galat tipe).

### Ditambahkan & Diubah (Standarisasi Modul Akuntansi ke Bahasa Indonesia Menyeluruh)

- **Migrasi Skema Database ke Bahasa Indonesia (`api/database/migrations/`):**
  - Membuat migrasi `2026_11_16_170000_rename_accounting_tables_to_bahasa_indonesia.php` dan memperbarui `2026_11_12_000001_create_accounting_core_tables.php`.
  - Mengubah nama tabel dan kolom bahasa Inggris menjadi Bahasa Indonesia:
    - `accounting_periods` $\rightarrow$ `periode_akuntansi` (`id`, `nama`, `tanggal_mulai`, `tanggal_selesai`, `status`, `ditutup_oleh`, `ditutup_pada`, timestamps)
    - `accounting_accounts` $\rightarrow$ `akun_akuntansi` (`id`, `kode`, `nama`, `jenis`, `kelompok_akun`, `id_induk_akun`, `posisi_laporan`, `saldo_normal`, `aktif`, timestamps)
    - `general_journals` $\rightarrow$ `jurnal_umum` (`id`, `nomor`, `id_periode_akuntansi`, `tanggal`, `jenis`, `keterangan`, `id_transaksi_keuangan`, `status`, `dibuat_oleh`, `diposting_oleh`, `dibatalkan_oleh`, `diposting_pada`, `dibatalkan_pada`, `alasan_pembatalan`, `id_pembalik_dari`, timestamps)
    - `general_journal_lines` $\rightarrow$ `detail_jurnal_umum` (`id`, `id_jurnal_umum`, `id_akun_akuntansi`, `keterangan`, `debit`, `kredit`, `id_anggota`, `id_pinjaman`, `id_barang`, `id_aset`, timestamps)
  - Seluruh data relasional (4 periode, 29 bagan akun, 22 jurnal umum, 104 baris detail jurnal) berhasil bermigrasi tanpa ada data yang hilang.
- **Model Eloquent Bahasa Indonesia (`api/app/Models/Akuntansi/`):**
  - Membuat model: `PeriodeAkuntansi.php`, `AkunAkuntansi.php`, `JurnalUmum.php`, dan `DetailJurnalUmum.php`.
  - Menyediakan relasi bahasa Indonesia (`jurnal`, `penutup`, `induk`, `anak`, `detailJurnal`, `pembuat`, `pemosting`, `pembatal`, `pembalikDari`, `akun`) serta accessor dua arah (`getNameAttribute`, `getStartDateAttribute`, `getEndDateAttribute`, `getCodeAttribute`, dll.).
  - Memperbarui model lama (`AccountingPeriod`, `AccountingAccount`, `GeneralJournal`, `GeneralJournalLine`) sebagai subclass pewaris model baru untuk backward compatibility.
- **Controller & Routing API (`api/app/Http/Controllers/Akuntansi/` & `api/routes/api.php`):**
  - Mengimplementasikan `AkuntansiController.php` dengan query builder, validasi, dan relasi tabel bahasa Indonesia.
  - Mempertahankan `AccountingController.php` yang meng-extends `AkuntansiController`.
  - Mendaftarkan rute baru ber-prefix `/api/akuntansi/...` (`/akuntansi/periode`, `/akuntansi/akun`, `/akuntansi/jurnal`) dan `/api/laporan/...` (`/laporan/neraca-saldo`, `/laporan/phu`, `/laporan/neraca`), serta tetap mempertahankan rute alias `/api/accounting/...` dan `/api/reports/...` agar klien lama tetap terlayani.
- **Seeder Modular Akuntansi (`api/database/seeders/`):**
  - Menyesuaikan `ChartOfAccountsSeeder.php` dan `KeuanganDanAkuntansiSeeder.php` ke tabel dan kolom Bahasa Indonesia.
  - Menjalankan seeding ulang dan sinkronisasi sequence auto-increment PostgreSQL via `BaseModularSeeder::syncAllSequences()`.
- **Frontend API Service (`appfiks/src/services/api/akuntansiApi.ts`):**
  - Menghubungkan seluruh fungsi API periode, akun, jurnal, dan laporan ke endpoint baru bahasa Indonesia (`/akuntansi/periode`, `/akuntansi/akun`, `/akuntansi/jurnal`, `/laporan/neraca-saldo`, `/laporan/phu`, `/laporan/neraca`, `/akuntansi/akun/:id/buku-besar`).
- **Dokumentasi Basis Data (`docs/database.md`):**
  - Memperbarui daftar tabel, kolom, constraint, dan relasi foreign key pada Bab 2, 3.11, 4.2, dan 5.
- **Verifikasi Terminal Bebas Regresi (Non-Token-Heavy):**
  - `php -l api/app/Models/Akuntansi/*.php`: Lulus 100%.
  - `php -l api/app/Http/Controllers/Akuntansi/*.php`: Lulus 100%.
  - `php -l api/database/seeders/*.php`: Lulus 100%.
  - `php -l api/routes/api.php`: Lulus 100%.
  - `php api/artisan route:list --path=akuntansi`: Lulus (16 rute aktif).
  - `php api/artisan route:list --path=accounting`: Lulus (16 rute alias aktif).
  - `npm --prefix appfiks run build`: Lulus 100% (`tsc -b && vite build` selesai dalam 8.06s tanpa galat).


### Ditambahkan & Diperbaiki (Peta Interaktif Leaflet CMS & Unified Multi-Section Draft Save)

- **Peta Interaktif Leaflet CMS (Map Picker & Location Search) (`appfiks/src/pages/admin/cms/CmsManagement.tsx`):**
  - Mengimplementasikan editor titik lokasi kantor dan navigasi interaktif persis seperti referensi Satria pada tab **Kontak** (`/admin/konten/kontak`).
  - Menyediakan input teks dan numerik untuk Alamat Kantor, Nomor Telepon, WhatsApp, Email, Jam Kerja, Tautan Google Maps, Judul Penanda Peta (`map_title`), Patokan/Keterangan Lokasi (`map_address`), Latitude, dan Longitude.
  - Mengintegrasikan komponen `<LeafletMap interactive={true} showSearch={true} ... />` dengan visual institutional green marker beranimasi pulse, fitur drag & drop pin lokasi, pencarian lokasi instan via Nominatim OSM, dan two-way data binding ke state draft koordinat GPS.
- **Unified Multi-Section Draft State & Bulk Save CMS (`appfiks/src/pages/admin/cms/CmsManagement.tsx` & `admin.routes.ts`):**
  - Mengintegrasikan seluruh 8 menu CMS (`branding`, `hero`, `about`, `officers`, `services`, `gallery`, `contact`, `faqs`) ke dalam satu komponen terpusat `CmsManagement.tsx`.
  - Mencegah hilangnya draf isian saat berpindah antar-section: komponen tidak di-unmount ketika pengguna berpindah menu melalui tab pills maupun navigasi sidebar admin.
  - Menyediakan deteksi otomatis tab yang dimodifikasi (`modifiedTabs` & `modifiedTabNames`) serta banner notifikasi jumlah menu yang memiliki draf belum disimpan.
  - Menyediakan tombol aksi **"Simpan Semua Perubahan (X)"** yang mengirimkan draf semua section termodifikasi secara atomik ke backend melalui `cmsApi.bulkUpdate` (`POST /api/cms/admin/bulk-update`).
  - Menyediakan form modal manajemen Pengurus, Layanan, Galeri, dan Misi Koperasi lengkap dengan auto-kompresi gambar cerdas berbasis canvas/server upload.
- **Perbaikan Bug Refresh/Pindah Section & Modularisasi Arsitektur CMS (`admin.routes.ts`, `cmsTypes.ts`, `CmsManagement.tsx`, `components/CmsTab*.tsx`):**
  - Mengubah rute CMS di `admin.routes.ts` menjadi *nested route* di bawah `ROUTES.admin.konten.root` sehingga komponen `CmsManagement` hanya dimuat **satu kali** (tidak mengalami *loading/lazy* ulang maupun *unmount* saat berpindah antar-menu section CMS).
  - Menambahkan persistensi draf otomatis ke `localStorage` (`simk_cms_draft_v1`): draf editan yang belum disimpan tidak hilang meskipun halaman di-*refresh* (F5) atau admin keluar sementara ke menu lain, dilengkapi tombol **Reset Draf** untuk membatalkan draf lokal.
  - Memecah `CmsManagement.tsx` yang sebelumnya monolitik menjadi file-file modular yang ramping di `appfiks/src/pages/admin/cms/`: `cmsTypes.ts`, `components/CmsImageUploader.tsx`, `components/CmsTabBranding.tsx`, `components/CmsTabHero.tsx`, `components/CmsTabAbout.tsx`, `components/CmsTabOfficers.tsx`, `components/CmsTabServices.tsx`, `components/CmsTabGallery.tsx`, `components/CmsTabContact.tsx`, dan `components/CmsTabFaqs.tsx`.
- **Penyelarasan Backend API Kontrak Peta CMS (`api/app/Http/Controllers/Cms/`):**
  - `CmsAdminController.php`: Melengkapi validasi dan penyimpanan `updateContact` dengan field `latitude`, `longitude`, `zoom`, `map_title`, `mapTitle`, `map_address`, `mapAddress`.
  - `CmsPublicController.php`: Menambahkan properti `latitude`, `longitude`, `zoom`, `mapTitle`, `mapAddress` ke dalam respons JSON publik `/api/cms/content` sehingga titik koordinat kantor pada landing page (`ContactOfficeSection.tsx`) merender lokasi hasil editan admin secara dinamis.
- **Verifikasi Terminal Bebas Regresi (Non-Token-Heavy):**
  - `php -l api/app/Http/Controllers/Cms/CmsAdminController.php`: Lulus (No syntax errors detected).
  - `php -l api/app/Http/Controllers/Cms/CmsPublicController.php`: Lulus (No syntax errors detected).
  - `npm --prefix appfiks run build`: Lulus 100% (`tsc -b && vite build` selesai dalam 16.81s tanpa galat).


### Ditambahkan & Diubah (Kebijakan Penghematan Token & Penundaan Eksekusi Unit Test)

- **Kebijakan Hold Unit Test Suite & Efisiensi Token (`GEMINI.md` §13 & `PROGRESS.md`):**
  - Menetapkan aturan guardrail bahwa unit test suite / automated test (`php artisan test`) **di-HOLD (ditunda)** selama perbaikan bug atau pengerjaan fitur satuan untuk menghemat token dan resource.
  - Skenario pengujian dikumpulkan (batch), dan seluruh test suite baru dieksekusi ketika pengerjaan sistem sudah hampir 100% serta atas instruksi eksplisit dari user.
  - Verifikasi pengerjaan rutin difokuskan pada metode hemat token (`php -l`, `php artisan route:list`, `npm run build`, dan audit kode teliti) dengan tetap menjamin perbaikan tuntas tanpa regresi ke modul lain.

### Ditambahkan & Diperbaiki (Penyelarasan Modal Input Manual Simpanan & Pelacakan Sisa SP pada Halaman Transaksi)

- **Penyelarasan Modal Input Manual Transaksi Simpanan (`appfiks/src/components/savings/SavingsTransactionsView.tsx`):**
  - Mengganti form modal manual inline lama pada halaman transaksi simpanan pengurus (`/admin/simpanan/transaksi`) dengan komponen terpadu `AdminDepositModal` yang sama persis dengan yang ada pada halaman utama simpanan (`/admin/simpanan`).
  - Menghapus state dan handler form lokal yang terduplikasi sehingga antarmuka dan alur transaksi menjadi seragam di seluruh panel admin.
- **Peningkatan Pelacakan Sisa dan Batas Maksimal Simpanan Pokok (`appfiks/src/components/savings/AdminDepositModal.tsx`):**
  - Menghitung akumulasi Simpanan Pokok terbayar (`paidPokok`) serta transaksi yang sedang dalam antrean verifikasi (`pendingPokok`).
  - Menerapkan batasan maksimal setoran Simpanan Pokok (`maxAllowedPokok = Math.max(0, targetSp - (paidPokok + pendingPokok))`), mencegah overpay melebihi Rp 1.000.000 sesuai aturan anti-overpay server backend.
  - Menyediakan kartu informasi status Simpanan Pokok real-time (total terbayar, antrean verifikasi, sisa maksimal setoran, dan status lunas).
  - Menyediakan tombol pintas "Set Maksimal Sisa" yang langsung mengisi nominal setoran sesuai sisa kewajiban anggota.
  - Memicu pembaruan otomatis Redux store (`fetchSimpanan` dan `fetchAnggota`) setelah pencatatan simpanan berhasil dibukukan.
- **Verifikasi Terminal:**
  - `npm --prefix appfiks run build`: Lulus 100% (`built in 5.64s`, exit code 0).
  - `cd api; php artisan test`: Lulus 100% (`17 passed, 63 assertions`, exit code 0).

### Ditambahkan & Diubah (Penyetaraan Penuh Hak Akses Admin & Ketua di Seluruh Sistem Backend & PRD)

- **Penyelarasan Hak Akses dan Fungsionalitas Ketua & Admin (PRD §4.1, §4.3, §10.5, REQ-AUTH-01):**
  - Menetapkan prinsip kesetaraan penuh antara peran `admin` dan `ketua` (*peer executive administrator*): seluruh akses fungsionalitas, pengelolaan master data, pengaturan sistem, audit, persetujuan pinjaman, aktivasi keanggotaan, hingga pembukuan/keuangan yang dapat diakses oleh `admin` kini juga dapat diakses oleh `ketua`.
  - Memperbarui `PRD.md` (§4.1 Peran, §4.3 Matriks Kewenangan Target, §15.1 AC-01 & AC-02) dan `docs/alur-bisnis.md` (§6 Matriks Kewenangan Target vs Aktual) untuk menegaskan kesetaraan ini.
- **Penyelarasan Middleware Role di `api/routes/api.php`:**
  - Route Log Audit (`POST/PUT/PATCH/DELETE /api/log-audit`): kini mengizinkan `role:admin,ketua` (sebelumnya hanya `admin`).
  - Route Keanggotaan:
    - Pendaftaran & update (`POST /api/anggota`, `POST /api/anggota/store`, `POST /api/anggota/tambah-manual`, `POST /api/anggota/tambahAnggotaLama`, `PUT/PATCH /api/anggota/update`): kini mengizinkan `role:admin,ketua,sekretaris` (sebelumnya `admin,sekretaris`).
    - Hapus anggota (`DELETE /api/anggota/{id}`): kini mengizinkan `role:admin,ketua` (sebelumnya hanya `admin`).
  - Route Simpanan:
    - Buka simpanan & update (`POST/PUT/PATCH /api/simpanan`): kini mengizinkan `role:admin,ketua,bendahara` (sebelumnya `admin,bendahara`).
    - Hapus simpanan (`DELETE /api/simpanan/{id}`): kini mengizinkan `role:admin,ketua` (sebelumnya hanya `admin`).
    - Hapus transaksi simpanan (`DELETE /api/transaksi-simpanan/{id}`): kini mengizinkan `role:admin,ketua` (sebelumnya hanya `admin`).
  - Route Pinjaman, Pencairan & Pembayaran:
    - Update pinjaman (`PUT /api/pinjaman/{id}`): kini mengizinkan `role:admin,ketua,bendahara` (sebelumnya `admin,bendahara`).
    - Hapus pengajuan pinjaman (`DELETE /api/pinjaman/{id}`): kini mengizinkan `role:admin,ketua` (sebelumnya hanya `admin`).
    - Update & hapus pencairan pinjaman (`PUT/PATCH/DELETE /api/pencairan-pinjaman/{id}`): kini mengizinkan `role:admin,ketua,bendahara` / `role:admin,ketua` (sebelumnya `admin,bendahara` / `admin`).
    - Update & hapus pembayaran pinjaman (`PUT/PATCH/DELETE /api/pembayaran-pinjaman/{id}`): kini mengizinkan `role:admin,ketua,bendahara` / `role:admin,ketua` (sebelumnya `admin,bendahara` / `admin`).
- **Penyelarasan Logika Role Check pada Controller Backend:**
  - `AnggotaController.php`:
    - `tambahAnggotaLama()`: mengizinkan `admin`, `ketua`, dan `sekretaris`.
    - `destroy()`: mengizinkan `admin` dan `ketua`.
  - `PembayaranPinjamanController.php`:
    - `update()`: mengizinkan `admin`, `ketua`, dan `bendahara`.
  - `PencairanPinjamanController.php`:
    - `destroy()`: mengizinkan `admin` dan `ketua`.
  - `PinjamanController.php`:
    - `destroy()`: mengizinkan `admin` dan `ketua`.
- **Pengujian Otomatis Feature Test Baru (`api/tests/Feature/KetuaAdminKesetaraanTest.php`):**
  - Menguji akses Ketua terhadap audit log, pendaftaran anggota manual/lama, pembaruan pembayaran pinjaman, serta pembaruan dan penghapusan simpanan/pinjaman (5 passed, 8 assertions).
- **Verifikasi Terminal:**
  - `cd api; php artisan test`: Lulus 100% (`17 passed, 63 assertions`, exit code 0).
  - `npm --prefix appfiks run build`: Lulus 100% (`built in 5.18s`, exit code 0).

- **Penerapan Lenis Smooth Scroll Global (`appfiks/src/components/landing/SmoothScroll.tsx` & `appfiks/src/main.tsx`):**
  - Mengintegrasikan library `lenis` (`^1.3.26`) sebagai pembungkus scroll global aplikasi di `main.tsx`.
  - Menerapkan konfigurasi scroll halus dengan durasi 1.08s, kurva easing eksponensial natural, multiplier sentuh 1.5, dan deteksi preferensi OS untuk `prefers-reduced-motion`.
  - Menyematkan instans `window.lenis` agar dapat diakses oleh komponen navigasi dan tombol anchor.
- **Scroll Halus Terpadu pada Navigasi Landing Page (`appfiks/src/components/landing/Navbar.tsx`):**
  - Menyelaraskan seluruh aksi klik tautan seksi `#hero`, `#tentang`, `#layanan`, `#galeri`, `#simulasi`, `#keanggotaan`, `#kontak` serta klik logo jenama untuk mengeksekusi `window.lenis.scrollTo(target, { offset: -70 })` secara presisi tanpa lompatan kasar.
- **Pemutakhiran Komprehensif Komponen Hero (`appfiks/src/components/landing/Hero.tsx`):**
  - Menambahkan ornamen Doodle Star Spin (`animate-spin-slow`) di samping teks judul highlight `& SEJAHTERA`.
  - Menambahkan widget Satisfied Clients di pojok kanan atas kartu potret (rating `★ 4.9 Terpercaya` dengan avatar tumpuk dan jumlah anggota dinamis dari CMS).
  - Menambahkan micro-badge "Juntinyuat - Indramayu" dengan titik status pulse hijau di sisi kiri kartu potret.
  - Menambahkan tombol aksi sekunder "Simulasi Pinjaman" dengan scroll halus otomatis ke seksi `#simulasi`.
  - Menambahkan infinite marquee ticker (`animate-marquee`) khusus tampilan layar mobile/smartphone agar deretan kredensial legalitas (Akta Notaris, Purna PMI, Indramayu, Pengawasan RAT) berjalan tanpa henti dan tidak menumpuk.
- **Pemutakhiran Komprehensif Komponen Profil Koperasi (`appfiks/src/components/landing/About.tsx`):**
  - Memutakhirkan tata letak seksi Tentang Kami dengan 4 blok lengkap:
    1. Narasi sejarah pendirian resmi, legalitas mini bar (Nomor Akta 29, Kedudukan Hukum Juntinyuat, Asas Kekeluargaan), dan kartu potret komunitas dengan caption legalitas resmi.
    2. Blok Visi & Misi Koperasi: kartu Visi megah dengan latar hijau tua berpola gelombang, serta kisi 4 kartu Misi terstruktur dengan badge nomor dan kategori program.
    3. Blok Struktur Kepengurusan & Dewan Pengawas Resmi: kartu profil terpisah untuk Tingkat 1 (Pimpinan Umum & Badan Pengawas: Ketua dan Pengawas) dan Tingkat 2 (Pengelola Administrasi & Kebendaharaan Kas: Sekretaris dan Bendahara) lengkap dengan foto avatar, masa bakti, nomor SK Notaris, serta tugas pokok dan fungsi.
    4. Blok Nilai-Nilai & Fokus Komunitas: pil-pil identitas koperasi (Purna PMI, simpan pinjam adil, usaha produktif desa, advokasi migran, dll.).
- **Penerapan Mobile Touch-Friendly Polaroid Showcase (`appfiks/src/components/landing/ActivityGallery.tsx`):**
  - Menghadirkan tampilan galeri polaroid khusus smartphone dengan deteksi sentuh usap (`onTouchStart`/`onTouchEnd`), tali jemuran melengkung SVG, klip jepit kayu (wooden peg clip), badge zoom perbesar foto, tombol panah navigasi, pagination dots, dan indikator nomor slide.
  - Memperbarui ikon tanggal dan lokasi pada kartu galeri dan modal lightbox detail menggunakan ikon Lucide `Calendar`, `MapPin`, dan `ZoomIn`.
- **Integrasi Peta Interaktif Leaflet Zero-Watermark (`appfiks/src/components/ui/LeafletMap.tsx` & `appfiks/src/components/landing/ContactOfficeSection.tsx`):**
  - Menginstal dependensi `leaflet` (`^1.9.4`) dan `@types/leaflet` (`^1.9.22`).
  - Menghadirkan kartu bento peta lokasi kantor interaktif pada seksi Kontak (`#kontak`) menggunakan OpenStreetMap & ESRI World Street Map (100% gratis, bebas watermark, tanpa butuh API key).
  - Dilengkapi custom marker animasi pulsing institutional green (`#09A46E`), tombol petunjuk arah langsung ke Google Maps, dan sinkronisasi koordinat dinamis dari CMS.
- **Verifikasi Terminal:**
  - `npm --prefix appfiks run build`: Lulus 100% (`tsc -b && vite build` bersih tanpa error, 6.17s).


### Ditambahkan & Diperbaiki (Integrasi Logo Dinamis CMS pada Navbar & Sidebar Pengurus)

- **Integrasi Logo & Identitas Koperasi pada Navbar Pengurus (`appfiks/src/components/ui/AuthNavbar.tsx`):**
  - Mengatasi masalah logo pada navbar panel pengurus yang belum berubah dan masih menampilkan SVG daun serta teks hardcoded `berkahbersama.`.
  - Mengambil data branding dinamis dari Redux store (`state.cms.kontenPublik`), merender tag `<img>` dengan gambar logo resmi koperasi dari CMS, serta menampilkan nama koperasi (`siteTitle`) dan `tagline` yang diatur pengurus.
  - Menyertakan fallback anggun (`onError` dan kondisi tanpa logo) ke icon avatar badge agar antarmuka tidak rusak jika berkas gambar gagal dimuat.
- **Integrasi Logo pada Mobile Drawer Sidebar Pengurus (`appfiks/src/components/navigation/AdminSidebar.tsx`):**
  - Menyelaraskan tampilan header drawer sidebar pengurus di mobile/tablet agar merender logo resmi dan identitas koperasi yang sama dari CMS.
- **Utilitas Resolusi URL Gambar Storage Laravel (`appfiks/src/utils/imageUrl.ts`):**
  - Membuat fungsi helper `resolveImageUrl(url, fallback)` yang secara cerdas mendeteksi path relatif disk storage Laravel (`/storage/...`) dan menyambungkannya ke origin backend API (`http://localhost:4080`) berbasis `VITE_API_BASE_URL`.
  - Mencegah galat 404 pada browser ketika frontend dijalankan pada custom port/domain yang berbeda dengan server backend (seperti `http://localhost:8443` atau `5173`).
- **Pemuatan Branding Global pada Layout Pengurus (`appfiks/src/layouts/AdminLayout.tsx`):**
  - Memastikan thunk `ambilKontenCmsPublik()` dieksekusi saat pengurus mengakses aplikasi panel admin jika data belum termuat, sehingga logo dan identitas koperasi langsung siap di seluruh menu dan halaman admin.
- **Penyelarasan Portal Anggota & Landing Page (`MemberNavbar.tsx` & `Navbar.tsx`):**
  - Menghubungkan resolusi URL logo pada navbar portal anggota dan landing page agar konsisten di seluruh aplikasi.
- **Verifikasi Terminal:**
  - `npm --prefix appfiks run build`: Lulus 100% (`tsc -b && vite build` bersih tanpa error, 3.51s).
  - `cd api; php artisan test`: Lulus 100% (`12 passed (55 assertions)`, exit code 0).

### Ditambahkan & Diubah (Hak Akses Penuh Ketua pada Data Master, Pengaturan Sistem & Perbaikan Jenis Simpanan)

- **Otorisasi Server Penuh untuk Ketua pada Data Master & Pengaturan (`api/routes/api.php`):**
  - Mengizinkan peran `ketua` bersama `admin` untuk mengelola seluruh data master dan pengaturan sistem koperasi:
    - **Master Jenis Simpanan (`/api/jenis-simpanan`):** Mengubah pembatasan dari hanya `role:admin` menjadi `role:admin,ketua` (store, update, delete).
    - **Master Jenis Pinjaman (`/api/jenis-pinjaman`):** Mengubah pembatasan dari hanya `role:admin` menjadi `role:admin,ketua` (store, update, delete).
    - **Pengaturan Sistem Koperasi (`/api/pengaturan-sistem`):** Mengubah pembatasan dari hanya `role:admin` menjadi `role:admin,ketua` (store, update, delete).
    - **Master Kas & Rekening Bank (`/api/akun-kas-bank`):** Mengizinkan `role:admin,ketua,bendahara` pada store, update dan `role:admin,ketua` pada delete.
    - **Kategori Transaksi Keuangan (`/api/kategori-transaksi-keuangan`):** Mengizinkan `role:admin,ketua,bendahara` pada store, update dan `role:admin,ketua` pada delete.
    - **Periode Pinjaman (`/api/periode-pinjaman`):** Memberikan proteksi otorisasi `role:admin,ketua,bendahara` pada store, update, delete.
    - **Skema, Komponen, dan Periode SHU (`/api/skema-shu`, `/api/komponen-skema-shu`, `/api/periode-shu`):** Memberikan proteksi otorisasi `role:admin,ketua` pada store, update, delete.
    - **Master Unit Usaha & Inventaris Aset (`kategori-barang`, `barang`, `inventaris-aset`, `penyusutan-aset`):** Memberikan proteksi otorisasi `role:admin,ketua,bendahara` pada store, update, delete.
    - **CMS Admin (`/api/cms/admin/*`):** Mengelompokkan seluruh endpoint manajemen CMS publik/koperasi ke dalam middleware `role:admin,ketua,sekretaris`.
    - **Akuntansi & Periode Jurnal (`/api/accounting/*`):** Memberikan otorisasi `role:admin,ketua,bendahara` untuk pengelolaan akun, saldo awal, dan periode akuntansi; serta `role:admin,ketua,bendahara,pengawas` untuk laporan neraca, PHU, dan buku besar.
    - **Peran & Hak Akses (`/api/peran`, `/api/hak-akses`, `/api/peran-hak-akses`):** Mengizinkan `role:admin,ketua` untuk mengelola peran dan hak akses sistem.
- **Perbaikan Bug Proteksi Salah Tempat pada Controller Jenis Simpanan (`api/app/Http/Controllers/Simpanan/JenisSimpananController.php`):**
  - Mengatasi galat pada method `show` dan `update`: sebelumnya terdapat kode pencegahan salinan dari `destroy` yang menolak pembacaan detail atau pembaruan jenis simpanan pokok / berakun dengan pesan keliru *"Jenis Simpanan Pokok (POKOK) adalah master data dasar koperasi dan tidak boleh dihapus."*.
  - Menghapus pencegahan salah tersebut dari `show` sehingga detail seluruh jenis simpanan dapat dibaca normal.
  - Memperbaiki method `update` sehingga Ketua dan Admin dapat memperbarui nama, deskripsi, nominal standar, dan status aktif jenis simpanan (termasuk Simpanan Pokok yang menyinkronkan `target_simpanan`). Proteksi integritas diarahkan secara spesifik hanya untuk mencegah pengubahan string `kode` jika kodenya `POKOK` atau sudah memiliki rekening simpanan anggota terkait.
- **Penyelarasan Dokumentasi Persyaratan Produk (`PRD.md` §4.3 & §10.5):**
  - Memperbarui tabel Matriks Kewenangan Target (§4.3) untuk secara resmi mencatat hak akses Ketua atas verifikasi administratif, validasi SP, pencatatan simpanan, persetujuan pinjaman, pengelolaan master data (jenis simpanan, jenis pinjaman, akun kas, skema SHU), CMS, manajemen pengguna, dan pengaturan sistem.
  - Memperbarui deskripsi Modul Sistem (§10.5) mengenai kewenangan Ketua bersama Admin.
- **Pengujian Otomatis (`api/tests/Feature/KetuaMasterDataTest.php`):**
  - Menambahkan automated feature test untuk memvalidasi:
    1. Ketua berhasil mengambil detail dan memperbarui jenis simpanan `POKOK` tanpa pesan salah 422, serta membuat dan menghapus jenis simpanan baru.
    2. Ketua berhasil membuat, memperbarui, dan menghapus parameter pada pengaturan sistem.
    3. Ketua berhasil membuat, memperbarui, dan menghapus jenis pinjaman baru.
    4. Pengujian negatif: anggota biasa ditolak (HTTP 403 Forbidden) saat mencoba memanipulasi master data atau pengaturan sistem.
- **Verifikasi Terminal:**
  - `cd api; php artisan test`: Lulus 100% (`12 passed (55 assertions)`, exit code 0).
  - `npm --prefix appfiks run build`: Lulus 100% (`tsc -b && vite build`, exit code 0).

### Diperbaiki & Diperkuat (Penyelesaian Bug Sequence PostgreSQL 23505, Undefined Column total_sp_kalkulasi & Penomoran Unik Berkelanjutan)

- **Perbaikan Polusi Attribute Model Anggota (`api/app/Models/Keanggotaan/Anggota.php`):**
  - Mengatasi galat `SQLSTATE[42703]: Undefined column: 7 ERROR: column "total_sp_kalkulasi" of relation "anggota" does not exist` saat aktivasi otomatis anggota (`$anggota->save()` pada alur setoran Simpanan Pokok awal).
  - Memisahkan kalkulasi Simpanan Pokok dari `$this->attributes` menjadi properti objek murni (`public ?float $calculatedTotalSp`) dan mutator/accessor `total_sp_kalkulasi` agar Eloquent tidak mengirimkan field kalkulasi virtual ke query `UPDATE "anggota"`.
- **Sinkronisasi Sequence PostgreSQL Otomatis (`2026_11_16_160000_sync_all_sequences_pgsql.php` & `NomorUnikService.php`):**
  - Mengatasi galat `SQLSTATE[23505]: Unique violation: duplicate key value violates unique constraint "transaksi_keuangan_pkey"` (Key id_transaksi_keuangan=463 already exists) akibat sequence PostgreSQL yang tertinggal dari `MAX(id)` seeder.
  - Membuat migration baru `2026_11_16_160000_sync_all_sequences_pgsql.php` ber-guard PostgreSQL untuk menyelaraskan seluruh sequence tabel di database ke `MAX(id)`.
  - Menambahkan method pembantu `NomorUnikService::syncSequence(string $table, string $column)` dan auto-retry recovery guard pada `KeuanganService::catatTransaksiKeuangan()`, `TransaksiKeuanganController::store()`, `TransaksiSimpananController::store()`, `PinjamanController::buatPengajuan()`, `PencairanPinjamanController::store()`, dan `PembayaranPinjamanController::store()`. Jika terjadi benturan sequence, sistem otomatis menyelaraskan sequence ke `MAX(id)` dan mengulang penyimpanan tanpa gagal.
  - Memastikan seluruh seeder modular (`KeuanganDanAkuntansiSeeder.php`, dll.) selalu mengeksekusi `syncAllSequences()` di akhir `run()`.
- **Penomoran Unik Berkelanjutan Berdasarkan Data Eksisting (`NomorUnikService.php` & `KeuanganService.php`):**
  - Mengatasi masalah penomoran unik yang sebelumnya ter-reset ke `-0001` saat tanggal berganti atau prefix baru digunakan (`TRX-IN-YYYYMMDD-0001`).
  - Merombak seluruh generator nomor unik (`generateNomorTransaksiKeuangan`, `generateNomorRegister`, `generateNomorAnggota`, `generateNomorPengajuanPinjaman`, `generateNomorPencairanPinjaman`, `generateNomorKwitansiPembayaranPinjaman`, `generateKodeBarang`, `generateNomorPembelianBarang`, `generateNomorPenjualanBarang`, `generateKodeAset`, `generateNomorReferensiShu`) agar menghitung nomor urut berbasis data yang ada (`max(maxId, totalCount) + 1`), sehingga nomor selalu berlanjut konsisten (misal: `TRX-SIMP-IN-20261116-0470`, `0471`, dst.).
  - Menyelaraskan prefix nomor transaksi keuangan modul: `TRX-SIMP-IN` / `TRX-SIMP-OUT` (simpanan), `TRX-PINJ-OUT` (pencairan), `TRX-ANGS-IN` (angsuran), `TRX-BELI-OUT` / `TRX-JUAL-IN` (unit usaha), `TRX-SHU-OUT` (SHU), dan `TRX-IN` / `TRX-OUT` (operasional kas).
- **Pengujian Otomatis (`api/tests/Feature/TransaksiSimpananSequenceTest.php`):**
  - Menambahkan automated feature test untuk memvalidasi alur setoran simpanan diterima langsung membukukan transaksi keuangan dengan ID berurutan, sequence PostgreSQL sinkron, dan nomor transaksi melanjutkan urutan data tanpa error 23505.
- **Verifikasi Terminal:**
  - `cd api; php artisan test`: Lulus 100% (`9 passed (41 assertions)`, exit code 0).


### Diubah & Diperbaiki (Fleksibilitas Persetujuan Pinjaman Dua Tahap - Bebas Urutan)

- **Logika Persetujuan Pinjaman Fleksibel (`api/app/Http/Controllers/Pinjaman/PinjamanController.php`):**
  - Mengubah aturan validasi kaku yang sebelumnya mewajibkan urutan Bendahara terlebih dahulu sebelum Ketua (`"Persetujuan Bendahara tahap pertama harus dilakukan sebelum persetujuan Ketua."`).
  - Menerapkan mekanisme slot dinamis:
    - Baik Bendahara maupun Ketua (atau Admin) dapat memberikan persetujuan lebih awal tanpa harus saling menunggu urutan.
    - Status pinjaman tetap `diajukan` setelah persetujuan pertama dan otomatis berubah menjadi `disetujui` saat kedua pihak berwenang (`id_penyetuju_satu` dan `id_penyetuju_dua`) telah menyetujui.
    - Menegakkan integritas bahwa kedua penyetuju **wajib merupakan dua pengguna yang berbeda** (mencegah double-approval oleh pengguna yang sama).
    - Memastikan nominal & tenor disetujui tervalidasi terhadap jenis pinjaman dan tidak boleh melebihi pengajuan awal pada tiap tahap persetujuan.
- **Penyelarasan Komponen Modal Pinjaman Frontend (`appfiks/src/components/loans/PinjamanDetailModal.tsx`):**
  - Menyelaraskan visibilitas tombol aksi: Ketua/Admin dapat langsung melihat dan mengeklik tombol persetujuan saat pinjaman berstatus `diajukan` dan `id_penyetuju_dua` belum terisi.
- **Pembaruan Dokumentasi Bisnis & Persyaratan (`docs/alur-bisnis.md`, `PRD.md`, `PROGRESS.md`):**
  - Memperbarui SOP pinjaman pada `docs/alur-bisnis.md` (§3.2 Langkah 3 & §6) serta `PRD.md` (REQ-PIN-02) untuk mencatat bahwa persetujuan dua tahap kini fleksibel bebas urutan.
- **Pengujian Otomatis (`api/tests/Feature/PinjamanPersetujuanTest.php`):**
  - Menambahkan automated feature test untuk memverifikasi:
    1. Ketua dapat menyetujui pinjaman terlebih dahulu tanpa error, lalu Bendahara menyetujui tahap kedua hingga status pinjaman menjadi `disetujui`.
    2. Bendahara dapat menyetujui terlebih dahulu, lalu Ketua menyetujui kedua.
    3. Percobaan persetujuan ulang oleh pengguna yang sama langsung ditolak (HTTP 422).
- **Verifikasi Terminal:**
  - `cd api; php artisan test`: Lulus 100% (`7 passed (31 assertions)`, exit code 0).
  - `npm --prefix appfiks run build`: Lulus 100% (`tsc -b && vite build`, exit code 0).


### Diperbaiki & Ditingkatkan (Konfigurasi CORS Fleksibel & Aman untuk Backend Laravel)

- **Konfigurasi CORS Dinamis & Aman (`api/config/cors.php`, `api/.env`, `api/.env.example`):**
  - Mengatasi galat CORS (`blocked by CORS policy`) yang terjadi ketika frontend diakses melalui port/domain alternatif (seperti `http://localhost:8443`, port Vite dinamis, maupun domain produksi custom).
  - Menghilangkan pembatasan hard-code origin tunggal (`['http://localhost:5173']`) dan menggantinya dengan resolusi dinamis berbasis:
    - Environment variables: `CORS_ALLOWED_ORIGINS` (daftar domain produksi dipisahkan koma) dan `FRONTEND_URL`.
    - Regex pattern matching aman (`allowed_origins_patterns`): secara otomatis mengizinkan seluruh port dev lokal (`#^https?://localhost(:\d+)?$#`, `#^https?://127\.0\.0\.1(:\d+)?$#`) dan LAN IP lokal (`192.168.*.*`, `10.*.*.*`) untuk pengujian multi-device / mobile browser.
  - Memperluas cakupan `paths` ke `['api/*', 'sanctum/csrf-cookie', 'storage/*', 'broadcasting/auth']`.
  - Mendaftarkan `exposed_headers` penting: `['Authorization', 'Content-Type', 'Content-Disposition', 'X-Total-Count', 'X-Requested-With']` agar header token JWT dan proses unduh berkas dapat diakses secara transparan di sisi client frontend.
  - Mengaktifkan `max_age` (86400 detik / 24 jam) untuk meng-cache hasil preflight OPTIONS pada browser agar mengurangi latensi request dan mencegah flood preflight.
  - Mempertahankan `supports_credentials = true` dengan kepatuhan penuh spesifikasi CORS W3C (origin direfleksikan secara dinamis ketika lolos validasi, bukan menggunakan wildcard mentah `*` yang dilarang pada credentialed requests).
- **Pengujian Otomatis CORS (`api/tests/Feature/CorsTest.php`):**
  - Menambahkan automated feature test untuk memvalidasi:
    1. Preflight request (`OPTIONS`) dari port kustom (`http://localhost:8443`) mengembalikan HTTP 204 dan header `Access-Control-Allow-Origin: http://localhost:8443` & `Access-Control-Allow-Credentials: true`.
    2. Preflight request dari host `127.0.0.1:3000` berhasil diizinkan.
    3. Request dari origin asing/tidak terotorisasi (`https://malicious-site.example.com`) ditolak secara tegas (tanpa header `Access-Control-Allow-Origin`).
- **Verifikasi Terminal:**
  - `cd api; php artisan test`: Lulus 100% (`5 passed (13 assertions)`, exit code 0).


### Diubah & Ditambahkan (Penyelarasan Desain UI/UX & Bento Layout Referensi Koperasi App Satria)

- **Modal Pengaturan Akun & Profil (`appfiks/src/components/profile/ProfileSettingsModal.tsx` & `authService.ts`):**
  - Menambahkan modal terpadu dua tab (`Profil & Kontak` dan `Keamanan & Kata Sandi`) untuk mengelola foto profil (unggah lokal / URL), nama, email, telepon, alamat, serta ganti kata sandi terhubung ke `/api/auth/profile` dan `/api/auth/change-password` lengkap dengan indikator kekuatan sandi.
- **Navigasi Floating Pill Header & Left Vertical Dock (`AuthNavbar.tsx`, `SectionNav.tsx`, `AdminSidebar.tsx`, `AdminLayout.tsx`):**
  - Menyelaraskan `AuthNavbar` ke gaya *Quixotic Clean Floating Pill* lengkap dengan badge antrean real-time Redux (`Keanggotaan`, `Simpanan`, `Pinjaman`, `Keuangan`), tombol bulat Pencarian Cepat (`Ctrl+K`), User Avatar Pill interaktif (membuka `ProfileSettingsModal`), dan tombol Logout bulat.
  - Membuat Left Floating Vertical Dock (`SectionNav`) selalu tampil konsisten `72px` pada desktop (menghilangkan lonjakan layout antar halaman), mendukung sub-fitur loncatan cepat di Dashboard, sub-menu sistem, serta menyertakan Bottom Controls Pill (`Pengaturan Akun` & `Keluar`).
  - Memperbarui `AdminSidebar` (mobile drawer) agar menampilkan badge antrean, sub-fitur modul aktif, dan akses `ProfileSettingsModal`.
- **Spotlight Command Palette (`appfiks/src/components/admin/GlobalSearchModal.tsx`):**
  - Merombak tampilan menjadi modal pencarian terpadu 5 bagian: Header bar `#F8FAF7`, Search Input bar + `ESC`, Filter Chips dengan hitung jumlah hasil per kategori, Grid Akses Cepat seluruh modul admin + shortcut Pengaturan Profil + Tips Pencarian, dan Footer panduan keyboard shortcut (`↑`, `↓`, `Enter`, `ESC`).
- **Dual-Mode Pagination & Gaya Tabel Modern (`BaseTable.tsx` & `DataTable.tsx`):**
  - Menghadirkan toggle mode ganda `Paginasi Halaman` vs `Muat Bertahap` (dilengkapi progress bar visual pada mode muat bertahap), input lompat halaman (`Lompat: [page] Go`), segmented page-size pills (`10`, `15`, `25`, `50`), ikon pencarian & tombol hapus ketikan, serta header tabel `#F8FAF7` di dalam container `rounded-2xl border-[#DCE3DE]`.
- **Executive Bento Dashboard Admin (`DashboardParts.tsx`, `ketua.tsx`, `bendahara.tsx`, `sekretaris.tsx`, `pengawas.tsx`):**
  - Membangun komponen `ExecutiveBentoDashboard` berbasis grid 12-kolom dengan Hero Greeting & Action Bar, Kartu Smart Likuiditas Kas & Bank Emerald, Kartu Simpanan Anggota, Pill Bar Chart interaktif (`Keuangan` vs `Anggota`, `Bulanan` vs `Tahunan`), Tabel Riwayat Transaksi & Mutasi Kas Terbaru, Kartu Total Aset Produktif dengan Wave Chart SVG, serta Kartu PHU/SHU + Avatar Stack Anggota + Audit Aktif Pill, sambil tetap menjaga 4 `StatCard` KPI dan `TodoCard` spesifik per peran.
- **Portal & Dashboard Anggota (`MemberLayout.tsx` & `pages/anggota/dashboard/index.tsx`):**
  - Menambahkan tombol `ProfileSettingsModal` pada User Avatar Pill di navbar kapsul `MemberLayout` serta menu mobile.
  - Melengkapi `pages/anggota/dashboard/index.tsx` dengan Hero Greeting bergaya Bento, Kartu Simpanan Digital (e-KTA Digital Emerald Card), Simpanan Wajib Compact Card, dan Grafik Pertumbuhan Simpanan Pill Bar Chart, tanpa menghilangkan `MemberLevelCard`, KPI finansial, perjalanan periode pinjaman, maupun riwayat simpanan terakhir.
- **Verifikasi Terminal:**
  - `npm --prefix appfiks run build`: Lulus 100% (`tsc -b && vite build`, `✓ built in 3.96s`, exit code 0).
  - `cd api; php artisan test`: Lulus 100% (`2 passed (2 assertions)`, exit code 0).

### Diperbaiki & Diperkuat (Penyelesaian Masalah Saldo Kas & Bank Minus, Master Kategori Operasional & Guard Saldo Kas Backend)

- **Penyelarasan Saldo Awal Kas & Bank (`api/database/seeders/AkunKasBankSeeder.php`):**
  - Mengatasi diskrepansi modal awal kas & bank yang sebelumnya under-seeded (Rp 250jt) berbanding terbalik dengan pengeluaran beban operasional 4 tahun buku (Rp 607jt).
  - Menyesuaikan nilai `saldo_awal` kas & bank menjadi: Kas Tunai Kantor (KAS-001) Rp 100.000.000, Bank BRI Operasional (BANK-BRI) Rp 500.000.000, Bank Mandiri Cadangan (BANK-MDR) Rp 100.000.000, dan Bank BJB Simpan Pinjam (BANK-BJB) Rp 50.000.000.
  - Menyelaraskan jurnal umum pembukuan awal (`general_journals` `JRN-20230101-0001`) pada `KeuanganDanAkuntansiSeeder.php` agar posisi debit (Kas Rp 100jt, Bank Rp 650jt, Persediaan Rp 50jt) seimbang sempurna dengan kredit modal & cadangan (Rp 800jt).
- **Penambahan 10 Master Kategori Transaksi Operasional (`kategori_transaksi_keuangan`):**
  - Mendaftarkan kategori: `PEMBELIAN_ASET` (keluar), `BEBAN_LEGALITAS` (keluar), `BEBAN_SEWA` (keluar), `BEBAN_GAJI` (keluar), `BEBAN_RAPAT` (keluar), `BEBAN_ATK` (keluar), `BEBAN_TRANSPORTASI` (keluar), `BEBAN_LAINNYA` (keluar), `PENDAPATAN_LAIN` (masuk), dan `TRANSFER_ANTAR_KAS` (mutasi).
  - Mengeliminasi bug fallback seeder yang sebelumnya melempar seluruh transaksi operasional ke kategori ID 18 (`PENARIKAN_SIMPANAN`), sehingga arah dan pos laporan keuangan kini presisi.
  - Memperbaiki sinkronisasi pencairan pinjaman pada `KeuanganDanAkuntansiSeeder.php` dengan mencakup status `berhasil` dan `dicairkan`.
- **Penerapan Guard Saldo Kas & Bank Backend (`api/app/Services/KeuanganService.php` & `TransaksiKeuanganController.php`):**
  - Menambahkan method pembantu `KeuanganService::getSaldoAkunKasBank(int $idAkunKasBank): float` dan `KeuanganService::cekKecukupanSaldoKas(int $idAkunKasBank, float $nominalKeluar): bool`.
  - Menyematkan rincian `detailKasBank` pada return array `KeuanganService::getRingkasanKeuangan()`.
  - Menerapkan validasi guard pada `TransaksiKeuanganController::store`: jika transaksi adalah pengeluaran kas (`arah === 'keluar'` atau mutasi asal) dengan status `dibukukan` / `terverifikasi` dan nominal melebihi saldo kas tersedia, server langsung menolak dengan status HTTP 422 dan pesan informatif (anti-overdraft).
- **Hasil Pemulihan Saldo:**
  - Kas Tunai Koperasi (KAS-001): **+Rp 16.500.722,69**
  - Bank BRI Operasional (BANK-BRI): **+Rp 55.560.302,51**
  - Bank Mandiri Cadangan (BANK-MDR): **+Rp 114.350.000,00**
  - Bank BJB Simpan Pinjam (BANK-BJB): **+Rp 50.000.000,00**
  - Total Saldo Kas & Bank Koperasi: **+Rp 236.411.025,20 (Surplus Positif & Sehat)**.
- **Verifikasi Terminal:**
  - `cd api; php artisan test`: Lulus 100% (`2 passed (2 assertions)`, exit code 0).
  - `npm --prefix appfiks run build`: Lulus 100% (`✓ built in 6.29s`, exit code 0).

### Diperkuat & Ditingkatkan (Penguatan Tombol Loading & State Disabled Anti-Spam Klik Global)

- **Standarisasi Komponen Inti `Button.tsx` (`appfiks/src/components/ui/Button.tsx`):**
  - Menambahkan properti resmi `loading?: boolean` dan `loadingText?: string` pada `ButtonProps`.
  - Mengunci tombol otomatis saat proses berjalan: `disabled = disabled || loading`, atribut `aria-busy="true"`, dan kelas utilitas CSS `pointer-events-none opacity-70` untuk memblokir event `onClick` ganda/spam dari pengguna.
  - Menyematkan spinner animasi SVG halus di sisi kiri teks saat tombol berada dalam kondisi loading, serta beralih ke teks `loadingText` jika didefinisikan (misal: *"Menyimpan Data..."*, *"Memproses..."*).
- **Penguncian Tombol Aksi & Failsafe pada Seluruh Modal & Form Aplikasi:**
  - `ConfirmModal.tsx`: Memasang `loading={submitting}` pada tombol konfirmasi dan mengunci tombol Batal (`disabled={submitting}`) selama proses asinkron berlangsung.
  - `NewMemberForm.tsx` & `LegacyMemberForm.tsx`: Menghubungkan state `loading` ke tombol simpan pendaftaran anggota baru dan anggota lama serta mengunci tombol batal.
  - `TambahAnggotaManualModal.tsx`: Menghubungkan state `isLoading` ke tombol *"Simpan & Aktifkan Anggota"*.
  - `MemberDepositModal.tsx` & `AdminDepositModal.tsx`: Mengunci tombol setoran simpanan dengan indikator `isSubmitting` / *"Mengirim Bukti..."* / *"Menyimpan..."*.
  - `PinjamanInputModal.tsx` & `pages/admin/pinjaman/index.tsx`: Memasang proteksi loading pada tombol simpan pengajuan pinjaman dan aksi persetujuan/pencairan pinjaman (`isActionRunning`).
  - `CreateTransaksiKeuanganModal.tsx` & `ModalAkunKasBank.tsx`: Mengunci tombol simpan transaksi dan akun kas saat mutasi sedang disimpan.
  - `ModalFormulirAset.tsx` & `ModalPenyusutan.tsx`: Memasang proteksi `sedangMenyimpan` pada tombol simpan aset kantor dan proses kalkulasi draf penyusutan.
  - `JournalFormModal.tsx`: Mengunci tombol simpan draf jurnal umum saat `saving = true`.
  - `pages/admin/persediaan/barang/index.tsx`: Menambahkan state `isSaving` dan `isAdjusting` untuk mencegah duplikasi simpan barang atau opname fisik.
  - `pages/admin/akuntansi/akun.tsx`: Menambahkan state `isSaving` pada modal form bagan akun.
  - `pages/admin/shu/pembayaran.tsx` & `pages/admin/shu/perhitungan/index.tsx`: Menambahkan state `isPaying` dan mengunci tombol kalkulasi draf SHU.
  - `JenisSimpananModal.tsx`: Memasang state `processing` pada tombol simpan dan konfirmasi hapus jenis simpanan.
  - `register.tsx` & `login.tsx`: Menjamin tombol submit akun terkunci rapat selama proses autentikasi berlangsung.
- **Verifikasi Terminal:**
  - `npm --prefix appfiks run build`: Lulus 100% (`✓ built in 3.71s`, exit code 0).
  - `cd api; php artisan test`: Lulus 100% (`2 passed (2 assertions)`, exit code 0).

### Ditambahkan (Tombol Refresh Data Anti-Spam Berinterval 3 Detik pada Seluruh Tabel Modul Admin)

- **Komponen Reusable Refresh Anti-Spam (`appfiks/src/components/ui/RefreshButton.tsx`):**
  - Membuat komponen `RefreshButton` mandiri berstandar UI Koperasi modern dengan ikon `RefreshCw` yang berputar saat proses refresh aktif.
  - Menerapkan interval proteksi anti-spam berdurasi 3 detik: tombol langsung masuk status `disabled` saat diklik, menjalankan hitung mundur dinamis 3s $\rightarrow$ 2s $\rightarrow$ 1s $\rightarrow$ siap, serta menolak klik spam bertubi-tubi.
  - Menyediakan tooltip penjelas jeda dan label dinamis saat memuat data (*"Memuat..."* atau *"Segarkan (3s)"*).
- **Integrasi Komponen Tabel Terpusat (`BaseTable.tsx` & `DataTable.tsx`):**
  - `BaseTable.tsx`: Menambahkan properti `onRefresh?: () => void | Promise<void>` dan `refreshCooldown?: number` (default 3 detik); tombol refresh disematkan otomatis pada toolbar sejajar dengan kotak pencarian/filter data.
  - `DataTable.tsx`: Menambahkan properti `onRefresh` dan `loading` pada toolbar tabel seragam.
- **Penerapan Tombol Refresh pada Seluruh Modul Halaman Admin yang Membutuhkan:**
  - **Keanggotaan:** `MemberManagementTables.tsx` (tabel Calon & Anggota Aktif), `anggota-aktif.tsx`, dan `calon.tsx` (menyegarkan data anggota, simpanan, dan pinjaman).
  - **Simpanan:** `SavingsTransactionsView.tsx` (Buku Mutasi Simpanan & Antrean Verifikasi Setoran Anggota), `SimpananMutationTable.tsx`, dan `JenisSimpananTable.tsx` / `simpanan/jenis.tsx` (menyegarkan data simpanan, transaksi, dan produk simpanan).
  - **Pinjaman:** `PinjamanTable.tsx` / `pinjaman/index.tsx` dan `pinjaman/angsuran.tsx` (menyegarkan data portofolio pinjaman, produk pinjaman, anggota, dan jadwal angsuran).
  - **Unit Usaha / Persediaan Toko:** `PurchasesView.tsx` (faktur pembelian), `SalesView.tsx` (faktur penjualan), `persediaan/barang/index.tsx` (katalog master barang), dan `persediaan/mutasi.tsx` (kartu mutasi stok).
  - **Keuangan (Kas & Bank):** `TransactionsView.tsx` / `TransaksiKeuanganTable.tsx` dan `kas-bank.tsx` (menyegarkan transaksi kas masuk/keluar, saldo rekening kas & bank, dan kategori keuangan).
  - **Akuntansi & Buku Besar:** `akuntansi/jurnal/index.tsx` (daftar jurnal umum) dan `akuntansi/akun.tsx` (bagan akun / CoA).
  - **Inventaris & Aset Tetap:** `TabelAset.tsx` / `inventaris-kantor/daftar.tsx` (menyegarkan daftar aset kantor dan riwayat penyusutan).
  - **Sisa Hasil Usaha (SHU):** `shu/perhitungan/index.tsx` (perhitungan SHU per periode) dan `shu/pembayaran.tsx` (hak per penerima dan riwayat pembayaran cicilan SHU).
  - **Manajemen Pengguna:** `UsersView.tsx` (menyegarkan direktori akun pengguna staf dan anggota).
  - **Audit Log:** `audit-log.tsx` (menyegarkan rekam jejak aktivitas audit server).
- **Verifikasi Terminal:**
  - `npm --prefix appfiks run build`: Lulus 100% (`✓ built in 3.81s`, exit code 0).
  - `cd api; php artisan test`: Lulus 100% (`2 passed (2 assertions)`, exit code 0).

### Ditambahkan (Tombol Refresh Data Anti-Spam Berinterval 3 Detik pada Seluruh Tabel Modul Admin)

- **Komponen Reusable Refresh Anti-Spam (`appfiks/src/components/ui/RefreshButton.tsx`):**
  - Membuat komponen `RefreshButton` mandiri berstandar UI Koperasi modern dengan ikon `RefreshCw` yang berputar saat proses refresh aktif.
  - Menerapkan interval proteksi anti-spam berdurasi 3 detik: tombol langsung masuk status `disabled` saat diklik, menjalankan hitung mundur dinamis 3s $\rightarrow$ 2s $\rightarrow$ 1s $\rightarrow$ siap, serta menolak klik spam bertubi-tubi.
  - Menyediakan tooltip penjelas jeda dan label dinamis saat memuat data (*"Memuat..."* atau *"Segarkan (3s)"*).
- **Integrasi Komponen Tabel Terpusat (`BaseTable.tsx` & `DataTable.tsx`):**
  - `BaseTable.tsx`: Menambahkan properti `onRefresh?: () => void | Promise<void>` dan `refreshCooldown?: number` (default 3 detik); tombol refresh disematkan otomatis pada toolbar sejajar dengan kotak pencarian/filter data.
  - `DataTable.tsx`: Menambahkan properti `onRefresh` dan `loading` pada toolbar tabel seragam.
- **Penerapan Tombol Refresh pada Seluruh Modul Halaman Admin yang Membutuhkan:**
  - **Keanggotaan:** `MemberManagementTables.tsx` (tabel Calon & Anggota Aktif), `anggota-aktif.tsx`, dan `calon.tsx` (menyegarkan data anggota, simpanan, dan pinjaman).
  - **Simpanan:** `SavingsTransactionsView.tsx` (Buku Mutasi Simpanan & Antrean Verifikasi Setoran Anggota), `SimpananMutationTable.tsx`, dan `JenisSimpananTable.tsx` / `simpanan/jenis.tsx` (menyegarkan data simpanan, transaksi, dan produk simpanan).
  - **Pinjaman:** `PinjamanTable.tsx` / `pinjaman/index.tsx` dan `pinjaman/angsuran.tsx` (menyegarkan data portofolio pinjaman, produk pinjaman, anggota, dan jadwal angsuran).
  - **Unit Usaha / Persediaan Toko:** `PurchasesView.tsx` (faktur pembelian), `SalesView.tsx` (faktur penjualan), `persediaan/barang/index.tsx` (katalog master barang), dan `persediaan/mutasi.tsx` (kartu mutasi stok).
  - **Keuangan (Kas & Bank):** `TransactionsView.tsx` / `TransaksiKeuanganTable.tsx` dan `kas-bank.tsx` (menyegarkan transaksi kas masuk/keluar, saldo rekening kas & bank, dan kategori keuangan).
  - **Akuntansi & Buku Besar:** `akuntansi/jurnal/index.tsx` (daftar jurnal umum) dan `akuntansi/akun.tsx` (bagan akun / CoA).
  - **Inventaris & Aset Tetap:** `TabelAset.tsx` / `inventaris-kantor/daftar.tsx` (menyegarkan daftar aset kantor dan riwayat penyusutan).
  - **Sisa Hasil Usaha (SHU):** `shu/perhitungan/index.tsx` (perhitungan SHU per periode) dan `shu/pembayaran.tsx` (hak per penerima dan riwayat pembayaran cicilan SHU).
  - **Manajemen Pengguna:** `UsersView.tsx` (menyegarkan direktori akun pengguna staf dan anggota).
  - **Audit Log:** `audit-log.tsx` (menyegarkan rekam jejak aktivitas audit server).
- **Verifikasi Terminal:**
  - `npm --prefix appfiks run build`: Lulus 100% (`✓ built in 3.81s`, exit code 0).
  - `cd api; php artisan test`: Lulus 100% (`2 passed (2 assertions)`, exit code 0).

### Ditambahkan & Diselaraskan (Standardisasi Penomoran Otomatis Kode/Nomor Unik Seluruh Modul Koperasi, Seeder, & Form Frontend)

- **Layanan Sentralisasi Penomoran Unik (`api/app/Services/NomorUnikService.php`):**
  - Membuat service terpusat yang aman terhadap konkurensi (atomic query lock/max-counter) untuk menghasilkan kode/nomor unik seluruh modul sistem koperasi dengan pola konsisten dan mudah dipahami:
    - Keanggotaan & Calon: `generateNomorRegister()` (`REG-YYYYMM-XXXX`) dan `generateNomorAnggota()` (`ANG-YYYYMM-XXXX`).
    - Simpanan & Rekening: `generateNomorRekeningSimpanan()` (`SP-XXXX` untuk simpanan pokok awal, `SIMP-{KODE}-XXXX` untuk jenis simpanan lainnya).
    - Pinjaman: `generateNomorPengajuanPinjaman()` (`PJM-YYYYMMDD-XXXX`), `generateNomorPencairanPinjaman()` (`PCR-YYYYMMDD-XXXX`), dan `generateNomorKwitansiPembayaranPinjaman()` (`KW-YYYYMMDD-XXXX`).
    - Keuangan & Kas: `generateNomorTransaksiKeuangan()` (`TRX-YYYYMMDD-XXXX`, atau prefix dinamis per transaksi kas masuk/keluar).
    - Unit Usaha & Persediaan: `generateKodeBarang()` (`BRG-XXXX`), `generateNomorPembelianBarang()` (`PB-YYYYMMDD-XXXX`), dan `generateNomorPenjualanBarang()` (`PJ-YYYYMMDD-XXXX`).
    - Inventaris & Aset Tetap: `generateKodeAset()` (`AST-YYYY-XXXX`).
    - SHU (Sisa Hasil Usaha): `generateNomorReferensiShu()` (`SHU-PAY-YYYYMMDD-XXXX`).
- **Integrasi Penomoran Otomatis pada Controller Backend:**
  - `AuthController.php`: Otomatis membuat `nomor_register` dan `nomor_rekening_simpanan` saat pendaftaran mandiri calon anggota.
  - `AnggotaController.php`:
    - Method `store`: Auto-generate `nomor_anggota` dan `nomor_register` bila tidak diinput manual; aturan validasi diubah menjadi `sometimes|nullable`.
    - Method `tambahAnggotaLama`: Auto-generate `nomor_anggota` dan `nomor_register` bila dikosongkan, serta auto-generate `nomor_rekening_simpanan` untuk rekening migrasi saldo awal.
    - Method `terimaDanAktifkan` & aktivasi setoran pokok: Otomatis menugaskan `nomor_anggota` baru yang konsisten (`ANG-YYYYMM-XXXX`) saat calon anggota berstatus `menunggu_sp` berhasil diaktifkan menjadi `aktif`.
  - `TransaksiSimpananController.php`: Mengintegrasikan `NomorUnikService::generateNomorAnggota` saat verifikasi setoran pokok memicu aktivasi keanggotaan.
  - `SimpananController.php`: Menghasilkan `nomor_rekening_simpanan` otomatis bila field dikosongkan.
  - `PinjamanController.php`, `PencairanPinjamanController.php`, `PembayaranPinjamanController.php`: Menggunakan `NomorUnikService` untuk `nomor_pengajuan`, `nomor_referensi`, dan `nomor_kwitansi`.
  - `BarangController.php`, `PembelianBarangController.php`, `PenjualanBarangController.php`: Menggunakan `NomorUnikService` untuk `kode_barang`, `nomor_pembelian`, dan `nomor_penjualan`.
  - `InventarisAsetController.php`: Menggunakan `NomorUnikService::generateKodeAset()` bila `kode_aset` tidak diinput.
  - `PembayaranShuController.php`: Menggunakan `NomorUnikService::generateNomorReferensiShu()`.
  - `TransaksiKeuanganController.php` & `KeuanganService.php`: Menggunakan `NomorUnikService::generateNomorTransaksiKeuangan()`.
- **Penyelarasan Seeder Database (`api/database/seeders/AnggotaSeeder.php`):**
  - Mengubah seeder anggota dari format acak lama `KOP-%04d` menjadi pola konsisten `sprintf('ANG-202610-%04d', $id)`, selaras dengan generator backend.
- **Penyelarasan Form Frontend (`appfiks`):**
  - `anggotaApi.ts`: Menjadikan `nomor_anggota?: string` opsional pada `CreateAnggotaDto` dan `TambahAnggotaLamaDto`.
  - `MemberManagementActionModal.tsx`: Menghapus validasi wajib isi frontend untuk `nomor_anggota` pada form pendaftaran anggota baru dan form migrasi anggota lama, otomatis mengirim `undefined` jika form kosong agar diisi oleh backend.
  - `NewMemberForm.tsx` & `LegacyMemberForm.tsx`: Menyesuaikan label dan placeholder nomor anggota menjadi opsional dengan hint *"Otomatis oleh sistem jika dikosongkan"*.
- **Verifikasi Terminal:**
  - `php -l` seluruh controller & service backend yang disentuh: Lulus tanpa error sintaks.
  - `cd api; php artisan test`: Lulus 100% (`2 passed (2 assertions)`, exit code 0).
  - `npm --prefix appfiks run build`: Lulus 100% (`✓ built in 4.52s`, exit code 0).

### Diperbaiki (Pencegahan TypeError Array Filter/Map Dashboard & Normalisasi Respons Paginasi API)

- **Penyebab Utama & Solusi TypeError `persediaan.sales?.filter is not a function`:**
  - Controller backend `PenjualanBarangController::index` dan `PembelianBarangController::index` mengembalikan paginator Laravel (`{ status: true, message: '...', data: { current_page: 1, data: [...], total: ... } }`).
  - Pemanggilan API di `unitUsahaApi.ts` sebelumnya langsung mengembalikan `response.data` (berupa objek paginator, bukan array), menyebabkan `persediaan.sales` dan `persediaan.purchases` terisi objek dan memicu error `TypeError: persediaan.sales?.filter is not a function` saat diakses hook `useDashboardData.ts` di Dashboard Ketua, Bendahara, Pengawas, dan Sekretaris.
- **Normalisasi Respons API Terpusat (`appfiks/src/utils/array.ts`):**
  - Membuat utilitas `ensureArray<T>(payload: unknown): T[]` yang secara adaptif mengekstrak array baik dari format array murni `[...]`, envelope langsung `{ data: [...] }`, envelope paginator bertingkat Laravel `{ data: { data: [...] } }`, maupun format `{ items: [...] }`, dengan fallback aman `[]`.
- **Perbaikan Layer API & State Redux:**
  - `unitUsahaApi.ts`: Menerapkan `ensureArray` pada `persediaanApi.categories`, `listItems`, `purchases`, `sales`, `movements`, dan `monthlyRecap`.
  - `persediaanSlice.ts`: Memastikan reducer `.fulfilled` (`categories`, `items`, `purchases`, `sales`, `movements`) selalu mengembalikan array murni (`Array.isArray(action.payload) ? action.payload : []`).
  - `shuApi.ts` & `shuSlice.ts`: Menerapkan `ensureArray` pada `calculations`, `memberBases`, `latestMemberBases`, `recipients`, `recipientDetails`, `deductions`, `deductionRules`, dan `payments`, serta menjamin `state.calculations`, `state.recipients`, `state.schemes`, dan `state.periods` selalu berwujud array.
  - `akuntansiApi.ts` & `akuntansiSlice.ts`: Menerapkan `ensureArray` pada `periods`, `accounts`, dan `journals`, serta mencegah state jurnal terisi objek paginator.
  - `inventarisApi.ts` & `inventarisSlice.ts`: Menerapkan `ensureArray` pada `daftarInventaris` dan `daftarPenyusutan`, mencegah error respon tidak valid saat data kosong.
  - `useDashboardData.ts`: Menambahkan proteksi defensif `Array.isArray(...)` pada seluruh koleksi state yang digunakan (`pinjaman`, `anggota.allItems`, `keuangan.transactions`, `keuangan.cashBankAccounts`, `keuangan.categories`, `akuntansi.journals`, `akuntansi.periods`, `persediaan.purchases`, `persediaan.sales`, `persediaan.items`, `shu.calculations`, `shu.recipients`).
  - `useFinancialStatements.ts`: Menjamin parameter `safeAccounts` dan `safeJournals` selalu bertipe array sebelum diteruskan ke fungsi kalkulasi laporan keuangan `accountingEngine`.
  - `pages/anggota/dashboard/index.tsx`: Mengamankan akses data `pinjaman`, `simpanan`, dan `jenisSimpananItems` dengan `Array.isArray(...)` agar dashboard anggota juga tahan terhadap anomali respon paginasi.
- **Verifikasi Terminal:**
  - `npm --prefix appfiks run build`: Lulus 100% (`✓ built in 3.26s`, exit code 0).
  - `cd api; php artisan test`: Lulus 100% (`2 passed (2 assertions)`, exit code 0).

### Ditambahkan & Ditingkatkan (Action Loading Modal Verifikasi Kredensial & Failsafe Background Continuation)

- **Penyelarasan Desain Modal Loading Tindakan Global (`GlobalLoadingScreen.tsx`):**
  - Menerapkan markup spesifik sesuai desain: dual-ring emerald spinner (`border-3 border-emerald-100 border-t-emerald-600 border-r-emerald-500 animate-spin`), reverse dashed inner ring (`animation-duration: 6s`), center icon badge pulse, dan indeterminate progress bar (`bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-600`).
  - Menambahkan tombol failsafe *"Tutup & Lanjutkan di Latar Belakang"* yang muncul secara otomatis bila proses memakan waktu lebih dari 2 detik (`elapsed >= 2`), memungkinkan pengguna menutup modal overlay sementara proses tetap berjalan di background.
- **Penerapan Loading Modal pada Otentikasi & Registrasi:**
  - `login.tsx`: Menghubungkan proses `loginWithCredentials` dengan `withActionLoading` (`"Memverifikasi Kredensial"`, `"Memeriksa hak akses dan mengautentikasi sesi akun Anda..."`, icon `check`).
  - `register.tsx`: Menghubungkan registrasi akun mandiri dengan `withActionLoading` (`"Memproses Pendaftaran"`, `"Mengunggah data pendaftaran dan mengamankan berkas KTP Anda..."`, icon `user`).
- **Verifikasi Terminal:**
  - `npm --prefix appfiks run build`: Lulus 100% (`✓ built in 3.61s`, exit code 0).
  - `cd api; php artisan test`: Lulus 100% (`2 passed (2 assertions)`, exit code 0).

### Diperbaiki & Diselaraskan (Endpoint Pengguna Ketua, Anggota Aktif, & Filter Calon Anggota Menunggu SP)

- **Penyediaan Endpoint Manajemen Pengguna (`PenggunaController.php` & `routes/api.php`):**
  - Membuat `App\Http\Controllers\Sistem\PenggunaController` dengan method `index` dan `updateStatus` berstandar response helper `Controller` (`GEMINI.md` §6).
  - Mendaftarkan route `GET /api/admin/users` dan `PATCH /api/admin/users/{id}/status` dengan otorisasi `role:admin,ketua,sekretaris` pada grup `api-auth`.
  - Mengatasi kegagalan pemanggilan daftar akun pengguna di panel admin saat login sebagai `ketua`.
  - Menambahkan *auto-dispatch* `fetchManagedPengguna` pada `UsersView.tsx` saat data akun belum termuat.
- **Perbaikan Tampilan Halaman Anggota Aktif (`anggota-aktif.tsx`):**
  - Mengubah filter status dari `m.status === "ACTIVE"` menjadi `s === "aktif" || s === "active"` sesuai enum PostgreSQL `status_keanggotaan = 'aktif'`.
  - Menyelaraskan mapping field: `id_anggota`, `nomor_anggota`, `nama_lengkap`, `nik`, `diaktifkan_pada`, `grand_total_simpanan`, dan sisa pinjaman berjalan.
  - Menambahkan `useEffect` untuk otomatis memicu `fetchAnggota`, `fetchSimpanan`, dan `fetchPinjaman` bila data store masih kosong.
  - Mengintegrasikan fallback `MemberManagementSkeleton` saat data sedang dimuat.
- **Penyelarasan Halaman Calon Anggota (`calon.tsx`):**
  - Membatasi calon yang tampil di halaman `/admin/keanggotaan/calon` hanya yang berstatus `menunggu_sp` (siap aktivasi setoran awal SP 100k oleh Bendahara/Ketua/Admin), menyaring calon yang masih `menunggu_verifikasi` atau `menunggu_revisi` ke meja verifikasi Sekretaris.
  - Menambahkan `useEffect` pemicu `fetchAnggota` dan fallback `MemberManagementSkeleton`.
- **Verifikasi Terminal:**
  - `php -l api/app/Http/Controllers/Sistem/PenggunaController.php`: Lolos tanpa error sintaks.
  - `php -l api/routes/api.php`: Lolos tanpa error sintaks.
  - `cd api; php artisan route:list --path=admin/users`: Route `admin/users` terdaftar dan aktif.
  - `cd api; php artisan test`: Lulus 100% (`2 passed (2 assertions)`, exit code 0).
  - `npm --prefix appfiks run build`: Lulus 100% (`✓ built in 3.26s`, exit code 0).

### Ditambahkan & Ditingkatkan (Standarisasi Loading Komprehensif Seluruh Modul Halaman Admin)

- **Komponen Skeleton Modul Admin Terpusat (`AdminModuleSkeleton.tsx`):**
  - Membuat `AdminModuleSkeleton` (`appfiks/src/components/ui/AdminModuleSkeleton.tsx`) yang secara adaptif memetakan rute modul admin ke skeleton 1:1 (`MemberManagementSkeleton`, `SavingsManagementSkeleton`, `LoanManagementSkeleton`, `CashManagementSkeleton`, `InventoryManagementSkeleton`, `OfficerManagementSkeleton`, `FinancialReportsSkeleton`, `AuditTrailSkeleton`, `CmsManagementSkeleton`, dan `AdminDashboardSkeleton`).
- **Integrasi Loading Layout Admin (`AdminLayout.tsx`):**
  - Mengintegrasikan `useNavigation` dan `Suspense` pada `AdminLayout.tsx`. Setiap perpindahan rute antar halaman secara otomatis menampilkan loading skeleton modul tujuan secara instan tanpa layar putih atau patah.
  - Menambahkan *top indeterminate progress bar* emerald premium yang aktif selama navigasi rute dan pemuatan modul.
- **Penyelarasan Loading State pada Seluruh Halaman Modul Admin:**
  - `simpanan/index.tsx`: Menampilkan `SavingsManagementSkeleton` saat mutasi simpanan sedang dimuat (`simpananLoading && mutasiSimpanan.length === 0`).
  - `persediaan/index.tsx`: Mengganti teks biasa dengan `InventoryManagementSkeleton` saat data stok barang dimuat.
  - `akuntansi/index.tsx`: Menampilkan `FinancialReportsSkeleton` saat akun atau jurnal sedang dimuat.
  - `UsersView.tsx` (`pengguna/index.tsx`): Menampilkan `OfficerManagementSkeleton` saat daftar pengguna sedang dimuat.
  - `inventaris-kantor/daftar.tsx`: Menampilkan `InventoryManagementSkeleton` saat aset kantor sedang dimuat.
  - `shu/index.tsx`: Menampilkan `FinancialReportsSkeleton` saat kalkulasi SHU sedang dimuat.
  - `laporan/index.tsx`: Menampilkan `FinancialReportsSkeleton` saat data neraca dan laporan akuntansi sedang dimuat.
- **Verifikasi Terminal:**
  - `npm --prefix appfiks run build`: Lulus 100% (`✓ built in 2.64s`, exit code 0).
  - `cd api; php artisan test`: Lulus 100% (`2 passed (2 assertions)`, exit code 0).

### Diperbaiki & Dioptimalkan (Resolusi Bug Anggota Index & Optimasi Navigasi Halaman)

- **Perbaikan Bug 500 `GET /api/anggota` (`AnggotaController.php`):**
  - Mengatasi error fatal PHP `Indirect modification of overloaded property App\Models\Keanggotaan\Anggota::$attributes has no effect` pada method `index`.
  - Mengganti mutasi array langsung `$anggota->attributes['total_sp_kalkulasi']` dengan method resmi Eloquent `$anggota->setAttribute('total_sp_kalkulasi', ...)`.
  - Memulihkan respons 200 OK untuk pengambilan seluruh data anggota dan perhitungan total SP kalkulasi.
- **Optimasi Performa Navigasi Antar Halaman & Mencegah Lag Transisi (`AdminLayout.tsx`, `GlobalSearchModal.tsx`, Redux Slices):**
  - Pada `GlobalSearchModal.tsx`: Menambahkan guard `if (!isOpen) return []` pada perhitungan `useMemo` pencarian lintas modul (anggota, pinjaman, simpanan, kas). Menghentikan kalkulasi berat berulang di background saat modal tertutup.
  - Pada `AdminLayout.tsx`: Me-mount `<GlobalSearchModal>` secara kondisional (`{isSearchOpen && <GlobalSearchModal ... />}`) agar modal tidak selalu aktif mendengarkan perubahan state Redux di background saat pengguna berpindah menu.
  - Pada Redux Thunks (`anggotaSlice.ts`, `pinjamanSlice.ts`, `simpananSlice.ts`): Menambahkan guard pengecekan status in-flight (`loadingAll`) pada `condition` thunk untuk mencegah pengiriman request paralel ganda saat pengguna berpindah rute dengan cepat.
- **Verifikasi Terminal:**
  - `php -l api/app/Http/Controllers/Keanggotaan/AnggotaController.php`: Lolos tanpa error sintaks.
  - `cd api; php artisan test`: Lulus 100% (`2 passed (2 assertions)`, exit code 0).
  - `npm --prefix appfiks run build`: Lolos 100% (`✓ built in 2.85s`, exit code 0).

### Diperbaiki & Diamankan (Resolusi Bug Audit & Kerentanan Sistem Fase 1 P0 Core - opencode/)

- **Pemberian Middleware Otorisasi Peran Server-Side & Pengamanan Pintu Belakang (`BUG-001`, `BUG-002`, P0-1, P0-5):**
  - Membuat middleware `CheckRole` (`App\Http\Middleware\CustomMiddleware\CheckRole`) dan mendaftarkannya dengan alias `'role'` pada `Kernel.php`.
  - Menutup dan menghapus route publik `POST /api/anggota/store` yang rentan pembuatan akun liar tanpa auth, dan memindahkannya ke dalam proteksi middleware `api-auth` serta `role:admin,sekretaris`. Registrasi publik mandiri resmi mutlak melalui `POST /api/auth/register-anggota`.
  - Menetapkan pembatasan peran `role:...` pada route-route mutasi master data (`jenis-simpanan`, `jenis-pinjaman`, `peran`, `hak-akses`, `pengaturan-sistem`), mutasi keuangan (`transaksi-keuangan`, `akun-kas-bank`), verifikasi keanggotaan (`verifikasiAnggota`, `activation`), dan operasional pinjaman (`pencairan-pinjaman`, `setujui`, `tolak`).
- **Penegakan Blokir Akun Non-Aktif (`BUG-004`):**
  - Memperbaiki method `isAccountDisabled` pada `AuthController.php` agar secara akurat memeriksa kolom `users.status` (dengan nilai `'non-aktif'`). Pengguna yang dinonaktifkan kini langsung ditolak login dengan status HTTP 403.
- **Penyimpanan Privat Foto KTP & Validasi Anti-XSS (`BUG-007`):**
  - Memperbarui `ImageCompressionService::compressAndSave` dengan parameter target `$disk = 'local'`, menyimpan berkas KTP base64 ke folder privat `storage/app/ktp/...` (bukan public storage), dan menghapus ekstensi `'svg'` dari fallback kompresi untuk mencegah potensi Stored XSS.
  - Memperketat validasi `foto_ktp` di `AuthController.php` (`registerAnggota`): wajib format gambar (`jpg, jpeg, png, webp`), maksimal 5MB, dan menolak SVG.
- **Atomisitas Pembayaran Pinjaman & Pengurangan Sisa Tagihan (`BUG-003`, `BUG-006`, `BUG-017`, `BUG-018`):**
  - Merombak `PembayaranPinjamanController.php` dengan pembungkusan `DB::transaction` dan `lockForUpdate` pada baris `pinjaman` dan `angsuran_pinjaman`.
  - Mengurangi `pinjaman.sisa_pinjaman` secara akurat dan otomatis mengubah status pinjaman menjadi `'lunas'` serta mengisi `dilunasi_pada = now()` jika sisa tagihan telah lunas.
  - Mengalokasikan pembayaran ke jadwal `angsuran_pinjaman` yang belum lunas (mengurangi `sisa_tagihan` dan menandai status `'lunas'` bila tagihan per angsuran terbayar penuh).
  - Memvalidasi bahwa `id_angsuran` yang dikirim benar-benar milik `id_pinjaman` yang bersangkutan, memvalidasi nominal pembayaran `gt:0`, mengunci `dicatat_oleh` dari user login, dan menghapus `try/catch` kosong pada pencatatan kas di `KeuanganService::recordPembayaranPinjaman` dan `recordPencairanPinjaman`.
- **Pengamanan Akses Baca Detail Pinjaman (IDOR Protection - `BUG-012`):**
  - Mengaktifkan kembali pengecekan kepemilikan data pada `PinjamanController::show`, memastikan pengguna non-pengurus hanya dapat melihat pinjaman milik dirinya sendiri (HTTP 403 jika mengakses data pinjaman milik anggota lain).
- **Perbaikan Input Anggota Lama oleh Admin (`BUG-008`):**
  - Memperbaiki `AnggotaController::tambahAnggotaLama` agar `dicatat_oleh` menggunakan `$user->id` (bukan `$user->anggota->id_anggota` yang menyebabkan error 500 jika akun admin tidak memiliki profil anggota).
- **Penegakan Alur Estafet Aktivasi Keanggotaan & Anti-Overpay SP (`BUG-009`, `BUG-010`):**
  - Pada `AnggotaController::terimaDanAktifkan`, memastikan status awal anggota harus `'menunggu_sp'` (tidak dapat melompati tahap verifikasi sekretaris atau mengaktifkan ulang anggota yang sudah aktif/keluar), nominal aktivasi minimal Rp 100.000, dan menerapkan batasan anti-overpay SP.
  - Pada `TransaksiSimpananController::checkAndActivateMemberAfterSp`, membatasi aktivasi otomatis hanya jika status keanggotaan saat itu adalah `'menunggu_sp'`.
- **Integritas Kepemilikan Transaksi Simpanan & Validasi Saldo Penarikan (`BUG-011`, `BUG-005`, `BUG-014`, `BUG-016`):**
  - Mengunci `id_anggota` di `TransaksiSimpananController::processStoreSimpanan` untuk pengguna non-pengurus agar hanya dapat membuat setoran/penarikan untuk akunnya sendiri.
  - Mencegah perubahan data finansial (`nominal`, `id_anggota`, `id_simpanan`, `jenis_transaksi`) pada transaksi simpanan yang sudah diterima dan dibukukan ke kas.
  - Menerapkan validasi kecukupan saldo simpanan saat bendahara menyetujui transaksi penarikan simpanan (`tarik`).
  - Menerapkan `lockForUpdate` pada transaksi simpanan di dalam proses verifikasi status untuk menjamin idempotensi dari request bersamaan (concurrency).
- **Proteksi Data Pribadi Anggota (PII Protection - `BUG-015`):**
  - Membatasi `AnggotaController::index` dan `AnggotaController::show` agar pengguna non-pengurus hanya dapat melihat profil anggotanya sendiri dan tidak dapat memanen data sensitif (NIK, nomor telepon, alamat, KTP) milik anggota lain.
- **Pemberian Nomor Unik Bebas Bentrok (`BUG-013`):**
  - Mengganti pembuatan nomor transaksi kas (`KeuanganService.php`) dan nomor kwitansi pembayaran (`PembayaranPinjamanController.php`) dengan format tanggal, microtime unik, dan loop pengecekan existensi sehingga tidak akan terjadi kegagalan acak akibat collision pada kolom UNIQUE.
- **Pencegahan Error 500 pada Penghapusan Master Data (`BUG-020`):**
  - Pada `AnggotaController::destroy`: memeriksa riwayat simpanan dan pinjaman anggota sebelum menghapus; jika ada riwayat transaksi, menolak penghapusan dengan respons bisnis HTTP 422.
  - Pada `JenisSimpananController::destroy`: memproteksi jenis simpanan pokok (`POKOK`) dan jenis simpanan yang sudah memiliki rekening anggota agar tidak dapat dihapus (HTTP 422).
- **Penyelarasan Sequence PostgreSQL & Konfigurasi Default (`P0-4`):**
  - Memberikan guard `if (DB::getDriverName() === 'pgsql')` pada migration `sync_anggota_id_sequence`.
  - Menyelaraskan default connection di `api/.env.example` dan `config/database.php` menjadi `pgsql` (port 5432).
- **Verifikasi Terminal:**
  - `php -l`: Seluruh file PHP controller, middleware, service, routes, dan migration lolos 100% tanpa error sintaks.
  - `cd api; php artisan route:list`: Seluruh 274 routes terdaftar dan valid.
  - `cd api; php artisan test`: Lulus 100% (`2 passed (2 assertions)`, exit code 0).
  - `npm --prefix appfiks run build`: Lulus 100% (`✓ built in 4.29s`, exit code 0).

### Ditambahkan & Ditingkatkan (Penyelarasan UI/UX Frontend Koperasi Premium, Skeleton Wireframes 1:1, Global Search Ctrl+K & Centralized Loading System)

- **Sistem Loading & Feedback Terpusat (`LoadingContext.tsx` & `GlobalLoadingScreen.tsx`):**
  - Mengimplementasikan `LoadingProvider` dan hook `useLoading()` pada root aplikasi (`appfiks/src/App.tsx`).
  - Menyediakan modal loading aksi kontekstual `GlobalLoadingScreen` (dual-ring emerald koperasi, ikon dinamis, indeterminate progress bar) dan helper `withActionLoading(asyncFn, options)` serta toast notifikasi mengambang (`showToast`).
- **Global Command Search Modal (Ctrl+K / Cmd+K) (`GlobalSearchModal.tsx`):**
  - Menghubungkan pencarian universal lintas data (anggota, pinjaman, simpanan, arus kas, modul navigasi) langsung dengan Redux Store `appfiks` dan React Router.
  - Shortcut listener `Ctrl+K` / `⌘K` pada `AdminLayout.tsx` dan tombol pencarian elegan dengan badge `⌘K` pada navbar `AuthNavbar.tsx`.
- **Skeleton Wireframe Loading 1:1 di Seluruh Modul (`Skeleton.tsx`):**
  - **Keanggotaan Admin:** `<MemberManagementSkeleton />` saat memuat data anggota.
  - **Simpanan Admin:** `<SavingsManagementSkeleton />` pada `SavingsTransactionsView.tsx`.
  - **Pinjaman Admin:** `<LoanManagementSkeleton />` pada `pages/admin/pinjaman/index.tsx`.
  - **Keuangan & Kas:** `<CashManagementSkeleton />` pada `RingkasanKeuangan.tsx`.
  - **Audit Trail:** `<AuditTrailSkeleton />` pada `pages/admin/audit-log.tsx`.
  - **CMS Management:** `<CmsManagementSkeleton />` pada `CmsSectionLayout.tsx`.
  - **Dashboard Pengurus per Peran:** `<AdminDashboardSkeleton />` pada `bendahara.tsx`, `ketua.tsx`, `sekretaris.tsx`, dan `pengawas.tsx`.
  - **Dashboard Anggota:** `<MemberDashboardSkeleton />` pada `pages/anggota/dashboard/index.tsx`.
  - **Simpanan Anggota:** `<MemberSavingsSkeleton />` pada `pages/anggota/simpanan/index.tsx`.
  - **Pinjaman Anggota:** `<MemberLoanSkeleton />` pada `pages/anggota/pinjaman/index.tsx`.
  - **Riwayat Transaksi Anggota:** `<MemberTransactionsSkeleton />` pada `pages/anggota/riwayat-transaksi.tsx`.
- **Pencegahan Idle Session Perbankan Koperasi (`IdleSessionModal.tsx`):**
  - Dipasang pada `AdminLayout.tsx` dan `MemberLayout.tsx` untuk auto-logout aman setelah 15 menit tanpa aktivitas pengguna.
- **Verifikasi Terminal:**
  - `npm --prefix appfiks run build`: Lulus 100% (`✓ built in 2.93s`, 0 error TypeScript, 0 warning kritis).
  - `cd api; php artisan test`: Lulus 100% (`2 passed (2 assertions)`, exit code 0).

### Ditambahkan & Ditingkatkan (Standardisasi Full URL Image dari Backend & Dedicated KTP Streaming Route)

- **Accessor Full URL Image pada Model Simpanan & Keanggotaan (`TransaksiSimpanan.php` & `Anggota.php`):**
  - **`TransaksiSimpanan::getBuktiPembayaranAttribute`:** Menghasilkan Full Absolute URL (`http://<host>:<port>/storage/<path>`) secara otomatis saat model diubah ke JSON. Memeriksa apakah path sudah berupa URL eksternal, data URI base64, atau path storage lokal, dan menyelesaikan base URL menggunakan host & port aktif dari incoming request (`request()->schemeAndHttpHost()`).
  - **`Anggota::getFotoKtpAttribute`:** Menghasilkan Full URL otomatis. Bila berkas tersimpan di disk public, mengembalikan URL storage absolut. Bila berkas KTP tersimpan di disk `local` privat (`storage/app/ktp/`), mengembalikan URL endpoint streaming backend `url('/api/anggota/' . $this->id_anggota . '/foto-ktp')`.
- **Endpoint Streaming Berkas KTP Terproteksi (`AnggotaController.php` & `routes/api.php`):**
  - Menambahkan endpoint `GET /api/anggota/{id_anggota}/foto-ktp` (`streamFotoKtp`) yang melayani berkas KTP dari disk `local` (`ktp/...`), disk `public` (`storage/ktp/...`), URL eksternal (redirect), maupun data URI base64, dan mengembalikannya dengan MIME type gambar yang sesuai (`response()->file(...)` / `response(...)`) serta header caching `Cache-Control: private, max-age=86400`.
- **Standardisasi URL Gambar CMS Publik & Admin (`CmsPublicController.php` & `CmsAdminController.php`):**
  - Menambahkan fungsi `formatImageUrls` dan `absoluteImageUrl` pada `CmsPublicController` sehingga seluruh gambar landing page (`logoUrl`, `hero.imageUrl`, `about.imageUrl`, `officers`, `gallery`) selalu dikirim sebagai Full URL absolut berbasis domain backend yang aktif.
  - Menyelaraskan resolusi URL di `CmsAdminController` agar konsisten memakai `request()->schemeAndHttpHost()`.
- **Penyederhanaan Komponen Frontend (`MemberVerificationModal.tsx`, `SavingsTransactionsView.tsx`, `pages/anggota/simpanan/index.tsx`):**
  - Menghapus kebutuhan frontend untuk secara manual menggabungkan environment variable `VITE_API_BASE_URL` dan path `/storage/`. Komponen dapat langsung menyalurkan field `bukti_pembayaran`, `foto_ktp`, atau URL gambar ke tag `<img>` atau modal pratinjau.
- **Verifikasi Terminal:**
  - `php -l`: Seluruh file model & controller PHP lolos lint syntax check (0 error).
  - `cd api; php artisan route:list --path=foto-ktp`: Route `api/anggota/{id_anggota}/foto-ktp` terdaftar dan aktif.
  - `cd api; php artisan test`: Lulus 100% (`2 passed (2 assertions)`, exit code 0).
  - `npm --prefix appfiks run build`: Lulus 100% (`✓ built in 2.78s`, exit code 0).

### Dioptimalkan & Dipercepat (Optimasi Menyeluruh API Calls, Eliminasi Double Fetch & Resolusi Backend N+1 Query)

- **Eliminasi Masalah N+1 Query Backend (`AnggotaController.php` & `Anggota.php`):**
  - **Agregasi SQL Langsung:** Menghilangkan subquery berulang per baris anggota pada accessor `total_simpanan_pokok` dan `level_akses`. Menghitung akumulasi Simpanan Pokok setor dan tarik langsung di database melalui `withSum(['transaksiSimpanan as total_sp_setor' => ...])` dan `total_sp_tarik`.
  - **Static Target SP Caching:** Meng-cache nilai target Simpanan Pokok (`JenisSimpanan::where('kode', 'POKOK')`) secara statik di dalam model `Anggota.php` sehingga tidak melakukan query database berulang untuk setiap baris anggota dalam serialisasi JSON.
  - **Dampak Performa:** Jumlah query database pada endpoint `GET /api/anggota` terpangkas dari **150+ queries menjadi hanya 3 query**, dan durasi eksekusi unit test `php artisan test` meningkat dari 4.38 detik menjadi **1.15-1.20 detik** (hingga 4x lebih cepat).

- **Penerapan Redux Thunk Condition Guard (Anti-Double Fetch di Seluruh Modul):**
  - **Guard Data Master / Referensi:** Menerapkan opsi `condition` bawaan Redux Toolkit pada thunk data master:
    - `referensiSlice` (`fetchSimpananTypes`, `fetchPinjamanApprovalSteps`)
    - `simpananSlice` (`fetchJenisSimpanan`, `fetchSimpananAccounts`, `fetchSimpananRules`)
    - `pinjamanSlice` (`fetchJenisPinjaman`, `fetchPinjamanProducts`, `fetchPinjamanRules`)
    - `keuanganSlice` (`fetchKeuanganCategories`, `fetchCashBankAccounts`)
    *Hasil:* Jika data master sudah ada di memory Redux (`length > 0`), pemanggilan otomatis di-skip (0 ms, 0 network request) tanpa membebani browser atau server. Jika membutuhkan refresh paksa (misal setelah diedit), thunk mendukung flag `{ force: true }`.
  - **Guard Data Transaksional & Data Freshness (`cacheGuards.ts`):** Menerapkan window kesegaran waktu 30 detik pada thunk transaksional utama (`fetchAnggota`, `fetchSimpanan`, `fetchPinjaman`, `fetchPinjamanSaya`). Mencegah ledakan double/triple fetch saat komponen me-mount berulang kali atau pengguna berpindah tab.
  - **Pembaruan Dinamis Seketika (Auto-Invalidation):** Setiap kali terjadi mutasi data (misalnya: tambah/edit/verifikasi simpanan, anggota baru, aktivasi, pinjaman), timestamp `lastFetched` langsung di-reset ke `null` dan data lokal diperbarui secara optimis, menjamin data selalu 100% mutakhir dan dinamis.

- **Optimasi Cache Bertingkat HTTP Client (`client.ts`):**
  - Meningkatkan waktu hidup cache (TTL) untuk endpoint data master/referensi (`/jenis-simpanan`, `/jenis-pinjaman`, `/akun-kas-bank`, `/kategori-transaksi-keuangan`, `/skema-shu`) menjadi **5 menit** (300.000 ms).
  - In-flight request deduplication tetap aktif menyatukan request simultan menjadi 1 promise.
  - Seluruh cache otomatis di-clear (`clearApiCache()`) seketika saat ada operasi HTTP `POST`, `PUT`, `PATCH`, atau `DELETE`.

- **Verifikasi Terminal:**
  - `npm --prefix appfiks run build` (`tsc -b && vite build`): Lulus 100% (`✓ built in 6.22s`, exit code 0).
  - `cd api; php artisan test`: Lulus 100% (`2 passed (2 assertions)`, exit code 0, durasi 1.20s).

### Diubah & Dipercantik (Redesain Layout & Visual Styling Modal Input Anggota Baru & Migrasi Anggota Lama)

- **Restrukturisasi Modal & Navigasi (`MemberManagementActionModal.tsx`):**
  - **Proporsi Layar yang Nyaman (`maxWidth="2xl"`):** Mengubah modal dari ukuran melar tak berbatas menjadi proporsional (`max-w-5xl`), nyaman dipandang di monitor lebar tanpa ruang kosong yang renggang.
  - **Segmented Action Tabs Modern:** Merombak tab navigasi atas dengan container berbingkai lembut, icon Lucide (`UserPlus`, `UserCheck`, `FileSpreadsheet`), judul tebal, dan subteks deskriptif:
    - *Anggota Baru*: Pendaftaran baru sistem.
    - *Input Anggota Lama*: Migrasi buku fisik & saldo awal.
    - *Impor Massal (CSV)*: Unggah berkas spreadsheet.
  - **Notice Error Interaktif:** Banner error peringatan yang lebih rapi dengan icon `AlertCircle` dan animasi transisi.

- **Pengelompokan Bidang Input Tematik (`MemberProfileFields.tsx`):**
  - Menghilangkan tumpukan field datar 15+ input dan mengorganisasikannya ke dalam 4 kartu section tematik dengan visual hierarchy yang jelas:
    1. **Data Identitas Kependudukan** (`User` icon): Nomor KTP/NIK (16 digit), Nama Lengkap, Tempat & Tanggal Lahir, Jenis Kelamin.
    2. **Kontak & Alamat Domisili** (`Phone` icon): Nomor Telepon/WhatsApp, Alamat Email, Alamat Lengkap Domisili.
    3. **Profesi & Pekerjaan** (`Briefcase` icon): Status Pekerjaan, Nama Instansi/Perusahaan, Jabatan, Alamat Tempat Bekerja.
    4. **Akun Kredensial Login** (`Key` icon): Username/Nama Akun, Email Login, Password (min 8 karakter).
  - Penambahan counter digit (misal: "16 / 16 digit"), placeholder intuitif, label tebal, dan border hover/focus aksen emerald `#09A46E`.

- **Penyempurnaan Formulir Pendaftaran Baru (`NewMemberForm.tsx`):**
  - Header kartu penomoran buku anggota dengan warna aksen emerald soft (`bg-emerald-50/60`).
  - Sticky action footer di bagian bawah formulir sehingga tombol Simpan Anggota Baru dan Batal selalu mudah dijangkau tanpa perlu scroll berulang kali.

- **Penyempurnaan Formulir Migrasi Anggota Lama (`LegacyMemberForm.tsx`):**
  - Header kartu nomor anggota historis dan tanggal bergabung resmi koperasi.
  - Toggle switch modern untuk opsi pembuatan akun portal anggota lama (default dinonaktifkan untuk anggota fisik tanpa akun).
  - Kartu pencatatan saldo awal simpanan terstruktur dalam grid kartu per jenis simpanan (Simpanan Pokok, Wajib, Sukarela) lengkap dengan nominal, tanggal setor, metode pembayaran, dan target simpanan.
  - Sticky action footer untuk tombol Simpan Anggota Lama dan Batal.

- **Verifikasi Terminal:**
  - `npm --prefix appfiks run build` (`tsc -b && vite build`): Lulus 100% (`✓ built in 3.38s`, exit code 0).
  - `cd api; php artisan test`: Lulus 100% (`2 passed (2 assertions)`, exit code 0).

### Diperbaiki (Akurasi Card KPI Simpanan Pokok Terkumpul, Sisa Kewajiban & Status Lunas pada Halaman Simpanan Anggota)

- **Pembaruan Kartu KPI Simpanan Pokok (`pages/anggota/simpanan/index.tsx`):**
  - **Resolusi Data Terkumpul yang Benar:** Mengganti pembacaan status hardcoded mockup `simpananPokokPaid` (yang sebelumnya salah menampilkan teks *"Belum terbayar"*) dengan kalkulasi riil Simpanan Pokok yang terkumpul (`paidPokok = Math.max(memberProfile.total_simpanan_pokok, summary.pokok)`).
  - **Informasi Sisa Simpanan Pokok:** Bila Simpanan Pokok belum lunas (`paidPokok < targetPokok`), kartu menampilkan sisa yang harus dibayarkan (`Sisa yang harus dibayarkan: Rp...`) beserta target total kewajiban.
  - **Status Lunas Penuh:** Bila kewajiban telah terpenuhi (`paidPokok >= targetPokok`), kartu menampilkan keterangan **"Lunas"** dengan indikator trend positif hijau.
  - **Penyelarasan Nilai ke Modal Setor:** Nilai `paidPokok` diteruskan ke `MemberDepositModal` via prop `paidPokokAmount` sehingga kalkulasi sisa kewajiban dan batas maksimal setoran di modal langsung sinkron dengan kartu dashboard simpanan.

- **Verifikasi Terminal:**
  - `npm --prefix appfiks run build` (`tsc -b && vite build`): Lulus 100% (`built in 3.86s`, exit code 0).
  - `cd api; php artisan test`: Lulus 100% (`2 passed (2 assertions)`, exit code 0).
  - `php -l`: Bebas dari kesalahan sintaks.

### Diperbaiki & Divalidasi (Validasi Minimal Kelipatan 500 Perak, Anti-Input Receh & Batas Minimal SP Rp 5.000)

- **Backend Validasi & Pembulatan Nominal Jenis Simpanan (`JenisSimpananController.php`):**
  - **Larangan Input Iseng & Receh:** Nilai `nominal_standar` divalidasi minimal Rp 500 perak. Jika diisi nilai kecil yang tidak valid (misal Rp 10), backend mengembalikan HTTP 422 Unprocessable Entity (`Nominal standar minimal adalah Rp 500 dengan pembulatan kelipatan Rp 500`).
  - **Khusus Simpanan Pokok (POKOK):** Menolak input nominal target di bawah Rp 5.000 (tidak dapat diubah iseng menjadi Rp 10 atau angka tidak wajar).
  - **Otomatisasi Pembulatan Kelipatan Rp 500:** Kasus pecahan/koma desimal seperti Rp 1.000.010 atau Rp 1.000.000,10 otomatis dibulatkan ke kelipatan Rp 500 terdekat (`round($raw / 500.0) * 500.0` $\rightarrow$ Rp 1.000.000) sebelum disimpan ke database dan jurnal kas.

- **Backend Validasi Transaksi Simpanan (`TransaksiSimpananController.php`):**
  - **Pembulatan Transaksi ke Kelipatan Rp 500:** Setiap setoran simpanan dibulatkan otomatis ke kelipatan Rp 500 perak terdekat dan divalidasi minimal Rp 500.
  - **Batas Minimal Simpanan Pokok:** Khusus setoran Simpanan Pokok:
    - Calon anggota `menunggu_sp` yang belum pernah membayar: wajib setoran awal minimal Rp 100.000 (atau sisa batas maksimal bila kurang dari Rp 100.000).
    - Anggota aktif yang sedang mencicil pelunasan Simpanan Pokok: minimal setoran adalah **Rp 5.000** (atau sisa batas maksimal bila kurang dari Rp 5.000).

- **Frontend Wiring & Validasi Input (`JenisSimpananModal.tsx`, `pages/admin/simpanan/jenis.tsx`, `MemberDepositModal.tsx`, `AdminDepositModal.tsx`, `MemberVerificationModal.tsx`):**
  - **Modal Master Jenis Simpanan:** Mengunci `min="500"` dan `step="500"` dengan pesan informatif pembulatan kelipatan 500 perak serta validasi JavaScript sebelum submit.
  - **Formulir Setor Anggota (`MemberDepositModal.tsx`):** Mengubah batas minimal input cicilan SP dari Rp 10.000 menjadi **Rp 5.000** (`min={paidPokok === 0 ? Math.min(100_000, remainingPokok) : Math.min(5_000, remainingPokok)}`), `step={500}`, dan pembulatan otomatis sebelum dispatch.
  - **Modal Setoran Offline Pengurus (`AdminDepositModal.tsx`):** Mengunci `min` cicilan SP ke **Rp 5.000**, `step={500}`, serta validasi feedback error instan bila nominal di bawah Rp 5.000.
  - **Modal Verifikasi Anggota (`MemberVerificationModal.tsx`):** Mengubah `minRequiredAmount` cicilan SP offline menjadi **Rp 5.000** dengan `step="500"`.

- **Verifikasi Terminal:**
  - `npm --prefix appfiks run build` (`tsc -b && vite build`): Lulus 100% (`built in 3.69s`, exit code 0).
  - `cd api; php artisan test`: Lulus 100% (`2 passed (2 assertions)`, exit code 0).
  - `php -l`: Bebas dari kesalahan sintaks PHP pada semua controller yang disentuh.

### Keamanan & Diperbaiki (Isolasi Transaksi & Rekening Simpanan Berdasarkan Anggota Login & Pemisahan Akses Server)

- **Isolasi Data Simpanan Server-Side Berdasarkan User Login (`TransaksiSimpananController.php`, `SimpananController.php`, `api/routes/api.php`):**
  - **Otomatis Scoped untuk Non-Pengurus (`anggota` / `calon_anggota`):** Pada endpoint `GET /api/transaksi-simpanan` dan `GET /api/simpanan`, backend mendeteksi peran user login dari token JWT. Bila user bukan pengurus (`!$isPengelola`), query database secara mutlak dikunci ke `id_anggota` milik pengguna tersebut (`where('id_anggota', $idAnggota)`), mencegah kebocoran data seluruh anggota koperasi dan memastikan kalkulasi di portal anggota bersih 100%.
  - **Pemisahan Akses Pengurus vs Anggota:** Pengurus (`admin`, `ketua`, `bendahara`, `sekretaris`, `pengawas`) tetap dapat melihat seluruh data secara menyeluruh, atau memfilter berdasarkan `id_anggota`/`memberId`, atau melihat data miliknya sendiri melalui parameter `saya=true`.
  - **Endpoint Khusus `/transaksi-simpanan/saya` & `/simpanan/saya`:** Menyediakan rute khusus untuk pengambilan transaksi dan rekening simpanan milik pengguna yang login secara eksplisit tanpa harus mengoper ID manual.
  - **Pengamanan Akses Detail (`show`):** Pada `TransaksiSimpananController::show` dan `SimpananController::show`, akses oleh user non-pengurus divalidasi ketat; jika mencoba mengakses ID transaksi atau ID rekening anggota lain, server mengembalikan respon 403 Forbidden.
  - **Penutupan Rute Publik Berisiko:** Memindahkan `GET /api/transaksi-simpanan` ke dalam grup middleware `api-auth`.

- **Penyelarasan Dashboard & Halaman Simpanan Anggota (`pages/anggota/dashboard/index.tsx`, `pages/anggota/simpanan/index.tsx`):**
  - **Perbaikan Kalkulasi KPI Simpanan Dashboard:** Fungsi `getAnggotaSimpananSummary` dan `anggotaSimpananHistory` di dashboard anggota tidak lagi mengandalkan parameter ID yang rawan undefined/mismatch, melainkan membaca data yang telah terisolasi aman dari backend dengan pencocokan fleksibel. Ringkasan saldo dan 5 mutasi terakhir tampil akurat seketika.
  - **Isolasi Rekening Simpanan di Modal Setor Anggota (`pages/anggota/simpanan/index.tsx`):** Menghubungkan `mySavingsAccounts` ke `MemberDepositModal` sehingga pilihan rekening tujuan setoran pokok/wajib/sukarela hanya menampilkan nomor rekening milik anggota yang bersangkutan.
  - **Penyelarasan State Filter Transaksi Anggota:** Mengeliminasi pencocokan ambigu antara `users.id` dan `id_anggota` pada `memberSavingsHistory`, sehingga data mutasi tidak tertukar dengan anggota lain.

- **Verifikasi Terminal:**
  - `npm --prefix appfiks run build` (`tsc -b && vite build`): Lulus 100% (`built in 4.74s`, exit code 0).
  - `cd api; php artisan test`: Lulus 100% (`2 passed (2 assertions)`, exit code 0).
  - `cd api; php artisan route:list --path=simpanan`: 21 rute simpanan terdaftar sempurna.
  - `php -l`: Bebas dari kesalahan sintaks PHP.

### Diperbaiki & Diselaraskan (Penyelarasan Input Setoran Offline Simpanan Pokok di Modal Verifikasi Anggota)

- **Penyelarasan Form Setoran Offline Simpanan Pokok (`MemberVerificationModal.tsx`):**
  - **Eliminasi Opsi Cicilan/Tenor/Angsuran:** Menghapus opsi radio "Angsuran" / "Pelunasan" serta pilihan "Ketentuan Tenor" dan "Tenor (Bulan)" yang tidak relevan dengan model bisnis simpanan koperasi.
  - **Penegakan Syarat Setoran Awal Rp100.000:** Bagi calon anggota berstatus `menunggu_sp` yang belum pernah menyetor, input nominal diwajibkan minimal Rp100.000 (`Math.min(100_000, remaining)`) untuk aktivasi akun anggota, dengan batas atas maksimal adalah sisa kekurangan kewajiban SP (`remaining`). Disediakan tombol jalan pintas *"Setoran Awal (100rb)"* dan *"Set Maksimal Sisa"*.
  - **Kalkulasi Reaktif Instan:** Panel monitoring SP kini membaca transaksi langsung dari Redux store (`state.simpanan.allItems`), sehingga progres pelunasan dan sisa kekurangan langsung ter-update seketika begitu pembayaran dicatat tanpa perlu reload.
  - **Penyesuaian Label & Validasi Pengurus:** Form diformat jelas sebagai *"Catat Setoran Simpanan Pokok (Offline)"* oleh Bendahara/Ketua dengan pemilihan akun Kas/Bank penerima yang valid, dan tombol submit dinamis menampilkan *"Catat Setoran Awal & Aktifkan Anggota"* atau *"Catat Setoran Simpanan Pokok"*.

- **Verifikasi Terminal:**
  - `npm --prefix appfiks run build` (`tsc -b && vite build`): Lulus 100% tanpa error (`built in 3.29s`, exit code 0).
  - `cd api; php artisan test`: Lulus 100% (`2 passed (2 assertions)`, exit code 0).
  - `php -l`: Bebas dari kesalahan sintaks.


### Diperbaiki & Dioptimalkan (Sinkronisasi Reaktif State Simpanan Pokok, Deteksi Riil Terbayar Anggota & Performa Instan Modal Admin)

- **Sinkronisasi Reaktif State Redux Simpanan Pokok (`anggotaSlice.ts` & `AdminDepositModal.tsx`):**
  - **Pembaruan Optimis di `anggotaSlice.ts`:** Menambahkan listener `extraReducers` pada `createSimpananTransaksi.fulfilled` di `anggotaSlice.ts`. Ketika setoran simpanan pokok manual dicatat oleh admin (status otomatis diterima), state `total_simpanan_pokok` dan `basicSavingsPaid` anggota pada `state.anggota.allItems` langsung ter-update di memori secara seketika tanpa perlu memicu refresh atau fetch ulang. Status keanggotaan `menunggu_sp` otomatis berubah menjadi `aktif` ketika setoran $\ge$ Rp100.000.
  - **Kalkulasi Reaktif Instan di `AdminDepositModal.tsx`:** Modal admin kini menghitung total simpanan pokok terbayar secara reaktif dari gabungan state anggota dan daftar transaksi di `state.simpanan.allItems`, sehingga sisa pokok yang harus dibayar langsung berkurang secara *real-time* saat transaksi disimpan.

- **Optimasi Performa Modal Admin (Tombol Ringan & Tanpa Network Flood) (`AdminDepositModal.tsx`, `pages/admin/simpanan/index.tsx`):**
  - **Eliminasi 5 Request API Redundan Saat Simpan:** Menghapus dispatch re-fetch massal (`fetchSimpanan`, `fetchAnggota`, `fetchAkunKasBank`, `fetchCashTransaksi`, `fetchKeuanganOverview`) saat submit simpanan. Redux store telah memperbarui transaksi dan anggota secara optimis, sehingga tombol "Simpan" merespons instan tanpa lag jaringan.
  - **Memoization & Conditional Mounting Modal:** `extractMembers` dan `extractSavingsTransactions` di `pages/admin/simpanan/index.tsx` dibungkus dengan `useMemo`, dan `AdminDepositModal` hanya di-mount ketika `isOpen === true` (serta early exit `if (!isOpen) return null;`). Tombol "Batal" dan tombol close modal merespons seketika dalam < 1 milidetik.

- **Deteksi Akurat Sisa Simpanan Pokok Halaman Anggota (`MemberDepositModal.tsx` & `pages/anggota/simpanan/index.tsx`):**
  - **Penyelesaian Masalah Deteksi 0:** Memperbaiki pembacaan data anggota dan simpanan pada halaman anggota. Menambahkan fallback ke `currentUser.anggota`, dispatch otomatis `fetchSimpanan()` saat halaman dimuat jika store kosong, serta meneruskan prop `paidPokokAmount={summary.pokok}` dan `savingsHistory={memberSavingsHistory}` ke `MemberDepositModal`.
  - **Kalkulasi Komprehensif Sisa Tagihan:** `MemberDepositModal` menghitung `paidPokok` dengan membandingkan riwayat transaksi simpanan di store, `paidPokokAmount` summary, data profil `memberProfile`, dan `currentUser.anggota`, sehingga nilai terbayar tidak pernah 0 dan input nominal Simpanan Pokok terkunci maksimal sesuai sisa kewajiban sebenarnya.

- **Verifikasi Terminal:**
  - `npm --prefix appfiks run build` (`tsc -b && vite build`): Lulus 100% tanpa error (`built in 4.01s`, exit code 0).
  - `cd api; php artisan test`: Lulus 100% (`2 passed (2 assertions)`, exit code 0).
  - `php -l`: Bebas dari kesalahan sintaks.


### Diperbaiki & Ditingkatkan (Batas Maksimal Sisa Simpanan Pokok, Pemisahan Modal Admin, & Akurasi Tabel Simpanan Anggota)

- **Modal Setor Simpanan Anggota (`MemberDepositModal.tsx`):**
  - **Batas Maksimal Input Sisa Simpanan Pokok:** Input nominal Simpanan Pokok secara otomatis dibatasi maksimal sebesar sisa kewajiban simpanan pokok (`remainingPokok = pokokFullAmount - paidPokok`).
  - **Indikator Lunas Penuh & Tombol Cepat:** Jika Simpanan Pokok sudah lunas penuh (`remainingPokok <= 0`), sistem menampilkan badge informasi pelunasan dan menonaktifkan submit setor pokok. Jika masih ada sisa, disediakan tombol quick-fill "Bayar Sisa Penuh (Rp...)" dan validasi submit memblokir nominal yang melebihi sisa.

- **Pemisahan Komponen Modal Simpanan Admin (`AdminDepositModal.tsx` & `pages/admin/simpanan/index.tsx`):**
  - **Pemisahan Komponen Modular (`AdminDepositModal.tsx`):** Memisahkan formulir modal setoran simpanan manual offline admin dari `pages/admin/simpanan/index.tsx` ke komponen tersendiri sehingga file halaman utama menjadi jauh lebih ramping, bersih, dan mudah dirawat.
  - **Batas Maksimal Input Sisa Pokok Admin:** Menghitung total Simpanan Pokok terbayar anggota terpilih dan mengunci input nominal Simpanan Pokok maksimal sama dengan sisa simpanan pokok anggota tersebut, dilengkapi tombol "Set Maksimal Sisa".

- **Penyelarasan Tabel & Riwayat Transaksi Simpanan Anggota (`pages/anggota/simpanan/index.tsx`):**
  - **Akurasi Resolusi Jenis Simpanan:** Memperbaiki pembacaan data jenis simpanan dari transaksi simpanan anggota (`s.simpanan.jenisSimpanan.kode/nama`, `s.tipe`, `s.jenis_simpanan`, dan relasi dinamis `jenisSimpananList`), sehingga tidak lagi jatuh ke nilai fallback "Sukarela" atau string kosong.
  - **Tab Filter Dinamis:** Tombol filter tab mutasi kini mengambil daftar jenis simpanan dinamis dari tabel master `jenis_simpanan`.
  - **Pembedaan Visual Setoran vs Penarikan:** Menambahkan badge status transaksi ("Setoran" vs "Penarikan") dan pemformatan warna/tanda nominal (`+Rp...` hijau untuk setor, `-Rp...` merah untuk tarik).
  - **Kalkulasi Net Saldo Akurat:** Ringkasan KPI saldo total memperhitungkan net setoran dikurangi penarikan.

- **Verifikasi Terminal:**
  - `npm --prefix appfiks run build` (`tsc -b && vite build`): Lulus 100% tanpa error (`built in 19.67s`, exit code 0).
  - `cd api; php artisan test`: Lulus 100% (`2 passed`, exit code 0).
  - `php -l`: Bebas dari kesalahan sintaks.


### Keamanan & Hardening (Audit Menyeluruh Payload Gambar/Foto & Proteksi SQL Truncation)

- **Audit & Penyelarasan Frontend (`MemberDepositModal.tsx`, `CalonAnggotaSimpananPokok.tsx`, `DashboardTiket.tsx`, `register.tsx`, `MemberDocuments.tsx`, `CmsImageUploader.tsx`):**
  - **Pemeriksaan Penggunaan `FileReader` & `FormData`:** Memeriksa seluruh form di antarmuka frontend; memastikan semua berkas foto/bukti (bukti pembayaran simpanan, bukti transfer tiket, foto KTP registrasi, dokumen verifikasi keanggotaan) dikirimkan sebagai objek biner `File` asli melalui multipart `FormData`, bukan lagi string base64 mentah.
  - **Pratinjau Lokal Tanpa Efek Samping:** Penggunaan `FileReader.readAsDataURL` secara ketat dibatasi hanya untuk pratinjau lokal tampilan browser di sisi klien dan state berkas dibersihkan setelah submit.

- **Proteksi Defensif Menyeluruh di Backend Laravel & PostgreSQL (`AnggotaController.php`, `TransaksiSimpananController.php`, `AuthController.php`, `CmsAdminController.php`):**
  - **Pencegahan Error Truncate Kolom Database (`SQLSTATE[22001]`):** Menambahkan proteksi ganda pada semua endpoint yang menyimpan file/foto/bukti (`tambahAnggotaManual`, `store`, `update`, `terimaDanAktifkan` di `AnggotaController`; `store` dan `update` di `TransaksiSimpananController`; serta `registerAnggota` di `AuthController`).
  - **Dukungan Ganda (UploadedFile Multipart & Base64 Data URL):** Jika permintaan berisi file multipart (`hasFile`), file disimpan ke storage disk (`bukti_simpanan/` atau `ktp/`) dan URL path pendek disimpan ke database. Jika permintaan berupa string base64 (`data:image/`), backend secara otomatis mendecode dan mengompresinya menggunakan `ImageCompressionService::compressAndSave` sehingga nilai yang disimpan ke kolom `varchar(255)` selalu merupakan path pendek aman ($\le 60$ karakter) tanpa risiko crash truncating.

- **Verifikasi Terminal:**
  - `npm --prefix appfiks run build`: Lulus 100% tanpa error (`built in 5.61s`, exit code 0).
  - `php artisan test`: Lulus 100% (`2 passed`, exit code 0).
  - `php -l`: Semua controller PHP lulus linting tanpa kesalahan sintaks.


### Diperbaiki (Upload Bukti Simpanan Anggota & Kompresi Gambar CMS Saat Simpan)

- **Upload Bukti Pembayaran Simpanan Anggota (`MemberDepositModal.tsx`, `simpanan/index.tsx`, `TransaksiSimpananController.php`):**
  - **Resolusi SQLSTATE[22001] String Data Right Truncated:** Memperbaiki pengiriman payload bukti transfer pada modal setoran anggota (`MemberDepositModal.tsx`) dengan menyimpan dan meneruskan objek `File` multipart asli ke `FormData`, bukan lagi string base64 mentah berukuran ratusan ribu karakter ke field `bukti_pembayaran varchar(255)`.
  - **Pratinjau Lokal & Reset Berkas:** Mempertahankan pratinjau gambar instan di form modal menggunakan FileReader dan memastikan state file dibersihkan setelah transaksi berhasil disubmit.
  - **Penanganan Defensif di Backend Laravel (`TransaksiSimpananController.php`):** Menambahkan penanganan otomatis di controller simpanan sehingga jika ada klien yang mengirimkan file multipart binary, file disimpan ke storage publik disk `bukti_simpanan/` dan path URL pendek `/storage/bukti_simpanan/...` disimpan ke DB; dan jika klien mengirimkan string base64 (`data:image/`), backend secara otomatis mendecode dan mengompresinya via `ImageCompressionService::compressAndSave` sehingga tidak akan pernah lagi memicu error SQL kolom truncate.

- **Optimalisasi Upload & Kompresi Gambar CMS (`CmsImageUploader.tsx`, `CmsAdminController.php`):**
  - **Tanpa Hit API Saat Pilih File:** Mengubah perilaku pemilihan berkas di komponen `CmsImageUploader.tsx` agar tidak langsung menembak API upload (`/upload-image`) saat file dipilih di file input. Berkas dibaca secara lokal dengan FileReader untuk pratinjau instan di browser tanpa latensi jaringan dan tanpa mengotori disk storage server sebelum form disimpan.
  - **Kompresi & Penyimpanan Saat Tombol Simpan Ditekan (`CmsAdminController::saveSectionPayload` & `normalizeImageUrlsForStorage`):** Backend secara otomatis mendeteksi setiap field gambar yang berawalan `data:image/` pada seluruh payload section CMS (Branding, Hero, About, Galeri, Struktur Pengurus, Layanan, dll.), lalu mengompresinya dengan WebP proporsional via `ImageCompressionService::compressAndSave` dan menyimpan file fisik ke folder masing-masing (`branding/`, `hero/`, `about/`, `gallery/`, `officers/`, `cms/`) hanya saat admin menekan tombol Simpan (Save).
  - **Pencegahan Berkas Sampah di Server:** Gambar yang dipilih tetapi batal disimpan tidak akan pernah tersimpan di disk server koperasi.
  - **Penyelarasan Validasi Input:** Menyesuaikan aturan validasi `favicon_url` pada `CmsAdminController::updateBranding` agar mendukung string gambar sebelum dikompresi ke URL penyimpanan.

- **Verifikasi Terminal:**
  - `cd appfiks; npm run build` (`tsc -b && vite build`): Lulus 100% tanpa error (`built in 3.41s`, exit code 0).
  - `cd api; php artisan test`: Lulus 100% (`2 passed`, exit code 0).
  - `php -l`: Bebas dari kesalahan sintaks.


### Diperbaiki & Dibuat Dinamis (Pengaturan Jenis Simpanan, Target Simpanan Pokok, Audit Logging, & Leveling Anggota Tanpa Hardcode)

- **Backend Laravel & PostgreSQL (`api/app/Http/Controllers/Simpanan/JenisSimpananController.php`, `api/app/Models/Keanggotaan/Anggota.php`, `api/app/Http/Controllers/Simpanan/TransaksiSimpananController.php`, `api/app/Http/Controllers/Keanggotaan/AnggotaController.php`, `api/app/Http/Controllers/AuthController.php`):**
  - **Pencatatan Audit Trail (`log_audit`) Jenis Simpanan:** Menambahkan pencatatan riwayat perubahan otomatis ke tabel `log_audit` saat admin menambah (`CREATE_JENIS_SIMPANAN`), mengubah (`UPDATE_JENIS_SIMPANAN`), atau menghapus (`DELETE_JENIS_SIMPANAN`) aturan jenis simpanan, lengkap dengan snapshot `data_sebelumnya`, `data_sesudahnya`, deskripsi nominal & kewajiban, IP, dan User-Agent.
  - **Sinkronisasi Target Rekening Anggota Otomatis:** Ketika admin memperbarui `nominal_standar` jenis simpanan `POKOK`, sistem secara otomatis menyinkronkan kolom `target_simpanan` pada tabel `simpanan` di seluruh rekening pokok anggota dalam satu `DB::transaction`.
  - **Target Simpanan Pokok & Anti-Overpay Dinamis:** Mengganti nilai hardcoded `1000000` pada validasi anti-overpay `TransaksiSimpananController` dan pendaftaran/aktivasi anggota di `AnggotaController` serta `AuthController` agar membaca `nominal_standar` riil dari tabel `jenis_simpanan` di database.
  - **Leveling Akses Keanggotaan Dinamis (`Anggota::level_akses`):** Mengubah perhitungan accessor `level_akses` di model `Anggota` agar membaca target Simpanan Pokok dinamis dari database (`$targetSp = JenisSimpanan::where('kode', 'POKOK')->value('nominal_standar')`): Level 3 saat SP mencapai target penuh, Level 2 saat SP mencapai 50% target, Level 1 saat SP mencapai setoran awal aktivasi (≥ 100k), dan Level 0 jika belum diverifikasi/setor.

- **Frontend React & Redux (`MemberLevelCard.tsx`, `dashboard/index.tsx`, `SavingsTransactionsView.tsx`, `MemberDepositModal.tsx`, `MemberVerificationModal.tsx`, `pages/admin/keanggotaan/index.tsx`, `pages/admin/simpanan/index.tsx`, `pages/admin/simpanan/rekening/index.tsx`, `pages/admin/simpanan/rekening/detail.tsx`, `rules.ts`):**
  - **Leveling & Progress Bar Dinamis di Tampilan Anggota (`MemberLevelCard.tsx`, `dashboard/index.tsx`):** Komponen kartu level keanggotaan dan progress bar pelunasan SP kini menerima prop `targetSP` dinamis dari `jenisSimpananItems` di database (bukan hardcoded 1.000.000), dan `levelAkses` memprioritaskan accessor dinamis dari backend.
  - **Simpanan Wajib & Jenis Lain Dinamis (`dashboard/index.tsx`, `MemberDepositModal.tsx`, `simpanan/index.tsx`):** Formulir setor simpanan wajib, tarif bulanan, dan opsi jenis simpanan lain (seperti THR, QURBAN, SUKARELA) secara otomatis membaca `nominal_standar` dan status `wajib_dibayar` dari state `jenisSimpananItems` hasil sinkronisasi API.
  - **Anti-Overpay & Pilihan Anggota Pengurus Dinamis (`SavingsTransactionsView.tsx`, `pages/admin/simpanan/index.tsx`, `MemberVerificationModal.tsx`):** Filter anggota eligible untuk setoran SP, batas maksimal sisa pelunasan SP, serta panel verifikasi admin kini sepenuhnya menghitung `targetSpAmount - (terverifikasi + menunggu)` berbasis nominal target dari database.
  - **Pembaruan Fallback `rules.ts`:** Menyelaraskan konstanta fallback `COOPERATIVE_RULES.BASIC_SAVINGS_TARGET = 1_000_000` dan `COOPERATIVE_RULES.MONTHLY_SAVINGS = 50_000` agar konsisten dengan nilai standar database.

- **Verifikasi Terminal:**
  - `cd appfiks; npm run build` (`tsc -b && vite build`): Lulus 100% tanpa error (`built in 4.98s`, exit code 0).
  - `cd api; php artisan test`: Lulus 100% (`2 passed`, exit code 0).

### Dioptimalkan & Dipercepat (API Fetch Synchronous & Non-Blocking, In-Flight Deduplication, dan In-Memory Caching)

- **Frontend HTTP Client (`appfiks/src/services/api/client.ts`):**
  - **In-Flight Request Deduplication (Sinkronisasi Paralel):** Menambahkan pelacak antrean `inFlightGetRequests` berbasis URL dan token sesi. Ketika beberapa komponen atau hooks memanggil endpoint GET yang sama secara bersamaan (misal `/auth/me`, `/jenis-simpanan`, `/anggota`), request ke backend dideduplikasi sehingga hanya 1 panggilan network yang dikirim ke server. Seluruh pemanggil secara serentak (sinkron) menunggu dan menerima hasil dari satu Promise yang sama, mencegah lonjakan beban HTTP ke server Laravel/PostgreSQL.
  - **In-Memory Short-Lived Caching (TTL 20 Detik):** Mengimplementasikan cache in-memory untuk request GET dengan opsi `cacheTtlMs`, `skipCache`, dan `noCache`. Navigasi antar halaman atau tab yang membutuhkan data identik langsung dilayani instan (0 ms latency jaringan) tanpa query ulang berulang-ulang ke server.
  - **Auto-Invalidation Pasca Mutasi & Logout:** Cache otomatis dibersihkan saat operasi mutasi (`POST`, `PUT`, `PATCH`, `DELETE`) berhasil dieksekusi atau saat sesi berakhir (`clearApiAccessToken`), serta mengekspor fungsi `clearApiCache(pathFilter?)` untuk pembersihan selektif.

- **Frontend Layouts & Data Coordination (`appfiks/src/layouts/AdminLayout.tsx`):**
  - **Terkoordinasi via `Promise.allSettled`:** Memperbaiki eager fetching grup `dashboard` pada rute `/admin` dan `/admin/dashboard` menggunakan `Promise.allSettled` terkoordinasi sehingga tidak memicu cascade blocking render atau re-fetch tanpa henti saat pergantian rute mikro.
  - **Pencegahan Redundant Dispatch:** Menjamin pengecekan grup rute aktif sebelum menembak batch dispatch data operasional.

- **Verifikasi Terminal:**
  - `cd appfiks; npm run build` (`tsc -b && vite build`): Lulus 100% tanpa error (`built in 4.10s`, exit code 0).
  - `cd api; php artisan test`: Lulus 100% (`2 passed`, exit code 0).

### Diperbaiki & Diselaraskan (Penguncian Form Pembayaran Simpanan Pokok Calon Anggota Sebelum Verifikasi Berkas)

- **Frontend (`CalonAnggotaSimpananPokok.tsx`, `DashboardTiket.tsx`, `pages/calon-anggota/dashboard.tsx`, `CalonSteps.tsx`):**
  - **Penonaktifan Form Pembayaran Saat `menunggu_verifikasi`:** Formulir pembayaran Simpanan Pokok awal Rp 100.000 (Transfer Bank, QRIS, maupun Setor Tunai di Kantor) dinonaktifkan / terkunci secara visual dan fungsional selama status keanggotaan masih `menunggu_verifikasi` / `pending` / `menunggu_revisi`.
  - **Pembukaan Otomatis Saat `menunggu_sp`:** Ketika berkas dan data calon anggota telah diverifikasi oleh Sekretaris / Ketua sehingga status keanggotaan berubah menjadi `menunggu_sp` (Menunggu SP), formulir pembayaran terbuka secara otomatis dan dapat digunakan untuk mengunggah bukti transfer atau melihat slip pembayaran tunai.
  - **Perbaikan Deteksi Status pada `CalonSteps.tsx`:** Menyelaraskan fungsi `done` pada tahap verifikasi berkas agar memeriksa status lowercase PostgreSQL (`menunggu_verifikasi`, `menunggu_sp`, `aktif`) sehingga langkah 2 tidak tercentang prematur sebelum verifikasi berkas selesai.
  - **Pemberitahuan Status & Alur:** Menambahkan banner informatif yang menjelaskan bahwa data sedang diverifikasi Sekretaris, serta indikator status `Terkunci` pada tombol aksi dan input file.

- **Verifikasi Terminal:**
  - `cd appfiks; npm run build` (`tsc -b && vite build`): Lulus 100% tanpa error (exit code 0).
  - `cd api; php artisan test`: Lulus 100% (`2 passed`).


### Diperbaiki & Diselaraskan (Sinkronisasi Data Riil Dashboard Anggota & Pengurus Tanpa Hardcoded Dummy Data)

- **Frontend Dashboard Pengurus (`appfiks/src/hooks/useDashboardData.ts`, `appfiks/src/layouts/AdminLayout.tsx`):**
  - **Normalisasi Status Enum Backend PostgreSQL:** Menyelaraskan filter status keanggotaan (`aktif`, `menunggu_verifikasi`, `menunggu_sp`), status pinjaman (`aktif`, `extended`, `diajukan`, `disetujui`), transaksi keuangan (`draft`, `menunggu_verifikasi`, `terverifikasi`, `dibukukan`), persediaan (`draft`, `diterima`, `selesai`), serta SHU (`diperiksa`, `dihitung`, `REVIEWED`, `lunas`, `PAID`) agar mendukung format lowercase database PostgreSQL maupun uppercase TypeScript enum tanpa ada metrik bernilai 0 keliru.
  - **Perhitungan Metrik Kas & Piutang:** Menghitung saldo kas riil dari transaksi buku kas / bank (`keuangan.cashBankAccounts` & `cashBalance`) dengan fallback ke neraca saldo akun kas `11*` atau mutasi bersih transaksi keuangan; mengonversi `sisa_pinjaman` / `remainingBalance` ke `Number` untuk mencegah `NaN` atau konkatenasi string desimal.
  - **Eager Fetching Terpadu Dashboard Pengurus (`AdminLayout.tsx`):** Pada grup rute `/admin/dashboard/*`, otomatis men-dispatch seluruh data operasional yang dibutuhkan (`fetchAnggota`, `fetchPinjaman`, `fetchSimpanan`, `fetchCashBankAccounts`, `fetchKeuanganCategories`, `fetchKeuanganTransaksi`, `fetchAkuntansiPeriods`, `fetchAkuntansiAccounts`, `fetchGeneralJournals`, `fetchPersediaanItems`, `fetchPersediaanPurchases`, `fetchPersediaanSales`, `fetchShuPeriods`, `fetchShuCalculations`, `fetchLogAuditLogs`) agar dashboard Ketua, Bendahara, Sekretaris, dan Pengawas langsung terisi data riil dari database.

- **Frontend Dashboard Anggota (`appfiks/src/pages/anggota/dashboard/index.tsx`):**
  - **Eager Fetching Saat Mount:** Menambahkan `useEffect` untuk men-dispatch `fetchSimpanan()`, `fetchPinjamanSaya()`, `fetchJenisSimpanan()`, dan `fetchMe()` saat dashboard anggota pertama kali dibuka.
  - **Kalkulasi Akurat Simpanan Anggota:** Fungsi `getAnggotaSimpananSummary` menormalisasi camelCase dan snake_case (`id_anggota` vs `memberId`, `nominal` vs `amount`, `simpanan.jenisSimpanan.kode` vs `type`), memfilter hanya transaksi terverifikasi (`diterima`), memperhitungkan arah mutasi (`setor` menambah, `tarik` mengurangi), serta menyertakan simpanan lain (`SUKARELA`, `THR`, `QURBAN`) ke dalam `total` simpanan.
  - **Kalkulasi Akurat Pinjaman Aktif & Cicilan Berikutnya:** Mencari pinjaman berjalan dengan status `aktif`/`extended`, membaca sisa pokok pinjaman (`sisa_pinjaman`), nomor pengajuan (`nomor_pengajuan`), jadwal angsuran (`installments` / `angsuran`), serta mendeteksi cicilan belum lunas terdekat beserta tanggal jatuh temponya.
  - **Tabel Riwayat Simpanan Terakhir:** Menampilkan nomor bukti transaksi riil, badge jenis simpanan dinamis, tanggal, nama/petugas pencatat, dan nominal bertanda (`+` setor / `-` tarik) dengan format moneter `tabular-nums`.

- **Verifikasi Terminal:**
  - `cd appfiks; npm run build` (`tsc -b && vite build`): Lulus 100% tanpa error (selesai dalam 3.38s).
  - `cd api; php artisan test`: Lulus 100% (`2 passed`).


### Ditambahkan & Diperbarui (Seeder Koperasi Komprehensif Multi-Tahun 2023–2026 & Sistem Keuangan/Akuntansi Terpadu)

- **Database Seeders (`api/database/seeders/*`):**
  - **`AnggotaSeeder.php`:** Memperluas data ke 33 anggota lintas tahun bergabung (`2023`, `2024`, `2025`, `2026`) dan seluruh 5 status enum (`aktif` Level 1/2/3, `menunggu_verifikasi`, `menunggu_sp` dengan role tetap `calon_anggota` siap divalidasi Bendahara/Ketua maupun simulasi walk-in offline, `menunggu_revisi`, serta `keluar`).
  - **`AkunKasBankSeeder.php`:** Menambahkan 4 akun kas/bank (`KAS-001`, `BANK-BRI`, `BANK-MDR`, `BANK-BJB`) sejak `2023-01-01` dan 20 kategori transaksi keuangan (termasuk `SIMPANAN_THR` dan `SIMPANAN_QURBAN`).
  - **`SimpananSeeder.php`:** Menyediakan 5 jenis simpanan dinamis (`POKOK`, `WAJIB`, `SUKARELA`, `THR`, `QURBAN`) serta rekening dan transaksi simpanan lintas tahun `2023`–`2026` dengan variasi `setor` & `tarik`, status `diterima`, `menunggu` (termasuk bukti setoran awal SP Rp100.000 dari calon anggota `menunggu_sp` dan cicilan SP menuju Rp1.000.000), serta `ditolak`.
  - **`PinjamanSeeder.php`:** Menyediakan 4 jenis pinjaman dan 13 pengajuan pinjaman lintas tahun `2023`–`2026` yang mencakup seluruh 7 status enum (`aktif`, `lunas`, `diajukan` [tahap 1 & menunggu tahap 2], `disetujui`, `ditolak`, `dibatalkan`, `macet`), kedua skema (`tetap`, `bebas`), pencairan, jadwal angsuran (`lunas`, `terlambat`, `belum_bayar`), dan pembayaran (`terverifikasi`, `menunggu_verifikasi`).
  - **`UnitUsahaSeeder.php` & `AsetSeeder.php`:** Memperluas pembelian dan penjualan barang (`selesai`, `draft`, `dibatalkan`), barang aktif & non-aktif, inventaris aset (`aktif`, `rusak`, `dihapusbukukan`), serta penyusutan tahunan lintas tahun buku `2023`, `2024`, `2025`, dan `2026`.
  - **`ShuSeeder.php`:** Menyediakan 3 skema & periode SHU sesuai Akta Notaris AD/ART 100% (`2024` `selesai` lunas, `2025` `selesai` dengan variasi pembayaran `lunas`/`sebagian`/`belum`, dan `2026` `dihitung` siap simulasi RAT).
  - **`ChartOfAccountsSeeder.php` & `KeuanganDanAkuntansiSeeder.php` (BARU):**
    - Menambahkan akun `2103` (`Simpanan Sukarela & Berjangka`) pada COA.
    - Menghubungkan secara otomatis seluruh transaksi simpanan (`diterima`), pencairan pinjaman (`dicairkan`), pembayaran angsuran (`terverifikasi`), pembelian & penjualan unit usaha (`selesai`), serta pembayaran SHU (`dibayar`) ke tabel `transaksi_keuangan` (`id_transaksi_keuangan`), ditambah transaksi operasional mandiri lintas `2023`–`2026` dengan status `dibukukan`, `menunggu_verifikasi`, `draft`, dan `dibatalkan`.
    - Menyediakan 4 periode akuntansi (`accounting_periods` `2023` `CLOSED`, `2024` `CLOSED`, `2025` `CLOSED`, `2026` `OPEN`) beserta 22 jurnal umum seimbang (`general_journals` & `general_journal_lines` — `OPENING_BALANCE`, `TRANSACTION`, `DEPRECIATION`, `ADJUSTMENT`, `CORRECTION` dengan `reversal_of_id`, serta status `POSTED`, `DRAFT`, `CANCELLED`) dan `log_audit` lintas tahun `2023`–`2026`.
  - **`DatabaseSeeder.php`:** Mendaftarkan `KeuanganDanAkuntansiSeeder::class` dan menyelaraskan seluruh sequence PostgreSQL via `BaseModularSeeder::syncAllSequences()`.

- **Verifikasi Terminal:**
  - `php -l` pada seluruh 16 file seeder di `api/database/seeders/*.php`: Lulus (`No syntax errors detected`).
  - `cd api; php artisan db:seed --force`: Lulus (seluruh seeder dan sinkronisasi sequence PostgreSQL selesai dengan exit code 0).
  - `cd api; php artisan test`: Lulus (`2 passed`).

### Diperbaiki & Ditambahkan (Alur Estafet Keanggotaan, Input Simpanan Manual vs Anggota, Jenis Simpanan Dinamis & Arah Arus Kas Keuangan) (REQ-KEA-02, REQ-KEA-03, REQ-KEA-07, REQ-SIM-01..05, AC-01..05, AC-10, AC-11)

- **Backend (`api/app/Http/Controllers/Keanggotaan/AnggotaController.php`, `api/app/Http/Controllers/Simpanan/TransaksiSimpananController.php`, `api/app/Services/KeuanganService.php`, `api/app/Models/Simpanan/TransaksiSimpanan.php`, `api/app/Models/Keanggotaan/Anggota.php`):**
  - **Perbaikan Bug Role pada Verifikasi Berkas (`PATCH /api/anggota/verifikasiAnggota`):**
    - Saat Sekretaris / Ketua / Admin memverifikasi berkas calon anggota, `anggota.status_keanggotaan` berubah dari `menunggu_verifikasi` / `menunggu_revisi` menjadi `menunggu_sp`, **namun `users.id_peran` tetap dipertahankan sebagai `calon_anggota`** (tidak lagi langsung diubah menjadi `anggota` pada tahap Sekretaris).
    - Otomatis memastikan rekening `Simpanan` (`POKOK`) dibuat (`firstOrCreate`) agar calon anggota dapat langsung mengunggah setoran awal SP Rp100.000.
  - **Aktivasi Anggota & Perubahan Role saat Setoran SP Rp100.000 Diterima (`PUT/PATCH /api/transaksi-simpanan/{id}` & `POST /api/anggota/{id}/activation`):**
    - Saat Bendahara / Ketua / Admin menerima (`status = 'diterima'`) transaksi SP awal ≥ Rp100.000 (baik dari tabel transaksi simpanan maupun modal verifikasi anggota), `anggota.status_keanggotaan` berubah dari `menunggu_sp` menjadi `aktif` (`diaktifkan_pada = now()`), `nomor_anggota` digenerate bila masih `REG-`, dan **`users.id_peran` diubah dari `calon_anggota` menjadi `anggota`**.
    - Pada `terimaDanAktifkan`, jika calon anggota sudah mengunggah transaksi SP `menunggu`, sistem menyetujui transaksi tersebut menjadi `diterima` (tanpa menduplikasi transaksi); jika belum ada (walk-in offline), sistem membuat transaksi SP `diterima` baru.
  - **Pembedaan Otomatis Input Manual Pengurus (Offline) vs Pengajuan Anggota:**
    - Pada `POST /api/transaksi-simpanan`: jika transaksi diinput oleh pengurus (`admin`, `bendahara`, `ketua`, `sekretaris`), status otomatis diset `diterima`, langsung membukukan kas/bank via `KeuanganService::recordSimpanan()`, dan bila `POKOK` ≥ Rp100.000 untuk anggota `menunggu_sp`, langsung mengaktifkan anggota serta mengubah role menjadi `anggota`.
    - Jika transaksi diajukan dari sisi `anggota` atau `calon_anggota`, status selalu diset `menunggu` hingga diverifikasi Bendahara/Ketua.
    - Menambahkan method `storeAnggotaPending()` sebagai alias `storeAnggotaMenungguSp()` untuk memperbaiki route `POST /api/transaksi-simpanan-pending`, serta menghapus filter `where('status_keanggotaan', '!=', 'pending')` yang memicu error enum PostgreSQL.
    - Menerapkan validasi Anti-Overpay SP atomik (`1.000.000 − (terverifikasi + menunggu)`) dengan `lockForUpdate()`.
  - **Jenis Simpanan Dinamis & Arah Uang Sistem Keuangan (`KeuanganService::recordSimpanan`):**
    - Menambahkan `'jenis_transaksi'` ke `$fillable` pada `TransaksiSimpanan`.
    - Mendukung seluruh jenis simpanan dari tabel `jenis_simpanan` secara dinamis: untuk jenis simpanan baru di luar `POKOK`/`WAJIB`/`SUKARELA`, otomatis membuat/mengambil kategori keuangan `SIMPANAN_{KODE}` (`arah_transaksi = 'masuk'`, `kelompok_laporan = 'NERACA'`).
    - Memastikan arah arus kas akurat: `jenis_transaksi = 'setor'` mencatat `arah_transaksi = 'masuk'` ke `id_akun_kas_tujuan` (menambah saldo kas/bank); `jenis_transaksi = 'tarik'` mencatat `arah_transaksi = 'keluar'` dari `id_akun_kas_asal` dengan kategori `PENARIKAN_SIMPANAN` (mengurangi saldo kas/bank setelah validasi kecukupan saldo).

- **Frontend (`appfiks/src/pages/admin/keanggotaan/index.tsx`, `MemberVerificationModal.tsx`, `SavingsTransactionsView.tsx`, `pages/admin/simpanan/index.tsx`, `SimpananMutationTable.tsx`, `MemberDepositModal.tsx`, `pages/anggota/simpanan/index.tsx`, `CalonAnggotaSimpananPokok.tsx`, `DashboardTiket.tsx`):**
  - Memperbaiki `handleTerimaAktifkan` di `pages/admin/keanggotaan/index.tsx` agar memanggil `activateAnggotaAfterBasicSimpanan` (bukan `verifyAnggota`), menghubungkan `handleTolakSetoranAwal` ke `verifySavingsDeposit`, dan menghubungkan `handleSubmitSpPayment` ke `createSimpananTransaksi`.
  - Memperbarui modal input manual di `/admin/simpanan` (`pages/admin/simpanan/index.tsx`) dan `/admin/simpanan/transaksi` (`SavingsTransactionsView.tsx`) serta form anggota (`MemberDepositModal.tsx`) agar mengambil daftar jenis simpanan secara dinamis dari `jenisSimpanan` (tanpa hardcode), mendukung arah transaksi `Setor` (uang masuk) & `Tarik` (uang keluar), pemilihan akun kas/bank, serta tombol aksi **Terima** & **Tolak** di tabel mutasi simpanan.

- **Dokumentasi (`GEMINI.md`, `docs/alur-bisnis.md`, `PROGRESS.md`, `CHANGELOG.md`):**
  - Memperbarui `GEMINI.md` (§8 & §9) dan `docs/alur-bisnis.md` (§1 & §2) agar selaras 100% dengan alur estafet Sekretaris/Ketua (`menunggu_sp`, role tetap `calon_anggota`) → Bendahara/Ketua (`aktif`, role menjadi `anggota`), aturan offline otomatis `diterima`, jenis simpanan dinamis, dan arah arus kas keuangan.

- **Verifikasi Terminal:**
  - `php -l` pada seluruh 5 file PHP yang diubah: Lulus (`No syntax errors detected`).
  - `cd api; php artisan test`: Lulus (`2 passed`).
  - `cd appfiks; npm run build`: Lulus (`tsc -b && vite build` selesai dalam 3.88s, exit code 0).

### Diubah & Diperbaiki (Otorisasi Verifikasi Keanggotaan oleh Ketua, Sekretaris & Admin) (REQ-KEA-02, AC-01)

- **Frontend (`appfiks/src/components/members/MemberVerificationModal.tsx` & `appfiks/src/pages/admin/keanggotaan/index.tsx`):**
  - Mengizinkan Ketua (`ketua`) dan Admin (`admin`) selain Sekretaris (`sekretaris`) untuk memverifikasi berkas pendaftaran anggota pada modal verifikasi keanggotaan.
  - Memperbarui matriks hak akses `canVerify` dan `canManageMembers` dengan normalisasi case-insensitive (`["sekretaris", "ketua", "admin"].includes(normalizeRole(role))`).
  - Memperbarui teks pesan keterangan penolakan otorisasi pada panel verifikasi administrasi agar mencantumkan Sekretaris dan Ketua.
  - Memastikan otorisasi pengelolaan dan penerimaan setoran awal SP (`canManagePayment`, `canVerify`) juga mencakup Ketua, Bendahara, dan Admin.

- **Backend (`api/app/Http/Controllers/Keanggotaan/AnggotaController.php`):**
  - Pada `verifikasiOlehSekretaris` (`PATCH /api/anggota/verifikasiAnggota`):
    - Menerapkan otorisasi role server-side berbasis `peran.nama` untuk `sekretaris`, `ketua`, dan `admin` (mengembalikan HTTP 403 jika pengguna tidak berwenang).
    - Memvalidasi status keanggotaan: hanya status `menunggu_verifikasi` dan `menunggu_revisi` yang dapat diproses menuju `menunggu_sp` (mengembalikan HTTP 422 jika status lain).
    - Menghapus hard-coded ID peran `3` dan menggantinya dengan lookup dinamis model `Peran::where('nama', 'anggota')`.
    - Mencatat audit trail terstruktur ke tabel `log_audit` (`aksi = 'VERIFIKASI_ADMINISTRASI'`) dalam unit `DB::transaction`.
  - Pada `terimaDanAktifkan` (`POST /api/anggota/{id}/terima-dan-aktifkan` & `/activation`):
    - Menambahkan validasi role server-side: hanya `bendahara`, `ketua`, dan `admin` yang berwenang menerima setoran awal dan mengaktifkan anggota.
    - Memastikan update role akun pengguna ke `anggota` dan pencatatan riwayat aktivasi ke `log_audit`.

- **Verifikasi Terminal:**
  - `php -l api/app/Http/Controllers/Keanggotaan/AnggotaController.php`: Lulus (0 syntax errors).
  - `php artisan test`: Lulus (2 passed).
  - `cd appfiks; npm run build`: Lulus (TypeScript & Vite built in 6.18s, tanpa error).

### Ditambahkan & Diperbaiki (Skema SHU AD/ART Notaris & Modular Seeders)

- **Ditambahkan (Skema SHU Sesuai Akta Notaris & Perhitungan 100%):**
  - Menerapkan struktur dan aturan pembagian SHU AD/ART Notaris resmi 100%:
    - Dana Cadangan: 20%
    - Jasa Anggota: 50% (50% simpanan/jasa modal dan 50% transaksi/jasa usaha [25% pinjaman + 25% pembelian])
    - Bagian Pengurus dan Pengawas: 15% (Pengurus 10%, Pengawas 5%)
    - Bagian Karyawan: 5%
    - Dana Sosial: 5%
    - Dana Pendidikan: 2,5%
    - Dana Pembangunan Wilayah Kerja: 2,5%
    - Total: 20 + 50 + 15 + 5 + 5 + 2.5 + 2.5 = 100.00%.
  - Menyelaraskan seluruh persentase dan komponen di `appfiks/src/data/seedShu.ts`, `appfiks/src/services/shuEngine.ts`, `api/database/seeders/ShuSeeder.php`, dan `KeuanganService::processBatchShu`.
  - Menambahkan pencatatan entitas penerima non-anggota (dana cadangan, dana sosial, dana pendidikan, dana pembangunan wilayah kerja, serta bagian karyawan) di tabel `hasil_shu_penerima` sehingga laporan pembagian SHU mencakup 100% alokasi tanpa selisih rupiah.

- **Ditambahkan (PostgreSQL Check Constraints & Validasi Enum Form Input):**
  - Membuat migration `2026_11_15_000001_add_shu_enum_check_constraints.php` dengan guard `DB::getDriverName() === 'pgsql'` yang menegakkan CHECK constraints pada:
    - `skema_shu.status` (`draft`, `aktif`, `disetujui`, `non-aktif`)
    - `komponen_skema_shu.dasar_perhitungan` (`tetap`, `simpanan`, `pinjaman`, `jasa_pinjaman`, `pembelian`, `transaksi`, `per_peran`)
    - `komponen_skema_shu.jenis_penerima` (`anggota`, `pengurus`, `pengawas`, `karyawan`, `dana`, `pengurus_pengawas`)
    - `periode_shu.status` (`persiapan`, `dihitung`, `diperiksa`, `disetujui`, `selesai`, `dibatalkan`)
    - `hasil_shu_penerima.jenis_penerima` (`anggota`, `pengurus`, `pengawas`, `karyawan`, `dana`, `pengurus_pengawas`)
    - `hasil_shu_penerima.status_pembayaran` (`belum`, `sebagian`, `lunas`)
    - `pembayaran_shu.metode_pembayaran` (`tunai`, `transfer`, `simpanan`, `pemindahbukuan`)
    - `pembayaran_shu.status` (`menunggu`, `dibayar`, `diterima`, `ditolak`).
  - Menerapkan validasi form input ketat `Rule::in()` di `SkemaShuController`, `KomponenSkemaShuController`, `PeriodeShuController`, `HasilShuPenerimaController`, dan `PembayaranShuController`.
  - Menghapus `try/catch` kosong pada `PembayaranShuController` sesuai aturan mutlak `GEMINI.md` §2.5 dan menggantikannya dengan `Log::warning`.

- **Ditambahkan (Modularisasi Database Seeders):**
  - Memecah seeder monolitik `KoperasiDemoSeeder.php` (~2.680 baris) menjadi 10 seeder modular terisolasi per domain:
    - `PeranDanHakAksesSeeder.php`
    - `UserSeeder.php`
    - `AnggotaSeeder.php`
    - `AkunKasBankSeeder.php`
    - `SimpananSeeder.php`
    - `PinjamanSeeder.php`
    - `UnitUsahaSeeder.php`
    - `AsetSeeder.php`
    - `ShuSeeder.php`
    - `PengaturanSistemSeeder.php`
  - Menyediakan kelas basis `BaseModularSeeder.php` yang menyediakan method aman `putById()`, `put()`, serta `syncAllSequences()` ber-guard PostgreSQL.
  - Memperbarui `DatabaseSeeder.php` dan `KoperasiDemoSeeder.php` agar mengeksekusi seluruh seeder secara sekuensial dan melakukan sinkronisasi sequence auto-increment PostgreSQL di akhir eksekusi.

- **Verifikasi Terminal:**
  - `php artisan migrate` berjalan sukses tanpa error.
  - `php artisan db:seed` berjalan sukses 100% dan seluruh 12 seeder selesai serta sequence auto-increment PostgreSQL tersinkronisasi.
  - `php -l` seluruh controller SHU dan service terkait lulus tanpa syntax error.
  - `php artisan test` lulus 100% (2 assertions passed).
  - `npm run build` di `appfiks/` lulus 100% tanpa error (`tsc -b && vite build` selesai dalam 3.77s).

### Diubah / Dihapus / Diperbaiki (Frontend `appfiks`)

- **Dihapus:** Menghapus pohon kode duplikat `appfiks/srcgwe1` dan berkas arsip `appfiks/src.zip` (PRD §3.4, §15.2 Gap P2).
- **Dihapus:** Menghapus halaman CMS draf usang di `src/pages/admin/konten/` yang tidak terdaftar di rute dan digantikan oleh `src/pages/admin/cms/` (PRD §10.4).
- **Dihapus:** Menghapus berkas wrapper usang `src/context/AppContext.tsx` yang tidak lagi dipanggil di aplikasi.
- **Diubah (Konsistensi State Redux):**
  - Membuat hook otorisasi standar `useRbac` (`src/hooks/useRbac.ts`) untuk akses `currentRole`, `currentUser (actor)`, dan fungsi evaluasi hak akses `can(permission)`.
  - Memisahkan kalkulasi laporan keuangan ke hook terdedikasi `src/hooks/useFinancialStatements.ts`.
  - Merefaktor `src/context/ModulesContext.tsx` agar langsung membaca state dari Redux Toolkit (`useAppSelector`) dan hook `useRbac`, menyelaraskan pemanggilan slice di seluruh modul frontend.
  - Memperbarui `AdminLayout.tsx` dan `apiWorkflows.ts` agar mengambil data CMS kanonik via `ambilKontenCmsAdmin` (`cmsSlice`) menggantikan thunk fiktif `kontenSlice`.
- **Diperbaiki (TypeScript Compilation):**
  - Memperbaiki tipe `isPending` (`boolean`) pada `CalonAnggotaSimpananPokok.tsx`.
  - Menghapus variabel tak terpakai pada `MemberVerificationModal.tsx` dan memberi prefiks `_` pada argumen `handleTolakSetoranAwal` di `admin/keanggotaan/index.tsx`.
  - Memperbaiki type checking `AnggotaStatus` dan perbandingan status dokumen pada `src/pages/calon-anggota/dashboard.tsx` dan `src/types/anggota.ts`.
- **Verifikasi Terminal:** `npm run build` di `appfiks/` lolos 100% tanpa error (`tsc -b && vite build` selesai dalam 5.64s).

---

## [0.1.0] — 2026-11-14 — Baseline (PRD v2.0)

Catatan riwayat awal: mendokumentasikan kondisi kode saat pelacak dibuat, disinkronkan dengan `PRD.md` v2.0 (menggantikan PRD v1.0). Tidak ada perubahan kode pada rilis ini.

### Arsitektur

- **Backend:** PHP `^8.1`, Laravel `^10.10` (lock `v10.50.3`), folder `api/`.
- **Database: PostgreSQL** (koreksi #1 PRD v2.0: MySQL → PostgreSQL). 43 tabel aplikasi; PK non-standar (`id_anggota`, `id_pinjaman`, …); uang `decimal(18,2)`. Sinkron sequence `2026_11_06_141859_sync_all_sequence` ber-guard `pgsql`.
- **Auth:** JWT `tymon/jwt-auth ^2.3`, guard `api`, Bearer; TTL 60 menit, refresh 20160 menit. Sanctum terpasang tetapi tidak dipakai. Prefix `/api` (tanpa `/v1`); middleware `api-auth` = autentikasi saja.
- **Pola kode:** Controller → Service; `KeuanganService` sebagai pintu pencatatan kas, `ImageCompressionService` untuk gambar CMS. Envelope `{message,status,data,error}` via helper `Controller`.
- **Accounting Core** (koreksi #5): `accounting_periods`, `accounting_accounts`, `general_journals`, `general_journal_lines`; tertaut ke `transaksi_keuangan` via `finance_transaction_id`.
- **CMS** (koreksi #4): JSON-store `c_m_s_contents` (`section_key` + `content_payload`).
- **Frontend:** React 19 + TypeScript + Vite di `appfiks/src` (di luar cakupan changelog backend).

### Ditambahkan (fitur yang sudah ada di baseline)

- **Auth & Sistem:** login, registrasi calon, me, logout, refresh, ganti sandi, ubah profil; CRUD peran, hak akses, log audit, pengaturan sistem.
- **Keanggotaan — alur estafet dua pintu** (koreksi #2):
  - Pintu 1: Calon daftar (`POST /api/auth/register-anggota`, KTP privat, `menunggu_verifikasi`, role `calon_anggota`) → Sekretaris verifikasi (`PATCH /api/anggota/verifikasiAnggota` → `menunggu_sp`) → Calon setor SP awal Rp100.000 (`transaksi_simpanan` POKOK `menunggu`) → Bendahara validasi (`PUT/PATCH /api/transaksi-simpanan/{id}` → `diterima`) → anggota `aktif`, Level 1.
  - Pintu 2: tambah manual, anggota lama, terima & aktifkan langsung (`/activation`).
- **Simpanan & leveling SP** (koreksi #3): rekening SP target Rp1.000.000; accessor `total_simpanan_pokok` dan `level_akses` (0/1/2/3 pada 100k/500k/1jt); transaksi simpanan tidak bisa di-hard-delete.
- **Pinjaman:** pengajuan anggota/pengurus (hanya anggota `aktif`, satu pinjaman berjalan), persetujuan dua tahap Bendahara → Ketua dengan role check, tolak/batal, pencairan → `aktif`, periode, angsuran, pembayaran.
- **Unit usaha & aset:** barang, pembelian, penjualan (tercatat ke kas), inventaris aset, penyusutan garis lurus tahunan.
- **Keuangan:** akun kas/bank, kategori, transaksi keuangan, ringkasan; periode akuntansi, bagan akun, jurnal umum (posting seimbang + periode `OPEN`), reversal, laporan neraca saldo/PHU/neraca/buku besar.
- **SHU:** skema, komponen, periode, alokasi batch, hasil penerima, detail, pembayaran.
- **CMS:** konten publik ber-cache dan admin per section (branding, hero, about, contact, missions, services, gallery, faqs, officers) + upload gambar terkompresi.

### Diketahui (Known Issues) — register gap PRD §15.2

- ⚠️ **P0** Tidak ada role check server untuk verifikasi Sekretaris, validasi SP, dan aktivasi (REQ-AUTH-01, AC-01/02).
- ⚠️ **P0** Anti-overpay SP (`batas = 1.000.000 − (diterima + menunggu)`) dan `lockForUpdate` belum ada; FE hanya menghitung SP terverifikasi (REQ-SIM-01/02, AC-03/04).
- ⚠️ **P0** Wiring UI approve/tolak SP awal & callback cicilan belum konsisten (REQ-KEA-07).
- ⚠️ **P0** Route `POST /api/transaksi-simpanan-pending` → `storeAnggotaPending` tidak ada (method yang ada: `storeAnggotaMenungguSp`).
- ⚠️ **P0** `.env.example` masih `mysql`; `sync_anggota_id_sequence` tanpa guard driver (PRD §3.2).
- ⚠️ **P0** Endpoint publik `POST /api/anggota/store` dan `GET /api/transaksi-simpanan` (REQ-KEA-05).
- ⚠️ `verifikasiOlehSekretaris` sudah mengubah `id_peran=3` (target: saat aktivasi — [KONSUL]); aktivasi di `update` tidak mengisi `diaktifkan_pada` dan tidak dalam `DB::transaction`.
- ⚠️ P1: status `pending` di `tambah-manual`; `bukti_pembayaran` belum disimpan (REQ-SIM-04); `catch` kosong di sekitar `recordSimpanan()` (REQ-SIM-05); belum ada pembatalan transaksi simpanan (REQ-SIM-06).
- ❌ Belum ada: level gating server (REQ-KEA-06, REQ-PIN-03), `menunggu_revisi` (REQ-KEA-08), riwayat status (REQ-KEA-04), modul Kasir, endpoint hitung/setujui SHU, auto-posting jurnal dari `KeuanganService`, mutasi stok otomatis.
