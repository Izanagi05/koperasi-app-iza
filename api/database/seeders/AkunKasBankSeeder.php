<?php

namespace Database\Seeders;

use Illuminate\Support\Facades\DB;

class AkunKasBankSeeder extends BaseModularSeeder
{
    public function run(): void
    {
        $rows = [
            [1, 'KAS-001', 'Kas Tunai Koperasi', 'kas', null, '100000000.00', '2023-01-01', true],
            [2, 'BANK-BRI', 'Bank BRI Operasional', 'bank', '1234-01-000888-53-1', '500000000.00', '2023-01-01', true],
            [3, 'BANK-MDR', 'Bank Mandiri Cadangan', 'bank', '123-00-9988776-5', '100000000.00', '2023-01-01', true],
            [4, 'BANK-BJB', 'Bank BJB Simpan Pinjam', 'bank', '0089-22-334455-1', '50000000.00', '2024-01-01', true],
        ];

        foreach ($rows as [$id, $kode, $nama, $jenis, $rekening, $saldo, $tanggalSaldo, $aktif]) {
            $this->putById('akun_kas_bank', 'id_akun_kas_bank', [
                'id_akun_kas_bank' => $id,
                'kode' => $kode,
                'nama' => $nama,
                'jenis' => $jenis,
                'nomor_rekening' => $rekening,
                'saldo_awal' => $saldo,
                'tanggal_saldo_awal' => $tanggalSaldo,
                'aktif' => $aktif,
            ]);
        }

        $kategoriRows = [
            [1, 'SIMPANAN_POKOK', 'Simpanan Pokok', 'masuk', 'NERACA', null, false, true, 'Penerimaan simpanan pokok anggota.'],
            [2, 'SIMPANAN_WAJIB', 'Simpanan Wajib', 'masuk', 'NERACA', null, false, true, 'Penerimaan simpanan wajib anggota.'],
            [3, 'SIMPANAN_SUKARELA', 'Simpanan Sukarela', 'masuk', 'NERACA', null, false, true, 'Penerimaan simpanan sukarela anggota.'],
            [4, 'PENCAIRAN_PINJAMAN', 'Pencairan Pinjaman', 'keluar', 'NERACA', null, true, true, 'Pencairan pokok pinjaman kepada anggota.'],
            [5, 'PEMBAYARAN_ANGSURAN', 'Pembayaran Angsuran', 'masuk', 'NERACA', null, true, true, 'Penerimaan pembayaran pinjaman; detail komponen menjadi dasar pemisahan pokok dan jasa.'],
            [6, 'JASA_PINJAMAN', 'Jasa Pinjaman', 'masuk', 'PENDAPATAN', 'jasa_pinjaman', false, true, 'Pendapatan jasa pinjaman.'],
            [7, 'ADMIN_PINJAMAN', 'Administrasi Pinjaman', 'masuk', 'PENDAPATAN', 'jasa_pinjaman', false, true, 'Penerimaan biaya administrasi pinjaman.'],
            [8, 'PENJUALAN_BARANG', 'Penjualan Barang', 'masuk', 'PENDAPATAN', null, false, true, 'Penerimaan penjualan unit usaha.'],
            [9, 'PEMBELIAN_BARANG', 'Pembelian Persediaan', 'keluar', 'NERACA', null, false, true, 'Pembelian barang dagang menambah persediaan.'],
            [10, 'BIAYA_ATK', 'Biaya ATK', 'keluar', 'BEBAN', 'biaya_atk', true, true, 'Pengeluaran alat tulis kantor.'],
            [11, 'BIAYA_TRANSPORT', 'Biaya Transportasi', 'keluar', 'BEBAN', 'biaya_transport', true, true, 'Pengeluaran transportasi operasional.'],
            [12, 'BUNGA_BANK', 'Pendapatan Bunga Bank', 'masuk', 'PENDAPATAN', 'bunga_bank', false, true, 'Bunga rekening bank koperasi.'],
            [13, 'PEMBAYARAN_SHU', 'Pembayaran SHU', 'keluar', 'NERACA', null, true, true, 'Pembayaran alokasi SHU kepada penerima.'],
            [14, 'ADMIN_BANK', 'Administrasi Bank', 'keluar', 'BEBAN', 'admin_bank', true, true, 'Biaya administrasi rekening bank.'],
            [15, 'PAJAK', 'Pajak', 'keluar', 'BEBAN', 'pajak', true, true, 'Pembayaran pajak koperasi.'],
            [16, 'SEWA_TEMPAT', 'Sewa Tempat', 'keluar', 'BEBAN', 'sewa', true, true, 'Biaya sewa kantor atau gudang.'],
            [17, 'MUTASI_KAS_BANK', 'Mutasi Kas ke Bank', 'mutasi', 'NERACA', null, false, true, 'Pemindahan dana antar akun kas dan bank.'],
            [18, 'PENARIKAN_SIMPANAN', 'Penarikan Simpanan Anggota', 'keluar', 'NERACA', null, false, true, 'Pengeluaran kas atau bank untuk penarikan simpanan anggota.'],
            [19, 'SIMPANAN_THR', 'Simpanan Hari Raya (THR)', 'masuk', 'NERACA', null, false, true, 'Penerimaan simpanan khusus Hari Raya anggota.'],
            [20, 'SIMPANAN_QURBAN', 'Simpanan Berjangka Qurban', 'masuk', 'NERACA', null, false, true, 'Penerimaan simpanan berjangka Qurban anggota.'],
            [21, 'PEMBELIAN_ASET', 'Pembelian Aset & Inventaris', 'keluar', 'NERACA', null, true, true, 'Pengeluaran untuk perolehan aset dan inventaris kantor.'],
            [22, 'BEBAN_LEGALITAS', 'Beban Legalitas & Notaris', 'keluar', 'BEBAN', 'legalitas', true, true, 'Pengeluaran notaris, izin operasional, dan legalitas.'],
            [23, 'BEBAN_SEWA', 'Beban Sewa Gedung', 'keluar', 'BEBAN', 'sewa', true, true, 'Pembayaran sewa gedung kantor dan gudang koperasi.'],
            [24, 'BEBAN_GAJI', 'Beban Gaji & Honorarium', 'keluar', 'BEBAN', 'gaji', true, true, 'Pembayaran honorarium pengelola, gaji staf, dan karyawan.'],
            [25, 'BEBAN_RAPAT', 'Beban Rapat Anggota Tahunan', 'keluar', 'BEBAN', 'rapat', true, true, 'Penyelenggaraan RAT dan konsumsi rapat dinas.'],
            [26, 'BEBAN_ATK', 'Beban ATK & Perlengkapan', 'keluar', 'BEBAN', 'biaya_atk', true, true, 'Pengadaan kertas, tinta printer, dan ATK operasional.'],
            [27, 'BEBAN_TRANSPORTASI', 'Beban Transportasi & Survei', 'keluar', 'BEBAN', 'biaya_transport', true, true, 'Beban BBM, perjalanan dinas, dan survei lapangan.'],
            [28, 'BEBAN_LAINNYA', 'Beban Operasional Lainnya', 'keluar', 'BEBAN', 'lainnya', true, true, 'Beban operasional dan pemeliharaan umum lainnya.'],
            [29, 'PENDAPATAN_LAIN', 'Pendapatan Operasional Lain', 'masuk', 'PENDAPATAN', 'lainnya', false, true, 'Pendapatan jasa giro, bagi hasil bank, dan kemitraan.'],
            [30, 'TRANSFER_ANTAR_KAS', 'Mutasi Antar Kas & Bank', 'mutasi', 'NERACA', null, false, true, 'Pemindahan dana antar rekening kas dan bank koperasi.'],
        ];

        foreach ($kategoriRows as [$id, $kode, $nama, $arah, $kelompok, $pos, $verifikasi, $aktif, $deskripsi]) {
            $this->putById('kategori_transaksi_keuangan', 'id_kategori_transaksi', [
                'id_kategori_transaksi' => $id,
                'kode' => $kode,
                'nama' => $nama,
                'arah_transaksi' => $arah,
                'kelompok_laporan' => $kelompok,
                'pos_laporan' => $pos,
                'perlu_verifikasi' => $verifikasi,
                'status_aktif' => $aktif,
                'deskripsi' => $deskripsi,
            ]);
        }

        if (DB::getDriverName() === 'pgsql') {
            DB::statement("SELECT setval(pg_get_serial_sequence('akun_kas_bank','id_akun_kas_bank'), COALESCE((SELECT MAX(id_akun_kas_bank) FROM akun_kas_bank),1))");
            DB::statement("SELECT setval(pg_get_serial_sequence('kategori_transaksi_keuangan','id_kategori_transaksi'), COALESCE((SELECT MAX(id_kategori_transaksi) FROM kategori_transaksi_keuangan),1))");
        }
    }
}
