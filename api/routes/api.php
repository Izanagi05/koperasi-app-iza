<?php

// Salin ke routes/api.php. Semua endpoint ditulis manual untuk Laravel 10.
// Setiap action endpoint ditulis eksplisit di bawah ini.

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Cms\CmsAdminController;
use App\Http\Controllers\Cms\CmsPublicController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\Sistem\PeranController;
use App\Http\Controllers\Sistem\HakAksesController;
use App\Http\Controllers\Sistem\PeranHakAksesController;
use App\Http\Controllers\Sistem\LogAuditController;
use App\Http\Controllers\Sistem\PengaturanSistemController;
use App\Http\Controllers\Sistem\PenggunaController;
use App\Http\Controllers\Keanggotaan\AnggotaController;
use App\Http\Controllers\Keuangan\AkunKasBankController;
use App\Http\Controllers\Keuangan\KategoriTransaksiKeuanganController;
use App\Http\Controllers\Keuangan\TransaksiKeuanganController;
use App\Http\Controllers\Simpanan\JenisSimpananController;
use App\Http\Controllers\Simpanan\SimpananController;
use App\Http\Controllers\Simpanan\TransaksiSimpananController;
use App\Http\Controllers\Pinjaman\JenisPinjamanController;
use App\Http\Controllers\Pinjaman\PinjamanController;
use App\Http\Controllers\Pinjaman\PencairanPinjamanController;
use App\Http\Controllers\Pinjaman\PeriodePinjamanController;
use App\Http\Controllers\Pinjaman\AngsuranPinjamanController;
use App\Http\Controllers\Pinjaman\PembayaranPinjamanController;
use App\Http\Controllers\Pinjaman\DetailPembayaranPinjamanController;
use App\Http\Controllers\UnitUsaha\KategoriBarangController;
use App\Http\Controllers\UnitUsaha\BarangController;
use App\Http\Controllers\UnitUsaha\PembelianBarangController;
use App\Http\Controllers\UnitUsaha\DetailPembelianBarangController;
use App\Http\Controllers\UnitUsaha\PenjualanBarangController;
use App\Http\Controllers\UnitUsaha\DetailPenjualanBarangController;
use App\Http\Controllers\Aset\InventarisAsetController;
use App\Http\Controllers\Aset\PenyusutanAsetController;
use App\Http\Controllers\Shu\SkemaShuController;
use App\Http\Controllers\Shu\KomponenSkemaShuController;
use App\Http\Controllers\Shu\PeriodeShuController;
use App\Http\Controllers\Shu\HasilAlokasiShuController;
use App\Http\Controllers\Shu\HasilShuPenerimaController;
use App\Http\Controllers\Shu\DetailHasilShuController;
use App\Http\Controllers\Shu\PembayaranShuController;
use App\Http\Controllers\Akuntansi\AccountingController;

// AKUNTANSI DAN LAPORAN BERBASIS JURNAL
Route::middleware('api-auth')->group(function () {
    Route::get('/accounting/periods', [AccountingController::class, 'periods'])->middleware('role:admin,ketua,bendahara,pengawas');
    Route::post('/accounting/periods', [AccountingController::class, 'storePeriod'])->middleware('role:admin,ketua,bendahara');
    Route::patch('/accounting/periods/{id}', [AccountingController::class, 'updatePeriod'])->middleware('role:admin,ketua,bendahara');
    Route::post('/accounting/periods/{id}/close', [AccountingController::class, 'closePeriod'])->middleware('role:admin,ketua,bendahara');
    Route::post('/accounting/periods/{id}/reopen', [AccountingController::class, 'reopenPeriod'])->middleware('role:admin,ketua,bendahara');
    Route::put('/accounting/periods/{id}/opening-balances', [AccountingController::class, 'saveOpeningBalances'])->middleware('role:admin,ketua,bendahara');

    Route::get('/accounting/accounts', [AccountingController::class, 'accounts'])->middleware('role:admin,ketua,bendahara,pengawas');
    Route::post('/accounting/accounts', [AccountingController::class, 'storeAccount'])->middleware('role:admin,ketua,bendahara');
    Route::put('/accounting/accounts/{id}', [AccountingController::class, 'updateAccount'])->middleware('role:admin,ketua,bendahara');

    Route::get('/accounting/journals', [AccountingController::class, 'journals'])->middleware('role:admin,ketua,bendahara,pengawas');
    Route::post('/accounting/journals', [AccountingController::class, 'storeJournal'])->middleware('role:admin,ketua,bendahara');
    Route::get('/accounting/journals/{id}', [AccountingController::class, 'showJournal'])->middleware('role:admin,ketua,bendahara,pengawas');
    Route::patch('/accounting/journals/{id}', [AccountingController::class, 'updateJournal'])->middleware('role:admin,ketua,bendahara');
    Route::post('/accounting/journals/{id}/post', [AccountingController::class, 'postJournal'])->middleware('role:admin,ketua,bendahara');
    Route::post('/accounting/journals/{id}/cancel', [AccountingController::class, 'cancelJournal'])->middleware('role:admin,ketua,bendahara');

    Route::get('/reports/trial-balance', [AccountingController::class, 'trialBalance'])->middleware('role:admin,ketua,bendahara,pengawas');
    Route::get('/reports/phu', [AccountingController::class, 'profitAndLoss'])->middleware('role:admin,ketua,bendahara,pengawas');
    Route::get('/reports/neraca', [AccountingController::class, 'balanceSheet'])->middleware('role:admin,ketua,bendahara,pengawas');
    Route::get('/accounting/accounts/{accountId}/ledger', [AccountingController::class, 'accountLedger'])->middleware('role:admin,ketua,bendahara,pengawas');
});

// SISTEM & AKSES
Route::post('/auth/login', [AuthController::class, 'login']);
Route::post('auth/register-anggota', [AuthController::class, 'registerAnggota']);
Route::get('/cms/content', [CmsPublicController::class, 'getContent'])->name('cms.public.content');

// Protected endpoints: JWT Bearer
Route::middleware('api-auth')->group(function () {
    Route::get('/auth/me', [AuthController::class, 'me']);
    Route::post('/auth/logout', [AuthController::class, 'logout']);
    Route::put(
        '/auth/change-password',
        [AuthController::class, 'changePassword']
    );
    Route::put(
        '/auth/profile',
        [AuthController::class, 'updateProfile']
    );
    Route::post('/auth/refresh', [AuthController::class, 'refresh']);
});
// Seluruh endpoint operasional dan administrasi wajib memakai autentikasi.
Route::middleware('api-auth')->group(function () {
Route::get('peran', [PeranController::class, 'index']);
Route::post('peran', [PeranController::class, 'store'])->middleware('role:admin,ketua');
Route::get('peran/{id_peran}', [PeranController::class, 'show']);
Route::put('peran/{id_peran}', [PeranController::class, 'update'])->middleware('role:admin,ketua');
Route::patch('peran/{id_peran}', [PeranController::class, 'update'])->middleware('role:admin,ketua');
Route::delete('peran/{id_peran}', [PeranController::class, 'destroy'])->middleware('role:admin,ketua');

Route::get('hak-akses', [HakAksesController::class, 'index']);
Route::post('hak-akses', [HakAksesController::class, 'store'])->middleware('role:admin,ketua');
Route::get('hak-akses/{id_hak_akses}', [HakAksesController::class, 'show']);
Route::put('hak-akses/{id_hak_akses}', [HakAksesController::class, 'update'])->middleware('role:admin,ketua');
Route::patch('hak-akses/{id_hak_akses}', [HakAksesController::class, 'update'])->middleware('role:admin,ketua');
Route::delete('hak-akses/{id_hak_akses}', [HakAksesController::class, 'destroy'])->middleware('role:admin,ketua');

Route::get('peran-hak-akses', [PeranHakAksesController::class, 'index']);
Route::post('peran-hak-akses', [PeranHakAksesController::class, 'store'])->middleware('role:admin,ketua');
Route::get('peran-hak-akses/{id_peran}/{id_hak_akses}', [PeranHakAksesController::class, 'show']);
Route::put('peran-hak-akses/{id_peran}/{id_hak_akses}', [PeranHakAksesController::class, 'update'])->middleware('role:admin,ketua');
Route::patch('peran-hak-akses/{id_peran}/{id_hak_akses}', [PeranHakAksesController::class, 'update'])->middleware('role:admin,ketua');
Route::delete('peran-hak-akses/{id_peran}/{id_hak_akses}', [PeranHakAksesController::class, 'destroy'])->middleware('role:admin,ketua');

Route::get('log-audit', [LogAuditController::class, 'index'])->middleware('role:admin,pengawas,ketua');
Route::post('log-audit', [LogAuditController::class, 'store'])->middleware('role:admin');
Route::get('log-audit/{id_log_audit}', [LogAuditController::class, 'show'])->middleware('role:admin,pengawas,ketua');
Route::put('log-audit/{id_log_audit}', [LogAuditController::class, 'update'])->middleware('role:admin');
Route::patch('log-audit/{id_log_audit}', [LogAuditController::class, 'update'])->middleware('role:admin');
Route::delete('log-audit/{id_log_audit}', [LogAuditController::class, 'destroy'])->middleware('role:admin');

Route::get('pengaturan-sistem', [PengaturanSistemController::class, 'index']);
Route::post('pengaturan-sistem', [PengaturanSistemController::class, 'store'])->middleware('role:admin,ketua');
Route::get('pengaturan-sistem/{id_pengaturan}', [PengaturanSistemController::class, 'show']);
Route::put('pengaturan-sistem/{id_pengaturan}', [PengaturanSistemController::class, 'update'])->middleware('role:admin,ketua');
Route::patch('pengaturan-sistem/{id_pengaturan}', [PengaturanSistemController::class, 'update'])->middleware('role:admin,ketua');
Route::delete('pengaturan-sistem/{id_pengaturan}', [PengaturanSistemController::class, 'destroy'])->middleware('role:admin,ketua');

// MANAJEMEN PENGGUNA (ADMIN, KETUA, SEKRETARIS)
Route::get('admin/users', [PenggunaController::class, 'index'])->middleware('role:admin,ketua,sekretaris');
Route::patch('admin/users/{id}/status', [PenggunaController::class, 'updateStatus'])->middleware('role:admin,ketua');

// KEANGGOTAAN

Route::get('anggota', [AnggotaController::class, 'index']);
Route::get('anggota/{id_anggota}/foto-ktp', [AnggotaController::class, 'streamFotoKtp']);
Route::post('anggota', [AnggotaController::class, 'store'])->middleware('role:admin,sekretaris');
Route::post('anggota/store', [AnggotaController::class, 'store'])->middleware('role:admin,sekretaris');
Route::post('anggota/tambah-manual', [AnggotaController::class, 'tambahAnggotaManual'])->middleware('role:admin,sekretaris');
Route::get('anggota/{id_anggota}', [AnggotaController::class, 'show']);
Route::post('anggota/tambahAnggotaLama', [AnggotaController::class, 'tambahAnggotaLama'])->middleware('role:admin,sekretaris');
Route::post('anggota/{id_anggota}/activation', [AnggotaController::class, 'terimaDanAktifkan'])->middleware('role:admin,bendahara,ketua');
Route::post('anggota/{id_anggota}/terima-dan-aktifkan', [AnggotaController::class, 'terimaDanAktifkan'])->middleware('role:admin,bendahara,ketua');
Route::put('anggota/update', [AnggotaController::class, 'update'])->middleware('role:admin,sekretaris');
Route::patch('anggota/verifikasiAnggota', [AnggotaController::class, 'verifikasiOlehSekretaris'])->middleware('role:admin,sekretaris,ketua');
Route::patch('anggota/update', [AnggotaController::class, 'update'])->middleware('role:admin,sekretaris');
Route::delete('anggota/{id_anggota}', [AnggotaController::class, 'destroy'])->middleware('role:admin');

// KEUANGAN

Route::get('akun-kas-bank', [AkunKasBankController::class, 'index']);
Route::post('akun-kas-bank', [AkunKasBankController::class, 'store'])->middleware('role:admin,ketua,bendahara');
Route::get('akun-kas-bank/{id_akun_kas_bank}', [AkunKasBankController::class, 'show']);
Route::put('akun-kas-bank/{id_akun_kas_bank}', [AkunKasBankController::class, 'update'])->middleware('role:admin,ketua,bendahara');
Route::patch('akun-kas-bank/{id_akun_kas_bank}', [AkunKasBankController::class, 'update'])->middleware('role:admin,ketua,bendahara');
Route::delete('akun-kas-bank/{id_akun_kas_bank}', [AkunKasBankController::class, 'destroy'])->middleware('role:admin,ketua');

Route::get('kategori-transaksi-keuangan', [KategoriTransaksiKeuanganController::class, 'index']);
Route::post('kategori-transaksi-keuangan', [KategoriTransaksiKeuanganController::class, 'store'])->middleware('role:admin,ketua,bendahara');
Route::get('kategori-transaksi-keuangan/{id_kategori_transaksi}', [KategoriTransaksiKeuanganController::class, 'show']);
Route::put('kategori-transaksi-keuangan/{id_kategori_transaksi}', [KategoriTransaksiKeuanganController::class, 'update'])->middleware('role:admin,ketua,bendahara');
Route::patch('kategori-transaksi-keuangan/{id_kategori_transaksi}', [KategoriTransaksiKeuanganController::class, 'update'])->middleware('role:admin,ketua,bendahara');
Route::delete('kategori-transaksi-keuangan/{id_kategori_transaksi}', [KategoriTransaksiKeuanganController::class, 'destroy'])->middleware('role:admin,ketua');

Route::get('transaksi-keuangan/overview', [TransaksiKeuanganController::class, 'overview']);
Route::get('transaksi-keuangan/ringkasan', [TransaksiKeuanganController::class, 'overview']);
Route::get('keuangan/overview', [TransaksiKeuanganController::class, 'overview']);
Route::get('transaksi-keuangan', [TransaksiKeuanganController::class, 'index']);
Route::post('transaksi-keuangan', [TransaksiKeuanganController::class, 'store'])->middleware('role:admin,ketua,bendahara');
Route::get('transaksi-keuangan/{id_transaksi_keuangan}', [TransaksiKeuanganController::class, 'show']);
Route::put('transaksi-keuangan/{id_transaksi_keuangan}', [TransaksiKeuanganController::class, 'update'])->middleware('role:admin,ketua,bendahara');
Route::patch('transaksi-keuangan/{id_transaksi_keuangan}', [TransaksiKeuanganController::class, 'update'])->middleware('role:admin,ketua,bendahara');
Route::delete('transaksi-keuangan/{id_transaksi_keuangan}', [TransaksiKeuanganController::class, 'destroy'])->middleware('role:admin,ketua');

// SIMPANAN

Route::get('jenis-simpanan', [JenisSimpananController::class, 'index']);
Route::post('jenis-simpanan', [JenisSimpananController::class, 'store'])->middleware('role:admin,ketua');
Route::get('jenis-simpanan/{id_jenis_simpanan}', [JenisSimpananController::class, 'show']);
Route::put('jenis-simpanan/{id_jenis_simpanan}', [JenisSimpananController::class, 'update'])->middleware('role:admin,ketua');
Route::patch('jenis-simpanan/{id_jenis_simpanan}', [JenisSimpananController::class, 'update'])->middleware('role:admin,ketua');
Route::delete('jenis-simpanan/{id_jenis_simpanan}', [JenisSimpananController::class, 'destroy'])->middleware('role:admin,ketua');

Route::get('simpanan', [SimpananController::class, 'index']);
Route::get('simpanan/saya', [SimpananController::class, 'saya']);
Route::post('simpanan', [SimpananController::class, 'store'])->middleware('role:admin,bendahara');
Route::get('simpanan/{id_simpanan}', [SimpananController::class, 'show']);
Route::put('simpanan/{id_simpanan}', [SimpananController::class, 'update'])->middleware('role:admin,bendahara');
Route::patch('simpanan/{id_simpanan}', [SimpananController::class, 'update'])->middleware('role:admin,bendahara');
Route::delete('simpanan/{id_simpanan}', [SimpananController::class, 'destroy'])->middleware('role:admin');

Route::get('transaksi-simpanan', [TransaksiSimpananController::class, 'index']);
Route::get('transaksi-simpanan/saya', [TransaksiSimpananController::class, 'saya']);
Route::post('transaksi-simpanan', [TransaksiSimpananController::class, 'store']);
Route::post('transaksi-simpanan-pending', [TransaksiSimpananController::class, 'storeAnggotaPending']);
Route::get('transaksi-simpanan/{id_transaksi_simpanan}', [TransaksiSimpananController::class, 'show']);
Route::put('transaksi-simpanan/{id_transaksi_simpanan}', [TransaksiSimpananController::class, 'update'])->middleware('role:admin,bendahara,ketua');
Route::patch('transaksi-simpanan/{id_transaksi_simpanan}', [TransaksiSimpananController::class, 'update'])->middleware('role:admin,bendahara,ketua');
Route::delete('transaksi-simpanan/{id_transaksi_simpanan}', [TransaksiSimpananController::class, 'destroy'])->middleware('role:admin');

// PINJAMAN
  Route::prefix('jenis-pinjaman')->group(function () {

        Route::get('/', [JenisPinjamanController::class, 'index']);
        Route::post('/', [JenisPinjamanController::class, 'store'])->middleware('role:admin,ketua');

        Route::get('/{id_jenis_pinjaman}', [JenisPinjamanController::class, 'show']);
        Route::put('/{id_jenis_pinjaman}', [JenisPinjamanController::class, 'update'])->middleware('role:admin,ketua');
        Route::delete('/{id_jenis_pinjaman}', [JenisPinjamanController::class, 'destroy'])->middleware('role:admin,ketua');
        
        });
// Route::middleware('api-auth')->get('pinjaman', [PinjamanController::class, 'index']);
Route::prefix('pinjaman')->group(function () {
    Route::get('/', [PinjamanController::class, 'index']);
    Route::post('/storeDariAnggota', [PinjamanController::class, 'storeDariAnggota']);
    Route::post('/storeDariPengurus', [PinjamanController::class, 'storeDariPengurus'])->middleware('role:admin,bendahara,ketua,sekretaris');
    Route::get('/{id_pinjaman}', [PinjamanController::class, 'show']);
    Route::put('/{id_pinjaman}', [PinjamanController::class, 'update'])->middleware('role:admin,bendahara');
    Route::delete('/{id_pinjaman}', [PinjamanController::class, 'destroy'])->middleware('role:admin');
    Route::patch('/{id_pinjaman}/setujui', [PinjamanController::class, 'setujui'])->middleware('role:admin,bendahara,ketua');
    Route::patch('/{id_pinjaman}/tolak', [PinjamanController::class, 'tolak'])->middleware('role:admin,bendahara,ketua');
    Route::patch('/{id_pinjaman}/batal', [PinjamanController::class, 'batal']);
});

 Route::prefix('pencairan-pinjaman')->group(function () {
        Route::get('/', [PencairanPinjamanController::class, 'index']);
        Route::post('/', [PencairanPinjamanController::class, 'store'])->middleware('role:admin,bendahara');
        Route::get('/{id_pencairan}', [PencairanPinjamanController::class, 'show'])
            ->whereNumber('id_pencairan');
        Route::match(['put', 'patch'], '/{id_pencairan}', [
            PencairanPinjamanController::class,
            'update'
        ])->whereNumber('id_pencairan')->middleware('role:admin,bendahara');
        Route::delete('/{id_pencairan}', [
            PencairanPinjamanController::class,
            'destroy'
        ])->whereNumber('id_pencairan')->middleware('role:admin');
    });

Route::get('periode-pinjaman', [PeriodePinjamanController::class, 'index']);
Route::post('periode-pinjaman', [PeriodePinjamanController::class, 'store'])->middleware('role:admin,ketua,bendahara');
Route::get('periode-pinjaman/{id_periode_pinjaman}', [PeriodePinjamanController::class, 'show']);
Route::put('periode-pinjaman/{id_periode_pinjaman}', [PeriodePinjamanController::class, 'update'])->middleware('role:admin,ketua,bendahara');
Route::patch('periode-pinjaman/{id_periode_pinjaman}', [PeriodePinjamanController::class, 'update'])->middleware('role:admin,ketua,bendahara');
Route::delete('periode-pinjaman/{id_periode_pinjaman}', [PeriodePinjamanController::class, 'destroy'])->middleware('role:admin,ketua,bendahara');

Route::get('angsuran-pinjaman', [AngsuranPinjamanController::class, 'index']);
Route::post('angsuran-pinjaman', [AngsuranPinjamanController::class, 'store']);
Route::get('angsuran-pinjaman/{id_angsuran}', [AngsuranPinjamanController::class, 'show']);
Route::put('angsuran-pinjaman/{id_angsuran}', [AngsuranPinjamanController::class, 'update']);
Route::patch('angsuran-pinjaman/{id_angsuran}', [AngsuranPinjamanController::class, 'update']);
Route::delete('angsuran-pinjaman/{id_angsuran}', [AngsuranPinjamanController::class, 'destroy']);

Route::get('pembayaran-pinjaman', [PembayaranPinjamanController::class, 'index']);
Route::post('pembayaran-pinjaman', [PembayaranPinjamanController::class, 'store']);
Route::get('pembayaran-pinjaman/{id_pembayaran_pinjaman}', [PembayaranPinjamanController::class, 'show']);
Route::put('pembayaran-pinjaman/{id_pembayaran_pinjaman}', [PembayaranPinjamanController::class, 'update'])->middleware('role:admin,bendahara');
Route::patch('pembayaran-pinjaman/{id_pembayaran_pinjaman}', [PembayaranPinjamanController::class, 'update'])->middleware('role:admin,bendahara');
Route::delete('pembayaran-pinjaman/{id_pembayaran_pinjaman}', [PembayaranPinjamanController::class, 'destroy'])->middleware('role:admin');

Route::get('detail-pembayaran-pinjaman', [DetailPembayaranPinjamanController::class, 'index']);
Route::post('detail-pembayaran-pinjaman', [DetailPembayaranPinjamanController::class, 'store']);
Route::get('detail-pembayaran-pinjaman/{id_detail_pembayaran}', [DetailPembayaranPinjamanController::class, 'show']);
Route::put('detail-pembayaran-pinjaman/{id_detail_pembayaran}', [DetailPembayaranPinjamanController::class, 'update']);
Route::patch('detail-pembayaran-pinjaman/{id_detail_pembayaran}', [DetailPembayaranPinjamanController::class, 'update']);
Route::delete('detail-pembayaran-pinjaman/{id_detail_pembayaran}', [DetailPembayaranPinjamanController::class, 'destroy']);

// UNIT USAHA

Route::get('kategori-barang', [KategoriBarangController::class, 'index']);
Route::post('kategori-barang', [KategoriBarangController::class, 'store'])->middleware('role:admin,ketua,bendahara');
Route::get('kategori-barang/{id_kategori_barang}', [KategoriBarangController::class, 'show']);
Route::put('kategori-barang/{id_kategori_barang}', [KategoriBarangController::class, 'update'])->middleware('role:admin,ketua,bendahara');
Route::patch('kategori-barang/{id_kategori_barang}', [KategoriBarangController::class, 'update'])->middleware('role:admin,ketua,bendahara');
Route::delete('kategori-barang/{id_kategori_barang}', [KategoriBarangController::class, 'destroy'])->middleware('role:admin,ketua,bendahara');

Route::get('barang', [BarangController::class, 'index']);
Route::post('barang', [BarangController::class, 'store'])->middleware('role:admin,ketua,bendahara');
Route::get('barang/{id_barang}', [BarangController::class, 'show']);
Route::put('barang/{id_barang}', [BarangController::class, 'update'])->middleware('role:admin,ketua,bendahara');
Route::patch('barang/{id_barang}', [BarangController::class, 'update'])->middleware('role:admin,ketua,bendahara');
Route::delete('barang/{id_barang}', [BarangController::class, 'destroy'])->middleware('role:admin,ketua,bendahara');

Route::get('pembelian-barang', [PembelianBarangController::class, 'index']);
Route::post('pembelian-barang', [PembelianBarangController::class, 'store']);
Route::get('pembelian-barang/{id_pembelian_barang}', [PembelianBarangController::class, 'show']);
Route::put('pembelian-barang/{id_pembelian_barang}', [PembelianBarangController::class, 'update']);
Route::patch('pembelian-barang/{id_pembelian_barang}', [PembelianBarangController::class, 'update']);
Route::delete('pembelian-barang/{id_pembelian_barang}', [PembelianBarangController::class, 'destroy']);

Route::get('detail-pembelian-barang', [DetailPembelianBarangController::class, 'index']);
Route::post('detail-pembelian-barang', [DetailPembelianBarangController::class, 'store']);
Route::get('detail-pembelian-barang/{id_detail_pembelian}', [DetailPembelianBarangController::class, 'show']);
Route::put('detail-pembelian-barang/{id_detail_pembelian}', [DetailPembelianBarangController::class, 'update']);
Route::patch('detail-pembelian-barang/{id_detail_pembelian}', [DetailPembelianBarangController::class, 'update']);
Route::delete('detail-pembelian-barang/{id_detail_pembelian}', [DetailPembelianBarangController::class, 'destroy']);

Route::get('penjualan-barang', [PenjualanBarangController::class, 'index']);
Route::post('penjualan-barang', [PenjualanBarangController::class, 'store']);
Route::get('penjualan-barang/{id_penjualan_barang}', [PenjualanBarangController::class, 'show']);
Route::put('penjualan-barang/{id_penjualan_barang}', [PenjualanBarangController::class, 'update']);
Route::patch('penjualan-barang/{id_penjualan_barang}', [PenjualanBarangController::class, 'update']);
Route::delete('penjualan-barang/{id_penjualan_barang}', [PenjualanBarangController::class, 'destroy']);

Route::get('detail-penjualan-barang', [DetailPenjualanBarangController::class, 'index']);
Route::post('detail-penjualan-barang', [DetailPenjualanBarangController::class, 'store']);
Route::get('detail-penjualan-barang/{id_detail_penjualan}', [DetailPenjualanBarangController::class, 'show']);
Route::put('detail-penjualan-barang/{id_detail_penjualan}', [DetailPenjualanBarangController::class, 'update']);
Route::patch('detail-penjualan-barang/{id_detail_penjualan}', [DetailPenjualanBarangController::class, 'update']);
Route::delete('detail-penjualan-barang/{id_detail_penjualan}', [DetailPenjualanBarangController::class, 'destroy']);

// ASET

Route::get('inventaris-aset', [InventarisAsetController::class, 'index']);
Route::post('inventaris-aset', [InventarisAsetController::class, 'store'])->middleware('role:admin,ketua,bendahara');
Route::get('inventaris-aset/{id_aset}', [InventarisAsetController::class, 'show']);
Route::put('inventaris-aset/{id_aset}', [InventarisAsetController::class, 'update'])->middleware('role:admin,ketua,bendahara');
Route::patch('inventaris-aset/{id_aset}', [InventarisAsetController::class, 'update'])->middleware('role:admin,ketua,bendahara');
Route::delete('inventaris-aset/{id_aset}', [InventarisAsetController::class, 'destroy'])->middleware('role:admin,ketua,bendahara');

Route::post('penyusutan-aset/hitung-tahunan', [PenyusutanAsetController::class, 'hitungTahunan'])->middleware('role:admin,ketua,bendahara');
Route::get('penyusutan-aset', [PenyusutanAsetController::class, 'index']);
Route::post('penyusutan-aset', [PenyusutanAsetController::class, 'store'])->middleware('role:admin,ketua,bendahara');
Route::get('penyusutan-aset/{id_penyusutan_aset}', [PenyusutanAsetController::class, 'show']);
Route::put('penyusutan-aset/{id_penyusutan_aset}', [PenyusutanAsetController::class, 'update'])->middleware('role:admin,ketua,bendahara');
Route::patch('penyusutan-aset/{id_penyusutan_aset}', [PenyusutanAsetController::class, 'update'])->middleware('role:admin,ketua,bendahara');
Route::delete('penyusutan-aset/{id_penyusutan_aset}', [PenyusutanAsetController::class, 'destroy'])->middleware('role:admin,ketua,bendahara');

// SHU

Route::get('skema-shu', [SkemaShuController::class, 'index']);
Route::post('skema-shu', [SkemaShuController::class, 'store'])->middleware('role:admin,ketua');
Route::get('skema-shu/{id_skema_shu}', [SkemaShuController::class, 'show']);
Route::put('skema-shu/{id_skema_shu}', [SkemaShuController::class, 'update'])->middleware('role:admin,ketua');
Route::patch('skema-shu/{id_skema_shu}', [SkemaShuController::class, 'update'])->middleware('role:admin,ketua');
Route::delete('skema-shu/{id_skema_shu}', [SkemaShuController::class, 'destroy'])->middleware('role:admin,ketua');

Route::get('komponen-skema-shu', [KomponenSkemaShuController::class, 'index']);
Route::post('komponen-skema-shu', [KomponenSkemaShuController::class, 'store'])->middleware('role:admin,ketua');
Route::get('komponen-skema-shu/{id_komponen}', [KomponenSkemaShuController::class, 'show']);
Route::put('komponen-skema-shu/{id_komponen}', [KomponenSkemaShuController::class, 'update'])->middleware('role:admin,ketua');
Route::patch('komponen-skema-shu/{id_komponen}', [KomponenSkemaShuController::class, 'update'])->middleware('role:admin,ketua');
Route::delete('komponen-skema-shu/{id_komponen}', [KomponenSkemaShuController::class, 'destroy'])->middleware('role:admin,ketua');

Route::get('periode-shu', [PeriodeShuController::class, 'index']);
Route::post('periode-shu', [PeriodeShuController::class, 'store'])->middleware('role:admin,ketua');
Route::get('periode-shu/{id_periode_shu}', [PeriodeShuController::class, 'show']);
Route::put('periode-shu/{id_periode_shu}', [PeriodeShuController::class, 'update'])->middleware('role:admin,ketua');
Route::patch('periode-shu/{id_periode_shu}', [PeriodeShuController::class, 'update'])->middleware('role:admin,ketua');
Route::delete('periode-shu/{id_periode_shu}', [PeriodeShuController::class, 'destroy'])->middleware('role:admin,ketua');

Route::get('hasil-alokasi-shu', [HasilAlokasiShuController::class, 'index']);
Route::post('hasil-alokasi-shu', [HasilAlokasiShuController::class, 'store']);
Route::get('hasil-alokasi-shu/{id_hasil_alokasi}', [HasilAlokasiShuController::class, 'show']);
Route::put('hasil-alokasi-shu/{id_hasil_alokasi}', [HasilAlokasiShuController::class, 'update']);
Route::patch('hasil-alokasi-shu/{id_hasil_alokasi}', [HasilAlokasiShuController::class, 'update']);
Route::delete('hasil-alokasi-shu/{id_hasil_alokasi}', [HasilAlokasiShuController::class, 'destroy']);

Route::get('hasil-shu-penerima', [HasilShuPenerimaController::class, 'index']);
Route::post('hasil-shu-penerima', [HasilShuPenerimaController::class, 'store']);
Route::get('hasil-shu-penerima/{id_hasil_shu}', [HasilShuPenerimaController::class, 'show']);
Route::put('hasil-shu-penerima/{id_hasil_shu}', [HasilShuPenerimaController::class, 'update']);
Route::patch('hasil-shu-penerima/{id_hasil_shu}', [HasilShuPenerimaController::class, 'update']);
Route::delete('hasil-shu-penerima/{id_hasil_shu}', [HasilShuPenerimaController::class, 'destroy']);

Route::get('detail-hasil-shu', [DetailHasilShuController::class, 'index']);
Route::post('detail-hasil-shu', [DetailHasilShuController::class, 'store']);
Route::get('detail-hasil-shu/{id_detail_hasil}', [DetailHasilShuController::class, 'show']);
Route::put('detail-hasil-shu/{id_detail_hasil}', [DetailHasilShuController::class, 'update']);
Route::patch('detail-hasil-shu/{id_detail_hasil}', [DetailHasilShuController::class, 'update']);
Route::delete('detail-hasil-shu/{id_detail_hasil}', [DetailHasilShuController::class, 'destroy']);

Route::get('pembayaran-shu', [PembayaranShuController::class, 'index']);
Route::post('pembayaran-shu', [PembayaranShuController::class, 'store']);
Route::get('pembayaran-shu/{id_pembayaran_shu}', [PembayaranShuController::class, 'show']);
Route::put('pembayaran-shu/{id_pembayaran_shu}', [PembayaranShuController::class, 'update']);
Route::patch('pembayaran-shu/{id_pembayaran_shu}', [PembayaranShuController::class, 'update']);
Route::delete('pembayaran-shu/{id_pembayaran_shu}', [PembayaranShuController::class, 'destroy']);

Route::prefix('cms/admin')->middleware('role:admin,ketua,sekretaris')->group(function () {
    Route::get('/content', [CmsAdminController::class, 'getAdminContent']);
    Route::post('/bulk-update', [CmsAdminController::class, 'bulkUpdate'])->name('cms.admin.bulk-update');
    Route::post('/upload-image', [CmsAdminController::class, 'uploadImage'])->name('cms.admin.upload-image');

    Route::put('/branding', [CmsAdminController::class, 'updateBranding'])->name('cms.admin.branding.update');
    Route::put('/hero', [CmsAdminController::class, 'updateHero'])->name('cms.admin.hero.update');
    Route::put('/about', [CmsAdminController::class, 'updateAbout'])->name('cms.admin.about.update');
    Route::put('/contact', [CmsAdminController::class, 'updateContact'])->name('cms.admin.contact.update');

    Route::post('/missions', [CmsAdminController::class, 'storeMission'])->name('cms.admin.missions.store');
    Route::put('/missions/{id}', [CmsAdminController::class, 'updateMission'])->name('cms.admin.missions.update');
    Route::delete('/missions/{id}', [CmsAdminController::class, 'deleteMission'])->name('cms.admin.missions.delete');

    Route::post('/services', [CmsAdminController::class, 'storeService'])->name('cms.admin.services.store');
    Route::put('/services/{id}', [CmsAdminController::class, 'updateService'])->name('cms.admin.services.update');
    Route::delete('/services/{id}', [CmsAdminController::class, 'deleteService'])->name('cms.admin.services.delete');

    Route::post('/gallery', [CmsAdminController::class, 'storeGallery'])->name('cms.admin.gallery.store');
    Route::put('/gallery/{id}', [CmsAdminController::class, 'updateGallery'])->name('cms.admin.gallery.update');
    Route::delete('/gallery/{id}', [CmsAdminController::class, 'deleteGallery'])->name('cms.admin.gallery.delete');

    Route::post('/faqs', [CmsAdminController::class, 'storeFaq'])->name('cms.admin.faqs.store');
    Route::put('/faqs/sync', [CmsAdminController::class, 'syncFaqs'])->name('cms.admin.faqs.sync');
    Route::put('/faqs/{id}', [CmsAdminController::class, 'updateFaq'])->name('cms.admin.faqs.update');
    Route::delete('/faqs/{id}', [CmsAdminController::class, 'deleteFaq'])->name('cms.admin.faqs.delete');

    Route::post('/officers', [CmsAdminController::class, 'storeOfficer'])->name('cms.admin.officers.store');
    Route::put('/officers/{id}', [CmsAdminController::class, 'updateOfficer'])->name('cms.admin.officers.update');
    Route::delete('/officers/{id}', [CmsAdminController::class, 'deleteOfficer'])->name('cms.admin.officers.delete');
});
}); // end api-auth protected routes
